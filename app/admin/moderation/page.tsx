import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { moderate } from "@/app/admin/actions";
import { ActionButton } from "@/components/ui/action-button";
import { PageHeader, Tag } from "@/components/ui/layout";
import { Pager } from "@/components/ui/pager";
import { requireAdmin } from "@/lib/auth";
import { formatDate, todayIn } from "@/lib/calculations/dates";
import { cn } from "@/lib/cn";
import { getSettings } from "@/lib/settings";
import { getResponses } from "@/services/admin";

export const metadata: Metadata = { title: "Moderation" };
const SIZE = 20;
const tabs = [["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]] as const;

export default async function ModerationPage({ searchParams }: PageProps<"/admin/moderation">) {
  const profile = await requireAdmin();
  if (!(await getSettings()).feature_challenges) notFound();
  const params = await searchParams;
  const status = tabs.find(([key]) => key === params.status)?.[0] ?? "pending";
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const { total, rows } = await getResponses({ status: status === "all" ? undefined : status, limit: SIZE, offset: (page - 1) * SIZE });
  return (
    <div className="space-y-7">
      <PageHeader title="Moderation">Only approved responses appear in the community, always without a name.</PageHeader>
      <nav aria-label="Status" className="flex flex-wrap gap-1 border-y border-line py-3">
        {tabs.map(([key, label]) => <Link key={key} href={`/admin/moderation?status=${key}`} aria-current={key === status ? "true" : undefined} className={cn("inline-flex min-h-11 items-center rounded-sm px-3.5 text-[0.9375rem]", key === status ? "bg-olive text-white" : "hover:bg-beige")}>{label}</Link>)}
      </nav>
      {rows.length === 0 ? <p className="py-12 text-center text-muted">{status === "pending" ? "You are all caught up. Nothing is waiting for review." : "No responses here yet."}</p> : (
        // One set of markup that reads as a table on wide screens and as a list on phones.
        <div role="table" aria-label="Challenge responses" className="border-t border-line">
          <div role="row" className="hidden grid-cols-[2fr_1fr_7rem_6rem_12rem] gap-4 border-b border-line-strong py-3 text-sm font-medium text-muted lg:grid">
            {["Response", "Challenge", "Submitted", "Status", "Actions"].map((h) => <span key={h} role="columnheader">{h}</span>)}
          </div>
          {rows.map((r) => (
            <div role="row" key={r.id} className="grid gap-x-4 gap-y-2 border-b border-line py-5 lg:grid-cols-[2fr_1fr_7rem_6rem_12rem]">
              <p role="cell" className="min-w-0 whitespace-pre-line break-words">{r.response}</p>
              <p role="cell" className="text-[0.9375rem] text-muted">{r.challenge}</p>
              <p role="cell" className="text-[0.9375rem] text-muted">{formatDate(todayIn(profile.timezone, new Date(r.created_at)))}</p>
              <p role="cell"><Tag tone={r.status === "approved" ? "good" : r.status === "rejected" ? "bad" : "neutral"}>{r.status[0].toUpperCase() + r.status.slice(1)}</Tag></p>
              <div role="cell" className="flex flex-wrap gap-2 max-lg:mt-2">
                {r.status !== "approved" && <ActionButton variant="primary" action={moderate.bind(null, r.id, "approved")}>Approve</ActionButton>}
                {r.status !== "rejected" && <ActionButton action={moderate.bind(null, r.id, "rejected")}>Reject</ActionButton>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Pager page={page} total={total} size={SIZE} path="/admin/moderation" query={{ status }} />
    </div>
  );
}
