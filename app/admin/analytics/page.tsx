import type { Metadata } from "next";
import { RangeFilter } from "@/components/admin/range-filter";
import { Trend, type Point } from "@/components/charts/trend";
import { PageHeader, Panel } from "@/components/ui/layout";
import { focusShare, goalShare, toPoints } from "@/lib/analytics/admin-points";
import { getTraffic } from "@/lib/analytics/ga4-report";
import { requireAdmin } from "@/lib/auth";
import { formatDate, todayIn } from "@/lib/calculations/dates";
import { percent } from "@/lib/calculations/reading";
import { parseRange } from "@/lib/range";
import { getSettings } from "@/lib/settings";
import { getDaily, getFunnel, getRetention, getWeekly } from "@/services/admin";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  const profile = await requireAdmin();
  const { from, to, ...rest } = parseRange(await searchParams, todayIn(profile.timezone));
  const [daily, weekly, funnel, retention, traffic, settings] = await Promise.all([
    getDaily(from, to), getWeekly(from, to), getFunnel(from, to), getRetention(from, to), getTraffic(from, to), getSettings(),
  ]);
  const steps = [
    ["Registered", funnel.registered], ["Confirmed their email", funnel.verified], ["Finished the welcome", funnel.onboarded],
    ["Logged a first reading", funnel.first_reading], ["Read on three or more days", funnel.three_days],
  ] as const;
  const weeks = (value: (w: (typeof weekly)[number]) => number, detail?: (w: (typeof weekly)[number]) => string): Point[] =>
    weekly.map((w) => ({ key: w.week, label: `Week of ${formatDate(w.week, "short")}`, value: value(w), detail: detail?.(w) }));
  const grouped = daily.length > 45;

  return (
    <div className="space-y-9">
      <PageHeader title="Analytics">Every figure here comes from member records in the database unless it says otherwise.</PageHeader>
      <RangeFilter range={{ from, to, ...rest }} path="/admin/analytics" />
      {grouped && <p className="text-sm text-muted">Longer periods are grouped into seven-day blocks, except daily active readers.</p>}
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Member registrations"><Trend title="Member registrations" kind="bar" unit="new members" points={toPoints(daily, (s) => s.registrations)} /></Panel>
        <Panel title="Daily active readers" note="Members who logged at least one page that day">
          <Trend title="Daily active readers" kind="line" unit="readers" points={toPoints(daily, (s) => s.readers, { group: false })} />
        </Panel>
        <Panel title="Collective pages read"><Trend title="Collective pages read" kind="bar" unit="pages" points={toPoints(daily, (s) => s.pages)} /></Panel>
        <Panel title="Daily goal completion" note={`Share of check-ins with ${settings.daily_page_goal} pages or more`}>
          <Trend title="Daily goal completion" kind="line" percent unit="Goal completion" points={toPoints(daily, goalShare, { detail: (s) => `${s.goal_met} of ${s.check_ins} check-ins` })} />
        </Panel>
        <Panel title="Distraction-free reading" note="Share of reading sessions without phone distraction">
          <Trend title="Distraction-free reading" kind="line" percent unit="Distraction-free" points={toPoints(daily, focusShare, { detail: (s) => `${s.free_sessions} of ${s.sessions} sessions` })} />
        </Panel>
        <Panel title="Weekly community engagement" note="Members who read at least once that week, Monday to Sunday">
          <Trend title="Weekly community engagement" kind="bar" axis="Week" unit="readers" points={weeks((w) => w.readers, (w) => `${w.check_ins} check-ins${settings.feature_challenges ? `, ${w.responses} challenge responses` : ""}`)} />
        </Panel>
        <Panel title="Member acquisition funnel" note="Members who registered in this period, and how far they have come">
          {funnel.registered === 0 ? <p className="py-10 text-center text-muted">Nobody registered in this period.</p> : (
            <ol className="space-y-4">
              {steps.map(([label, count]) => (
                <li key={label}>
                  <p className="flex justify-between gap-4 text-[0.9375rem]"><span>{label}</span><span><strong className="font-medium">{count.toLocaleString("en-US")}</strong> <span className="text-muted">{percent(count, funnel.registered)}%</span></span></p>
                  <div aria-hidden className="mt-1.5 h-3 bg-beige"><div className="h-full rounded-r-[4px] bg-chart-1" style={{ width: `${percent(count, funnel.registered)}%` }} /></div>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
            {traffic.status === "ok"
              ? <>Before this funnel, Google Analytics counted {traffic.visitors.toLocaleString("en-US")} consenting visitors. Top sources: {traffic.channels.slice(0, 3).map((c) => `${c.name} (${c.visitors.toLocaleString("en-US")})`).join(", ") || "none yet"}.</>
              : "Visitor numbers and sources join this view once Google Analytics reporting is connected."}
          </p>
        </Panel>
        <Panel title="Member retention" note="Of members who registered in this period and whose given week has fully passed, the share who read at least once during it">
          <Trend title="Member retention" kind="line" percent axis="Week after joining" unit="Retention" points={retention.map((r) => ({ key: String(r.week), label: `Week ${r.week}`, value: percent(r.retained, r.members), detail: `${r.retained} of ${r.members} members` }))} />
        </Panel>
      </div>
    </div>
  );
}
