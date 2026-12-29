import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/forms";
import { getProfile } from "@/lib/auth";
import { safePath } from "@/lib/safe-path";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to your BookBully account.", alternates: { canonical: "/login" } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safePath(params.next, "/dashboard");
  if (await getProfile()) redirect(next);
  return <LoginForm next={next} linkFailed={params.error === "link"} />;
}
