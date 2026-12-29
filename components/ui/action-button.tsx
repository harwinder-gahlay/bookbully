"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Button, type Variant } from "@/components/ui/button";
import type { Result } from "@/lib/result";

/** Runs a server action on click and shows what went wrong, if anything. */
export function ActionButton({ action, children, variant = "outline", ariaLabel }: { action: () => Promise<Result>; children: ReactNode; variant?: Variant; ariaLabel?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <span className="inline-block">
      <Button variant={variant} pending={pending} aria-label={ariaLabel} onClick={() => start(async () => {
        const r = await action().catch((): Result => ({ ok: false, error: "We could not reach the server. Try again." }));
        setError(r.ok ? "" : r.error);
      })}>{children}</Button>
      {error && <span role="alert" className="mt-1 block max-w-xs text-sm text-danger">{error}</span>}
    </span>
  );
}
