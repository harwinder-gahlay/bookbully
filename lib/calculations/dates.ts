/** Calendar dates are plain "YYYY-MM-DD" strings, so no time zone can shift them. */
const DAY = 86_400_000;
const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(toUtc(value)) && new Date(toUtc(value)).toISOString().startsWith(value);
}

export const addDays = (iso: string, days: number) => new Date(toUtc(iso) + days * DAY).toISOString().slice(0, 10);

export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY);

/** The calendar date in a time zone at a given instant. */
export function todayIn(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function greetingFor(timezone: string, now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", hourCycle: "h23" }).format(now));
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}

const styles = {
  long: { weekday: "long", month: "long", day: "numeric" },
  medium: { month: "short", day: "numeric", year: "numeric" },
  short: { month: "short", day: "numeric" },
  weekday: { weekday: "short" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export function formatDate(iso: string, style: keyof typeof styles = "medium"): string {
  return new Intl.DateTimeFormat("en-US", { ...styles[style], timeZone: "UTC" }).format(toUtc(iso.slice(0, 10)));
}
