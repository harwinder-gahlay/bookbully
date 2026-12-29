import "server-only";

import { csvLine } from "@/lib/csv";
import { focusShare, goalShare } from "@/lib/analytics/admin-points";
import { percent } from "@/lib/calculations/reading";
import { getDaily, getFunnel, getGoals, getMembers, getReadingRows, getResponses, getRetention, getWeekly } from "@/services/admin";

type Chunks = AsyncGenerator<string>;
type Report = { name: string; about: string; needsChallenges?: boolean; rows: (from: string, to: string, day: (iso: string) => string) => Chunks };

/** Large reports are read and sent in pages, so memory stays flat as the community grows. */
export const reports: Record<string, Report> = {
  members: {
    name: "Members", about: "Everyone who registered in the period, with their reading totals to date. Contains names and email addresses.",
    async *rows(from, to) {
      yield csvLine(["member_id", "name", "email", "registered_on", "last_check_in", "total_pages", "current_streak", "consistency_30_days_pct", "status"]);
      for (let offset = 0; ; offset += 500) {
        const { rows } = await getMembers({ limit: 500, offset });
        for (const m of rows) {
          if (m.registered_on >= from && m.registered_on <= to) yield csvLine([m.id, m.full_name, m.email, m.registered_on, m.last_check_in, m.total_pages, m.streak, m.consistency, m.is_active ? "active" : "inactive"]);
        }
        if (rows.length < 500) return;
      }
    },
  },
  reading: {
    name: "Reading activity", about: "One row for each check-in, by member ID. Reflections, words and book names are never exported.",
    async *rows(from, to) {
      yield csvLine(["member_id", "date", "pages_read", "phone_distracted", "daily_goal_met"]);
      for (let offset = 0; ; offset += 5000) {
        const rows = await getReadingRows(from, to, 5000, offset);
        for (const r of rows) yield csvLine([r.member_id, r.reading_date, r.pages_read, r.phone_distracted, r.goal_met]);
        if (rows.length < 5000) return;
      }
    },
  },
  community: {
    name: "Community progress", about: "Each community goal that ran during the period, with its readers and pages.",
    async *rows(from, to) {
      yield csvLine(["goal", "status", "start_date", "end_date", "target_pages", "pages_read", "progress_pct", "participating_readers"]);
      for (const g of await getGoals()) {
        if (g.status !== "draft" && g.end_date >= from && g.start_date <= to) yield csvLine([g.title, g.status, g.start_date, g.end_date, g.target_pages, g.pages, percent(g.pages, g.target_pages), g.readers]);
      }
    },
  },
  engagement: {
    name: "Engagement", about: "Daily registrations, readers, pages and goal completion, then weekly readers, the member funnel and retention.",
    async *rows(from, to) {
      const [daily, weekly, funnel, retention] = await Promise.all([getDaily(from, to), getWeekly(from, to), getFunnel(from, to), getRetention(from, to)]);
      yield csvLine(["metric", "period", "value"]);
      for (const d of daily) {
        yield csvLine(["registrations", d.day, d.registrations]);
        yield csvLine(["daily_active_readers", d.day, d.readers]);
        yield csvLine(["pages_read", d.day, d.pages]);
        yield csvLine(["check_ins", d.day, d.check_ins]);
        yield csvLine(["goal_completion_pct", d.day, goalShare(d)]);
      }
      for (const w of weekly) yield csvLine(["weekly_readers", w.week, w.readers]);
      for (const [step, count] of Object.entries(funnel)) yield csvLine([`funnel_${step}`, `${from} to ${to}`, count]);
      for (const r of retention) yield csvLine(["retention_pct", `week ${r.week}`, percent(r.retained, r.members)]);
    },
  },
  focus: {
    name: "Focus quality", about: "Daily reading sessions and the share that were distraction-free.",
    async *rows(from, to) {
      yield csvLine(["date", "reading_sessions", "distraction_free_sessions", "focus_quality_pct"]);
      for (const d of await getDaily(from, to)) yield csvLine([d.day, d.sessions, d.free_sessions, focusShare(d)]);
    },
  },
  responses: {
    name: "Challenge responses", about: "Responses submitted in the period and their review status, without the author.", needsChallenges: true,
    async *rows(from, to, day) {
      yield csvLine(["challenge", "submitted_on", "status", "response"]);
      for (let offset = 0; ; offset += 500) {
        const { rows } = await getResponses({ limit: 500, offset });
        for (const r of rows) {
          const submitted = day(r.created_at);
          if (submitted >= from && submitted <= to) yield csvLine([r.challenge, submitted, r.status, r.response]);
        }
        if (rows.length < 500) return;
      }
    },
  },
};
