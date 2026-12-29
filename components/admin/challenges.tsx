"use client";

import { useState } from "react";
import { saveChallenge, setChallengeStatus } from "@/app/admin/actions";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ResultNotice } from "@/components/ui/feedback";
import { Tag } from "@/components/ui/layout";
import { useServerForm } from "@/hooks/use-server-form";
import { addDays, formatDate } from "@/lib/calculations/dates";
import { challengeSchema, type ChallengeInput } from "@/lib/validation";

type Challenge = { id: string; title: string; description: string; start_date: string; end_date: string; status: string };

export function ChallengeForm({ challenge, today, onDone }: { challenge?: Challenge; today: string; onDone?: () => void }) {
  const f = useServerForm<ChallengeInput>(
    challengeSchema,
    { title: challenge?.title ?? "", description: challenge?.description ?? "", start_date: challenge?.start_date ?? today, end_date: challenge?.end_date ?? addDays(today, 6) },
    async (v, reset) => {
      const result = await saveChallenge(v, challenge?.id);
      if (result.ok) { if (onDone) onDone(); else reset(); }
      return result;
    },
  );
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-4">
      <Field label="Title" error={f.errors.title?.message}>{(p) => <Input {...p} {...f.register("title")} />}</Field>
      <Field label="Description" error={f.errors.description?.message}>{(p) => <Textarea {...p} {...f.register("description")} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start date" error={f.errors.start_date?.message}>{(p) => <Input type="date" {...p} {...f.register("start_date")} />}</Field>
        <Field label="End date" error={f.errors.end_date?.message}>{(p) => <Input type="date" {...p} {...f.register("end_date")} />}</Field>
      </div>
      <ResultNotice result={f.result} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" pending={f.pending}>{challenge ? "Save challenge" : "Create draft"}</Button>
        {onDone && <Button variant="outline" onClick={onDone}>Cancel</Button>}
      </div>
    </form>
  );
}

export function ChallengeItem({ challenge: c, today }: { challenge: Challenge; today: string }) {
  const [editing, setEditing] = useState(false);
  const published = c.status === "published";
  const state = !published ? "Draft" : today < c.start_date ? "Scheduled" : today > c.end_date ? "Finished" : "Open";
  if (editing) return <li className="border-b border-line py-7"><h2 className="mb-5 text-2xl">Edit challenge</h2><ChallengeForm challenge={c} today={today} onDone={() => setEditing(false)} /></li>;
  return (
    <li className="border-b border-line py-7">
      <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl">{c.title}</h2><Tag tone={state === "Open" ? "good" : "neutral"}>{state}</Tag></div>
      <p className="mt-1 text-sm text-muted">{formatDate(c.start_date)} to {formatDate(c.end_date)}</p>
      <p className="mt-3 max-w-xl whitespace-pre-line">{c.description}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <ActionButton variant={published ? "outline" : "primary"} ariaLabel={`${published ? "Unpublish" : "Publish"} ${c.title}`} action={() => setChallengeStatus(c.id, published ? "draft" : "published")}>{published ? "Unpublish" : "Publish"}</ActionButton>
        <Button variant="outline" aria-label={`Edit ${c.title}`} onClick={() => setEditing(true)}>Edit</Button>
      </div>
    </li>
  );
}
