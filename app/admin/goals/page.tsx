import type { Metadata } from "next";
import { GoalForm, GoalItem } from "@/components/admin/goals";
import { PageHeader, Panel } from "@/components/ui/layout";
import { requireAdmin } from "@/lib/auth";
import { todayIn } from "@/lib/calculations/dates";
import { getGoals } from "@/services/admin";

export const metadata: Metadata = { title: "Community Goals" };

export default async function GoalsPage() {
  const profile = await requireAdmin();
  const goals = await getGoals();
  const today = todayIn(profile.timezone);
  return (
    <div className="space-y-9">
      <PageHeader title="Community goals">Members see an active goal and its weekly focus on their dashboard. Active goals cannot overlap.</PageHeader>
      <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0">
          {goals.length === 0 ? <p className="border-y border-line py-12 text-center text-muted">No goals yet. Create the first one to give members something to read toward.</p> : (
            <ul className="border-t border-line">{goals.map((g) => <GoalItem key={g.id} goal={g} today={today} />)}</ul>
          )}
        </div>
        <Panel title="Create a goal" note="Saved as a draft until you activate it" className="self-start max-xl:order-first"><GoalForm today={today} /></Panel>
      </div>
    </div>
  );
}
