import { describe, expect, it } from "vitest";
import { addDays, daysBetween, formatDate, greetingFor, isIsoDate, todayIn } from "@/lib/calculations/dates";
import { focusTrend, lastDays, meetsGoal, percent } from "@/lib/calculations/reading";
import { focusShare, goalShare, toPoints } from "@/lib/analytics/admin-points";
import { parseRange } from "@/lib/range";
import type { DailyRow } from "@/types/domain";

const read = (reading_date: string, pages_read: number, phone_distracted: boolean | null = false) => ({ reading_date, pages_read, phone_distracted });

describe("dates", () => {
  it("uses the member's own calendar day around midnight", () => {
    const instant = new Date("2026-03-10T03:30:00Z");
    expect(todayIn("America/New_York", instant)).toBe("2026-03-09");
    expect(todayIn("UTC", instant)).toBe("2026-03-10");
    expect(todayIn("Pacific/Kiritimati", new Date("2026-03-10T11:00:00Z"))).toBe("2026-03-11");
  });
  it("adds days across daylight saving, leap days and year ends", () => {
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(daysBetween("2025-12-30", "2026-01-02")).toBe(3);
  });
  it("rejects impossible dates", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-2-3")).toBe(false);
    expect(isIsoDate("2026-02-28")).toBe(true);
  });
  it("greets by local hour", () => {
    const instant = new Date("2026-06-01T15:00:00Z");
    expect(greetingFor("America/Los_Angeles", instant)).toBe("Good morning");
    expect(greetingFor("Europe/London", instant)).toBe("Good afternoon");
    expect(greetingFor("Asia/Kolkata", instant)).toBe("Good evening");
    expect(greetingFor("UTC", new Date("2026-06-01T00:10:00Z"))).toBe("Good morning");
  });
  it("formats without shifting the day", () => expect(formatDate("2026-01-01", "short")).toBe("Jan 1"));
});

describe("reading rules", () => {
  it("meets the goal at exactly the target", () => {
    expect(meetsGoal(10, 10)).toBe(true);
    expect(meetsGoal(9, 10)).toBe(false);
  });
  it("returns null rather than dividing by zero", () => {
    expect(percent(0, 0)).toBeNull();
    expect(percent(1, 3)).toBe(33.3);
  });
  it("separates a recorded zero from a day with no check-in", () => {
    const days = lastDays([read("2026-05-07", 12), read("2026-05-06", 0, null)], "2026-05-07", 3);
    expect(days).toEqual([{ date: "2026-05-05", pages: null }, { date: "2026-05-06", pages: 0 }, { date: "2026-05-07", pages: 12 }]);
  });
  it("leaves days without pages out of focus quality", () => {
    const [older, current] = focusTrend([read("2026-05-07", 12, false), read("2026-05-06", 0, null), read("2026-05-05", 4, true), read("2026-05-01", 9, true), read("2026-04-30", 9, false)], "2026-05-07", 2);
    expect(current).toMatchObject({ start: "2026-05-01", sessions: 3, pct: 33.3 });
    expect(older).toMatchObject({ end: "2026-04-30", sessions: 1, pct: 100 });
  });
});

describe("founder chart points", () => {
  const row = (day: string, n: Partial<DailyRow> = {}): DailyRow => ({ day, registrations: 0, readers: 0, pages: 0, check_ins: 0, goal_met: 0, sessions: 0, free_sessions: 0, ...n });
  it("weights shares by count instead of averaging percentages", () => {
    const rows = Array.from({ length: 56 }, (_, i) => row(addDays("2026-01-01", i)));
    Object.assign(rows[55], { check_ins: 1, goal_met: 1 });
    Object.assign(rows[54], { check_ins: 9, goal_met: 0 });
    const points = toPoints(rows, goalShare);
    expect(points).toHaveLength(8);
    expect(points.at(-1)).toMatchObject({ value: 10 });
    expect(points[0].value).toBeNull();
  });
  it("keeps short ranges daily", () => expect(toPoints([row("2026-01-01", { sessions: 4, free_sessions: 3 })], focusShare)[0]).toMatchObject({ label: "Jan 1", value: 75 }));
});

describe("date ranges", () => {
  const today = "2026-06-30";
  it("counts today as one of the last seven days", () => expect(parseRange({ range: "7" }, today)).toEqual({ key: "7", from: "2026-06-24", to: today }));
  it("defaults to thirty days", () => expect(parseRange({}, today).from).toBe("2026-06-01"));
  it("explains unusable custom ranges", () => {
    expect(parseRange({ range: "custom", from: "2026-06-10", to: "2026-06-01" }, today).problem).toMatch(/before/);
    expect(parseRange({ range: "custom", from: "2020-01-01", to: "2026-06-01" }, today).problem).toMatch(/two years/);
    expect(parseRange({ range: "custom", from: "nope" }, today).problem).toMatch(/Choose/);
    expect(parseRange({ range: "custom", from: "2026-06-01", to: "2026-06-05" }, today)).toEqual({ key: "custom", from: "2026-06-01", to: "2026-06-05" });
  });
});
