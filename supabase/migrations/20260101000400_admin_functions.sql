-- BookBully: founder portal functions. Each one checks the caller's role itself,
-- so calling the Data API directly gives a member nothing.

create function app.admin_tz() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select timezone from public.profiles where id = auth.uid()), 'UTC');
$$;

create function public.admin_overview(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  tz text := app.admin_tz();
  v_total int;
  r jsonb;
begin
  perform app.assert_admin();
  select count(*) into v_total from public.profiles;
  select jsonb_build_object(
    'total_members', v_total,
    'new_members', (select count(*) from public.profiles where (created_at at time zone tz)::date between p_from and p_to),
    'active_reader_days', app.setting_int('active_reader_days'),
    'active_readers', (select count(distinct user_id) from public.reading_check_ins
        where pages_read > 0 and reading_date > app.today_for(user_id) - app.setting_int('active_reader_days')),
    'pages', coalesce(sum(c.pages_read), 0),
    'check_ins', count(c.id),
    'readers', count(distinct c.user_id) filter (where c.pages_read > 0),
    'goal_days', count(c.id) filter (where c.pages_read >= app.setting_int('daily_page_goal')),
    'free_sessions', count(c.id) filter (where c.pages_read > 0 and not c.phone_distracted),
    'sessions', count(c.id) filter (where c.pages_read > 0),
    'goal', (select jsonb_build_object('title', g.title, 'target_pages', g.target_pages, 'pages', p.pages,
                                       'readers', p.readers, 'end_date', g.end_date)
             from public.community_goals g, app.goal_progress(g.id) p
             where g.status = 'active' and (now() at time zone tz)::date between g.start_date and g.end_date),
    'pending_responses', (select count(*) from public.challenge_responses where status = 'pending')
  ) into r from public.reading_check_ins c where c.reading_date between p_from and p_to;
  return r;
end $$;

create function public.admin_daily_series(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare tz text := app.admin_tz(); r jsonb;
begin
  perform app.assert_admin();
  if p_to - p_from > 731 then raise exception 'Choose a range of two years or less' using errcode = '22023'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.day), '[]') into r from (
    select d::date as day, coalesce(reg.n, 0) as registrations,
           coalesce(c.readers, 0) as readers, coalesce(c.pages, 0) as pages, coalesce(c.check_ins, 0) as check_ins,
           coalesce(c.goal_met, 0) as goal_met, coalesce(c.sessions, 0) as sessions, coalesce(c.free_sessions, 0) as free_sessions
    from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d
    left join (select (created_at at time zone tz)::date as day, count(*) as n from public.profiles group by 1) reg on reg.day = d::date
    left join (select reading_date, count(distinct user_id) filter (where pages_read > 0) as readers, sum(pages_read) as pages,
                      count(*) as check_ins, count(*) filter (where pages_read >= app.setting_int('daily_page_goal')) as goal_met,
                      count(*) filter (where pages_read > 0) as sessions,
                      count(*) filter (where pages_read > 0 and not phone_distracted) as free_sessions
               from public.reading_check_ins where reading_date between p_from and p_to group by 1) c on c.reading_date = d::date
  ) x;
  return r;
end $$;

-- Calendar weeks, Monday to Sunday.
create function public.admin_weekly_engagement(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare tz text := app.admin_tz(); r jsonb;
begin
  perform app.assert_admin();
  if p_to - p_from > 731 then raise exception 'Choose a range of two years or less' using errcode = '22023'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.week), '[]') into r from (
    select w::date as week,
      (select count(distinct user_id) from public.reading_check_ins c
        where c.pages_read > 0 and c.reading_date between greatest(w::date, p_from) and least(w::date + 6, p_to)) as readers,
      (select count(*) from public.reading_check_ins c
        where c.reading_date between greatest(w::date, p_from) and least(w::date + 6, p_to)) as check_ins,
      (select count(*) from public.challenge_responses q
        where (q.created_at at time zone tz)::date between greatest(w::date, p_from) and least(w::date + 6, p_to)) as responses
    from generate_series(date_trunc('week', p_from::timestamp), p_to::timestamp, interval '7 days') w
  ) x;
  return r;
end $$;

-- Funnel for members who registered in the range.
create function public.admin_funnel(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare tz text := app.admin_tz(); r jsonb;
begin
  perform app.assert_admin();
  select jsonb_build_object(
    'registered', count(*),
    'verified', count(*) filter (where u.email_confirmed_at is not null),
    'onboarded', count(*) filter (where p.onboarded_at is not null),
    'first_reading', count(*) filter (where n.days >= 1),
    'three_days', count(*) filter (where n.days >= 3)) into r
  from public.profiles p join auth.users u on u.id = p.id
  left join lateral (select count(*) as days from public.reading_check_ins c
                     where c.user_id = p.id and c.pages_read > 0) n on true
  where (p.created_at at time zone tz)::date between p_from and p_to;
  return r;
end $$;

-- Week N retention: of the members who registered in the range and whose Nth week
-- has fully passed, the share with a reading session on days 7N to 7N+6 after joining.
create function public.admin_retention(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare tz text := app.admin_tz(); r jsonb;
begin
  perform app.assert_admin();
  with cohort as (
    select id, (created_at at time zone timezone)::date as joined, app.today_for(id) as today
    from public.profiles where (created_at at time zone tz)::date between p_from and p_to
  )
  select jsonb_agg(to_jsonb(x) order by x.week) into r from (
    select n as week, count(c.id) as members,
           count(c.id) filter (where exists (
             select 1 from public.reading_check_ins k where k.user_id = c.id and k.pages_read > 0
               and k.reading_date between c.joined + 7 * n and c.joined + 7 * n + 6)) as retained
    from generate_series(1, 8) n left join cohort c on c.today > c.joined + 7 * n + 6
    group by n
  ) x;
  return r;
end $$;

create function app.member_rows(p_search text, p_status text)
returns table (id uuid, full_name text, email text, registered_on date, last_check_in date, total_pages bigint, is_active boolean, role text)
language sql stable security definer set search_path = '' as $$
  select * from (
    select p.id, p.full_name, u.email::text, (p.created_at at time zone app.admin_tz())::date,
           a.last_date, coalesce(a.pages, 0)::bigint,
           coalesce(a.last_session > app.today_for(p.id) - app.setting_int('active_reader_days'), false) as is_active, p.role
    from public.profiles p join auth.users u on u.id = p.id
    left join (select user_id, max(reading_date) as last_date, sum(pages_read) as pages,
                      max(reading_date) filter (where pages_read > 0) as last_session
               from public.reading_check_ins group by user_id) a on a.user_id = p.id
    where p_search is null or p_search = ''
       or strpos(lower(p.full_name), lower(p_search)) > 0 or strpos(lower(u.email), lower(p_search)) > 0
  ) m where p_status is null or p_status not in ('active', 'inactive') or m.is_active = (p_status = 'active');
$$;

-- Consistency here covers the last 30 days.
create function public.admin_members(p_search text default null, p_status text default null,
                                     p_sort text default 'newest', p_limit int default 20, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  perform app.assert_admin();
  with m as (select * from app.member_rows(p_search, p_status)),
  page as (
    select m.*, row_number() over (order by
        case when p_sort = 'name' then lower(m.full_name) end,
        case when p_sort = 'pages' then m.total_pages end desc nulls last,
        case when p_sort = 'last' then m.last_check_in end desc nulls last,
        m.registered_on desc, m.id) as rn
    from m order by rn limit least(greatest(p_limit, 1), 1000) offset greatest(p_offset, 0)
  )
  select jsonb_build_object('total', (select count(*) from m),
    'rows', coalesce(jsonb_agg(to_jsonb(page) - 'rn' || jsonb_build_object(
        'streak', app.current_streak(page.id), 'consistency', c.pct) order by rn), '[]')) into r
  from page, app.consistency(page.id, app.today_for(page.id) - 29, app.today_for(page.id)) c;
  return r;
end $$;

-- Activity for one member. Reflections, words and book names are left out: they
-- are private to the member.
create function public.admin_member_detail(p_member uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; v_today date := app.today_for(p_member);
begin
  perform app.assert_admin();
  select jsonb_build_object(
    'id', p.id, 'full_name', p.full_name, 'email', u.email, 'role', p.role, 'timezone', p.timezone,
    'created_at', p.created_at, 'verified', u.email_confirmed_at is not null, 'onboarded', p.onboarded_at is not null,
    'today', v_today, 'streak', app.current_streak(p.id),
    'total_pages', (select coalesce(sum(pages_read), 0) from public.reading_check_ins where user_id = p.id),
    'consistency', c.pct, 'focus_pct', f.pct,
    'days', (select coalesce(jsonb_agg(jsonb_build_object('reading_date', reading_date, 'pages_read', pages_read,
                 'phone_distracted', phone_distracted) order by reading_date desc), '[]')
             from public.reading_check_ins where user_id = p.id and reading_date > v_today - 30)) into r
  from public.profiles p join auth.users u on u.id = p.id,
       app.consistency(p_member, v_today - 29, v_today) c, app.focus(p_member, '-infinity', 'infinity') f
  where p.id = p_member;
  return r;
end $$;

create function public.admin_goals() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  perform app.assert_admin();
  select coalesce(jsonb_agg(to_jsonb(g) - 'created_by' || jsonb_build_object('readers', p.readers, 'pages', p.pages)
                            order by g.start_date desc), '[]') into r
  from public.community_goals g, app.goal_progress(g.id) p;
  return r;
end $$;

create function public.admin_responses(p_status text default null, p_limit int default 50, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  perform app.assert_admin();
  select jsonb_build_object(
    'total', (select count(*) from public.challenge_responses where p_status is null or status = p_status),
    'rows', coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]')) into r from (
    select q.id, q.response, q.status, q.created_at, c.title as challenge
    from public.challenge_responses q join public.weekly_challenges c on c.id = q.challenge_id
    where p_status is null or q.status = p_status
    order by q.created_at desc limit least(greatest(p_limit, 1), 1000) offset greatest(p_offset, 0)) x;
  return r;
end $$;

create function public.moderate_response(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.assert_admin();
  if p_status is null or p_status not in ('approved', 'rejected') then raise exception 'Unknown status' using errcode = '22023'; end if;
  update public.challenge_responses set status = p_status, moderated_by = auth.uid(), moderated_at = now() where id = p_id;
  if not found then raise exception 'Response not found' using errcode = 'P0002'; end if;
end $$;

-- Reading rows for export. Members are identified by id only.
create function public.admin_export_reading(p_from date, p_to date, p_limit int, p_offset int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  perform app.assert_admin();
  select coalesce(jsonb_agg(to_jsonb(x) order by x.reading_date, x.member_id), '[]') into r from (
    select user_id as member_id, reading_date, pages_read, phone_distracted,
           pages_read >= app.setting_int('daily_page_goal') as goal_met
    from public.reading_check_ins where reading_date between p_from and p_to
    order by reading_date, user_id limit least(greatest(p_limit, 1), 5000) offset greatest(p_offset, 0)) x;
  return r;
end $$;

-- Run by the database owner only (SQL editor or migration). See docs/founder-setup.md.
create function app.grant_admin(p_email text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(btrim(p_email)) and email_confirmed_at is not null;
  if v_id is null then raise exception 'No verified account uses that email address'; end if;
  update public.profiles set role = 'admin' where id = v_id;
  return 'Administrator access granted';
end $$;

create function app.revoke_admin(p_email text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set role = 'member'
  where id = (select id from auth.users where lower(email) = lower(btrim(p_email)));
  if not found then raise exception 'No account uses that email address'; end if;
  return 'Administrator access removed';
end $$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like 'admin\_%' or p.proname = 'moderate_response') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
revoke execute on function app.admin_tz(), app.member_rows(text, text), app.grant_admin(text), app.revoke_admin(text) from public;
