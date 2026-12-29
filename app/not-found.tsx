import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main" className="wrap flex min-h-dvh flex-col items-start justify-center gap-6 py-16">
      <Logo />
      <h1 className="text-4xl sm:text-5xl">This page is missing.</h1>
      <p className="max-w-md text-muted">The address may have changed, or it may not be part of your account.</p>
      <ButtonLink href="/">Back to the start</ButtonLink>
    </main>
  );
}
