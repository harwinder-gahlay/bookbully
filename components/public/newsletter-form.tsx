"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { ResultNotice } from "@/components/ui/feedback";
import { useServerForm } from "@/hooks/use-server-form";
import { track } from "@/lib/analytics/events";
import type { Result } from "@/lib/result";
import { newsletterSchema } from "@/lib/validation";

async function send(values: unknown): Promise<Result> {
  const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!json?.ok) return { ok: false, error: json?.error ?? "We could not subscribe you just now. Please try again in a moment." };
  track("newsletter_signup_completed");
  return { ok: true, message: "You are on the list. Check your inbox in case we need you to confirm." };
}

export function NewsletterForm() {
  const f = useServerForm(newsletterSchema, { email: "", consent: false, website: "" }, send);
  if (f.result?.ok) return <ResultNotice result={f.result} />;
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <Field label="Email address" error={f.errors.email?.message} className="flex-1">
          {(p) => <Input type="email" autoComplete="email" {...p} {...f.register("email")} />}
        </Field>
        <Button type="submit" pending={f.pending} className="sm:mt-[1.8rem]">Subscribe</Button>
      </div>
      <div hidden><label>Website <input tabIndex={-1} autoComplete="off" {...f.register("website")} /></label></div>
      <Checkbox
        error={f.errors.consent?.message}
        label={<>I would like to receive BookBully emails. I can unsubscribe at any time. See the <Link href="/privacy" className="text-ink underline underline-offset-4">privacy policy</Link>.</>}
        {...f.register("consent")}
      />
      <ResultNotice result={f.result} />
    </form>
  );
}
