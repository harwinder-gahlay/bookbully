import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/forms";
import { getProfile } from "@/lib/auth";
import { openGraph } from "@/lib/site";

export const metadata: Metadata = {
  title: "Join for free",
  description: "Create a free BookBully account and start with 10 pages today.",
  alternates: { canonical: "/register" },
  openGraph: openGraph("Join the Reading Rebellion", "/register", "Create a free BookBully account and start with 10 pages today."),
};

export default async function RegisterPage() {
  if (await getProfile()) redirect("/dashboard");
  return <RegisterForm />;
}
