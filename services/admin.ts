import "server-only";

import { createClient } from "@/lib/supabase/server";
import type {
  AdminOverview, DailyRow, Funnel, GoalRow, MemberDetail, MemberRow, ReadingExportRow, ResponseRow, RetentionRow, WeekRow,
} from "@/types/domain";

/** Every function here is checked for the admin role again inside the database. */
async function client() {
  return createClient();
}
function unwrap<T>({ data, error }: { data: unknown; error: { code?: string; message: string } | null }): T {
  if (error) throw new Error("Could not load founder data", { cause: error });
  return data as T;
}
const span = (from: string, to: string) => ({ p_from: from, p_to: to });

export const getOverview = async (from: string, to: string) => unwrap<AdminOverview>(await (await client()).rpc("admin_overview", span(from, to)));
export const getDaily = async (from: string, to: string) => unwrap<DailyRow[]>(await (await client()).rpc("admin_daily_series", span(from, to)));
export const getWeekly = async (from: string, to: string) => unwrap<WeekRow[]>(await (await client()).rpc("admin_weekly_engagement", span(from, to)));
export const getFunnel = async (from: string, to: string) => unwrap<Funnel>(await (await client()).rpc("admin_funnel", span(from, to)));
export const getRetention = async (from: string, to: string) => unwrap<RetentionRow[]>(await (await client()).rpc("admin_retention", span(from, to)));
export const getGoals = async () => unwrap<GoalRow[]>(await (await client()).rpc("admin_goals"));
export const getMember = async (id: string) => unwrap<MemberDetail | null>(await (await client()).rpc("admin_member_detail", { p_member: id }));

export const getMembers = async (o: { search?: string; status?: string; sort?: string; limit: number; offset: number }) =>
  unwrap<{ total: number; rows: MemberRow[] }>(
    await (await client()).rpc("admin_members", { p_search: o.search, p_status: o.status, p_sort: o.sort, p_limit: o.limit, p_offset: o.offset }),
  );
export const getResponses = async (o: { status?: string; limit: number; offset: number }) =>
  unwrap<{ total: number; rows: ResponseRow[] }>(
    await (await client()).rpc("admin_responses", { p_status: o.status, p_limit: o.limit, p_offset: o.offset }),
  );
export const getReadingRows = async (from: string, to: string, limit: number, offset: number) =>
  unwrap<ReadingExportRow[]>(await (await client()).rpc("admin_export_reading", { ...span(from, to), p_limit: limit, p_offset: offset }));

export async function getChallenges() {
  const { data, error } = await (await client()).from("weekly_challenges")
    .select("id, title, description, start_date, end_date, status").order("start_date", { ascending: false });
  if (error) throw new Error("Could not load challenges", { cause: error });
  return data;
}
