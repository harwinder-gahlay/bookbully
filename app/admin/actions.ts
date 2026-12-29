"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { fail, invalid, type Result } from "@/lib/result";
import type { Settings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import { challengeSchema, goalSchema, idSchema, type ChallengeInput, type GoalInput } from "@/lib/validation";

async function admin() {
  await requireAdmin();
  return createClient();
}
function refreshGoals() {
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/community");
}

export async function saveGoal(input: GoalInput, id?: string): Promise<Result> {
  const supabase = await admin();
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success || (id && !idSchema.safeParse(id).success)) return invalid;
  const values = { ...parsed.data, description: parsed.data.description || null, weekly_focus: parsed.data.weekly_focus || null };
  const { error } = id
    ? await supabase.from("community_goals").update(values).eq("id", id)
    : await supabase.from("community_goals").insert(values);
  if (error) return fail(error, "goal");
  refreshGoals();
  return { ok: true, message: id ? "Goal saved." : "Draft created. Activate it when you are ready." };
}

export async function setGoalStatus(id: string, status: "active" | "archived"): Promise<Result> {
  const supabase = await admin();
  if (!idSchema.safeParse(id).success || !["active", "archived"].includes(status)) return invalid;
  const { error } = await supabase.from("community_goals").update({ status }).eq("id", id);
  if (error) return fail(error, "goal status");
  refreshGoals();
  return { ok: true, message: status === "active" ? "Goal activated. Members can see it from its start date." : "Goal archived." };
}

export async function saveChallenge(input: ChallengeInput, id?: string): Promise<Result> {
  const supabase = await admin();
  const parsed = challengeSchema.safeParse(input);
  if (!parsed.success || (id && !idSchema.safeParse(id).success)) return invalid;
  const { error } = id
    ? await supabase.from("weekly_challenges").update(parsed.data).eq("id", id)
    : await supabase.from("weekly_challenges").insert(parsed.data);
  if (error) return fail(error, "challenge");
  refreshGoals();
  return { ok: true, message: id ? "Challenge saved." : "Draft created. Publish it when you are ready." };
}

export async function setChallengeStatus(id: string, status: "draft" | "published"): Promise<Result> {
  const supabase = await admin();
  if (!idSchema.safeParse(id).success || !["draft", "published"].includes(status)) return invalid;
  const { error } = await supabase.from("weekly_challenges").update({ status }).eq("id", id);
  if (error) return fail(error, "challenge status");
  refreshGoals();
  return { ok: true, message: status === "published" ? "Challenge published." : "Challenge unpublished." };
}

export async function moderate(id: string, status: "approved" | "rejected"): Promise<Result> {
  const supabase = await admin();
  if (!idSchema.safeParse(id).success) return invalid;
  const { error } = await supabase.rpc("moderate_response", { p_id: id, p_status: status });
  if (error) return fail(error, "moderation");
  refreshGoals();
  return { ok: true, message: status === "approved" ? "Response approved." : "Response rejected." };
}

export async function saveSetting(key: keyof Settings, value: number | boolean): Promise<Result> {
  const supabase = await admin();
  const { data, error } = await supabase.from("app_settings").update({ setting_value: value }).eq("setting_key", key).select("setting_key");
  if (error?.code === "22023") return { ok: false, error: "Enter a whole number between 1 and 1,000." };
  if (error) return fail(error, "setting");
  if (!data.length) return invalid;
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}
