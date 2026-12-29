import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { addDays } from "@/lib/calculations/dates";
import type { AdminOverview, CommunityStats } from "@/types/domain";
import { cleanUp, history, makeUser, save, service, setSetting, stats, type Client } from "./helpers";

let goalId: string;
afterEach(cleanUp);

describe("check-ins", () => {
  it("creates one row a day and corrects it in place", async () => {
    const { id, client } = await makeUser();
    const { today } = await stats(client);
    expect((await save(client, today, 12)).error).toBeNull();
    expect((await save(client, today, 15, true)).error).toBeNull();
    const { data } = await client.from("reading_check_ins").select("*");
    expect(data).toHaveLength(1);
    expect(data![0]).toMatchObject({ user_id: id, pages_read: 15, phone_distracted: true });
  });
  it("survives a double submit", async () => {
    const { client } = await makeUser();
    const { today } = await stats(client);
    const results = await Promise.all([1, 2, 3, 4].map(() => save(client, today, 11)));
    expect(results.every((r) => !r.error)).toBe(true);
    expect((await stats(client)).total_pages).toBe(11);
  });
  it("blocks a duplicate direct insert at the database", async () => {
    const { client } = await makeUser();
    const { today } = await stats(client);
    const row = { reading_date: today, pages_read: 10, phone_distracted: false };
    expect((await client.from("reading_check_ins").insert(row)).error).toBeNull();
    expect((await client.from("reading_check_ins").insert(row)).error?.code).toBe("23505");
  });
  it("rejects impossible values", async () => {
    const { client } = await makeUser();
    const { today } = await stats(client);
    expect((await save(client, today, -1)).error?.code).toBe("23514");
    expect((await save(client, today, 2001)).error?.code).toBe("23514");
    expect((await client.from("reading_check_ins").insert({ reading_date: today, pages_read: 5 })).error?.code).toBe("23514");
  });
  it("closes the future and older missed days, but allows corrections", async () => {
    const { id, client } = await makeUser({ joinedDaysAgo: 90 });
    const { today } = await stats(client);
    expect((await save(client, addDays(today, 1), 10)).error?.hint).toBe("future_date");
    expect((await save(client, addDays(today, -1), 10)).error).toBeNull();
    expect((await save(client, addDays(today, -2), 10)).error?.hint).toBe("day_closed");
    await history(id, today, { 20: 5, 40: 5 });
    expect((await save(client, addDays(today, -20), 9)).error).toBeNull();
    expect((await save(client, addDays(today, -40), 9)).error?.hint).toBe("day_closed");
    expect((await save(client, addDays(today, -40), 5, false, { p_reflection: "still editable" })).error).toBeNull();
  });
  it("uses the member's time zone for today", async () => {
    // These two zones are 25 hours apart, so their dates always differ.
    const [east, west] = await Promise.all([makeUser({ timezone: "Pacific/Kiritimati" }), makeUser({ timezone: "Pacific/Niue" })]);
    const [e, w] = [(await stats(east.client)).today, (await stats(west.client)).today];
    expect(e > w).toBe(true);
    expect((await save(east.client, e, 10)).error).toBeNull();
    expect((await save(west.client, e, 10)).error?.hint).toBe("future_date");
  });
});

describe("streak", () => {
  const streakFor = async (days: Record<number, number>) => {
    const { id, client } = await makeUser({ joinedDaysAgo: 60 });
    const { today } = await stats(client);
    if (Object.keys(days).length) await history(id, today, days);
    return (await stats(client)).streak;
  };
  it("is zero with no reading", async () => expect(await streakFor({})).toBe(0));
  it("counts consecutive goal days including today", async () => expect(await streakFor({ 0: 10, 1: 12, 2: 30 })).toBe(3));
  it("is not broken while today is unfinished", async () => expect(await streakFor({ 1: 10, 2: 10 })).toBe(2));
  it("is not broken by a small entry today", async () => expect(await streakFor({ 0: 3, 1: 10, 2: 10 })).toBe(2));
  it("breaks on a missed day", async () => expect(await streakFor({ 0: 10, 2: 10, 3: 10 })).toBe(1));
  it("breaks on a completed day under the goal", async () => expect(await streakFor({ 0: 10, 1: 9, 2: 10 })).toBe(1));
  it("ends once yesterday was missed", async () => expect(await streakFor({ 2: 10, 3: 10 })).toBe(0));
});

describe("consistency and focus", () => {
  it("counts elapsed eligible days only", async () => {
    const { id, client } = await makeUser({ joinedDaysAgo: 60 });
    const { today } = await stats(client);
    await history(id, today, { 1: 10, 2: 4, 3: 20 });
    // Today has no goal yet, so six days have elapsed.
    expect(await stats(client)).toMatchObject({ week_goal_days: 2, week_eligible_days: 6, week_consistency: 33.3, week_pages: 34 });
    await save(client, today, 10);
    expect(await stats(client)).toMatchObject({ week_goal_days: 3, week_eligible_days: 7, week_consistency: 42.9, week_pages: 44 });
  });
  it("does not count days before joining", async () => {
    const { id, client } = await makeUser({ joinedDaysAgo: 2 });
    const { today } = await stats(client);
    expect(await stats(client)).toMatchObject({ week_eligible_days: 2, week_consistency: 0 });
    await history(id, today, { 0: 10, 1: 10, 2: 10 });
    expect(await stats(client)).toMatchObject({ week_eligible_days: 3, week_consistency: 100 });
  });
  it("has nothing to say on the first day", async () => {
    const { client } = await makeUser();
    expect(await stats(client)).toMatchObject({ week_eligible_days: 0, week_consistency: null, focus_pct: null, total_pages: 0 });
  });
  it("starts and ends the seven days at the right dates", async () => {
    const { id, client } = await makeUser({ joinedDaysAgo: 60 });
    const { today } = await stats(client);
    await history(id, today, { 6: 10, 7: 100 });
    expect(await stats(client)).toMatchObject({ week_pages: 10, total_pages: 110 });
  });
  it("leaves zero-page days out of focus quality", async () => {
    const { id, client } = await makeUser({ joinedDaysAgo: 60 });
    const { today } = await stats(client);
    await history(id, today, { 1: [10, false], 2: [3, true], 3: 0, 4: [20, false] });
    expect(await stats(client)).toMatchObject({ free_sessions: 2, distracted_sessions: 1, focus_pct: 66.7 });
  });
});

describe("community and founder totals", () => {
  let founder: Client;
  const community = async (c: Client) => (await c.rpc("get_community_stats").throwOnError()).data as unknown as CommunityStats;
  const overview = async (from: string, to: string) => (await founder.rpc("admin_overview", { p_from: from, p_to: to }).throwOnError()).data as unknown as AdminOverview;

  beforeAll(async () => {
    await service.from("community_goals").update({ status: "archived" }).eq("status", "active").throwOnError();
    const today = new Date().toISOString().slice(0, 10);
    const { data } = await service.from("community_goals").insert({ title: "Test goal", target_pages: 100, start_date: addDays(today, -2), end_date: addDays(today, 2), status: "active", weekly_focus: "Focus" }).select("id").single().throwOnError();
    goalId = data!.id;
  });
  afterAll(async () => { await service.from("community_goals").delete().eq("id", goalId).throwOnError(); });

  it("falls by five everywhere when 25 pages becomes 20, and to zero on delete", async () => {
    const [reader, admin] = await Promise.all([makeUser(), makeUser({ admin: true })]);
    founder = admin.client;
    const { today } = await stats(reader.client);
    const all = async () => ({ mine: (await stats(reader.client)).total_pages, shared: (await community(reader.client)).pages, contribution: (await community(reader.client)).my_pages, founder: (await overview(today, today)).pages });

    const before = await all();
    await save(reader.client, today, 25).throwOnError();
    const at25 = await all();
    expect(at25).toEqual({ mine: 25, shared: before.shared + 25, contribution: 25, founder: before.founder + 25 });
    await save(reader.client, today, 20).throwOnError();
    expect(await all()).toEqual({ mine: 20, shared: at25.shared - 5, contribution: 20, founder: at25.founder - 5 });
    await reader.client.from("reading_check_ins").delete().eq("reading_date", today).throwOnError();
    expect(await all()).toEqual(before);
  });
  it("counts only pages inside the goal dates", async () => {
    const { id, client } = await makeUser({ joinedDaysAgo: 30 });
    const { today } = await stats(client);
    await history(id, today, { 1: 10, 2: 10, 3: 500 });
    expect((await community(client)).my_pages).toBe(20);
  });
  it("returns totals without identifying anyone", async () => {
    const { client } = await makeUser();
    expect(Object.keys(await community(client)).sort()).toEqual(["days_left", "description", "end_date", "has_started", "my_pages", "pages", "readers", "start_date", "target_pages", "title", "weekly_focus"]);
  });
  it("refuses overlapping active goals", async () => {
    const admin = await makeUser({ admin: true });
    const { today } = await stats(admin.client);
    const { data } = await admin.client.from("community_goals").insert({ title: "Clash", target_pages: 5, start_date: today, end_date: today }).select("id").single().throwOnError();
    expect((await admin.client.from("community_goals").update({ status: "active" }).eq("id", data!.id)).error?.code).toBe("23P01");
    await admin.client.from("community_goals").delete().eq("id", data!.id).throwOnError();
  });
});

describe("journal", () => {
  afterEach(async () => { await setSetting("feature_vocabulary", false); });
  it("shows a check-in reflection without copying it, and keeps one word per check-in", async () => {
    await setSetting("feature_vocabulary", true);
    const { client } = await makeUser();
    const { today } = await stats(client);
    await save(client, today, 10, false, { p_reflection: "An insight", p_word: "sonder" }).throwOnError();
    await save(client, today, 10, false, { p_reflection: "A better insight", p_word: "limerence" }).throwOnError();
    const { data } = await client.from("my_learning").select("content, source").order("source");
    expect(data).toEqual([{ content: "A better insight", source: "check_in" }, { content: "limerence", source: "entry" }]);
    expect((await client.from("learning_entries").select("id", { count: "exact" }).eq("entry_type", "reflection")).count).toBe(0);
    expect(await stats(client)).toMatchObject({ reflections: 1, words: 1 });
  });
});
