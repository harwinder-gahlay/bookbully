import "server-only";

import { cache } from "react";
import { addDays } from "@/lib/calculations/dates";
import { createClient } from "@/lib/supabase/server";
import type { ActiveChallenge, CommunityStats, MyStats } from "@/types/domain";

export const getMyStats = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_stats");
  if (error) throw new Error("Could not load your reading", { cause: error });
  return data as unknown as MyStats;
});

export const getCommunity = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_community_stats");
  if (error) throw new Error("Could not load the community", { cause: error });
  return data as unknown as CommunityStats | null;
});

export async function getActiveChallenge() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_active_challenge");
  if (error) throw new Error("Could not load the challenge", { cause: error });
  return data as unknown as ActiveChallenge | null;
}

/** The member's own check-ins for the last `days` days, newest first. Row level security limits them to their own. */
export async function getRecentCheckIns(today: string, days: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reading_check_ins")
    .select("id, reading_date, pages_read, phone_distracted, book_name")
    .gt("reading_date", addDays(today, -days))
    .order("reading_date", { ascending: false });
  if (error) throw new Error("Could not load your check-ins", { cause: error });
  return data;
}

export async function getCheckIn(date: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reading_check_ins")
    .select("id, reading_date, pages_read, phone_distracted, book_name, reflection, learning_entries(content, entry_type)")
    .eq("reading_date", date)
    .maybeSingle();
  if (error) throw new Error("Could not load that check-in", { cause: error });
  if (!data) return null;
  const { learning_entries, ...entry } = data;
  return { ...entry, word: learning_entries.find((e) => e.entry_type === "vocabulary")?.content ?? "" };
}
