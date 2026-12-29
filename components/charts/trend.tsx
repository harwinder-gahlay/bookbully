"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTable } from "@/components/charts/chart-table";
import { TooltipBox } from "@/components/charts/tooltip-box";

export type Point = { key: string; label: string; value: number | null; detail?: string };
type Props = { title: string; points: Point[]; kind: "bar" | "line"; unit: string; percent?: boolean; axis?: string };

/** One series over time or across steps. Gaps in a percentage line mean there was nothing to measure. */
export function Trend({ title, points, kind, unit, percent, axis = "Date" }: Props) {
  const show = (v: number | null) => (v === null ? "No data" : percent ? `${v}%` : v.toLocaleString("en-US"));
  const known = points.filter((p) => p.value !== null);
  if (!known.length || (!percent && known.every((p) => p.value === 0))) {
    return <p className="grid h-56 place-items-center border-y border-line text-center text-muted">Nothing recorded in this period.</p>;
  }
  return (
    <div>
      <div className="h-56" role="img" aria-label={`${title}. ${known.length} values. Latest: ${known.at(-1)!.label}, ${show(known.at(-1)!.value)}.`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 224 }}>
          <ComposedChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -14 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--color-line-strong)" }} tick={{ fill: "var(--color-muted)", fontSize: 12 }} minTickGap={28} />
            <YAxis domain={percent ? [0, 100] : [0, "auto"]} ticks={percent ? [0, 25, 50, 75, 100] : undefined} allowDecimals={false} tickFormatter={(v: number) => (percent ? `${v}%` : v.toLocaleString("en-US", { notation: "compact" }))} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
            <Tooltip cursor={kind === "bar" ? { fill: "var(--color-beige)", opacity: 0.5 } : { stroke: "var(--color-line-strong)" }} content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined;
              return active && p ? <TooltipBox title={p.label} rows={[{ label: percent ? "" : unit, value: show(p.value) }, ...(p.detail ? [{ label: p.detail, value: "" }] : [])]} /> : null;
            }} />
            {kind === "bar"
              ? <Bar dataKey="value" fill="var(--color-chart-1)" maxBarSize={36} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              : <Line dataKey="value" type="linear" stroke="var(--color-chart-1)" strokeWidth={2} dot={known.length <= 31 ? { r: 3, fill: "var(--color-chart-1)", strokeWidth: 0 } : false} activeDot={{ r: 5, stroke: "var(--color-white)", strokeWidth: 2 }} isAnimationActive={false} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <ChartTable head={[axis, percent ? "Share" : unit, ...(points.some((p) => p.detail) ? ["Detail"] : [])]} rows={points.map((p) => [p.label, show(p.value), ...(points.some((q) => q.detail) ? [p.detail ?? ""] : [])])} />
    </div>
  );
}
