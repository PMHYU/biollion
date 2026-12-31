create table public.inbox_dismissed (
  prompt_id uuid not null references public.prompts (id) on delete cascade,
  text_key text not null,
  dismissed_at timestamptz not null default now(),
  primary key (prompt_id, text_key)
);
alter table public.inbox_dismissed enable row level security;
create policy "admins manage inbox" on public.inbox_dismissed
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant all on public.inbox_dismissed to service_role;
grant select, insert, update, delete on public.inbox_dismissed to authenticated;

create index if not exists daily_submissions_rejected_idx
  on public.daily_submissions (prompt_id) where accepted = false and answer_id is null;
create index if not exists daily_run_items_prompt_all_idx on public.daily_run_items (prompt_id);
