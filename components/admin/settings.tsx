"use client";

import { useId, useState, useTransition } from "react";
import { saveSetting } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { Result } from "@/lib/result";
import type { Flag, Settings } from "@/lib/settings";

function useSave() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<Result | null>(null);
  const save = (key: keyof Settings, value: number | boolean) =>
    start(async () => setResult(await saveSetting(key, value).catch((): Result => ({ ok: false, error: "We could not reach the server. Try again." }))));
  return { pending, result, save };
}
const Outcome = ({ result }: { result: Result | null }) =>
  <p role="status" className={cn("text-sm", result && !result.ok ? "text-danger" : "text-olive")}>{result && (result.ok ? result.message : result.error)}</p>;

export function NumberSetting({ setting, label, hint, value }: { setting: Exclude<keyof Settings, Flag>; label: string; hint: string; value: number }) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const { pending, result, save } = useSave();
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-b border-line py-5">
      <div className="max-w-xl"><label htmlFor={id} className="font-medium">{label}</label><p id={`${id}-hint`} className="text-sm text-muted">{hint}</p><Outcome result={result} /></div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); save(setting, Number(text)); }}>
        <Input id={id} aria-describedby={`${id}-hint`} type="number" min={setting === "backfill_days" ? 0 : 1} max={1000} step={1} required value={text} onChange={(e) => setText(e.target.value)} className="w-24" />
        <Button type="submit" variant="outline" pending={pending} disabled={text === String(value)} aria-label={`Save ${label}`}>Save</Button>
      </form>
    </li>
  );
}

export function FlagSetting({ setting, label, hint, on }: { setting: Flag; label: string; hint: string; on: boolean }) {
  const id = useId();
  const { pending, result, save } = useSave();
  return (
    <li className="flex items-center justify-between gap-8 border-b border-line py-5">
      <div className="max-w-xl"><p id={id} className="font-medium">{label}</p><p className="text-sm text-muted">{hint}</p><Outcome result={result} /></div>
      <button type="button" role="switch" aria-checked={on} aria-labelledby={id} disabled={pending} onClick={() => save(setting, !on)} className="inline-flex min-h-11 shrink-0 items-center gap-3 disabled:opacity-60">
        <span className="w-7 text-right text-sm text-muted">{on ? "On" : "Off"}</span>
        <span aria-hidden className={cn("flex h-7 w-12 items-center rounded-full border p-0.5 transition-colors", on ? "justify-end border-olive bg-olive" : "justify-start border-line-strong bg-white")}><span className={cn("size-5 rounded-full", on ? "bg-white" : "bg-line-strong")} /></span>
      </button>
    </li>
  );
}
