import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { addDays } from "@/lib/calculations/dates";
import type { Database } from "@/types/database";
import type { MyStats } from "@/types/domain";

const env = Object.fromEntries(
  execFileSync("npx", ["supabase", "status", "-o", "env"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], shell: process.platform === "win32" })
    .split("\n").map((l) => l.match(/^(\w+)="?(.*?)"?$/)).filter((m) => m !== null).map((m) => [m[1], m[2]]),
);
if (!/127\.0\.0\.1|localhost/.test(env.API_URL ?? "")) throw new Error("Start the local Supabase first: npm run db:start");

export type Client = SupabaseClient<Database>;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const url: string = env.API_URL;
export const mailUrl: string = env.MAILPIT_URL;
export const service: Client = createClient<Database>(url, env.SECRET_KEY, options);
export const anon = (): Client => createClient<Database>(url, env.PUBLISHABLE_KEY, options);

const created: string[] = [];
export const PASSWORD = "a long test password";

export async function makeUser(o: { timezone?: string; admin?: boolean; joinedDaysAgo?: number; name?: string } = {}) {
  const email = `${randomUUID()}@test.bookbully.test`;
  const { data, error } = await service.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: o.name ?? "Test Reader", timezone: o.timezone ?? "UTC", role: "admin" } });
  if (error) throw error;
  const id = data.user.id;
  created.push(id);
  const joined = new Date(Date.now() - (o.joinedDaysAgo ?? 0) * 86_400_000).toISOString();
  await service.from("profiles").update({ created_at: joined, onboarded_at: joined, ...(o.admin && { role: "admin" }) }).eq("id", id).throwOnError();
  const client = anon();
  await client.auth.signInWithPassword({ email, password: PASSWORD }).then((r) => { if (r.error) throw r.error; });
  return { id, email, client };
}
export const cleanUp = async () => { await Promise.all(created.splice(0).map((id) => service.auth.admin.deleteUser(id))); };

export async function stats(client: Client) {
  const { data } = await client.rpc("get_my_stats").throwOnError();
  return data as unknown as MyStats;
}
/** Writes history directly, past the date window that applies to members. Keys are days ago. */
export async function history(userId: string, today: string, days: Record<number, number | [pages: number, distracted: boolean]>) {
  const rows = Object.entries(days).map(([ago, v]) => {
    const [pages, distracted] = Array.isArray(v) ? v : [v, false];
    return { user_id: userId, reading_date: addDays(today, -Number(ago)), pages_read: pages, phone_distracted: pages ? distracted : null };
  });
  await service.from("reading_check_ins").insert(rows).throwOnError();
}
export const save = (client: Client, date: string, pages: number, distracted = false, extra: { p_reflection?: string; p_word?: string; p_book?: string } = {}) =>
  client.rpc("save_check_in", { p_date: date, p_pages: pages, p_distracted: distracted, ...extra });
export const setSetting = (key: string, value: string | number | boolean) => service.from("app_settings").update({ setting_value: value }).eq("setting_key", key).throwOnError();
