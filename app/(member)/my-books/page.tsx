import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookForm, BookRow } from "@/components/member/books";
import { PageHeader, Panel } from "@/components/ui/layout";
import { requireMember } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getBooks } from "@/services/library";

export const metadata: Metadata = { title: "My Books" };

export default async function BooksPage() {
  await requireMember();
  if (!(await getSettings()).feature_books) notFound();
  const books = await getBooks();
  const groups = [
    { title: "Currently reading", rows: books.filter((b) => b.status === "reading"), empty: "Nothing on the go. Add the book beside your bed." },
    { title: "Completed", rows: books.filter((b) => b.status === "completed"), empty: "Finished books will gather here." },
  ];
  return (
    <div className="space-y-10">
      <PageHeader title="My books">A simple record of what you are reading. Only you can see it.</PageHeader>
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-10">
          {groups.map((g) => (
            <section key={g.title}>
              <h2 className="text-2xl">{g.title}</h2>
              {g.rows.length ? <ul className="mt-3 border-t border-line">{g.rows.map((b) => <BookRow key={b.id} book={b} />)}</ul> : <p className="mt-3 text-muted">{g.empty}</p>}
            </section>
          ))}
        </div>
        <Panel title="Add a book" className="self-start max-lg:order-first"><BookForm /></Panel>
      </div>
    </div>
  );
}
