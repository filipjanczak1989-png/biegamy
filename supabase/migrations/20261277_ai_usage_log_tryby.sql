-- 20261277_ai_usage_log_tryby.sql (paczka 613, blizna 613): dziennik kosztów modeli przyjmuje wszystkie tryby zapisywane w kodzie funkcji.
-- Po co: odczyt z produkcji 15.12.2026 pokazał, że ograniczenie trybów znało tylko vision, text i recipe, a kolumn model i rodzaj nie było
-- (20261272 nie weszła). Zapisy kosztu briefu trenera i planu odpadały po cichu.
-- SAMOWYSTARCZALNA: działa tak samo, czy 20261272 była zastosowana, czy nie (kolumny przez „if not exists”, ograniczenia zdjęte i założone od nowa).
-- Po tej migracji 20261272 NIE trzeba już stosować.
-- Tryby: vision, text, recipe (jak dotąd), plan, coach_brief, report, czeslaw. Ta lista musi być taka sama jak TRYBY w supabase/functions/_shared/zuzycie.mjs (pilnuje test blizna-613).
-- Nic nie usuwa i nie zmienia istniejących wierszy. Kolumny model i rodzaj są puste dla starych wierszy i nie są wymagane.
-- Widok ai_usage_today, polityki, uprawnienia i indeksy bez zmian. athlete_id zostaje wymagane: każda funkcja zapisuje konto, które ją wywołało.
-- Wycofanie: 20261277_WYCOFANIE_ai_usage_log_tryby.sql.
begin;

alter table public.ai_usage_log add column if not exists model text;
alter table public.ai_usage_log add column if not exists rodzaj text;

alter table public.ai_usage_log drop constraint if exists ai_usage_log_mode_check;
alter table public.ai_usage_log add constraint ai_usage_log_mode_check
  check (mode = any (array['vision'::text, 'text'::text, 'recipe'::text, 'plan'::text, 'coach_brief'::text, 'report'::text, 'czeslaw'::text]));

alter table public.ai_usage_log drop constraint if exists ai_usage_log_rodzaj_check;
alter table public.ai_usage_log add constraint ai_usage_log_rodzaj_check
  check (rodzaj is null or rodzaj = any (array['weekly'::text, 'micro'::text, 'meso'::text, 'macro'::text]));

alter table public.ai_usage_log drop constraint if exists ai_usage_log_model_check;
alter table public.ai_usage_log add constraint ai_usage_log_model_check
  check (model is null or char_length(model) <= 80);

do $$
declare
  d text;
  t text;
begin
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'ai_usage_log' and column_name in ('model', 'rodzaj')) is distinct from 2 then
    raise exception '20261277: brak kolumny model lub rodzaj po zmianie; nic nie zapisane';
  end if;
  select pg_get_constraintdef(oid) into d from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check';
  foreach t in array array['vision', 'text', 'recipe', 'plan', 'coach_brief', 'report', 'czeslaw'] loop
    if d is null or position('''' || t || '''' in d) = 0 then
      raise exception '20261277: ograniczenie trybu nie przyjmuje %; nic nie zapisane', t;
    end if;
  end loop;
end $$;

commit;

select 'ZASTOSOWANO 20261277: tryby ' || pg_get_constraintdef(oid) as wynik
  from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check';
