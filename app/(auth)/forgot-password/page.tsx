import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Reset your password", alternates: { canonical: "/forgot-password" }, robots: { index: false } };

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return <ForgotPasswordForm linkFailed={(await searchParams).error === "link"} />;
}
