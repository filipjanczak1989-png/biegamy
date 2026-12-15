-- 20261277_WYCOFANIE_ai_usage_log_tryby.sql: cofa 20261277_ai_usage_log_tryby.sql do stanu produkcji z 15.12.2026 (tryby vision, text, recipe; bez kolumn model i rodzaj).
-- ⚠️ USUWA wiersze z trybami plan, coach_brief, report i czeslaw (inaczej stare ograniczenie trybu nie wejdzie) oraz kolumny model i rodzaj.
--    Zapisany koszt planów, briefów, raportów i rozmów przepada. Przed wycofaniem zrób kopię tych wierszy poza repo, jeśli mają zostać.
-- Po wycofaniu funkcje nadal działają: zapis kosztu odpada, a jego błąd widać w logach funkcji (linie zaczynające się od [zuzycie]).
begin;

delete from public.ai_usage_log where mode = any (array['plan'::text, 'coach_brief'::text, 'report'::text, 'czeslaw'::text]);

alter table public.ai_usage_log drop constraint if exists ai_usage_log_mode_check;
alter table public.ai_usage_log add constraint ai_usage_log_mode_check
  check (mode = any (array['vision'::text, 'text'::text, 'recipe'::text]));

alter table public.ai_usage_log drop constraint if exists ai_usage_log_rodzaj_check;
alter table public.ai_usage_log drop constraint if exists ai_usage_log_model_check;
alter table public.ai_usage_log drop column if exists rodzaj;
alter table public.ai_usage_log drop column if exists model;

commit;

select 'WYCOFANO 20261277: tryby ' || pg_get_constraintdef(oid) as wynik
  from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check';
