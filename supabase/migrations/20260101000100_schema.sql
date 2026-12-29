-- BookBully: core schema.
-- Reading totals are never stored. Every figure in the product is calculated
-- from reading_check_ins, so an edited entry can never be counted twice.

-- Internal helpers live in "app", which is not exposed through the Data API.
create schema if not exists app;
revoke all on schema app from public;

create function app.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  full_name    text not null check (char_length(btrim(full_name)) between 1 and 120),
  role         text not null default 'member' check (role in ('member', 'admin')),
  timezone     text not null default 'UTC',
  onboarded_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index profiles_created_at_idx on public.profiles (created_at);

create function app.is_valid_timezone(tz text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = tz);
$$;

create function app.check_profile_timezone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_valid_timezone(new.timezone) then
    raise exception 'Unknown time zone' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger profiles_timezone before insert or update of timezone on public.profiles
  for each row execute function app.check_profile_timezone();

-- A profile is created with every auth user. The role is never read from the
-- sign-up metadata, which is under the control of the person signing up.
create function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120);
  v_tz   text := coalesce(new.raw_user_meta_data ->> 'timezone', 'UTC');
begin
  if v_name = '' then v_name := 'Reader'; end if;
  if not app.is_valid_timezone(v_tz) then v_tz := 'UTC'; end if;
  insert into public.profiles (id, full_name, timezone) values (new.id, v_name, v_tz);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function app.handle_new_user();

-- ------------------------------------------------------- reading_check_ins
create table public.reading_check_ins (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reading_date     date not null,
  -- 2,000 is a sanity limit that protects the shared community total from typos.
  pages_read       integer not null check (pages_read between 0 and 2000),
  phone_distracted boolean,
  book_name        text check (char_length(book_name) <= 200),
  reflection       text check (char_length(reflection) <= 4000),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint one_check_in_per_day unique (user_id, reading_date),
  constraint check_in_owner unique (id, user_id),
  -- The distraction answer is required whenever there was a reading session.
  constraint distraction_answered check (pages_read = 0 or phone_distracted is not null)
);
create index reading_check_ins_date_idx on public.reading_check_ins (reading_date, user_id);

-- ------------------------------------------------------------------- books
create table public.books (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 200),
  author       text check (char_length(author) <= 200),
  status       text not null default 'reading' check (status in ('reading', 'completed')),
  started_at   date not null default current_date,
  completed_at date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint book_owner unique (id, user_id),
  constraint completed_has_date check ((status = 'completed') = (completed_at is not null))
);
create index books_user_idx on public.books (user_id, status);

-- -------------------------------------------------------- learning_entries
create table public.learning_entries (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  check_in_id     uuid,
  entry_type      text not null check (entry_type in ('reflection', 'vocabulary')),
  content         text not null check (char_length(btrim(content)) between 1 and 4000),
  entry_date      date not null default current_date,
  related_book_id uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- Composite keys stop an entry from pointing at another member's rows.
  foreign key (check_in_id, user_id) references public.reading_check_ins (id, user_id)
    on delete set null (check_in_id),
  foreign key (related_book_id, user_id) references public.books (id, user_id)
    on delete set null (related_book_id)
);
create index learning_entries_user_idx on public.learning_entries (user_id, entry_date desc);
create index learning_entries_book_idx on public.learning_entries (related_book_id);
-- A check-in contributes at most one entry of each type.
create unique index learning_entries_check_in_idx on public.learning_entries (check_in_id, entry_type)
  where check_in_id is not null;

-- --------------------------------------------------------- community_goals
create table public.community_goals (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(btrim(title)) between 1 and 120),
  description  text check (char_length(description) <= 1000),
  target_pages integer not null check (target_pages between 1 and 100000000),
  start_date   date not null,
  end_date     date not null,
  weekly_focus text check (char_length(weekly_focus) <= 500),
  status       text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  created_by   uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint goal_dates check (end_date >= start_date and end_date - start_date <= 366),
  constraint no_overlapping_active_goals
    exclude using gist (daterange(start_date, end_date, '[]') with &&) where (status = 'active')
);
create index community_goals_created_by_idx on public.community_goals (created_by);

-- ------------------------------------------------------- weekly_challenges
create table public.weekly_challenges (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 2000),
  start_date  date not null,
  end_date    date not null,
  status      text not null default 'draft' check (status in ('draft', 'published')),
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint challenge_dates check (end_date >= start_date)
);
create index weekly_challenges_created_by_idx on public.weekly_challenges (created_by);

create table public.challenge_responses (
  id           uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.weekly_challenges (id) on delete cascade,
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  response     text not null check (char_length(btrim(response)) between 1 and 1500),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  moderated_by uuid references public.profiles (id) on delete set null,
  moderated_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint one_response_per_challenge unique (challenge_id, user_id)
);
create index challenge_responses_status_idx on public.challenge_responses (status, created_at);
create index challenge_responses_user_idx on public.challenge_responses (user_id);
create index challenge_responses_moderator_idx on public.challenge_responses (moderated_by);

-- ------------------------------------------------------------ app_settings
-- Business rules and feature flags. Signed-in members can read this table, so
-- never put a secret in it.
create table public.app_settings (
  setting_key   text primary key,
  setting_value jsonb not null,
  updated_at    timestamptz not null default now()
);

insert into public.app_settings (setting_key, setting_value) values
  ('daily_page_goal',      '10'),
  ('weekly_page_goal',     '70'),
  ('active_reader_days',   '7'),
  ('backfill_days',        '1'),
  ('edit_window_days',     '30'),
  ('feature_book_name',    'true'),
  ('feature_books',        'false'),
  ('feature_learning',     'false'),
  ('feature_vocabulary',   'false'),
  ('feature_challenges',   'false');

create function app.check_setting() returns trigger
language plpgsql set search_path = '' as $$
declare n numeric;
begin
  if new.setting_key <> old.setting_key then
    raise exception 'Setting keys cannot be renamed' using errcode = '22023';
  end if;
  if new.setting_key like 'feature\_%' then
    if jsonb_typeof(new.setting_value) <> 'boolean' then
      raise exception 'Feature flags must be true or false' using errcode = '22023';
    end if;
  else
    if jsonb_typeof(new.setting_value) <> 'number' then
      raise exception 'This setting must be a whole number' using errcode = '22023';
    end if;
    n := (new.setting_value #>> '{}')::numeric;
    if n <> trunc(n) or n < (case when new.setting_key = 'backfill_days' then 0 else 1 end) or n > 1000 then
      raise exception 'This setting must be a whole number in range' using errcode = '22023';
    end if;
  end if;
  return new;
end $$;
create trigger app_settings_check before update on public.app_settings
  for each row execute function app.check_setting();

-- ----------------------------------------------------------- rate_limits
create table app.rate_limits (
  bucket       text not null,
  window_start timestamptz not null,
  hits         integer not null default 1,
  primary key (bucket, window_start)
);

do $$
declare t text;
begin
  foreach t in array array['profiles','reading_check_ins','books','learning_entries','community_goals',
                           'weekly_challenges','challenge_responses','app_settings'] loop
    execute format('create trigger set_updated_at before update on public.%I
                    for each row execute function app.set_updated_at()', t);
  end loop;
end $$;
