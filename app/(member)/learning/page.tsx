import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntryForm, EntryRow } from "@/components/member/learning";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { PageHeader, Panel } from "@/components/ui/layout";
import { Pager } from "@/components/ui/pager";
import { requireMember } from "@/lib/auth";
import { todayIn } from "@/lib/calculations/dates";
import { getSettings } from "@/lib/settings";
import { getBooks, getJournal, JOURNAL_PAGE } from "@/services/library";

export const metadata: Metadata = { title: "Things Learned" };

export default async function LearningPage({ searchParams }: PageProps<"/learning">) {
  const [profile, params, settings] = [await requireMember(), await searchParams, await getSettings()];
  if (!settings.feature_learning) notFound();
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const type = typeof params.type === "string" ? params.type : "";
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const [journal, books] = await Promise.all([getJournal({ q, type, page }), settings.feature_books ? getBooks() : []]);
  const bookOptions = books.map((b) => ({ id: b.id, title: b.title }));
  const today = todayIn(profile.timezone);

  return (
    <div className="space-y-10">
      <PageHeader title="Things learned">Reflections from your check-ins and anything you add here. Only you can see this page.</PageHeader>
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0">
          <form role="search" className="flex flex-wrap items-end gap-3">
            <Input name="q" type="search" defaultValue={q} aria-label="Search your entries" placeholder="Search your entries" className="min-w-40 flex-1" />
            {settings.feature_vocabulary && (
              <Select name="type" defaultValue={type} aria-label="Type of entry" className="w-auto">
                <option value="">All entries</option><option value="reflection">Reflections</option><option value="vocabulary">New words</option>
              </Select>
            )}
            <Button type="submit" variant="outline">Search</Button>
          </form>
          {journal.rows.length ? (
            <ul className="mt-6 border-t border-line">
              {journal.rows.map((e) => <EntryRow key={`${e.source}-${e.id}`} books={bookOptions} words={settings.feature_vocabulary} today={today} entry={{ id: e.id!, source: e.source!, entry_type: e.entry_type!, content: e.content!, entry_date: e.entry_date!, related_book_id: e.related_book_id, book_name: e.book_name }} />)}
            </ul>
          ) : <p className="mt-10 text-muted">{q || type ? "Nothing matches that search." : "Your first insight will appear here. Add one, or write it in your next check-in."}</p>}
          <Pager page={page} total={journal.total} size={JOURNAL_PAGE} path="/learning" query={{ q, type }} />
        </div>
        <Panel title="Add an entry" className="self-start max-lg:order-first"><EntryForm today={today} books={bookOptions} words={settings.feature_vocabulary} /></Panel>
      </div>
    </div>
  );
}
