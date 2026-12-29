import "server-only";

import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { supabaseUrl } from "@/lib/env";
import type { Database } from "@/types/database";

const memory = new Map<string, { hits: number; resets: number }>();

function inMemory(bucket: string, limit: number, seconds: number) {
  const now = Date.now();
  if (memory.size > 5000) memory.clear();
  const entry = memory.get(bucket);
  if (!entry || entry.resets < now) {
    memory.set(bucket, { hits: 1, resets: now + seconds * 1000 });
    return true;
  }
  entry.hits += 1;
  return entry.hits <= limit;
}

/** True while the caller is under the limit. Addresses are hashed and never stored as they are. */
export async function underLimit(action: string, who: string, limit: number, seconds: number): Promise<boolean> {
  const bucket = `${action}:${createHash("sha256").update(who).digest("hex").slice(0, 32)}`;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (secret && supabaseUrl) {
    const admin = createClient<Database>(supabaseUrl, secret, { auth: { persistSession: false } });
    const { data, error } = await admin.rpc("consume_rate_limit", { p_bucket: bucket, p_limit: limit, p_window_seconds: seconds });
    if (!error) return data;
    console.error("[rate-limit]", error.code);
  }
  return inMemory(bucket, limit, seconds);
}
