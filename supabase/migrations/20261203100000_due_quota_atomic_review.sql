-- Batch 12 — audit fixes К1, В5, Д2. Additive and compatible with the batch-11 code on main:
-- main keeps calling the old one-argument get_practice_overview(text) and
-- get_reminder_candidates(timestamptz); the cleanup migration drops them after merge.
--
-- * count_due_words(): words the practice will really serve as reviews. Writing/speaking
--   cards count only within what is left of their daily quota (most overdue first), the
--   same rule as limitProductionCards + buildPracticeQueue in TypeScript. Without it a
--   "Скажи вголос" card that is never shown (speaking off, AI off, quota spent) stayed due
--   forever: the badge, the new-word pace, the daily goal and the push reminder all
--   counted it, and new words stopped (audit К1).
-- * get_practice_overview(p_tz, p_sentence_left, p_speaking_left): the overview with that count.
-- * get_reminder_candidates(p_now, p_sentence_available, p_speaking_available): the same count
--   for push reminders; the quota is computed here per user (mirrors dailyProductionQuota and
--   getProductionAllowance in TypeScript; scripts/queue-consistency.mts checks they agree).
-- * review_logs.client_key + record_review() / undo_review(): a review is one transaction
--   (card schedule, log, unlocked exercises) and is idempotent per client key, so a double
--   tap or a retried request cannot write it twice or leave the card and the log out of sync (В5).
-- * lexicon.audio_url: never used (pronunciation clips live in Storage by text hash) (Д2).

begin;

create function public.count_due_words(
  p_uid uuid,
  p_day_start timestamptz,
  p_now timestamptz,
  p_sentence_left integer,
  p_speaking_left integer
)
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  with word_reviews as (
    select c.user_word_id, max(c.last_review) as reviewed_at
    from public.cards c
    where c.user_id = p_uid and c.last_review is not null
    group by c.user_word_id
  ),
  -- The review part of get_practice_cards (word already reviewed once).
  candidates as (
    select c.id, c.user_word_id, c.kind, c.due
    from public.cards c
    join public.user_words w on w.id = c.user_word_id
    join word_reviews wr on wr.user_word_id = c.user_word_id
    where c.user_id = p_uid and c.status = 'active' and w.status = 'active'
      and (
        (c.due <= p_now and wr.reviewed_at < p_day_start)
        or (c.last_review >= p_day_start and c.state in ('Learning', 'Relearning')
            and c.due <= p_now + interval '1 hour')
      )
  ),
  ranked as (
    select cd.user_word_id, cd.kind, cd.due,
           row_number() over (partition by cd.kind order by cd.due, cd.id) as kind_rank
    from candidates cd
  )
  select count(distinct r.user_word_id)::integer
  from ranked r
  where r.due <= p_now
    and (
      r.kind not in ('sentence', 'speaking')
      or (r.kind = 'sentence' and r.kind_rank <= greatest(coalesce(p_sentence_left, 0), 0))
      or (r.kind = 'speaking' and r.kind_rank <= greatest(coalesce(p_speaking_left, 0), 0))
    );
$$;
revoke execute on function public.count_due_words(uuid, timestamptz, timestamptz, integer, integer) from public, anon;
grant execute on function public.count_due_words(uuid, timestamptz, timestamptz, integer, integer) to authenticated;

create function public.get_practice_overview(p_tz text, p_sentence_left integer, p_speaking_left integer)
returns table (
  due_words integer,
  reviews_today integer,
  new_ready integer,
  new_today integer,
  daily_minutes integer,
  next_due_at timestamptz,
  active_cards integer,
  day_start timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as uid,
           date_trunc('day', now() at time zone p_tz) at time zone p_tz as day_start,
           (date_trunc('day', now() at time zone p_tz) + interval '1 day') at time zone p_tz as next_day
  ),
  word_reviews as (
    select c.user_word_id, max(c.last_review) as reviewed_at
    from public.cards c, me
    where c.user_id = me.uid and c.last_review is not null
    group by c.user_word_id
  ),
  active as (
    select c.user_word_id, c.kind, c.due, c.reps, c.state, c.last_review,
           coalesce(wr.reviewed_at >= me.day_start, false) as word_touched,
           wr.user_word_id is null as word_new
    from public.cards c
    join public.user_words w on w.id = c.user_word_id
    left join word_reviews wr on wr.user_word_id = c.user_word_id
    cross join me
    where c.user_id = me.uid and c.status = 'active' and w.status = 'active'
  ),
  today_logs as (
    select (r.schedule_before ->> 'reps')::integer = 0
             and not exists (
               select 1 from public.review_logs e
               where e.user_word_id = r.user_word_id and e.reviewed_at < r.reviewed_at
             ) as first_look,
           r.user_word_id
    from public.review_logs r
    cross join me
    where r.user_id = me.uid and r.reviewed_at >= me.day_start
  )
  select
    (select public.count_due_words(me.uid, me.day_start, now(), p_sentence_left, p_speaking_left) from me),
    (select count(*) from today_logs where not first_look)::integer,
    (select count(distinct a.user_word_id) from active a
       where a.word_new and a.due <= now())::integer,
    (select count(distinct user_word_id) from today_logs where first_look)::integer,
    coalesce((select p.daily_minutes from public.profiles p, me where p.id = me.uid), 15),
    least(
      (select min(a.due) from active a where a.reps > 0 and a.due > now()),
      (select me.next_day from me
        where exists (select 1 from active a where a.due <= now() and a.word_touched and not a.word_new))
    ),
    (select count(*) from active)::integer,
    (select day_start from me);
$$;
revoke execute on function public.get_practice_overview(text, integer, integer) from public, anon;
grant execute on function public.get_practice_overview(text, integer, integer) to authenticated;

create function public.get_reminder_candidates(
  p_now timestamptz,
  p_sentence_available boolean,
  p_speaking_available boolean
)
returns table (
  user_id uuid,
  timezone text,
  reminder_start smallint,
  reminder_end smallint,
  last_reminder_day date,
  daily_minutes integer,
  met_days date[],
  due_words integer,
  new_ready integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with candidates as (
    select p.*,
           date_trunc('day', p_now at time zone p.timezone) at time zone p.timezone as day_start,
           -- dailyProductionQuota(): 5–10 min → 2, 15 → 3, 20 → 4, 30 → 6, at most 10.
           least(10, greatest(2, round(p.daily_minutes / 5.0)))::integer as quota
    from public.profiles p
    where p.reminders_enabled
      and exists (select 1 from public.push_subscriptions s where s.user_id = p.id)
  ),
  allowance as (
    select c.*,
           case when p_sentence_available then greatest(0, c.quota - (
             select count(*) from public.ai_usage u
             where u.user_id = c.id and u.feature = 'sentence' and u.created_at > p_now - interval '24 hours'
           ))::integer else 0 end as sentence_left,
           case when p_speaking_available and c.speaking_enabled then greatest(0, c.quota - (
             select count(*) from public.ai_usage u
             where u.user_id = c.id and u.feature = 'transcribe' and u.created_at > p_now - interval '24 hours'
           ))::integer else 0 end as speaking_left
    from candidates c
  )
  select
    a.id, a.timezone, a.reminder_start, a.reminder_end, a.last_reminder_day, a.daily_minutes,
    coalesce((select array_agg(g.day) from public.goal_days g
              where g.user_id = a.id and g.day >= (p_now at time zone a.timezone)::date - 1), '{}'),
    public.count_due_words(a.id, a.day_start, p_now, a.sentence_left, a.speaking_left),
    (select count(distinct c.user_word_id)::integer
       from public.cards c join public.user_words w on w.id = c.user_word_id
       where c.user_id = a.id and c.status = 'active' and w.status = 'active' and c.due <= p_now
         and not exists (select 1 from public.cards t
                         where t.user_word_id = c.user_word_id and t.last_review is not null))
  from allowance a;
$$;
revoke execute on function public.get_reminder_candidates(timestamptz, boolean, boolean) from public, anon, authenticated;
grant execute on function public.get_reminder_candidates(timestamptz, boolean, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- Atomic, idempotent review
-- ---------------------------------------------------------------------------
alter table public.review_logs add column client_key uuid;
create unique index review_logs_client_key_idx on public.review_logs (user_id, client_key)
  where client_key is not null;

-- FSRS runs in TypeScript (ts-fsrs); this writes its result. The card must still be in the
-- state the schedule was computed from (`p_before`), otherwise another tab or a retried
-- request already rated it: the same client key returns the stored review, a different one
-- fails with MEM01.
create function public.record_review(
  p_card_id uuid,
  p_client_key uuid,
  p_rating public.review_rating,
  p_reviewed_at timestamptz,
  p_elapsed_ms integer,
  p_counted_ms integer,
  p_response_text text,
  p_before jsonb,
  p_after jsonb,
  p_unlock public.card_kind[]
)
returns table (log_id uuid, schedule jsonb, replayed boolean)
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_word uuid;
begin
  select r.id, r.schedule_after into log_id, schedule
  from public.review_logs r
  where r.user_id = (select auth.uid()) and r.client_key = p_client_key;
  if found then
    replayed := true;
    return next;
    return;
  end if;

  update public.cards c set
    state = (p_after ->> 'state')::public.card_state,
    due = (p_after ->> 'due')::timestamptz,
    stability = (p_after ->> 'stability')::double precision,
    difficulty = (p_after ->> 'difficulty')::double precision,
    scheduled_days = (p_after ->> 'scheduled_days')::integer,
    learning_steps = (p_after ->> 'learning_steps')::integer,
    reps = (p_after ->> 'reps')::integer,
    lapses = (p_after ->> 'lapses')::integer,
    last_review = (p_after ->> 'last_review')::timestamptz
  where c.id = p_card_id
    and c.reps = (p_before ->> 'reps')::integer
    and c.last_review is not distinct from (p_before ->> 'last_review')::timestamptz
  returning c.user_word_id into v_word;

  if not found then
    -- A parallel request with the same key may have committed while this one waited.
    select r.id, r.schedule_after into log_id, schedule
    from public.review_logs r
    where r.user_id = (select auth.uid()) and r.client_key = p_client_key;
    if found then
      replayed := true;
      return next;
      return;
    end if;
    raise exception 'card % changed since it was read', p_card_id using errcode = 'MEM01';
  end if;

  insert into public.review_logs (
    card_id, user_word_id, rating, reviewed_at, elapsed_ms, counted_ms, response_text,
    was_correct, schedule_before, schedule_after, client_key
  ) values (
    p_card_id, v_word, p_rating, p_reviewed_at, p_elapsed_ms, p_counted_ms, p_response_text,
    p_rating <> 'again', p_before, p_after, p_client_key
  )
  returning id into log_id;

  insert into public.cards (user_word_id, kind)
  select v_word, kind from unnest(coalesce(p_unlock, '{}'::public.card_kind[])) as kind
  on conflict (user_word_id, kind) do nothing;

  schedule := p_after;
  replayed := false;
  return next;
end;
$$;
revoke execute on function public.record_review(uuid, uuid, public.review_rating, timestamptz, integer, integer, text, jsonb, jsonb, public.card_kind[]) from public, anon;
grant execute on function public.record_review(uuid, uuid, public.review_rating, timestamptz, integer, integer, text, jsonb, jsonb, public.card_kind[]) to authenticated;

-- Restores the schedule saved before a review, removes the review and the exercises it
-- unlocked (created by it and not practised since) — in one transaction.
create function public.undo_review(p_log_id uuid)
returns table (card_id uuid, schedule jsonb)
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_log public.review_logs%rowtype;
begin
  -- Deleting first both reads the review and makes a second undo find nothing
  -- (users may delete their logs, not update them, so no SELECT … FOR UPDATE).
  delete from public.review_logs r where r.id = p_log_id returning * into v_log;
  if not found then
    raise exception 'review % not found', p_log_id using errcode = 'MEM02';
  end if;

  update public.cards c set
    state = (v_log.schedule_before ->> 'state')::public.card_state,
    due = (v_log.schedule_before ->> 'due')::timestamptz,
    stability = (v_log.schedule_before ->> 'stability')::double precision,
    difficulty = (v_log.schedule_before ->> 'difficulty')::double precision,
    scheduled_days = (v_log.schedule_before ->> 'scheduled_days')::integer,
    learning_steps = (v_log.schedule_before ->> 'learning_steps')::integer,
    reps = (v_log.schedule_before ->> 'reps')::integer,
    lapses = (v_log.schedule_before ->> 'lapses')::integer,
    last_review = (v_log.schedule_before ->> 'last_review')::timestamptz
  where c.id = v_log.card_id;

  delete from public.cards c
  where c.user_word_id = v_log.user_word_id and c.id <> v_log.card_id
    and c.reps = 0 and c.created_at >= v_log.reviewed_at;

  card_id := v_log.card_id;
  schedule := v_log.schedule_before;
  return next;
end;
$$;
revoke execute on function public.undo_review(uuid) from public, anon;
grant execute on function public.undo_review(uuid) to authenticated;

alter table public.lexicon drop column audio_url;

commit;
