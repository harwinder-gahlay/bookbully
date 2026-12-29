"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTable } from "@/components/charts/chart-table";
import { TooltipBox } from "@/components/charts/tooltip-box";
import { formatDate } from "@/lib/calculations/dates";

type Day = { date: string; pages: number | null };
const describe = (pages: number | null) => (pages === null ? "No check-in" : `${pages} ${pages === 1 ? "page" : "pages"}`);

export function WeeklyActivity({ days, goal }: { days: Day[]; goal: number }) {
  const top = Math.max(goal * 1.5, ...days.map((d) => d.pages ?? 0));
  // Days without a check-in get a short outlined stub, so they never look like a recorded zero.
  const data = days.map((d) => ({ ...d, missing: d.pages === null ? top * 0.035 : null }));
  return (
    <div>
      <div className="h-64" role="img" aria-label={`Pages read on each of the last ${days.length} days. ${days.map((d) => `${formatDate(d.date, "short")}: ${describe(d.pages)}`).join(". ")}.`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 256 }}>
          <BarChart data={data} margin={{ top: 22, right: 0, bottom: 0, left: -24 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
            <XAxis dataKey="date" tickFormatter={(d: string) => formatDate(d, "weekday")} tickLine={false} axisLine={{ stroke: "var(--color-line-strong)" }} tick={{ fill: "var(--color-muted)", fontSize: 13 }} interval={0} />
            <YAxis domain={[0, Math.ceil(top)]} allowDecimals={false} tickCount={4} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
            <Tooltip cursor={{ fill: "var(--color-beige)", opacity: 0.5 }} content={({ active, payload }) => {
              const day = payload?.[0]?.payload as Day | undefined;
              return active && day ? <TooltipBox title={formatDate(day.date, "long")} rows={[{ label: "", value: describe(day.pages) }]} /> : null;
            }} />
            <Bar dataKey="pages" stackId="day" fill="var(--color-chart-1)" maxBarSize={36} radius={[4, 4, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="pages" position="top" fill="var(--color-ink)" fontSize={13} stroke="var(--color-white)" strokeWidth={4} style={{ paintOrder: "stroke" }} />
            </Bar>
            <Bar dataKey="missing" stackId="day" fill="var(--color-white)" stroke="var(--color-line-strong)" strokeDasharray="3 3" maxBarSize={36} isAnimationActive={false} />
            <ReferenceLine y={goal} stroke="var(--color-ink)" strokeDasharray="5 4" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-t-[2px] bg-chart-1" />Pages read</li>
        <li className="flex items-center gap-2"><span aria-hidden className="w-5 border-t border-dashed border-ink" />Daily goal, {goal} pages</li>
        <li className="flex items-center gap-2"><span aria-hidden className="h-2 w-3 border border-dashed border-line-strong" />No check-in</li>
      </ul>
      <ChartTable head={["Day", "Pages"]} rows={days.map((d) => [formatDate(d.date, "long"), describe(d.pages)])} />
    </div>
  );
}
