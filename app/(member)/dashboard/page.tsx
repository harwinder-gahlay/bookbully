import type { Metadata } from "next";
import Link from "next/link";
import { Trend } from "@/components/charts/trend";
import { WeeklyActivity } from "@/components/charts/weekly-activity";
import { ButtonLink } from "@/components/ui/button";
import { Progress } from "@/components/ui/feedback";
import { Figures, Panel, Tag } from "@/components/ui/layout";
import { PagesMark } from "@/components/ui/pages-mark";
import { requireMember } from "@/lib/auth";
import { formatDate, greetingFor } from "@/lib/calculations/dates";
import { focusTrend, lastDays, percent } from "@/lib/calculations/reading";
import { getSettings } from "@/lib/settings";
import { getCommunity, getMyStats, getRecentCheckIns } from "@/services/reading";

export const metadata: Metadata = { title: "Overview" };

const FOCUS_WEEKS = 8;
const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v)}%`);
const textLink = "inline-flex min-h-11 items-center text-[0.9375rem] underline underline-offset-4";

export default async function DashboardPage() {
  const profile = await requireMember();
  const [stats, community, settings] = await Promise.all([getMyStats(), getCommunity(), getSettings()]);
  const recent = await getRecentCheckIns(stats.today, FOCUS_WEEKS * 7);

  const goal = stats.daily_goal;
  const entry = recent.find((d) => d.reading_date === stats.today);
  const pages = entry?.pages_read ?? 0;
  const sessions = stats.free_sessions + stats.distracted_sessions;
  const trend = focusTrend(recent, stats.today, FOCUS_WEEKS);
  const firstName = profile.full_name.split(/\s+/)[0];

  return (
    <div className="space-y-10">
      <header>
        <p className="text-muted">{formatDate(stats.today, "long")}</p>
        <h1 className="mt-1 break-words text-4xl sm:text-5xl">{greetingFor(profile.timezone)}, {firstName}</h1>
        <p className="mt-2 text-lg text-muted">Make time for your mind today.</p>
      </header>

      <section aria-labelledby="ritual" className="rounded-md border border-line bg-white p-5 sm:p-8">
        <div className="grid items-end gap-x-14 gap-y-8 md:grid-cols-[1fr_1.15fr]">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="ritual" className="text-2xl">Today&apos;s Reading Ritual</h2>
              <Tag tone={entry ? "good" : "neutral"}>{entry ? "Checked in" : "Not checked in"}</Tag>
            </div>
            <p className="mt-5 flex items-baseline gap-2.5">
              <span className="figure text-6xl">{pages}</span>
              <span className="text-lg text-muted">of {goal} pages</span>
            </p>
            <p className="mt-2 text-muted">
              {pages >= goal ? "Goal met. The rest of the book is yours." : entry ? `${goal - pages} more to reach today's goal.` : `Your daily target is ${goal} pages.`}
            </p>
          </div>
          <div>
            <PagesMark pages={pages} goal={goal} className="h-24" />
            <ButtonLink href="/check-in" className="mt-6 w-full sm:w-auto">{entry ? "Edit Today's Check-In" : "Complete Today's Check-In"}</ButtonLink>
          </div>
        </div>
      </section>

      <Figures
        items={[
          { label: "Total pages read", value: stats.total_pages.toLocaleString("en-US") },
          { label: "Current streak", value: `${stats.streak} ${stats.streak === 1 ? "day" : "days"}`, note: stats.streak > 0 && pages < goal ? "Read today to keep it" : undefined },
          { label: "Weekly consistency", value: pct(stats.week_consistency), note: stats.week_eligible_days ? `${stats.week_goal_days} of ${stats.week_eligible_days} days at goal` : "Starts with your first goal day" },
          { label: "Distraction-free", value: pct(stats.focus_pct), note: sessions ? "of all reading sessions" : "No sessions yet" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Weekly reading activity" note="The last seven days">
          <WeeklyActivity days={lastDays(recent, stats.today, 7)} goal={goal} />
        </Panel>
        <div className="grid content-start gap-6">
          <Panel title="Weekly pages">
            <p className="flex items-baseline gap-2"><span className="figure text-4xl">{stats.week_pages}</span><span className="text-muted">of {stats.weekly_goal} pages</span></p>
            <Progress className="mt-4" value={percent(stats.week_pages, stats.weekly_goal) ?? 0} label="Weekly page goal" />
            <p className="mt-3 text-sm text-muted">Total for the last seven days, counted separately from days at goal.</p>
          </Panel>
          {community?.weekly_focus && (
            <section aria-labelledby="weekly-focus" className="border-l-2 border-olive py-1 pl-5">
              <h2 id="weekly-focus" className="text-xl">Weekly focus</h2>
              <p className="mt-2 whitespace-pre-line font-serif text-xl italic leading-snug">{community.weekly_focus}</p>
            </section>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Focus quality" note="Reading sessions without your phone getting in the way">
          {sessions === 0 ? (
            <p className="py-10 text-center text-muted">Your first reading session will appear here.</p>
          ) : (
            <>
              <dl className="mb-5 grid grid-cols-3 gap-4">
                <div><dt className="text-sm text-muted">Distraction-free</dt><dd className="figure text-3xl">{stats.free_sessions}</dd></div>
                <div><dt className="text-sm text-muted">Distracted</dt><dd className="figure text-3xl">{stats.distracted_sessions}</dd></div>
                <div><dt className="text-sm text-muted">Focus quality</dt><dd className="figure text-3xl">{pct(stats.focus_pct)}</dd></div>
              </dl>
              <Trend title="Focus quality by week" kind="line" percent unit="Focus quality" axis="Week ending" points={trend.map((w) => ({ key: w.end, label: formatDate(w.end, "short"), value: w.pct, detail: `${w.sessions} ${w.sessions === 1 ? "session" : "sessions"}` }))} />
            </>
          )}
        </Panel>

        <Panel title="Community contribution" action={<Link href="/community" className={textLink}>Community dashboard</Link>}>
          {community ? (
            <>
              <p className="text-muted">{community.title}</p>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="figure text-4xl">{community.pages.toLocaleString("en-US")}</span><span className="text-muted">of {community.target_pages.toLocaleString("en-US")} pages together</span></p>
              <Progress className="mt-4" value={percent(community.pages, community.target_pages) ?? 0} label="Community goal" />
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5">
                <div><dt className="text-sm text-muted">Your contribution</dt><dd className="figure text-3xl">{community.my_pages.toLocaleString("en-US")}</dd></div>
                <div><dt className="text-sm text-muted">Goal completed</dt><dd className="figure text-3xl">{percent(community.pages, community.target_pages)}%</dd></div>
              </dl>
            </>
          ) : (
            <p className="py-10 text-center text-muted">No community goal is running. Your pages still count toward your own progress.</p>
          )}
        </Panel>
      </div>

      {settings.feature_learning && (
        <Panel title="Intellectual growth" action={<Link href="/learning" className={textLink}>Things Learned</Link>}>
          <dl className="grid grid-cols-2 gap-4">
            <div><dt className="text-sm text-muted">Insights and reflections</dt><dd className="figure text-3xl">{stats.reflections}</dd></div>
            {settings.feature_vocabulary && <div><dt className="text-sm text-muted">New words</dt><dd className="figure text-3xl">{stats.words}</dd></div>}
          </dl>
        </Panel>
      )}
    </div>
  );
}
