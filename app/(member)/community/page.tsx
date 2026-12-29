import type { Metadata } from "next";
import { TrackOnView } from "@/components/analytics/analytics";
import { ChallengeSection } from "@/components/member/challenge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Progress } from "@/components/ui/feedback";
import { Figures, PageHeader } from "@/components/ui/layout";
import { requireMember } from "@/lib/auth";
import { formatDate } from "@/lib/calculations/dates";
import { percent } from "@/lib/calculations/reading";
import { getSettings } from "@/lib/settings";
import { getActiveChallenge, getCommunity } from "@/services/reading";

export const metadata: Metadata = { title: "Community" };

export default async function CommunityPage() {
  await requireMember();
  const settings = await getSettings();
  const [goal, challenge] = await Promise.all([getCommunity(), settings.feature_challenges ? getActiveChallenge() : null]);
  const done = goal ? (percent(goal.pages, goal.target_pages) ?? 0) : 0;

  return (
    <div className="space-y-10">
      <TrackOnView event="community_viewed" />
      <PageHeader title="The Reading Rebellion">7 days. 70 pages. One commitment to yourself, together.</PageHeader>

      {!goal ? (
        <EmptyState title="The next goal is on its way" action={<ButtonLink href="/check-in" variant="outline">Log today&apos;s pages</ButtonLink>}>
          There is no community goal running right now. Keep reading. Your own progress carries on as usual.
        </EmptyState>
      ) : (
        <>
          <section aria-labelledby="goal" className="on-dark rounded-md bg-olive p-6 text-white sm:p-10">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 id="goal" className="text-2xl sm:text-3xl">{goal.title}</h2>
              <p className="text-olive-tint">{formatDate(goal.start_date, "short")} to {formatDate(goal.end_date, "short")}</p>
            </div>
            {goal.description && <p className="mt-3 max-w-2xl whitespace-pre-line text-olive-tint">{goal.description}</p>}
            <p className="mt-10 flex flex-wrap items-baseline gap-x-4">
              <span className="figure text-7xl sm:text-8xl">{goal.pages.toLocaleString("en-US")}</span>
              <span className="text-lg text-olive-tint">of {goal.target_pages.toLocaleString("en-US")} pages, together</span>
            </p>
            <Progress value={done} label="Community goal progress" className="mt-7 h-5 bg-olive-dark [&>div]:bg-ivory" />
            <p className="mt-3">{done >= 100 ? "Goal reached. Every further page is a bonus." : `${done}% complete`}</p>
          </section>

          <Figures
            items={[
              { label: "Participating readers", value: goal.readers.toLocaleString("en-US") },
              { label: "Your contribution", value: goal.my_pages.toLocaleString("en-US"), note: goal.my_pages === 1 ? "page" : "pages" },
              { label: "Community target", value: goal.target_pages.toLocaleString("en-US"), note: "pages" },
              goal.has_started
                ? { label: "Time remaining", value: `${goal.days_left} ${goal.days_left === 1 ? "day" : "days"}`, note: goal.days_left === 1 ? "Ends today" : "including today" }
                : { label: "Starts", value: formatDate(goal.start_date, "short") },
            ]}
          />

          {goal.weekly_focus && (
            <section aria-labelledby="focus" className="border-l-2 border-olive py-1 pl-6">
              <h2 id="focus" className="text-xl">Weekly focus</h2>
              <p className="mt-2 max-w-2xl whitespace-pre-line font-serif text-2xl italic leading-snug">{goal.weekly_focus}</p>
            </section>
          )}
          <p className="text-sm text-muted">Everyone here is anonymous. This page shows totals only, never names or individual entries.</p>
        </>
      )}
      {settings.feature_challenges && <ChallengeSection challenge={challenge} />}
    </div>
  );
}
