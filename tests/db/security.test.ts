import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import type { FunctionReturns } from "./types";
import { anon, cleanUp, history, makeUser, mailUrl, PASSWORD, save, service, setSetting, stats, url } from "./helpers";

type User = Awaited<ReturnType<typeof makeUser>>;
let alice: User, bob: User, founder: User, today: string;

beforeAll(async () => {
  [alice, bob, founder] = await Promise.all([makeUser({ name: "Alice", joinedDaysAgo: 30 }), makeUser({ name: "Bob" }), makeUser({ admin: true })]);
  today = (await stats(alice.client)).today;
  await save(alice.client, today, 12, false, { p_reflection: "private thought", p_book: "private title" }).throwOnError();
});
afterAll(cleanUp);

const DENIED = "42501";

describe("roles", () => {
  it("ignores a role in the sign-up details", async () => {
    // makeUser() always sends role: "admin" in the metadata.
    expect((await alice.client.from("profiles").select("role").single()).data?.role).toBe("member");
  });
  it("does not let members promote themselves", async () => {
    expect((await alice.client.from("profiles").update({ role: "admin" }).eq("id", alice.id)).error?.code).toBe(DENIED);
    expect((await alice.client.from("profiles").insert({ id: randomUUID(), full_name: "x", role: "admin" })).error?.code).toBe(DENIED);
    expect((await service.from("profiles").select("role").eq("id", alice.id).single()).data?.role).toBe("member");
  });
  it("does not let a founder change roles through the API either", async () => {
    expect((await founder.client.from("profiles").update({ role: "admin" }).eq("id", alice.id)).error?.code).toBe(DENIED);
  });
});

describe("private records", () => {
  it("hides one member's data from another", async () => {
    for (const table of ["reading_check_ins", "profiles", "my_learning"] as const) {
      const { data } = await bob.client.from(table as "profiles").select("*");
      expect((data ?? []).filter((r) => JSON.stringify(r).includes(alice.id) || JSON.stringify(r).includes("private"))).toEqual([]);
    }
  });
  it("ignores attempts to change or delete another member's check-in", async () => {
    await bob.client.from("reading_check_ins").update({ pages_read: 1 }).eq("user_id", alice.id);
    await bob.client.from("reading_check_ins").delete().eq("user_id", alice.id);
    expect((await stats(alice.client)).total_pages).toBe(12);
  });
  it("does not allow writing as someone else", async () => {
    const row = { user_id: alice.id, reading_date: "2026-01-01", pages_read: 5, phone_distracted: false };
    expect((await bob.client.from("reading_check_ins").insert(row)).error?.code).toBe(DENIED);
  });
  it("keeps raw check-ins away from the founder too", async () => {
    expect((await founder.client.from("reading_check_ins").select("id")).data).toEqual([]);
    const { data } = await founder.client.rpc("admin_member_detail", { p_member: alice.id });
    expect(data).toMatchObject({ total_pages: 12, full_name: "Alice" });
    expect(JSON.stringify(data)).not.toContain("private");
  });
});

describe("signed-out visitors", () => {
  it("cannot read any table", async () => {
    for (const table of ["profiles", "reading_check_ins", "books", "learning_entries", "community_goals", "weekly_challenges", "challenge_responses", "app_settings", "my_learning"] as const) {
      expect((await anon().from(table as "profiles").select("*")).error?.code, table).toBe(DENIED);
    }
  });
  it("cannot call any function", async () => {
    const c = anon();
    const calls = [c.rpc("get_my_stats"), c.rpc("get_community_stats"), c.rpc("delete_my_account"), c.rpc("admin_overview", { p_from: today, p_to: today }), c.rpc("consume_rate_limit", { p_bucket: "x", p_limit: 1, p_window_seconds: 60 })];
    for (const { error } of await Promise.all(calls)) expect(error?.code).toBe(DENIED);
  });
});

describe("founder functions", () => {
  const range = { p_from: "2026-01-01", p_to: "2026-01-31" };
  it("refuse members, one by one", async () => {
    const c = alice.client;
    const calls: Record<string, PromiseLike<{ error: { code: string } | null }>> = {
      overview: c.rpc("admin_overview", range), series: c.rpc("admin_daily_series", range), weekly: c.rpc("admin_weekly_engagement", range),
      funnel: c.rpc("admin_funnel", range), retention: c.rpc("admin_retention", range), members: c.rpc("admin_members", {}),
      detail: c.rpc("admin_member_detail", { p_member: bob.id }), goals: c.rpc("admin_goals"), responses: c.rpc("admin_responses", {}),
      exports: c.rpc("admin_export_reading", { ...range, p_limit: 10, p_offset: 0 }), moderate: c.rpc("moderate_response", { p_id: randomUUID(), p_status: "approved" }),
    };
    for (const [name, call] of Object.entries(calls)) expect((await call).error?.code, name).toBe(DENIED);
  });
  it("are all covered by the list above", async () => {
    const res = await fetch(`${url}/rest/v1/`, { headers: { apikey: (service as unknown as { supabaseKey: string }).supabaseKey } });
    const spec = (await res.json()) as { paths: Record<string, unknown> };
    const names = Object.keys(spec.paths).filter((p) => p.startsWith("/rpc/admin_") || p === "/rpc/moderate_response");
    expect(names).toHaveLength(11);
  });
  it("does not let members change goals, challenges or settings", async () => {
    const goal = { title: "x", target_pages: 1, start_date: today, end_date: today };
    expect((await alice.client.from("community_goals").insert(goal)).error?.code).toBe(DENIED);
    expect((await alice.client.from("weekly_challenges").insert({ title: "x", description: "x", start_date: today, end_date: today })).error?.code).toBe(DENIED);
    expect((await alice.client.from("app_settings").update({ setting_value: 1 }).eq("setting_key", "daily_page_goal").select()).data).toEqual([]);
  });
  it("lets the founder change settings, within limits", async () => {
    const set = (value: number | string) => founder.client.from("app_settings").update({ setting_value: value }).eq("setting_key", "active_reader_days").select();
    expect((await set(14)).data).toHaveLength(1);
    expect((await set(7)).error).toBeNull();
    for (const bad of [0, 1.5, 5000, "7"]) expect((await set(bad)).error?.code).toBe("22023");
  });
  it("searches, sorts and pages the member list", async () => {
    const list = async (o: object) => (await founder.client.rpc("admin_members", o).throwOnError()).data as unknown as FunctionReturns["admin_members"];
    const found = await list({ p_search: alice.email.toUpperCase() });
    expect(found).toMatchObject({ total: 1, rows: [{ id: alice.id, total_pages: 12, streak: 1, is_active: true }] });
    expect((await list({ p_search: alice.email, p_status: "inactive" })).total).toBe(0);
    expect((await list({ p_search: "%" })).total).toBe(0);
    const page = await list({ p_search: "@test.bookbully.test", p_limit: 1, p_offset: 1 });
    expect(page.rows).toHaveLength(1);
    expect(page.total).toBeGreaterThanOrEqual(3);
  });
  it("measures retention only for weeks that have fully passed", async () => {
    const reader = await makeUser({ joinedDaysAgo: 16 });
    const now = (await stats(reader.client)).today;
    await history(reader.id, now, { 8: 10 });
    const joined = new Date(Date.now() - 16 * 86_400_000).toISOString().slice(0, 10);
    const { data } = await founder.client.rpc("admin_retention", { p_from: joined, p_to: joined }).throwOnError();
    const rows = data as unknown as { week: number; members: number; retained: number }[];
    expect(rows).toHaveLength(8);
    expect(rows[0].retained).toBeGreaterThanOrEqual(1);
    expect(rows[1].members).toBe(0);
  });
});

describe("optional modules", () => {
  afterAll(async () => { await setSetting("feature_challenges", false); await setSetting("feature_books", false); });

  it("closes books in the database while the module is off", async () => {
    expect((await alice.client.from("books").insert({ title: "A" })).error?.code).toBe(DENIED);
    await setSetting("feature_books", true);
    expect((await alice.client.from("books").insert({ title: "A" })).error).toBeNull();
    expect((await bob.client.from("books").select("*")).data).toEqual([]);
  });
  it("shows a response only after approval, and never its author", async () => {
    const { data: challenge } = await founder.client.from("weekly_challenges").insert({ title: "C", description: "D", start_date: today, end_date: today, status: "published" }).select("id").single().throwOnError();
    const id = challenge!.id;
    const send = (u: User, text: string) => u.client.rpc("submit_challenge_response", { p_challenge: id, p_response: text });
    try {
      expect((await send(alice, "hello")).error?.code).toBe("22023");
      await setSetting("feature_challenges", true);
      expect((await send(alice, "<script>alert(1)</script>")).error).toBeNull();
      expect((await send(alice, "again")).error?.code).toBe("23505");
      expect((await alice.client.from("challenge_responses").insert({ challenge_id: id, response: "x", status: "approved" })).error?.code).toBe(DENIED);
      expect((await alice.client.from("challenge_responses").update({ status: "approved" }).eq("challenge_id", id)).error?.code).toBe(DENIED);

      const seen = async () => (await bob.client.rpc("get_active_challenge").throwOnError()).data as { approved: string[] };
      expect((await seen()).approved).toEqual([]);
      const { data: own } = await alice.client.from("challenge_responses").select("id").single().throwOnError();
      expect((await founder.client.rpc("moderate_response", { p_id: own!.id, p_status: "nonsense" })).error?.code).toBe("22023");
      await founder.client.rpc("moderate_response", { p_id: own!.id, p_status: "approved" }).throwOnError();
      const after = await seen();
      expect(after.approved).toHaveLength(1);
      expect(JSON.stringify(after)).not.toContain(alice.id);
    } finally {
      await service.from("weekly_challenges").delete().eq("id", id).throwOnError();
    }
  });
});

describe("accounts", () => {
  it("cannot sign in before confirming the email", async () => {
    const email = `${randomUUID()}@test.bookbully.test`;
    const c = anon();
    const { data } = await c.auth.signUp({ email, password: PASSWORD, options: { data: { full_name: "New", timezone: "Not/AZone" } } });
    expect(data.session).toBeNull();
    expect((await c.auth.signInWithPassword({ email, password: PASSWORD })).error?.code).toBe("email_not_confirmed");
    // An unknown time zone falls back to UTC instead of blocking registration.
    const { data: profile } = await service.from("profiles").select("timezone").eq("id", data.user!.id).single().throwOnError();
    expect(profile!.timezone).toBe("UTC");
    const inbox = await (await fetch(`${mailUrl}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    expect(inbox.messages[0].Subject).toBe("Confirm your email for BookBully");
    await service.auth.admin.deleteUser(data.user!.id);
  });
  it("removes everything when a member deletes their account", async () => {
    const leaver = await makeUser();
    await save(leaver.client, today, 30).throwOnError();
    expect((await leaver.client.rpc("delete_my_account")).error).toBeNull();
    expect((await service.from("reading_check_ins").select("id").eq("user_id", leaver.id)).data).toEqual([]);
    expect((await service.from("profiles").select("id").eq("id", leaver.id)).data).toEqual([]);
  });
  it("limits repeated requests", async () => {
    const hit = async (p_bucket: string) => (await service.rpc("consume_rate_limit", { p_bucket, p_limit: 2, p_window_seconds: 3600 }).throwOnError()).data;
    const bucket = randomUUID();
    expect([await hit(bucket), await hit(bucket), await hit(bucket)]).toEqual([true, true, false]);
  });
});
