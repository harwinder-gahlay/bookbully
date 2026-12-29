import type { Point } from "@/components/charts/trend";
import { addDays, daysBetween, formatDate } from "@/lib/calculations/dates";
import { percent } from "@/lib/calculations/reading";
import type { DailyRow } from "@/types/domain";

/**
 * Turns daily rows into chart points. Long ranges are grouped into weeks so the
 * bars stay readable. Shares are always worked out from summed counts, never by
 * averaging daily percentages.
 */
export function toPoints(
  rows: DailyRow[],
  value: (sum: DailyRow) => number | null,
  options: { detail?: (sum: DailyRow) => string; group?: boolean } = {},
): Point[] {
  const size = options.group !== false && rows.length > 45 ? 7 : 1;
  const buckets = new Map<number, DailyRow[]>();
  for (const row of rows) {
    // Count back from the last day so that the newest bucket is always complete.
    const index = -Math.floor(daysBetween(row.day, rows[rows.length - 1].day) / size);
    buckets.set(index, [...(buckets.get(index) ?? []), row]);
  }
  return [...buckets.values()].map((bucket) => {
    const sum = bucket.reduce((a, b) => ({
      day: a.day, registrations: a.registrations + b.registrations, readers: a.readers + b.readers, pages: a.pages + b.pages,
      check_ins: a.check_ins + b.check_ins, goal_met: a.goal_met + b.goal_met, sessions: a.sessions + b.sessions, free_sessions: a.free_sessions + b.free_sessions,
    }));
    const label = size === 1 ? formatDate(sum.day, "short") : `${formatDate(sum.day, "short")} to ${formatDate(addDays(sum.day, bucket.length - 1), "short")}`;
    return { key: sum.day, label, value: value(sum), detail: options.detail?.(sum) };
  });
}

export const goalShare = (s: DailyRow) => percent(s.goal_met, s.check_ins);
export const focusShare = (s: DailyRow) => percent(s.free_sessions, s.sessions);
