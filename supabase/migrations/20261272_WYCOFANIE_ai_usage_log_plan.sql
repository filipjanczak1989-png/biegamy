-- 20261272_WYCOFANIE_ai_usage_log_plan.sql: cofa 20261272_ai_usage_log_plan.sql.
-- ⚠️ USUWA wiersze z trybem 'plan' (inaczej stare ograniczenie trybu nie wejdzie) oraz kolumny model i rodzaj. Zużycie planów przepada.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-pomiar-604/supabase/migrations/20261272_WYCOFANIE_ai_usage_log_plan.sql"
begin;

delete from public.ai_usage_log where mode = 'plan';

alter table public.ai_usage_log drop constraint if exists ai_usage_log_mode_check;
alter table public.ai_usage_log add constraint ai_usage_log_mode_check
  check (mode = any (array['vision'::text, 'text'::text, 'recipe'::text]));

alter table public.ai_usage_log drop constraint if exists ai_usage_log_rodzaj_check;
alter table public.ai_usage_log drop constraint if exists ai_usage_log_model_check;
alter table public.ai_usage_log drop column if exists rodzaj;
alter table public.ai_usage_log drop column if exists model;

commit;
