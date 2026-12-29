import type { Metadata } from "next";
import Link from "next/link";
import { RangeFilter } from "@/components/admin/range-filter";
import { Trend } from "@/components/charts/trend";
import { Progress } from "@/components/ui/feedback";
import { Figures, PageHeader, Panel } from "@/components/ui/layout";
import { toPoints } from "@/lib/analytics/admin-points";
import { getTraffic } from "@/lib/analytics/ga4-report";
import { requireAdmin } from "@/lib/auth";
import { formatDate, todayIn } from "@/lib/calculations/dates";
import { percent } from "@/lib/calculations/reading";
import { parseRange } from "@/lib/range";
import { getDaily, getOverview } from "@/services/admin";
import { getNewsletterReport } from "@/services/newsletter";

export const metadata: Metadata = { title: "Overview" };

const n = (v: number) => v.toLocaleString("en-US");
const pct = (v: number | null) => (v === null ? "–" : `${v}%`);

export default async function AdminOverviewPage({ searchParams }: PageProps<"/admin">) {
  const profile = await requireAdmin();
  const range = parseRange(await searchParams, todayIn(profile.timezone));
  const [o, daily, traffic, newsletter] = await Promise.all([
    getOverview(range.from, range.to), getDaily(range.from, range.to), getTraffic(range.from, range.to), getNewsletterReport(),
  ]);
  const external = [
    {
      name: "Website visitors",
      value: traffic.status === "ok" ? n(traffic.visitors) : null,
      note: traffic.status === "ok" ? "Google Analytics, consenting visitors only" : traffic.status === "error" ? "Google Analytics did not respond. Check the credentials." : "Not connected. Add the GA4 reporting credentials.",
    },
    {
      name: "Registration conversion rate",
      value: traffic.status === "ok" ? pct(percent(o.new_members, traffic.visitors)) : null,
      note: traffic.status === "ok" ? "New members divided by website visitors" : "Available once website visitors are connected.",
    },
    {
      name: "Newsletter subscribers",
      value: newsletter.status === "ok" ? n(newsletter.subscribers) : null,
      note: newsletter.status === "ok" ? "Active in Beehiiv now" : newsletter.status === "error" ? "Beehiiv did not return a subscriber count for this plan or key." : "Not connected. Add the Beehiiv API key.",
    },
  ];

  return (
    <div className="space-y-9">
      <PageHeader title="Overview">How the Reading Rebellion is doing.</PageHeader>
      <RangeFilter range={range} path="/admin" />
      <Figures
        items={[
          { label: "Registered members", value: n(o.total_members), note: `${n(o.new_members)} new in this period` },
          { label: "Active readers", value: n(o.active_readers), note: `Read in the last ${o.active_reader_days} days` },
          { label: "Pages read", value: n(o.pages), note: `${n(o.check_ins)} check-ins` },
          { label: "Distraction-free", value: pct(percent(o.free_sessions, o.sessions)), note: `${n(o.sessions)} reading sessions` },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Pages read" note="Everyone, combined"><Trend title="Pages read" kind="bar" unit="pages" points={toPoints(daily, (s) => s.pages)} /></Panel>
        <Panel title="New members"><Trend title="New members" kind="bar" unit="new members" points={toPoints(daily, (s) => s.registrations)} /></Panel>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Community participation" action={<Link href="/admin/goals" className="inline-flex min-h-11 items-center text-[0.9375rem] underline underline-offset-4">Manage goals</Link>}>
          {o.goal ? (
            <>
              <p className="text-muted">{o.goal.title}, until {formatDate(o.goal.end_date, "short")}</p>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="figure text-4xl">{n(o.goal.pages)}</span><span className="text-muted">of {n(o.goal.target_pages)} pages</span></p>
              <Progress className="mt-4" label="Community goal" value={percent(o.goal.pages, o.goal.target_pages) ?? 0} />
              <p className="mt-4">{n(o.goal.readers)} of {n(o.total_members)} members taking part, {pct(percent(o.goal.readers, o.total_members))}.</p>
            </>
          ) : <p className="text-muted">No community goal is running today. Create or activate one so that members have something to read toward.</p>}
        </Panel>
        <Panel title="Website and newsletter" note="From outside services, not from member activity">
          <dl className="divide-y divide-line">
            {external.map((x) => (
              <div key={x.name} className="flex items-baseline justify-between gap-6 py-3 first:pt-0 last:pb-0">
                <div><dt className="font-medium">{x.name}</dt><dd className="text-sm text-muted">{x.note}</dd></div>
                <dd className={x.value ? "figure text-2xl" : "shrink-0 text-sm text-muted"}>{x.value ?? "Unavailable"}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  );
}
