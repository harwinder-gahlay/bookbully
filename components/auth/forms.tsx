"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { Notice, ResultNotice } from "@/components/ui/feedback";
import { useServerForm } from "@/hooks/use-server-form";
import { track } from "@/lib/analytics/events";
import { authMessage } from "@/lib/auth-errors";
import type { Result } from "@/lib/result";
import { openPage } from "@/lib/open-page";
import { createClient } from "@/lib/supabase/client";
import { emailSchema, loginSchema, newPasswordSchema, registerSchema } from "@/lib/validation";

const link = "text-ink underline underline-offset-4 hover:decoration-2";
const confirmUrl = (next: string) => `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}`;

export function LoginForm({ next, linkFailed }: { next: string; linkFailed: boolean }) {
  const [unconfirmed, setUnconfirmed] = useState("");
  const f = useServerForm(loginSchema, { email: "", password: "" }, async (raw): Promise<Result> => {
    const values = loginSchema.parse(raw);
    const { error } = await createClient().auth.signInWithPassword(values);
    if (error) {
      setUnconfirmed(error.code === "email_not_confirmed" ? values.email : "");
      return { ok: false, error: authMessage(error) };
    }
    track("login_completed");
    // A full page load makes sure the server sees the new session everywhere.
    openPage(next);
    return { ok: true, message: "Signed in. Opening your dashboard." };
  });
  const resend = async () => {
    const { error } = await createClient().auth.resend({ type: "signup", email: unconfirmed, options: { emailRedirectTo: confirmUrl("/onboarding") } });
    setUnconfirmed("");
    f.setResult(error ? { ok: false, error: authMessage(error) } : { ok: true, message: "We have sent a new confirmation link." });
  };
  return (
    <>
      <h1 className="text-4xl">Welcome back</h1>
      <p className="mt-2 text-muted">Pick up where you left off.</p>
      {linkFailed && <Notice tone="error" className="mt-6">That link has expired or was already used. If your email is confirmed, sign in below. Otherwise, sign in to request a new link.</Notice>}
      <form onSubmit={f.onSubmit} noValidate method="post" className="mt-8 space-y-5">
        <Field label="Email address" error={f.errors.email?.message}>{(p) => <Input type="email" autoComplete="email" {...p} {...f.register("email")} />}</Field>
        <Field label="Password" error={f.errors.password?.message}>{(p) => <Input type="password" autoComplete="current-password" {...p} {...f.register("password")} />}</Field>
        <ResultNotice result={f.result} />
        {unconfirmed && <Button variant="outline" onClick={resend}>Send a new confirmation link</Button>}
        <Button type="submit" pending={f.pending} className="w-full">Sign in</Button>
      </form>
      <div className="mt-6 flex flex-wrap justify-between gap-3 text-[0.9375rem] text-muted">
        <Link href="/forgot-password" className={link}>Forgot your password?</Link>
        <span>New here? <Link href="/register" className={link}>Join for free</Link></span>
      </div>
    </>
  );
}

export function RegisterForm() {
  const started = useRef(false);
  const [sentTo, setSentTo] = useState("");
  const f = useServerForm(registerSchema, { full_name: "", email: "", password: "", agree: false }, async (raw): Promise<Result> => {
    const { email, password, full_name } = registerSchema.parse(raw);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const { error } = await createClient().auth.signUp({
      email, password, options: { data: { full_name, timezone }, emailRedirectTo: confirmUrl("/onboarding") },
    });
    if (error) return { ok: false, error: authMessage(error) };
    track("registration_completed");
    setSentTo(email);
    return { ok: true };
  });
  if (sentTo) {
    return (
      <div role="status">
        <h1 className="text-4xl">Check your inbox</h1>
        <p className="mt-4 text-lg text-muted">We sent a link to <strong className="break-words font-medium text-ink">{sentTo}</strong>. Open it to confirm your email and start your first ten pages.</p>
        <p className="mt-6 text-muted">Nothing there? Look in your spam folder. If you already have an account, <Link href="/login" className={link}>sign in</Link> instead.</p>
      </div>
    );
  }
  return (
    <>
      <h1 className="text-4xl">Join the Reading Rebellion</h1>
      <p className="mt-2 text-muted">Free to join. Just 10 pages a day.</p>
      <form
        onSubmit={f.onSubmit}
        onChange={() => { if (!started.current) { started.current = true; track("registration_started"); } }}
        noValidate
        method="post"
        className="mt-8 space-y-5"
      >
        <Field label="Your name" hint="Only you and the BookBully founder can see this." error={f.errors.full_name?.message}>{(p) => <Input autoComplete="name" {...p} {...f.register("full_name")} />}</Field>
        <Field label="Email address" error={f.errors.email?.message}>{(p) => <Input type="email" autoComplete="email" {...p} {...f.register("email")} />}</Field>
        <Field label="Password" hint="At least 10 characters." error={f.errors.password?.message}>{(p) => <Input type="password" autoComplete="new-password" {...p} {...f.register("password")} />}</Field>
        <Checkbox error={f.errors.agree?.message} label={<>I am 18 or over and I agree to the <Link href="/terms" className={link}>terms</Link> and <Link href="/privacy" className={link}>privacy policy</Link>.</>} {...f.register("agree")} />
        <ResultNotice result={f.result} />
        <Button type="submit" pending={f.pending} className="w-full">Create my account</Button>
      </form>
      <p className="mt-6 text-[0.9375rem] text-muted">Already a member? <Link href="/login" className={link}>Sign in</Link></p>
    </>
  );
}

export function ForgotPasswordForm({ linkFailed }: { linkFailed: boolean }) {
  const f = useServerForm(emailSchema, { email: "" }, async (raw): Promise<Result> => {
    const { email } = emailSchema.parse(raw);
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: confirmUrl("/reset-password") });
    if (error) return { ok: false, error: authMessage(error) };
    return { ok: true, message: "If that address has an account, a reset link is on its way. It expires in one hour." };
  });
  return (
    <>
      <h1 className="text-4xl">Reset your password</h1>
      <p className="mt-2 text-muted">Enter your email and we will send you a link.</p>
      {linkFailed && <Notice tone="error" className="mt-6">That link has expired or was already used. Request a new one below.</Notice>}
      <form onSubmit={f.onSubmit} noValidate method="post" className="mt-8 space-y-5">
        <Field label="Email address" error={f.errors.email?.message}>{(p) => <Input type="email" autoComplete="email" {...p} {...f.register("email")} />}</Field>
        <ResultNotice result={f.result} />
        <Button type="submit" pending={f.pending} className="w-full">Send reset link</Button>
      </form>
      <p className="mt-6 text-[0.9375rem]"><Link href="/login" className={link}>Back to sign in</Link></p>
    </>
  );
}

export function ResetPasswordForm() {
  const f = useServerForm(newPasswordSchema, { password: "", confirm: "" }, async ({ password }): Promise<Result> => {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false, error: authMessage(error) };
    // Anyone signed in elsewhere with the old password is signed out.
    await supabase.auth.signOut({ scope: "others" });
    openPage("/dashboard");
    return { ok: true, message: "Password changed. Opening your dashboard." };
  });
  return (
    <>
      <h1 className="text-4xl">Choose a new password</h1>
      <form onSubmit={f.onSubmit} noValidate method="post" className="mt-8 space-y-5">
        <Field label="New password" hint="At least 10 characters." error={f.errors.password?.message}>{(p) => <Input type="password" autoComplete="new-password" {...p} {...f.register("password")} />}</Field>
        <Field label="Repeat new password" error={f.errors.confirm?.message}>{(p) => <Input type="password" autoComplete="new-password" {...p} {...f.register("confirm")} />}</Field>
        <ResultNotice result={f.result} />
        <Button type="submit" pending={f.pending} className="w-full">Save new password</Button>
      </form>
    </>
  );
}
