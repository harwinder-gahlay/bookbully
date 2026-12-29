import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/member/onboarding-form";
import { Logo } from "@/components/ui/logo";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { timezoneOptions } from "@/lib/timezones";

export const metadata: Metadata = { title: "Welcome", robots: { index: false, follow: false } };

export default async function OnboardingPage() {
  const profile = await requireUser();
  if (profile.onboarded_at) redirect("/dashboard");
  const { daily_page_goal: goal, weekly_page_goal: weekly } = await getSettings();
  const points = [
    { title: `${goal} pages a day`, text: `That is the whole commitment: ${goal} pages every day, ${weekly} in a week. Any printed book, comic or magazine counts.` },
    { title: "One short check-in", text: "Each day, record how many pages you read. It takes a few seconds, and you can correct it later." },
    { title: "One honest question", text: "We ask whether your phone distracted you. Yes or no. There is no score to chase, only a pattern to notice." },
    { title: "Anonymous, together", text: "Your pages add to a shared community goal. Other members see the total, never your name or your entries." },
  ];
  return (
    <main id="main" className="wrap max-w-3xl py-8 sm:py-12">
      <Logo href="/onboarding" />
      <h1 className="mt-10 break-words text-4xl sm:text-5xl">Welcome, {profile.full_name.split(/\s+/)[0]}.</h1>
      <p className="mt-3 text-lg text-muted">Here is how the Reading Rebellion works.</p>
      <dl className="mt-10 border-t border-line">
        {points.map((p) => (
          <div key={p.title} className="grid gap-x-10 gap-y-1 border-b border-line py-6 sm:grid-cols-[14rem_1fr]">
            <dt className="font-serif text-xl">{p.title}</dt>
            <dd className="text-muted">{p.text}</dd>
          </div>
        ))}
      </dl>
      <OnboardingForm timezone={profile.timezone} options={timezoneOptions(profile.timezone)} />
    </main>
  );
}
