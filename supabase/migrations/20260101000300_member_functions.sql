-- BookBully: functions the member portal calls through the Data API.

-- Creates or corrects the check-in for one day. The unique constraint makes the
-- upsert safe under double submits. Runs as the member, so RLS still applies.
create function public.save_check_in(
  p_date date, p_pages int, p_distracted boolean,
  p_book text default null, p_reflection text default null, p_word text default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.reading_check_ins as c (reading_date, pages_read, phone_distracted, book_name, reflection)
  values (p_date, p_pages, case when p_pages > 0 then p_distracted end,
          nullif(btrim(p_book), ''), nullif(btrim(p_reflection), ''))
  on conflict (user_id, reading_date) do update
    set pages_read = excluded.pages_read, phone_distracted = excluded.phone_distracted,
        book_name = excluded.book_name, reflection = excluded.reflection
  returning c.id into v_id;

  if app.flag('feature_vocabulary') then
    if nullif(btrim(p_word), '') is null then
      delete from public.learning_entries where check_in_id = v_id and entry_type = 'vocabulary';
    else
      insert into public.learning_entries (check_in_id, entry_type, content, entry_date)
      values (v_id, 'vocabulary', btrim(p_word), p_date)
      on conflict (check_in_id, entry_type) where check_in_id is not null
      do update set content = excluded.content;
    end if;
  end if;
  return v_id;
end $$;

-- Everything on the personal dashboard that is a calculated figure.
create function public.get_my_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_today date;
  r jsonb;
begin
  if v_user is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  v_today := app.today_for(v_user);
  select jsonb_build_object(
    'today', v_today,
    'daily_goal', app.setting_int('daily_page_goal'),
    'weekly_goal', app.setting_int('weekly_page_goal'),
    'total_pages', (select coalesce(sum(pages_read), 0) from public.reading_check_ins where user_id = v_user),
    'week_pages', (select coalesce(sum(pages_read), 0) from public.reading_check_ins
                   where user_id = v_user and reading_date between v_today - 6 and v_today),
    'streak', app.current_streak(v_user),
    'week_goal_days', c.goal_days, 'week_eligible_days', c.eligible_days, 'week_consistency', c.pct,
    'free_sessions', f.free_sessions, 'distracted_sessions', f.distracted_sessions, 'focus_pct', f.pct,
    'reflections', (select count(*) from public.reading_check_ins where user_id = v_user and reflection is not null)
                 + (select count(*) from public.learning_entries where user_id = v_user and entry_type = 'reflection'),
    'words', (select count(*) from public.learning_entries where user_id = v_user and entry_type = 'vocabulary')
  ) into r
  from app.consistency(v_user, v_today - 6, v_today) c,
       app.focus(v_user, '-infinity', 'infinity') f;
  return r;
end $$;

-- Aggregates only. No identifiers, names or individual rows leave this function.
create function public.get_community_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_today date;
  g public.community_goals;
  r jsonb;
begin
  if v_user is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  v_today := app.today_for(v_user);
  -- The running goal, or else the next one to start.
  select * into g from public.community_goals
  where status = 'active' and end_date >= v_today order by start_date limit 1;
  if g.id is null then return null; end if;
  select jsonb_build_object(
    'title', g.title, 'description', g.description, 'weekly_focus', g.weekly_focus,
    'target_pages', g.target_pages, 'start_date', g.start_date, 'end_date', g.end_date,
    'has_started', g.start_date <= v_today, 'days_left', g.end_date - v_today + 1,
    'readers', p.readers, 'pages', p.pages,
    'my_pages', (select coalesce(sum(pages_read), 0) from public.reading_check_ins
                 where user_id = v_user and reading_date between g.start_date and g.end_date)
  ) into r from app.goal_progress(g.id) p;
  return r;
end $$;

-- Published challenges with approved responses. Authors are never included.
create function public.get_active_challenge() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_today date;
  c public.weekly_challenges;
begin
  if v_user is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if not app.flag('feature_challenges') then return null; end if;
  v_today := app.today_for(v_user);
  select * into c from public.weekly_challenges
  where status = 'published' and v_today between start_date and end_date order by start_date desc limit 1;
  if c.id is null then return null; end if;
  return jsonb_build_object(
    'id', c.id, 'title', c.title, 'description', c.description, 'end_date', c.end_date,
    'mine', (select jsonb_build_object('id', id, 'response', response, 'status', status)
             from public.challenge_responses where challenge_id = c.id and user_id = v_user),
    'approved', (select coalesce(jsonb_agg(response order by md5(id::text)), '[]')
                 from (select id, response from public.challenge_responses
                       where challenge_id = c.id and status = 'approved'
                       order by moderated_at desc limit 50) a));
end $$;

create function public.submit_challenge_response(p_challenge uuid, p_response text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if not app.flag('feature_challenges') or not exists (
    select 1 from public.weekly_challenges where id = p_challenge and status = 'published'
      and app.today_for(v_user) between start_date and end_date) then
    raise exception 'This challenge is not open' using errcode = '22023';
  end if;
  insert into public.challenge_responses (challenge_id, user_id, response)
  values (p_challenge, v_user, btrim(p_response));
end $$;

-- Journal: check-in reflections and standalone entries in one list. Reflections
-- are read from the check-in itself, never copied.
create view public.my_learning with (security_invoker = true) as
  select c.id, 'check_in'::text as source, 'reflection'::text as entry_type, c.reflection as content,
         c.reading_date as entry_date, null::uuid as related_book_id, c.book_name
  from public.reading_check_ins c where c.reflection is not null
  union all
  select e.id, 'entry', e.entry_type, e.content, e.entry_date, e.related_book_id, b.title
  from public.learning_entries e left join public.books b on b.id = e.related_book_id;
revoke all on public.my_learning from anon, authenticated;
grant select on public.my_learning to authenticated;

-- Permanently deletes the caller. Every private record goes with it.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if app.is_admin() and (select count(*) from public.profiles where role = 'admin') = 1 then
    raise exception 'The only administrator cannot be deleted' using errcode = '22023', hint = 'last_admin';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Rate limiting for public endpoints. Only the server's secret key may call it.
create function public.consume_rate_limit(p_bucket text, p_limit int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits int;
begin
  delete from app.rate_limits where window_start < now() - interval '1 day';
  insert into app.rate_limits as r (bucket, window_start) values (p_bucket, v_start)
  on conflict (bucket, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  return v_hits <= p_limit;
end $$;

revoke execute on function
  public.save_check_in(date, int, boolean, text, text, text), public.get_my_stats(), public.get_community_stats(),
  public.get_active_challenge(), public.submit_challenge_response(uuid, text), public.delete_my_account(),
  public.consume_rate_limit(text, int, int)
from public, anon, authenticated;
grant execute on function
  public.save_check_in(date, int, boolean, text, text, text), public.get_my_stats(), public.get_community_stats(),
  public.get_active_challenge(), public.submit_challenge_response(uuid, text), public.delete_my_account()
to authenticated;
grant execute on function public.consume_rate_limit(text, int, int) to service_role;
