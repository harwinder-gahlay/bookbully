-- BookBully: shared calculation rules, row level security and grants.
-- docs/calculations.md describes each rule in plain language.

create function app.setting_int(p_key text) returns integer
language sql stable security definer set search_path = '' as $$
  select (setting_value #>> '{}')::int from public.app_settings where setting_key = p_key;
$$;

create function app.flag(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select setting_value = 'true'::jsonb from public.app_settings where setting_key = p_key), false);
$$;

create function app.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function app.assert_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
end $$;

-- "Today" always means the member's own calendar day.
create function app.today_for(p_user uuid) returns date
language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce((select timezone from public.profiles where id = p_user), 'UTC'))::date;
$$;

-- ----------------------------------------------------------------- rules
-- Current streak: consecutive days at or above the daily goal, ending today or,
-- while today is still in progress, yesterday.
create function app.current_streak(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  with days as (
    select reading_date,
           reading_date - (row_number() over (order by reading_date))::int as island
    from public.reading_check_ins
    where user_id = p_user
      and pages_read >= app.setting_int('daily_page_goal')
      and reading_date <= app.today_for(p_user)
  )
  select count(*)::int from days
  where island = (select island from days
                  where reading_date >= app.today_for(p_user) - 1
                  order by reading_date desc limit 1);
$$;

-- Consistency: goal days / elapsed eligible days. Days before the member joined
-- and future days are not eligible. Today only counts once its goal is met.
create function app.consistency(p_user uuid, p_from date, p_to date,
                                out goal_days int, out eligible_days int, out pct numeric)
language sql stable security definer set search_path = '' as $$
  with ctx as (
    select app.today_for(p_user) as today,
           least((p.created_at at time zone p.timezone)::date,
                 (select min(reading_date) from public.reading_check_ins where user_id = p_user)) as joined
    from public.profiles p where p.id = p_user
  ), bounds as (
    select greatest(p_from, joined) as lo, least(p_to, today) as hi, today from ctx
  ), hit as (
    select count(*)::int as n, coalesce(bool_or(c.reading_date = b.today), false) as today_met
    from bounds b join public.reading_check_ins c
      on c.user_id = p_user and c.reading_date between b.lo and b.hi
     and c.pages_read >= app.setting_int('daily_page_goal')
  ), tot as (
    select hit.n, greatest(0, b.hi - b.lo + 1
             - case when b.hi = b.today and b.lo <= b.today and not hit.today_met then 1 else 0 end) as d
    from bounds b, hit
  )
  select n, d, case when d > 0 then round(100.0 * n / d, 1) end from tot;
$$;

-- Focus quality: distraction-free sessions / sessions. Zero pages is not a session.
create function app.focus(p_user uuid, p_from date, p_to date,
                          out free_sessions int, out distracted_sessions int, out pct numeric)
language sql stable security definer set search_path = '' as $$
  select count(*) filter (where not phone_distracted)::int,
         count(*) filter (where phone_distracted)::int,
         round(100.0 * count(*) filter (where not phone_distracted) / nullif(count(*), 0), 1)
  from public.reading_check_ins
  where user_id = p_user and pages_read > 0 and reading_date between p_from and p_to;
$$;

-- Community progress for one goal, from the check-ins inside its dates.
create function app.goal_progress(p_goal uuid, out readers int, out pages bigint)
language sql stable security definer set search_path = '' as $$
  select count(distinct c.user_id) filter (where c.pages_read > 0)::int, coalesce(sum(c.pages_read), 0)::bigint
  from public.community_goals g
  left join public.reading_check_ins c on c.reading_date between g.start_date and g.end_date
  where g.id = p_goal;
$$;

-- ----------------------------------------------------------- date window
-- New entries: today, or up to backfill_days back. Figures on an existing entry
-- stay correctable for edit_window_days. Notes can be edited at any time.
create function app.check_reading_window() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_today date;
begin
  if auth.uid() is null then return new; end if; -- trusted server-side work, such as demo data
  v_today := app.today_for(new.user_id);
  if tg_op = 'INSERT' then
    -- save_check_in() upserts, so an existing row is judged by the update rule.
    if exists (select 1 from public.reading_check_ins
               where user_id = new.user_id and reading_date = new.reading_date) then
      return new;
    end if;
    if new.reading_date > v_today then
      raise exception 'A check-in cannot be dated in the future' using errcode = '22023', hint = 'future_date';
    elsif new.reading_date < v_today - app.setting_int('backfill_days') then
      raise exception 'That day is closed for new check-ins' using errcode = '22023', hint = 'day_closed';
    end if;
  elsif (new.pages_read, new.phone_distracted) is distinct from (old.pages_read, old.phone_distracted)
    and old.reading_date < v_today - app.setting_int('edit_window_days') then
    raise exception 'That check-in can no longer be changed' using errcode = '22023', hint = 'day_closed';
  end if;
  return new;
end $$;
create trigger reading_window before insert or update on public.reading_check_ins
  for each row execute function app.check_reading_window();

-- ------------------------------------------------------ row level security
alter table public.profiles            enable row level security;
alter table public.reading_check_ins   enable row level security;
alter table public.books               enable row level security;
alter table public.learning_entries    enable row level security;
alter table public.community_goals     enable row level security;
alter table public.weekly_challenges   enable row level security;
alter table public.challenge_responses enable row level security;
alter table public.app_settings        enable row level security;
alter table app.rate_limits            enable row level security;

create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Administrators have no direct access to check-ins. They read totals through
-- functions that leave out reflections and book names.
create policy "own check-ins" on public.reading_check_ins for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "read own books" on public.books for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own books" on public.books for insert to authenticated
  with check (user_id = (select auth.uid()) and (select app.flag('feature_books')));
create policy "edit own books" on public.books for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select app.flag('feature_books')));
create policy "remove own books" on public.books for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "read own entries" on public.learning_entries for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own entries" on public.learning_entries for insert to authenticated
  with check (user_id = (select auth.uid())
    and (select app.flag('feature_learning') or app.flag('feature_vocabulary')));
create policy "edit own entries" on public.learning_entries for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "remove own entries" on public.learning_entries for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "admins manage goals" on public.community_goals for all to authenticated
  using ((select app.is_admin())) with check ((select app.is_admin()));
create policy "admins manage challenges" on public.weekly_challenges for all to authenticated
  using ((select app.is_admin())) with check ((select app.is_admin()));

create policy "read own responses" on public.challenge_responses for select to authenticated
  using (user_id = (select auth.uid()));
create policy "withdraw own responses" on public.challenge_responses for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "members read settings" on public.app_settings for select to authenticated using (true);
create policy "admins change settings" on public.app_settings for update to authenticated
  using ((select app.is_admin())) with check ((select app.is_admin()));

-- ------------------------------------------------------------------ grants
-- Supabase grants every table to anon and authenticated by default. Start from
-- nothing, then allow only what the application uses, column by column where a
-- column (role, owner, moderation status) must not be writable.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, timezone, onboarded_at) on public.profiles to authenticated;

grant select, delete on public.reading_check_ins to authenticated;
grant insert (reading_date, pages_read, phone_distracted, book_name, reflection) on public.reading_check_ins to authenticated;
grant update (pages_read, phone_distracted, book_name, reflection) on public.reading_check_ins to authenticated;

grant select, delete on public.books to authenticated;
grant insert (title, author, status, started_at, completed_at) on public.books to authenticated;
grant update (title, author, status, started_at, completed_at) on public.books to authenticated;

grant select, delete on public.learning_entries to authenticated;
grant insert (check_in_id, entry_type, content, entry_date, related_book_id) on public.learning_entries to authenticated;
grant update (content, entry_date, related_book_id) on public.learning_entries to authenticated;

grant select, delete on public.community_goals, public.weekly_challenges to authenticated;
grant insert (title, description, target_pages, start_date, end_date, weekly_focus, status) on public.community_goals to authenticated;
grant update (title, description, target_pages, start_date, end_date, weekly_focus, status) on public.community_goals to authenticated;
grant insert (title, description, start_date, end_date, status) on public.weekly_challenges to authenticated;
grant update (title, description, start_date, end_date, status) on public.weekly_challenges to authenticated;

grant select, delete on public.challenge_responses to authenticated;
grant select on public.app_settings to authenticated;
grant update (setting_value) on public.app_settings to authenticated;

grant all on all tables in schema public to service_role;

revoke execute on all functions in schema app from public;
grant usage on schema app to authenticated;
-- Needed by the policies above. Neither function reveals anything about others.
grant execute on function app.is_admin(), app.flag(text) to authenticated;

alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
