"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteLearning, saveLearning } from "@/app/(member)/actions";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ResultNotice } from "@/components/ui/feedback";
import { useServerForm } from "@/hooks/use-server-form";
import { formatDate } from "@/lib/calculations/dates";
import { learningSchema, type LearningInput } from "@/lib/validation";

type Entry = { id: string; source: string; entry_type: string; content: string; entry_date: string; related_book_id: string | null; book_name: string | null };
type Shared = { today: string; words: boolean; books: { id: string; title: string }[] };

export function EntryForm({ entry, today, words, books, onDone }: Shared & { entry?: Entry; onDone?: () => void }) {
  const f = useServerForm<LearningInput>(
    learningSchema,
    { entry_type: entry?.entry_type === "vocabulary" ? "vocabulary" : "reflection", content: entry?.content ?? "", entry_date: entry?.entry_date ?? today, related_book_id: entry?.related_book_id ?? "" },
    async (v, reset) => {
      const result = await saveLearning(v, entry?.id);
      if (result.ok) { if (onDone) onDone(); else reset(); }
      return result;
    },
  );
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-4">
      {words && !entry && <Field label="Type">{(p) => <Select {...p} {...f.register("entry_type")}><option value="reflection">Insight or reflection</option><option value="vocabulary">New word</option></Select>}</Field>}
      <Field label="What you learned" error={f.errors.content?.message}>{(p) => <Textarea {...p} {...f.register("content")} />}</Field>
      <Field label="Date" error={f.errors.entry_date?.message}>{(p) => <Input type="date" max={today} {...p} {...f.register("entry_date")} />}</Field>
      {books.length > 0 && <Field label="Related book" optional>{(p) => <Select {...p} {...f.register("related_book_id")}><option value="">None</option>{books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}</Select>}</Field>}
      <ResultNotice result={f.result} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" pending={f.pending}>{entry ? "Save changes" : "Add entry"}</Button>
        {onDone && <Button variant="outline" onClick={onDone}>Cancel</Button>}
      </div>
    </form>
  );
}

export function EntryRow({ entry, ...shared }: Shared & { entry: Entry }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <li className="border-b border-line py-6"><EntryForm entry={entry} {...shared} onDone={() => setEditing(false)} /></li>;
  const meta = [formatDate(entry.entry_date), entry.entry_type === "vocabulary" ? "New word" : null, entry.book_name].filter(Boolean).join(", ");
  return (
    <li className="border-b border-line py-5">
      <p className="whitespace-pre-line break-words text-lg leading-relaxed">{entry.content}</p>
      <p className="mt-1 text-sm text-muted">{meta}</p>
      {entry.source === "check_in" ? (
        <Link href={`/check-in?date=${entry.entry_date}`} className="inline-flex min-h-11 items-center text-[0.9375rem] underline underline-offset-4">Edit in check-in</Link>
      ) : (
        <div className="-ml-3 flex">
          <Button variant="quiet" onClick={() => setEditing(true)}>Edit</Button>
          <ConfirmButton label="Delete" title="Delete this entry?" body="It will be removed from your journal for good." confirm="Delete entry" action={() => deleteLearning(entry.id)} />
        </div>
      )}
    </li>
  );
}
