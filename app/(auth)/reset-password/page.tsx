import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/auth/forms";
import { getProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPasswordPage() {
  // The emailed link signs the reader in first. Without that there is nothing to reset.
  if (!(await getProfile())) redirect("/forgot-password?error=link");
  return <ResetPasswordForm />;
}
