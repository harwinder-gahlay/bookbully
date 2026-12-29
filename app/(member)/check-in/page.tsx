import type { Metadata } from "next";
import Link from "next/link";
import { deleteCheckIn } from "@/app/(member)/actions";
import { CheckInForm } from "@/components/member/check-in-form";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { PageHeader } from "@/components/ui/layout";
import { requireMember } from "@/lib/auth";
import { addDays, formatDate, isIsoDate, todayIn } from "@/lib/calculations/dates";
import { getSettings } from "@/lib/settings";
import { getCheckIn, getRecentCheckIns } from "@/services/reading";

export const metadata: Metadata = { title: "Daily Check-In" };

export default async function CheckInPage({ searchParams }: PageProps<"/check-in">) {
  const [profile, params, settings] = [await requireMember(), await searchParams, await getSettings()];
  const today = todayIn(profile.timezone);
  const earliest = addDays(today, -settings.edit_window_days);
  const date = isIsoDate(params.date) && params.date <= today ? params.date : today;
  const [entry, recent] = await Promise.all([getCheckIn(date), getRecentCheckIns(today, 14)]);

  const isOpen = entry !== null || date >= addDays(today, -settings.backfill_days);
  const days = settings.backfill_days;
  const closed = isOpen ? null
    : `There is no check-in for ${formatDate(date, "long")}, and that day is now closed. New check-ins can be added for today${days === 1 ? " or yesterday" : days > 1 ? ` or the ${days} days before` : ""}.`;

  return (
    <div className="space-y-10">
      <PageHeader title={entry ? "Edit your check-in" : "Daily check-in"}>
        {date === today ? "How did your reading go today?" : formatDate(date, "long")}
      </PageHeader>
      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[1.3fr_1fr]">
        <CheckInForm
          key={date}
          date={date} today={today} earliest={earliest} goal={settings.daily_page_goal} closed={closed} locked={entry !== null && date < earliest}
          existing={entry && { pages: entry.pages_read, distracted: entry.phone_distracted, book: entry.book_name ?? "", reflection: entry.reflection ?? "", word: entry.word }}
          show={{ book: settings.feature_book_name, word: settings.feature_vocabulary }}
        />
        <section aria-labelledby="recent" className="min-w-0">
          <h2 id="recent" className="text-xl">Recent check-ins</h2>
          {recent.length === 0 ? <p className="mt-3 text-muted">Your entries from the last two weeks will be listed here.</p> : (
            <ul className="mt-3 border-t border-line">
              {recent.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 border-b border-line py-1.5">
                  <div className="min-w-0">
                    <p>{r.reading_date === today ? "Today" : formatDate(r.reading_date, "short")}, {r.pages_read} {r.pages_read === 1 ? "page" : "pages"}</p>
                    {r.phone_distracted !== null && <p className="text-sm text-muted">{r.phone_distracted ? "Distracted" : "Distraction-free"}</p>}
                  </div>
                  <div className="flex shrink-0 text-[0.9375rem] font-medium">
                    <Link href={`/check-in?date=${r.reading_date}`} aria-label={`Edit ${formatDate(r.reading_date, "short")}`} className="inline-flex min-h-11 items-center px-2 underline underline-offset-4">Edit</Link>
                    <ConfirmButton className="px-2" label="Delete" ariaLabel={`Delete ${formatDate(r.reading_date, "short")}`} title="Delete this check-in?" body={`Your ${r.pages_read} pages for ${formatDate(r.reading_date, "long")} will be removed from your totals and from the community goal. Your streak may change.`} confirm="Delete check-in" action={deleteCheckIn.bind(null, r.id)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
