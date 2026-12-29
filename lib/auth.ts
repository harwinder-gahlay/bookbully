import "server-only";

import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  timezone: string;
  onboarded_at: string | null;
};

/** The verified user and their profile, or null. Cached for the length of one request. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, timezone, onboarded_at")
    .eq("id", data.claims.sub)
    .maybeSingle();
  if (error) throw new Error("Could not load your profile", { cause: error });
  // The profile is missing when the account was deleted but a token is still in date.
  return profile && { ...profile, email: String(data.claims.email ?? "") };
});

export async function requireUser(): Promise<Profile> {
  return (await getProfile()) ?? redirect("/login");
}

export async function requireMember(): Promise<Profile> {
  const profile = await requireUser();
  if (!profile.onboarded_at) redirect("/onboarding");
  return profile;
}

/** Members get the same "not found" page as any unknown address. */
export async function requireAdmin(): Promise<Profile> {
  const profile = await requireUser();
  if (profile.role !== "admin") notFound();
  return profile;
}
