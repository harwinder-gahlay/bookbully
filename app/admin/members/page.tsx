import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { PageHeader, Tag, td, th } from "@/components/ui/layout";
import { Pager } from "@/components/ui/pager";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/calculations/dates";
import { getSettings } from "@/lib/settings";
import { getMembers } from "@/services/admin";

export const metadata: Metadata = { title: "Members" };
const SIZE = 20;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim().slice(0, 100) : "");

export default async function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  await requireAdmin();
  const params = await searchParams;
  const q = one(params.q), status = one(params.status), sort = one(params.sort);
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const [{ total, rows }, settings] = await Promise.all([
    getMembers({ search: q, status: status || undefined, sort: sort || "newest", limit: SIZE, offset: (page - 1) * SIZE }), getSettings(),
  ]);
  return (
    <div className="space-y-7">
      <PageHeader title="Members">Active means a member has logged a reading in the last {settings.active_reader_days} days. Consistency covers the last 30 days.</PageHeader>
      <form role="search" className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
        <Input type="search" name="q" defaultValue={q} aria-label="Search by name or email" placeholder="Search by name or email" />
        <Select name="status" defaultValue={status} aria-label="Status"><option value="">Everyone</option><option value="active">Active</option><option value="inactive">Inactive</option></Select>
        <Select name="sort" defaultValue={sort} aria-label="Sort by"><option value="">Newest first</option><option value="name">Name</option><option value="pages">Most pages</option><option value="last">Latest check-in</option></Select>
        <Button type="submit" variant="outline">Apply</Button>
      </form>
      <p className="text-sm text-muted" role="status">{total.toLocaleString("en-US")} {total === 1 ? "member" : "members"}</p>

      {rows.length === 0 ? <p className="border-y border-line py-12 text-center text-muted">{q || status ? "No members match those filters." : "Members will appear here as they register."}</p> : (
        <>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full">
              <thead><tr>{["Member", "Registered", "Last check-in", "Pages", "Streak", "Consistency", "Status"].map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td className={`${td} max-w-64`}>
                      <Link href={`/admin/members/${m.id}`} className="font-medium underline underline-offset-4">{m.full_name}</Link>{m.role === "admin" && <> <Tag>Founder</Tag></>}
                      <span className="block truncate text-sm text-muted" title={m.email}>{m.email}</span>
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{formatDate(m.registered_on)}</td>
                    <td className={`${td} whitespace-nowrap`}>{m.last_check_in ? formatDate(m.last_check_in) : "Never"}</td>
                    <td className={`${td} tabular-nums`}>{m.total_pages.toLocaleString("en-US")}</td>
                    <td className={`${td} whitespace-nowrap tabular-nums`}>{m.streak} {m.streak === 1 ? "day" : "days"}</td>
                    <td className={`${td} tabular-nums`}>{m.consistency === null ? "–" : `${m.consistency}%`}</td>
                    <td className={td}><Tag tone={m.is_active ? "good" : "neutral"}>{m.is_active ? "Active" : "Inactive"}</Tag></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="border-t border-line lg:hidden">
            {rows.map((m) => (
              <li key={m.id} className="border-b border-line py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/admin/members/${m.id}`} className="font-medium underline underline-offset-4">{m.full_name}</Link>
                    <p className="truncate text-sm text-muted">{m.email}</p>
                  </div>
                  <Tag tone={m.is_active ? "good" : "neutral"}>{m.is_active ? "Active" : "Inactive"}</Tag>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {[["Registered", formatDate(m.registered_on)], ["Last check-in", m.last_check_in ? formatDate(m.last_check_in) : "Never"], ["Pages", m.total_pages.toLocaleString("en-US")], ["Streak", `${m.streak}`], ["Consistency", m.consistency === null ? "–" : `${m.consistency}%`]].map(([k, v]) => (
                    <div key={k}><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
      <Pager page={page} total={total} size={SIZE} path="/admin/members" query={{ q, status, sort }} />
    </div>
  );
}
