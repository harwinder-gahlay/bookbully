import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WeeklyActivity } from "@/components/charts/weekly-activity";
import { Figures, PageHeader, Panel } from "@/components/ui/layout";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/calculations/dates";
import { lastDays } from "@/lib/calculations/reading";
import { getSettings } from "@/lib/settings";
import { idSchema } from "@/lib/validation";
import { getMember } from "@/services/admin";

export const metadata: Metadata = { title: "Member" };
const pct = (v: number | null) => (v === null ? "–" : `${v}%`);

export default async function MemberPage({ params }: PageProps<"/admin/members/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const member = idSchema.safeParse(id).success ? await getMember(id) : null;
  if (!member) notFound();
  const settings = await getSettings();
  return (
    <div className="space-y-9">
      <div>
        <Link href="/admin/members" className="inline-flex min-h-11 items-center text-[0.9375rem] underline underline-offset-4">All members</Link>
        <PageHeader title={member.full_name}><span className="break-words">{member.email}</span></PageHeader>
      </div>
      <Figures
        items={[
          { label: "Total pages", value: member.total_pages.toLocaleString("en-US") },
          { label: "Current streak", value: `${member.streak} ${member.streak === 1 ? "day" : "days"}` },
          { label: "Consistency", value: pct(member.consistency), note: "Last 30 days" },
          { label: "Distraction-free", value: pct(member.focus_pct), note: "All sessions" },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Reading activity" note="Last seven days, in the member's time zone"><WeeklyActivity days={lastDays(member.days, member.today, 7)} goal={settings.daily_page_goal} /></Panel>
        <Panel title="Account">
          <dl className="space-y-3 text-[0.9375rem]">
            {[["Joined", formatDate(member.created_at)], ["Email confirmed", member.verified ? "Yes" : "Not yet"], ["Welcome finished", member.onboarded ? "Yes" : "Not yet"], ["Time zone", member.timezone.replaceAll("_", " ")], ["Access", member.role === "admin" ? "Founder" : "Member"]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-6 border-t border-line pt-4 text-sm text-muted">Reflections, words and book names are private to the member and are not shown here.</p>
        </Panel>
      </div>
    </div>
  );
}
