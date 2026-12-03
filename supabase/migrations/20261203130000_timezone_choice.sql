-- Batch 14: the learner can pin a timezone. While timezone_auto is true the app
-- keeps profiles.timezone equal to the browser's zone; a manual choice sets it
-- false, and the browser no longer overwrites it (a VPN or a wrong device zone
-- would otherwise move the day boundary and the reminder window).
begin;

alter table public.profiles
  add column if not exists timezone_auto boolean not null default true;

comment on column public.profiles.timezone_auto is
  'true: timezone follows the browser; false: chosen by the learner in Settings.';

commit;
