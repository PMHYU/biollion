alter table public.daily_runs add column if not exists dive_number int;

alter table public.daily_run_items
  add constraint daily_run_items_tier_check
  check (tier is null or tier in ('hadal', 'abyssal', 'midnight', 'twilight', 'sunlit', 'surface', 'miss'));

create index if not exists daily_run_items_prompt_idx on public.daily_run_items (prompt_id) where answer_id is not null;

create or replace function public.finish_daily_run(p_run_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run public.daily_runs%rowtype;
  v_profile public.profiles%rowtype;
  v_total int;
  v_open int;
  v_streak int;
  v_new text[];
begin
  select * into v_run from public.daily_runs where id = p_run_id for update;
  if not found then
    raise exception 'run not found';
  end if;

  if v_run.finished_at is not null then
    select current_streak into v_streak from public.profiles where id = v_run.user_id;
    return jsonb_build_object('alreadyFinished', true, 'total', v_run.total_points,
                              'streak', v_streak, 'newCreatures', '[]'::jsonb);
  end if;

  update public.daily_run_items
     set tier = 'miss', points = 0
   where run_id = p_run_id and tier is null and served_at is not null
     and served_at + interval '27 seconds' < now();

  select count(*) into v_open from public.daily_run_items where run_id = p_run_id and tier is null;
  if v_open > 0 then
    raise exception 'run not complete';
  end if;

  select coalesce(sum(points), 0) into v_total from public.daily_run_items where run_id = p_run_id;
  update public.daily_runs set finished_at = now(), total_points = v_total where id = p_run_id;

  select * into v_profile from public.profiles where id = v_run.user_id for update;
  if v_profile.last_daily_date = v_run.date then
    v_streak := v_profile.current_streak;
  elsif v_profile.last_daily_date = v_run.date - 1 then
    v_streak := v_profile.current_streak + 1;
  else
    v_streak := 1;
  end if;

  update public.profiles
     set current_streak = v_streak,
         best_streak = greatest(best_streak, v_streak),
         last_daily_date = greatest(coalesce(last_daily_date, v_run.date), v_run.date)
   where id = v_run.user_id;

  with ins as (
    insert into public.user_creatures (user_id, creature_id)
    select v_run.user_id, c.id from public.creatures c where c.unlock_streak <= v_streak
    on conflict do nothing
    returning creature_id
  )
  select coalesce(array_agg(creature_id), '{}') into v_new from ins;

  return jsonb_build_object('alreadyFinished', false, 'total', v_total, 'streak', v_streak,
                            'newCreatures', to_jsonb(v_new));
end $$;

revoke execute on function public.finish_daily_run(uuid) from public, anon, authenticated;
grant execute on function public.finish_daily_run(uuid) to service_role;
