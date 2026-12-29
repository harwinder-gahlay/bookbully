"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { fail, invalid, type Result } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validation";

export async function finishOnboarding(timezone: string): Promise<Result> {
  const profile = await requireUser();
  const parsed = profileSchema.shape.timezone.safeParse(timezone);
  if (!parsed.success) return invalid;
  const supabase = await createClient();
  const { error } = await supabase.from("profiles")
    .update({ timezone: parsed.data, onboarded_at: new Date().toISOString() }).eq("id", profile.id);
  if (error) return fail(error, "onboarding");
  redirect("/dashboard");
}
