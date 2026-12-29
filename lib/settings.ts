import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Settings = {
  daily_page_goal: number;
  weekly_page_goal: number;
  active_reader_days: number;
  backfill_days: number;
  edit_window_days: number;
  feature_book_name: boolean;
  feature_books: boolean;
  feature_learning: boolean;
  feature_vocabulary: boolean;
  feature_challenges: boolean;
};
export type Flag = Extract<keyof Settings, `feature_${string}`>;

export const getSettings = cache(async (): Promise<Settings> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_settings").select("setting_key, setting_value");
  if (error) throw new Error("Could not load settings", { cause: error });
  return Object.fromEntries(data.map((row) => [row.setting_key, row.setting_value])) as Settings;
});
