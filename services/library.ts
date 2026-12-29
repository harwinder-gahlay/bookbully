import "server-only";

import { createClient } from "@/lib/supabase/server";

export async function getBooks() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("books").select("id, title, author, status, started_at, completed_at")
    .order("status", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw new Error("Could not load your books", { cause: error });
  return data;
}

export const JOURNAL_PAGE = 20;

export async function getJournal(filter: { q?: string; type?: string; page: number }) {
  const supabase = await createClient();
  let query = supabase.from("my_learning").select("*", { count: "exact" });
  if (filter.type === "reflection" || filter.type === "vocabulary") query = query.eq("entry_type", filter.type);
  if (filter.q) query = query.ilike("content", `%${filter.q.replace(/[\\%_]/g, "\\$&")}%`);
  const start = (filter.page - 1) * JOURNAL_PAGE;
  const { data, count, error } = await query.order("entry_date", { ascending: false }).order("id").range(start, start + JOURNAL_PAGE - 1);
  // PGRST103: the requested page is past the end of the list.
  if (error && error.code !== "PGRST103") throw new Error("Could not load your journal", { cause: error });
  return { rows: data ?? [], total: count ?? 0 };
}
