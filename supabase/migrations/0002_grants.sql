grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on
  public.profiles, public.daily_runs, public.daily_run_items, public.daily_submissions,
  public.study_attempts, public.user_creatures, public.creatures
to authenticated;
grant select, insert, update, delete on
  public.prompts, public.prompt_answers, public.prompt_near_misses, public.daily_sets,
  public.study_questions, public.creatures
to authenticated;
grant select on public.creatures to anon;
grant execute on function public.is_admin() to authenticated;

revoke all on public._migrations from anon, authenticated;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
