import type { Metadata } from "next";
import { RangeFilter } from "@/components/admin/range-filter";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/layout";
import { requireAdmin } from "@/lib/auth";
import { todayIn } from "@/lib/calculations/dates";
import { parseRange, rangeQuery } from "@/lib/range";
import { reports } from "@/lib/reports";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const profile = await requireAdmin();
  const range = parseRange(await searchParams, todayIn(profile.timezone));
  const { feature_challenges } = await getSettings();
  return (
    <div className="space-y-8">
      <PageHeader title="Reports">Download data for the period you choose. Files can contain personal data, so store and share them with care.</PageHeader>
      <RangeFilter range={range} path="/admin/reports" />
      <ul className="border-t border-line">
        {Object.entries(reports).filter(([, r]) => !r.needsChallenges || feature_challenges).map(([key, r]) => (
          <li key={key} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line py-5">
            <div className="max-w-xl"><h2 className="text-xl">{r.name}</h2><p className="mt-1 text-[0.9375rem] text-muted">{r.about}</p></div>
            <a href={`/admin/reports/export?report=${key}&${rangeQuery(range)}`} download className={buttonClass("outline")} aria-label={`Download ${r.name} as CSV`}>Download CSV</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
