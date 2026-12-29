import { addDays, daysBetween, isIsoDate } from "@/lib/calculations/dates";

export type Range = { key: "7" | "30" | "90" | "custom"; from: string; to: string; problem?: string };

/** Reads the founder's date filter from the address. Anything unusable falls back to 30 days. */
export function parseRange(params: Record<string, string | string[] | undefined>, today: string): Range {
  const preset = (days: 7 | 30 | 90): Range => ({ key: `${days}`, from: addDays(today, 1 - days), to: today });
  if (params.range === "7") return preset(7);
  if (params.range === "90") return preset(90);
  if (params.range === "custom") {
    const { from, to } = params;
    if (!isIsoDate(from) || !isIsoDate(to)) return { ...preset(30), problem: "Choose a start and an end date." };
    if (from > to) return { ...preset(30), problem: "The start date must come before the end date." };
    if (daysBetween(from, to) > 730) return { ...preset(30), problem: "Choose a range of two years or less." };
    return { key: "custom", from, to: to > today ? (from > today ? from : today) : to };
  }
  return preset(30);
}

export const rangeQuery = (r: Range) => (r.key === "custom" ? `range=custom&from=${r.from}&to=${r.to}` : `range=${r.key}`);
