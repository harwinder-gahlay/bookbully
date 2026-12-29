/** Shapes returned by the database functions, which Supabase types only as JSON. */
export type MyStats = {
  today: string; daily_goal: number; weekly_goal: number; total_pages: number; week_pages: number; streak: number;
  week_goal_days: number; week_eligible_days: number; week_consistency: number | null;
  free_sessions: number; distracted_sessions: number; focus_pct: number | null; reflections: number; words: number;
};
export type CommunityStats = {
  title: string; description: string | null; weekly_focus: string | null; target_pages: number;
  start_date: string; end_date: string; has_started: boolean; days_left: number;
  readers: number; pages: number; my_pages: number;
};
export type ActiveChallenge = {
  id: string; title: string; description: string; end_date: string;
  mine: { id: string; response: string; status: "pending" | "approved" | "rejected" } | null; approved: string[];
};
export type AdminOverview = {
  total_members: number; new_members: number; active_reader_days: number; active_readers: number; pages: number;
  check_ins: number; readers: number; goal_days: number; free_sessions: number; sessions: number;
  goal: { title: string; target_pages: number; pages: number; readers: number; end_date: string } | null;
  pending_responses: number;
};
export type DailyRow = {
  day: string; registrations: number; readers: number; pages: number; check_ins: number; goal_met: number;
  sessions: number; free_sessions: number;
};
export type WeekRow = { week: string; readers: number; check_ins: number; responses: number };
export type Funnel = { registered: number; verified: number; onboarded: number; first_reading: number; three_days: number };
export type RetentionRow = { week: number; members: number; retained: number };
export type MemberRow = {
  id: string; full_name: string; email: string; registered_on: string; last_check_in: string | null;
  total_pages: number; is_active: boolean; role: string; streak: number; consistency: number | null;
};
export type MemberDetail = {
  id: string; full_name: string; email: string; role: string; timezone: string; created_at: string; verified: boolean;
  onboarded: boolean; today: string; streak: number; total_pages: number; consistency: number | null; focus_pct: number | null;
  days: { reading_date: string; pages_read: number; phone_distracted: boolean | null }[];
};
export type GoalRow = {
  id: string; title: string; description: string | null; target_pages: number; start_date: string; end_date: string;
  weekly_focus: string | null; status: "draft" | "active" | "archived"; readers: number; pages: number;
};
export type ResponseRow = { id: string; response: string; status: "pending" | "approved" | "rejected"; created_at: string; challenge: string };
export type ReadingExportRow = { member_id: string; reading_date: string; pages_read: number; phone_distracted: boolean | null; goal_met: boolean };
