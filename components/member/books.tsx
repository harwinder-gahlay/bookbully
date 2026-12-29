"use client";

import { useState } from "react";
import { deleteBook, saveBook } from "@/app/(member)/actions";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field, Input, Select } from "@/components/ui/field";
import { ResultNotice } from "@/components/ui/feedback";
import { useServerForm } from "@/hooks/use-server-form";
import { formatDate } from "@/lib/calculations/dates";
import { bookSchema, type BookInput } from "@/lib/validation";

type Book = { id: string; title: string; author: string | null; status: string; started_at: string; completed_at: string | null };
const statusOf = (s: string) => (s === "completed" ? "completed" : "reading");

export function BookForm({ book, onDone }: { book?: Book; onDone?: () => void }) {
  const f = useServerForm<BookInput>(bookSchema, { title: book?.title ?? "", author: book?.author ?? "", status: statusOf(book?.status ?? "") }, async (v, reset) => {
    const result = await saveBook(v, book?.id);
    if (result.ok) { if (onDone) onDone(); else reset(); }
    return result;
  });
  return (
    <form onSubmit={f.onSubmit} noValidate method="post" className="space-y-4">
      <Field label="Book name" error={f.errors.title?.message}>{(p) => <Input {...p} {...f.register("title")} />}</Field>
      <Field label="Author" optional error={f.errors.author?.message}>{(p) => <Input {...p} {...f.register("author")} />}</Field>
      <Field label="Status">{(p) => <Select {...p} {...f.register("status")}><option value="reading">Currently reading</option><option value="completed">Completed</option></Select>}</Field>
      <ResultNotice result={f.result} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" pending={f.pending}>{book ? "Save changes" : "Add book"}</Button>
        {onDone && <Button variant="outline" onClick={onDone}>Cancel</Button>}
      </div>
    </form>
  );
}

export function BookRow({ book }: { book: Book }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <li className="border-b border-line py-6"><BookForm book={book} onDone={() => setEditing(false)} /></li>;
  const { title, author } = book;
  return (
    <li className="border-b border-line py-4">
      <p className="break-words font-serif text-xl">{title}</p>
      <p className="text-sm text-muted">{author && `${author}. `}{book.completed_at ? `Finished ${formatDate(book.completed_at)}` : `Started ${formatDate(book.started_at)}`}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-1">
        {book.status === "reading" && <ActionButton variant="quiet" ariaLabel={`Mark ${title} as completed`} action={() => saveBook({ title, author: author ?? "", status: "completed" }, book.id)}>Mark completed</ActionButton>}
        <Button variant="quiet" aria-label={`Edit ${title}`} onClick={() => setEditing(true)}>Edit</Button>
        <ConfirmButton label="Remove" ariaLabel={`Remove ${title}`} title="Remove this book?" body={`"${title}" will be removed from your list. Your check-ins are not affected.`} confirm="Remove book" action={() => deleteBook(book.id)} />
      </div>
    </li>
  );
}
