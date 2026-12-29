"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "@/lib/env";
import type { Database } from "@/types/database";

/** Browser client. Used for sign-in flows so that Supabase rate limits each visitor by their own address. */
export function createClient() {
  return createBrowserClient<Database>(supabaseUrl, supabaseKey);
}
