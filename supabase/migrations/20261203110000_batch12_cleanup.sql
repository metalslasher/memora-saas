-- Batch 12 cleanup (apply after merge into main): the code now calls the quota-aware
-- get_practice_overview(text, integer, integer) and get_reminder_candidates(timestamptz,
-- boolean, boolean); the old overloads have no callers.
begin;
drop function if exists public.get_practice_overview(text);
drop function if exists public.get_reminder_candidates(timestamptz);
commit;
