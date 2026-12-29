import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { formatDate } from "@/lib/calculations/dates";
import { cn } from "@/lib/cn";
import type { Range } from "@/lib/range";

const presets = [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]] as const;

/** Plain links and a plain form, so the chosen period lives in the address and can be shared or reloaded. */
export function RangeFilter({ range, path }: { range: Range; path: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-y border-line py-4">
      <nav aria-label="Period" className="flex flex-wrap gap-x-1 gap-y-2">
        {presets.map(([key, label]) => (
          <Link key={key} href={`${path}?range=${key}`} aria-current={range.key === key ? "true" : undefined} className={cn("inline-flex min-h-11 items-center rounded-sm px-3.5 text-[0.9375rem]", range.key === key ? "bg-olive text-white" : "hover:bg-beige")}>{label}</Link>
        ))}
      </nav>
      <form action={path} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="range" value="custom" />
        <label className="text-sm text-muted">From<Input type="date" name="from" required defaultValue={range.from} className="mt-1 w-38" /></label>
        <label className="text-sm text-muted">To<Input type="date" name="to" required defaultValue={range.to} className="mt-1 w-38" /></label>
        <Button type="submit" variant="outline">Apply</Button>
      </form>
      <p className="w-full text-sm text-muted" role={range.problem ? "alert" : undefined}>
        {range.problem && <span className="text-danger">{range.problem} </span>}Showing {formatDate(range.from)} to {formatDate(range.to)}.
      </p>
    </div>
  );
}
