import { addDays } from "./dates";

/**
 * Presentation-side rules. Streak, consistency, focus and community totals are
 * calculated in Postgres (supabase/migrations/20260101000200_rules_and_security.sql)
 * so every dashboard and export shares one definition. See docs/calculations.md.
 */
export type ReadingDay = { reading_date: string; pages_read: number; phone_distracted: boolean | null };

/** A whole or one-decimal percentage, or null when there is nothing to measure. */
export function percent(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : null;
}

export const meetsGoal = (pages: number, goal: number) => pages >= goal;

/** One entry per day ending today. `pages` is null when there was no check-in, which is not the same as 0. */
export function lastDays(days: ReadingDay[], today: string, count: number) {
  const byDate = new Map(days.map((d) => [d.reading_date, d]));
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(today, i - count + 1);
    return { date, pages: byDate.get(date)?.pages_read ?? null };
  });
}

/** Focus quality per seven-day block, oldest first. Days with no pages are not sessions. */
export function focusTrend(days: ReadingDay[], today: string, weeks: number) {
  return Array.from({ length: weeks }, (_, i) => {
    const end = addDays(today, -7 * (weeks - 1 - i));
    const start = addDays(end, -6);
    const sessions = days.filter((d) => d.pages_read > 0 && d.reading_date >= start && d.reading_date <= end);
    const free = sessions.filter((d) => d.phone_distracted === false).length;
    return { start, end, sessions: sessions.length, pct: percent(free, sessions.length) };
  });
}
