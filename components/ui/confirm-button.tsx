"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { Button, type Variant } from "@/components/ui/button";
import { ResultNotice } from "@/components/ui/feedback";
import type { Result } from "@/lib/result";

type Props = {
  label: ReactNode; ariaLabel?: string; title: string; body: string; confirm: string;
  variant?: Variant; confirmVariant?: Variant; className?: string; action: () => Promise<Result>;
};

/** Asks before doing something that is hard to undo. */
export function ConfirmButton({ label, ariaLabel, title, body, confirm, variant = "quiet", confirmVariant = "danger", className, action }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<Result | null>(null);
  const run = () =>
    start(async () => {
      const outcome = await action().catch((): Result => ({ ok: false, error: "We could not reach the server. Check your connection and try again." }));
      if (outcome.ok) dialog.current?.close();
      else setResult(outcome);
    });
  return (
    <>
      <Button variant={variant} className={className} aria-label={ariaLabel} onClick={() => { setResult(null); dialog.current?.showModal(); }}>{label}</Button>
      <dialog ref={dialog} aria-label={title} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-md border border-line bg-white p-6 text-left text-ink shadow-lift backdrop:bg-ink/40 sm:p-8">
        <h2 className="text-2xl">{title}</h2>
        <p className="mt-3 text-muted">{body}</p>
        <ResultNotice result={result} className="mt-4" />
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button variant={confirmVariant} pending={pending} onClick={run}>{confirm}</Button>
        </div>
      </dialog>
    </>
  );
}
