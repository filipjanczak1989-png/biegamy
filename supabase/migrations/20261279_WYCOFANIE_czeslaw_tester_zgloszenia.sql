-- 20261279_WYCOFANIE_czeslaw_tester_zgloszenia.sql (blizna 630): cofa tester Czesława i zgłoszenia „Zła odpowiedź”.
-- Odmawia, gdy są testerzy, zgłoszenia albo wiersze dziennika w trybie czeslaw_tester: najpierw decyzja właściciela, co z nimi zrobić.
-- Przed wycofaniem bazy trzeba wdrożyć funkcje czeslaw i czeslaw-glos w wersji sprzed blizny 630 (nowe czytają tabelę testerów).
begin;

do $$
begin
  if to_regclass('public.czeslaw_testerzy') is not null and exists (select 1 from public.czeslaw_testerzy) then
    raise exception 'WYCOFANIE 20261279: na liście testerów są konta; nic nie zmienione';
  end if;
  if to_regclass('public.czeslaw_zgloszenia') is not null and exists (select 1 from public.czeslaw_zgloszenia) then
    raise exception 'WYCOFANIE 20261279: są zapisane zgłoszenia; nic nie zmienione';
  end if;
  if exists (select 1 from public.ai_usage_log where mode = 'czeslaw_tester') then
    raise exception 'WYCOFANIE 20261279: w dzienniku są wiersze trybu czeslaw_tester; nic nie zmienione';
  end if;
end $$;

drop function if exists public.czeslaw_zglos(text, text, text, text, text, text);
drop function if exists public.czeslaw_moja_rola();
drop table if exists public.czeslaw_zgloszenia;
drop table if exists public.czeslaw_testerzy;

alter table public.ai_usage_log drop constraint if exists ai_usage_log_mode_check;
alter table public.ai_usage_log add constraint ai_usage_log_mode_check
  check (mode = any (array['vision'::text, 'text'::text, 'recipe'::text, 'plan'::text, 'coach_brief'::text, 'report'::text, 'czeslaw'::text]));

commit;

select 'WYCOFANO 20261279: tryby ' || pg_get_constraintdef(oid) as wynik
  from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check';
