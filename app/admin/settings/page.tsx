import type { Metadata } from "next";
import { FlagSetting, NumberSetting } from "@/components/admin/settings";
import { PageHeader, Tag } from "@/components/ui/layout";
import { requireAdmin } from "@/lib/auth";
import { analyticsConfigured, gtmId } from "@/lib/analytics/events";
import { getSettings, type Flag, type Settings } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };

const rules: { key: Exclude<keyof Settings, Flag>; label: string; hint: string }[] = [
  { key: "daily_page_goal", label: "Daily goal, in pages", hint: "Changing this recalculates every streak and consistency figure, including past days. The public website still says 10." },
  { key: "weekly_page_goal", label: "Weekly goal, in pages", hint: "Shown beside each member's total for the last seven days." },
  { key: "active_reader_days", label: "Active reader window, in days", hint: "A member is active if they logged at least one page within this many days." },
  { key: "backfill_days", label: "Late check-ins, in days", hint: "How far back a member can add a missed day. 1 allows yesterday. 0 allows today only. Higher values let members repair a broken streak." },
  { key: "edit_window_days", label: "Correction window, in days", hint: "How long members can correct the page count on an existing check-in." },
];
const modules: { key: Flag; label: string; hint: string }[] = [
  { key: "feature_book_name", label: "Book name on check-ins", hint: "An optional field on the daily form." },
  { key: "feature_books", label: "My Books", hint: "A simple list of current and finished books." },
  { key: "feature_learning", label: "Things Learned", hint: "A private journal that also gathers check-in reflections." },
  { key: "feature_vocabulary", label: "New words", hint: "A word field on check-ins, collected in Things Learned." },
  { key: "feature_challenges", label: "Weekly challenges and moderation", hint: "Challenges in the community, reviewed here before responses appear." },
];

export default async function SettingsPage() {
  await requireAdmin();
  const settings = await getSettings();
  const services = [
    { name: "Beehiiv newsletter", on: Boolean(process.env.BEEHIIV_API_KEY && process.env.BEEHIIV_PUBLICATION_ID) },
    { name: gtmId ? "Google Tag Manager" : "Google Analytics tracking", on: analyticsConfigured },
    { name: "Google Analytics reporting", on: Boolean(process.env.GA4_PROPERTY_ID && process.env.GA4_CLIENT_EMAIL && process.env.GA4_PRIVATE_KEY) },
    { name: "Shared rate limiting", on: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) },
  ];
  return (
    <div className="space-y-12">
      <PageHeader title="Settings">Changes apply to every member straight away.</PageHeader>
      <section>
        <h2 className="text-2xl">Reading rules</h2>
        <ul className="mt-4 border-t border-line">{rules.map((r) => <NumberSetting key={r.key} setting={r.key} label={r.label} hint={r.hint} value={settings[r.key]} />)}</ul>
      </section>
      <section>
        <h2 className="text-2xl">Optional modules</h2>
        <p className="mt-1 text-muted">Turning a module off hides it and keeps its data.</p>
        <ul className="mt-4 border-t border-line">{modules.map((m) => <FlagSetting key={m.key} setting={m.key} label={m.label} hint={m.hint} on={settings[m.key]} />)}</ul>
      </section>
      <section>
        <h2 className="text-2xl">Connected services</h2>
        <p className="mt-1 text-muted">These are set up with environment variables in Netlify. See the README.</p>
        <ul className="mt-4 border-t border-line">
          {services.map((s) => <li key={s.name} className="flex items-center justify-between gap-4 border-b border-line py-4"><span>{s.name}</span><Tag tone={s.on ? "good" : "neutral"}>{s.on ? "Configured" : "Not set up"}</Tag></li>)}
        </ul>
      </section>
    </div>
  );
}
