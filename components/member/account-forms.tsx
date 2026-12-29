"use client";

import { useRef } from "react";
import { deleteAccount, saveProfile } from "@/app/(member)/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { ResultNotice } from "@/components/ui/feedback";
import { useServerForm } from "@/hooks/use-server-form";
import { authMessage } from "@/lib/auth-errors";
import type { Result } from "@/lib/result";
import { openPage } from "@/lib/open-page";
import { createClient } from "@/lib/supabase/client";
import { changePasswordSchema, emailSchema, profileSchema } from "@/lib/validation";
import { z } from "zod";

/** Proves the person at the keyboard knows the password before a sensitive change. */
async function checkPassword(email: string, password: string): Promise<Result> {
  const { error } = await createClient().auth.signInWithPassword({ email, password });
  if (!error) return { ok: true };
  return { ok: false, error: error.code === "invalid_credentials" ? "That is not your current password." : authMessage(error) };
}

export function ProfileForm({ name, timezone, options }: { name: string; timezone: string; options: string[] }) {
  const f = useServerForm(profileSchema, { full_name: name, timezone }, saveProfile);
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-5">
      <Field label="Full name" error={f.errors.full_name?.message}>{(p) => <Input autoComplete="name" {...p} {...f.register("full_name")} />}</Field>
      <Field label="Time zone" hint="Changing this moves when your reading day begins. Past check-ins keep their dates." error={f.errors.timezone?.message}>
        {(p) => <Select {...p} {...f.register("timezone")}>{options.map((o) => <option key={o} value={o}>{o.replaceAll("_", " ")}</option>)}</Select>}
      </Field>
      <ResultNotice result={f.result} />
      <Button type="submit" pending={f.pending}>Save details</Button>
    </form>
  );
}

export function EmailForm({ email }: { email: string }) {
  const f = useServerForm(emailSchema, { email: "" }, async (raw, reset): Promise<Result> => {
    const { error } = await createClient().auth.updateUser(emailSchema.parse(raw), { emailRedirectTo: `${window.location.origin}/auth/confirm?next=/account` });
    if (error) return { ok: false, error: authMessage(error) };
    reset();
    return { ok: true, message: "Almost done. Open the links we sent to both your current and your new address to finish the change." };
  });
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-5">
      <p className="break-words">Currently <strong className="font-medium">{email}</strong></p>
      <Field label="New email address" error={f.errors.email?.message}>{(p) => <Input type="email" autoComplete="email" {...p} {...f.register("email")} />}</Field>
      <ResultNotice result={f.result} />
      <Button type="submit" variant="outline" pending={f.pending}>Change email</Button>
    </form>
  );
}

export function PasswordForm({ email }: { email: string }) {
  const f = useServerForm(changePasswordSchema, { current: "", password: "", confirm: "" }, async ({ current, password }, reset): Promise<Result> => {
    const checked = await checkPassword(email, current);
    if (!checked.ok) return checked;
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false, error: authMessage(error) };
    await supabase.auth.signOut({ scope: "others" });
    reset();
    return { ok: true, message: "Password changed. Other devices have been signed out." };
  });
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-5">
      <Field label="Current password" error={f.errors.current?.message}>{(p) => <Input type="password" autoComplete="current-password" {...p} {...f.register("current")} />}</Field>
      <Field label="New password" hint="At least 10 characters." error={f.errors.password?.message}>{(p) => <Input type="password" autoComplete="new-password" {...p} {...f.register("password")} />}</Field>
      <Field label="Repeat new password" error={f.errors.confirm?.message}>{(p) => <Input type="password" autoComplete="new-password" {...p} {...f.register("confirm")} />}</Field>
      <ResultNotice result={f.result} />
      <Button type="submit" variant="outline" pending={f.pending}>Change password</Button>
    </form>
  );
}

const deleteSchema = z.object({
  password: z.string().min(1, "Enter your password."),
  confirmation: z.string().refine((v) => v === "DELETE", "Type DELETE in capitals."),
});

export function DeleteAccount({ email }: { email: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const f = useServerForm(deleteSchema, { password: "", confirmation: "" }, async ({ password, confirmation }): Promise<Result> => {
    const checked = await checkPassword(email, password);
    if (!checked.ok) return checked;
    const result = await deleteAccount(confirmation);
    if (result.ok) openPage("/");
    return result;
  });
  return (
    <div>
      <p className="text-muted">This permanently removes your profile, check-ins, streak and notes. It cannot be undone.</p>
      <Button variant="danger" className="mt-5" onClick={() => { f.reset(); f.setResult(null); dialog.current?.showModal(); }}>Delete my account</Button>
      <dialog ref={dialog} aria-labelledby="delete-title" className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-md border border-line bg-white p-6 text-ink shadow-lift backdrop:bg-ink/40 sm:p-8">
        <h2 id="delete-title" className="text-2xl">Delete your account?</h2>
        <p className="mt-3 text-muted">Everything you have recorded will be gone, and your pages will leave the community total.</p>
        <form onSubmit={f.onSubmit} noValidate method="post" className="mt-6 space-y-5">
          <Field label="Your password" error={f.errors.password?.message}>{(p) => <Input type="password" autoComplete="current-password" {...p} {...f.register("password")} />}</Field>
          <Field label="Type DELETE to confirm" error={f.errors.confirmation?.message}>{(p) => <Input autoComplete="off" {...p} {...f.register("confirmation")} />}</Field>
          <ResultNotice result={f.result} />
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="outline" onClick={() => dialog.current?.close()}>Keep my account</Button>
            <Button type="submit" variant="danger" pending={f.pending}>Delete forever</Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
