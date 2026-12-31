create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 3 and 16),
  is_admin boolean not null default false,
  is_banned boolean not null default false,
  current_streak int not null default 0,
  best_streak int not null default 0,
  last_daily_date date,
  created_at timestamptz not null default now()
);
create unique index profiles_nickname_lower_key on public.profiles (lower(nickname));

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
$$;

create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  content_id text unique,
  text text not null,
  theme char(1) not null check (theme in ('A', 'B', 'C', 'D')),
  subtopic text not null,
  level text not null check (level in ('SL', 'HL')),
  active boolean not null default true,
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger prompts_updated_at before update on public.prompts
  for each row execute function public.set_updated_at();

create table public.prompt_answers (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null references public.prompts (id) on delete cascade,
  slug text not null,
  canonical text not null,
  aliases text[] not null default '{}',
  exact_aliases text[] not null default '{}',
  exact_only boolean not null default false,
  prior_popularity int not null check (prior_popularity between 1 and 5),
  note text,
  created_at timestamptz not null default now(),
  unique (prompt_id, slug)
);
create index prompt_answers_prompt_idx on public.prompt_answers (prompt_id);

create table public.prompt_near_misses (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null references public.prompts (id) on delete cascade,
  text text not null,
  unique (prompt_id, text)
);

create table public.daily_sets (
  date date primary key,
  prompt_ids uuid[] not null check (cardinality(prompt_ids) = 7),
  auto_picked boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.daily_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  total_points int not null default 0,
  unique (user_id, date)
);
create index daily_runs_date_idx on public.daily_runs (date);

create table public.daily_run_items (
  run_id uuid not null references public.daily_runs (id) on delete cascade,
  position int not null check (position between 1 and 7),
  prompt_id uuid not null references public.prompts (id),
  served_at timestamptz,
  answer_id uuid references public.prompt_answers (id) on delete set null,
  tier text,
  points int not null default 0,
  attempts int not null default 0,
  primary key (run_id, position)
);

create table public.daily_submissions (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.daily_runs (id) on delete cascade,
  prompt_id uuid not null references public.prompts (id),
  position int not null,
  raw_text text not null,
  answer_id uuid references public.prompt_answers (id) on delete set null,
  accepted boolean not null,
  was_fuzzy boolean not null default false,
  tier text,
  points int not null default 0,
  share numeric,
  created_at timestamptz not null default now()
);
create index daily_submissions_run_idx on public.daily_submissions (run_id);
create index daily_submissions_prompt_idx on public.daily_submissions (prompt_id, created_at);

create table public.study_questions (
  id uuid primary key default gen_random_uuid(),
  content_id text unique,
  question text not null,
  theme char(1) not null check (theme in ('A', 'B', 'C', 'D')),
  subtopic text not null,
  level text not null check (level in ('SL', 'HL')),
  answer_canonical text not null,
  aliases text[] not null default '{}',
  exact_aliases text[] not null default '{}',
  exact_only boolean not null default false,
  near_misses text[] not null default '{}',
  explanation text not null,
  active boolean not null default true,
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index study_questions_filter_idx on public.study_questions (active, theme, subtopic, level);
create trigger study_questions_updated_at before update on public.study_questions
  for each row execute function public.set_updated_at();

create table public.study_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.study_questions (id) on delete cascade,
  raw_text text not null default '',
  correct boolean not null,
  timed_out boolean not null default false,
  created_at timestamptz not null default now()
);
create index study_attempts_user_idx on public.study_attempts (user_id, created_at desc);

create table public.creatures (
  id text primary key,
  name text not null,
  unlock_streak int not null unique,
  fact text not null,
  svg_key text not null
);

create table public.user_creatures (
  user_id uuid not null references public.profiles (id) on delete cascade,
  creature_id text not null references public.creatures (id),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, creature_id)
);

alter table public.profiles enable row level security;
alter table public.prompts enable row level security;
alter table public.prompt_answers enable row level security;
alter table public.prompt_near_misses enable row level security;
alter table public.daily_sets enable row level security;
alter table public.daily_runs enable row level security;
alter table public.daily_run_items enable row level security;
alter table public.daily_submissions enable row level security;
alter table public.study_questions enable row level security;
alter table public.study_attempts enable row level security;
alter table public.creatures enable row level security;
alter table public.user_creatures enable row level security;

create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));

create policy "read own runs" on public.daily_runs
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "read own run items" on public.daily_run_items
  for select to authenticated using (
    exists (select 1 from public.daily_runs r where r.id = run_id and r.user_id = (select auth.uid()))
    or (select public.is_admin())
  );

create policy "read own submissions" on public.daily_submissions
  for select to authenticated using (
    exists (select 1 from public.daily_runs r where r.id = run_id and r.user_id = (select auth.uid()))
    or (select public.is_admin())
  );

create policy "read own study attempts" on public.study_attempts
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "read own creatures" on public.user_creatures
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "anyone reads creatures" on public.creatures
  for select to anon, authenticated using (true);

create policy "admins manage prompts" on public.prompts
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage prompt answers" on public.prompt_answers
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage near misses" on public.prompt_near_misses
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage daily sets" on public.daily_sets
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage study questions" on public.study_questions
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage creatures" on public.creatures
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
