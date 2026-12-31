alter table public.daily_run_items drop constraint if exists daily_run_items_tier_check;

update public.daily_run_items set tier = case tier
  when 'hadal' then 'mrharts'
  when 'abyssal' then 'deepcut'
  when 'midnight' then 'rare'
  when 'twilight' then 'schooler'
  when 'sunlit' then 'goldfish'
  when 'surface' then 'plankton'
  else tier end
where tier is not null;

update public.daily_submissions set tier = case tier
  when 'hadal' then 'mrharts'
  when 'abyssal' then 'deepcut'
  when 'midnight' then 'rare'
  when 'twilight' then 'schooler'
  when 'sunlit' then 'goldfish'
  when 'surface' then 'plankton'
  else tier end
where tier is not null;

alter table public.daily_run_items
  add constraint daily_run_items_tier_check
  check (tier is null or tier in ('mrharts', 'deepcut', 'rare', 'schooler', 'goldfish', 'plankton', 'miss'));
