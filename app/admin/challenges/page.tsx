import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChallengeForm, ChallengeItem } from "@/components/admin/challenges";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/ui/layout";
import { requireAdmin } from "@/lib/auth";
import { todayIn } from "@/lib/calculations/dates";
import { getSettings } from "@/lib/settings";
import { getChallenges } from "@/services/admin";

export const metadata: Metadata = { title: "Weekly Challenges" };

export default async function ChallengesPage() {
  const profile = await requireAdmin();
  if (!(await getSettings()).feature_challenges) notFound();
  const challenges = await getChallenges();
  const today = todayIn(profile.timezone);
  return (
    <div className="space-y-9">
      <PageHeader title="Weekly challenges" action={<ButtonLink href="/admin/moderation" variant="outline">Review responses</ButtonLink>}>Members see one published challenge at a time, between its start and end dates.</PageHeader>
      <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0">
          {challenges.length === 0 ? <p className="border-y border-line py-12 text-center text-muted">No challenges yet.</p> : (
            <ul className="border-t border-line">{challenges.map((c) => <ChallengeItem key={c.id} challenge={c} today={today} />)}</ul>
          )}
        </div>
        <Panel title="Create a challenge" note="Saved as a draft until you publish it" className="self-start max-xl:order-first"><ChallengeForm today={today} /></Panel>
      </div>
    </div>
  );
}
