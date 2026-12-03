-- Batch 12 — decision 2 (audit Д9): the deep core list "frequency" — general frequency ranks
-- beyond NGSL (NGSL with SFI 31K, first 12k; NAWL included), so a learner with a large passive
-- vocabulary gets words new to them. Filled by scripts/import-lexicon.ts. Additive: the batch-11
-- code on main never asks for this list.
begin;
alter table public.lexicon_lists drop constraint lexicon_lists_list_check;
alter table public.lexicon_lists add constraint lexicon_lists_list_check
  check (list in ('ngsl', 'frequency', 'ngsl_spoken', 'bsl', 'theme_work', 'theme_travel', 'theme_talk'));
commit;
