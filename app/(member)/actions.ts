"use server";

import { revalidatePath } from "next/cache";
import { requireMember, requireUser } from "@/lib/auth";
import { todayIn } from "@/lib/calculations/dates";
import { fail, invalid, type Result } from "@/lib/result";
import { getSettings, type Flag } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import {
  bookSchema, checkInSchema, idSchema, learningSchema, profileSchema, responseSchema,
  type BookInput, type CheckInInput, type LearningInput,
} from "@/lib/validation";
import { getMyStats } from "@/services/reading";

/** A check-in changes personal, community and founder figures, so all three are refreshed. */
function refreshReading() {
  for (const path of ["/dashboard", "/check-in", "/community", "/learning"]) revalidatePath(path);
  revalidatePath("/admin", "layout");
}

async function member(flag?: Flag) {
  const profile = await requireMember();
  const settings = await getSettings();
  if (flag && !settings[flag]) throw new Error("This feature is turned off");
  return { profile, settings, supabase: await createClient() };
}

export async function saveCheckIn(input: CheckInInput): Promise<Result> {
  const { settings, supabase } = await member();
  const parsed = checkInSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const v = parsed.data;
  const { error } = await supabase.rpc("save_check_in", {
    p_date: v.date,
    p_pages: v.pages,
    p_distracted: v.distracted === "yes",
    p_book: v.book,
    p_reflection: v.reflection,
    p_word: settings.feature_vocabulary ? v.word : undefined,
  });
  if (error) return fail(error, "check-in");
  refreshReading();

  const { streak, today } = await getMyStats();
  if (v.pages === 0) return { ok: true, message: "Logged. Tomorrow is a fresh page." };
  if (v.pages < settings.daily_page_goal) {
    return { ok: true, message: `${v.pages} ${v.pages === 1 ? "page" : "pages"} logged. ${v.date === today ? `${settings.daily_page_goal - v.pages} more today reaches your goal.` : "Every page counts toward your total."}` };
  }
  return { ok: true, message: `${v.pages} pages logged and the daily goal met. ${streak > 1 ? `That is ${streak} days in a row.` : "A good place to start."}` };
}

export async function deleteCheckIn(id: string): Promise<Result> {
  const { supabase } = await member();
  if (!idSchema.safeParse(id).success) return invalid;
  const { error } = await supabase.from("reading_check_ins").delete().eq("id", id);
  if (error) return fail(error, "delete check-in");
  refreshReading();
  return { ok: true, message: "Check-in deleted." };
}

export async function saveProfile(input: { full_name: string; timezone: string }): Promise<Result> {
  const { profile, supabase } = await member();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return invalid;
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", profile.id);
  if (error) return fail(error, "profile");
  revalidatePath("/", "layout");
  return { ok: true, message: "Your details are saved." };
}

/** The password is checked in the browser flow just before this runs. */
export async function deleteAccount(confirmation: string): Promise<Result> {
  await requireUser();
  if (confirmation !== "DELETE") return { ok: false, error: "Type DELETE to confirm." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return fail(error, "delete account");
  await supabase.auth.signOut({ scope: "local" });
  return { ok: true };
}

export async function submitResponse(challengeId: string, response: string): Promise<Result> {
  const { supabase } = await member("feature_challenges");
  const parsed = responseSchema.safeParse({ response });
  if (!parsed.success || !idSchema.safeParse(challengeId).success) return invalid;
  const { error } = await supabase.rpc("submit_challenge_response", { p_challenge: challengeId, p_response: parsed.data.response });
  if (error) return error.code === "23505" ? { ok: false, error: "You have already responded to this challenge." } : fail(error, "challenge");
  revalidatePath("/community");
  return { ok: true, message: "Sent for review. It appears here, without your name, once approved." };
}

export async function withdrawResponse(id: string): Promise<Result> {
  const { supabase } = await member("feature_challenges");
  if (!idSchema.safeParse(id).success) return invalid;
  const { error } = await supabase.from("challenge_responses").delete().eq("id", id);
  if (error) return fail(error, "withdraw response");
  revalidatePath("/community");
  return { ok: true, message: "Your response was withdrawn." };
}

export async function saveBook(input: BookInput, id?: string): Promise<Result> {
  const { profile, supabase } = await member("feature_books");
  const parsed = bookSchema.safeParse(input);
  if (!parsed.success || (id && !idSchema.safeParse(id).success)) return invalid;
  const { title, author, status } = parsed.data;
  const today = todayIn(profile.timezone);
  const base = { title, author: author || null, status };
  if (!id) {
    const { error } = await supabase.from("books").insert({ ...base, started_at: today, completed_at: status === "completed" ? today : null });
    if (error) return fail(error, "book");
  } else {
    const { data: old } = await supabase.from("books").select("completed_at").eq("id", id).maybeSingle();
    if (!old) return invalid;
    const { error } = await supabase.from("books")
      .update({ ...base, completed_at: status === "completed" ? (old.completed_at ?? today) : null }).eq("id", id);
    if (error) return fail(error, "book");
  }
  revalidatePath("/my-books");
  return { ok: true, message: id ? "Book updated." : "Book added." };
}

export async function deleteBook(id: string): Promise<Result> {
  const { supabase } = await member("feature_books");
  if (!idSchema.safeParse(id).success) return invalid;
  const { error } = await supabase.from("books").delete().eq("id", id);
  if (error) return fail(error, "delete book");
  revalidatePath("/my-books");
  return { ok: true, message: "Book removed." };
}

export async function saveLearning(input: LearningInput, id?: string): Promise<Result> {
  const { supabase } = await member("feature_learning");
  const parsed = learningSchema.safeParse(input);
  if (!parsed.success || (id && !idSchema.safeParse(id).success)) return invalid;
  const { entry_type, ...rest } = parsed.data;
  const values = { ...rest, related_book_id: rest.related_book_id || null };
  const { error } = id
    ? await supabase.from("learning_entries").update(values).eq("id", id)
    : await supabase.from("learning_entries").insert({ ...values, entry_type });
  if (error) return fail(error, "learning entry");
  revalidatePath("/learning");
  revalidatePath("/dashboard");
  return { ok: true, message: id ? "Entry updated." : "Entry added." };
}

export async function deleteLearning(id: string): Promise<Result> {
  const { supabase } = await member("feature_learning");
  if (!idSchema.safeParse(id).success) return invalid;
  const { error } = await supabase.from("learning_entries").delete().eq("id", id);
  if (error) return fail(error, "delete entry");
  revalidatePath("/learning");
  revalidatePath("/dashboard");
  return { ok: true, message: "Entry deleted." };
}
