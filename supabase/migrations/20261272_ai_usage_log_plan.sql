-- 20261272_ai_usage_log_plan.sql (paczka 604, blizna 604): ai_usage_log przyjmuje tryb 'plan' i dwie nowe kolumny, model i rodzaj planu.
-- Po co: generate-training-plan nie zapisywał zużycia tokenów, więc nie da się policzyć kosztu planu (zwiad 14.12). Zapis robi funkcja kluczem serwera.
-- Nic nie usuwa i nie zmienia istniejących wierszy. Tryby vision, text, recipe działają jak dotąd; widok ai_usage_today liczy tylko vision i text.
-- Kolumny są puste dla starych wierszy (model i rodzaj null). Bez treści prompta i bez danych zawodnika.
-- Wycofanie: 20261272_WYCOFANIE_ai_usage_log_plan.sql.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-pomiar-604/supabase/migrations/20261272_ai_usage_log_plan.sql"
begin;

alter table public.ai_usage_log add column if not exists model text;
alter table public.ai_usage_log add column if not exists rodzaj text;

alter table public.ai_usage_log drop constraint if exists ai_usage_log_mode_check;
alter table public.ai_usage_log add constraint ai_usage_log_mode_check
  check (mode = any (array['vision'::text, 'text'::text, 'recipe'::text, 'plan'::text]));

alter table public.ai_usage_log drop constraint if exists ai_usage_log_rodzaj_check;
alter table public.ai_usage_log add constraint ai_usage_log_rodzaj_check
  check (rodzaj is null or rodzaj = any (array['weekly'::text, 'micro'::text, 'meso'::text, 'macro'::text]));

alter table public.ai_usage_log drop constraint if exists ai_usage_log_model_check;
alter table public.ai_usage_log add constraint ai_usage_log_model_check
  check (model is null or char_length(model) <= 80);

do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_usage_log' and column_name = 'model')
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ai_usage_log' and column_name = 'rodzaj') then
    raise exception '20261272: brak kolumny model lub rodzaj po zmianie; nic nie zapisane';
  end if;
  if not (select pg_get_constraintdef(oid) like '%plan%' from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check') then
    raise exception '20261272: ograniczenie trybu nie przyjmuje plan; nic nie zapisane';
  end if;
end $$;

commit;
