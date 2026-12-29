"use client";

import { useState } from "react";
import { saveGoal, setGoalStatus } from "@/app/admin/actions";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Progress, ResultNotice } from "@/components/ui/feedback";
import { Tag } from "@/components/ui/layout";
import { useServerForm } from "@/hooks/use-server-form";
import { addDays, formatDate } from "@/lib/calculations/dates";
import { percent } from "@/lib/calculations/reading";
import { goalSchema, type GoalInput } from "@/lib/validation";
import type { GoalRow } from "@/types/domain";

export function GoalForm({ goal, today, onDone }: { goal?: GoalRow; today: string; onDone?: () => void }) {
  const f = useServerForm<GoalInput>(
    goalSchema,
    {
      title: goal?.title ?? "", description: goal?.description ?? "", target_pages: goal ? String(goal.target_pages) : "",
      start_date: goal?.start_date ?? today, end_date: goal?.end_date ?? addDays(today, 6), weekly_focus: goal?.weekly_focus ?? "",
    },
    async (v, reset) => {
      const result = await saveGoal(v, goal?.id);
      if (result.ok) { if (onDone) onDone(); else reset(); }
      return result;
    },
  );
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-4">
      <Field label="Title" error={f.errors.title?.message}>{(p) => <Input {...p} {...f.register("title")} />}</Field>
      <Field label="Target pages" hint="For everyone combined." error={f.errors.target_pages?.message}>{(p) => <Input inputMode="numeric" {...p} {...f.register("target_pages")} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start date" error={f.errors.start_date?.message}>{(p) => <Input type="date" {...p} {...f.register("start_date")} />}</Field>
        <Field label="End date" error={f.errors.end_date?.message}>{(p) => <Input type="date" {...p} {...f.register("end_date")} />}</Field>
      </div>
      <Field label="Weekly focus" optional hint="A short message shown on every member's dashboard." error={f.errors.weekly_focus?.message}>{(p) => <Textarea rows={3} {...p} {...f.register("weekly_focus")} />}</Field>
      <Field label="Description" optional error={f.errors.description?.message}>{(p) => <Textarea rows={3} {...p} {...f.register("description")} />}</Field>
      <ResultNotice result={f.result} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" pending={f.pending}>{goal ? "Save goal" : "Create draft"}</Button>
        {onDone && <Button variant="outline" onClick={onDone}>Cancel</Button>}
      </div>
    </form>
  );
}

export function GoalItem({ goal, today }: { goal: GoalRow; today: string }) {
  const [editing, setEditing] = useState(false);
  const state = goal.status !== "active" ? { draft: "Draft", archived: "Archived" }[goal.status]
    : today < goal.start_date ? "Scheduled" : today > goal.end_date ? "Finished" : "Running";
  const done = percent(goal.pages, goal.target_pages) ?? 0;
  if (editing) return <li className="border-b border-line py-7"><h2 className="mb-5 text-2xl">Edit goal</h2><GoalForm goal={goal} today={today} onDone={() => setEditing(false)} /></li>;
  return (
    <li className="border-b border-line py-7">
      <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl">{goal.title}</h2><Tag tone={state === "Running" ? "good" : "neutral"}>{state}</Tag></div>
      <p className="mt-1 text-sm text-muted">{formatDate(goal.start_date)} to {formatDate(goal.end_date)}</p>
      {goal.weekly_focus && <p className="mt-3 max-w-xl font-serif text-lg italic">{goal.weekly_focus}</p>}
      <Progress className="mt-5" label={`Progress of ${goal.title}`} value={done} />
      <p className="mt-2 text-[0.9375rem]">{goal.pages.toLocaleString("en-US")} of {goal.target_pages.toLocaleString("en-US")} pages, {done}%. {goal.readers.toLocaleString("en-US")} {goal.readers === 1 ? "reader" : "readers"}.</p>
      <div className="mt-4 flex flex-wrap items-start gap-3">
        {goal.status !== "active" && <ActionButton variant="primary" ariaLabel={`Activate ${goal.title}`} action={() => setGoalStatus(goal.id, "active")}>Activate</ActionButton>}
        <Button variant="outline" aria-label={`Edit ${goal.title}`} onClick={() => setEditing(true)}>Edit</Button>
        {goal.status !== "archived" && <ConfirmButton label="Archive" ariaLabel={`Archive ${goal.title}`} title="Archive this goal?" body="Members will no longer see it. Their reading is not affected, and you can activate the goal again later." confirm="Archive goal" confirmVariant="primary" action={() => setGoalStatus(goal.id, "archived")} />}
      </div>
    </li>
  );
}
