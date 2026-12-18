-- WYCOFANIE 20261282_treningi_zrodlo_urzadzenie.sql: bez kolumn icu_zrodlo i icu_urzadzenie, strażnik pól trenera jak po 20261006.
-- ⚠️ NAJPIERW wdrożyć intervals-sync i intervals-webhook sprzed 627b (bez pól icu_zrodlo i icu_urzadzenie); inaczej import pada na nieznanej kolumnie.
-- Zapisane źródła i urządzenia giną razem z kolumnami (podpis „Garmin <model>” znika z szczegółu treningu).
-- Odmawia, gdy w strażniku nie ma dokładnie jednego bloku dwóch linii (drugie wycofanie z rzędu też odmawia).
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-627b/supabase/migrations/20261282_WYCOFANIE_treningi_zrodlo_urzadzenie.sql"
begin;
set local lock_timeout = '5s';

do $w82$
declare
  def text;
  ile integer;
  b text := E'\n  if new.icu_zrodlo is distinct from old.icu_zrodlo then zmienione := array_append(zmienione, ''icu_zrodlo''); end if;\n'
         || E'  if new.icu_urzadzenie is distinct from old.icu_urzadzenie then zmienione := array_append(zmienione, ''icu_urzadzenie''); end if;';
begin
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.training_logs_guard_coach_fields()');
  if def is null then
    raise exception 'wycofanie 20261282: brak funkcji training_logs_guard_coach_fields; nic nie zmienione';
  end if;
  ile := (length(def) - length(replace(def, b, ''))) / length(b);
  if ile is distinct from 1 then
    raise exception 'wycofanie 20261282: w strażniku pól trenera nie ma dokładnie jednego bloku nowych kolumn (% razy); nic nie zmienione', ile;
  end if;
  execute replace(def, b, '');
end $w82$;

alter table public.training_logs drop constraint if exists training_logs_icu_zrodlo_dlugosc;
alter table public.training_logs drop constraint if exists training_logs_icu_urzadzenie_dlugosc;
alter table public.training_logs drop column if exists icu_zrodlo;
alter table public.training_logs drop column if exists icu_urzadzenie;

notify pgrst, 'reload schema';
commit;

select 'WYCOFANO 20261282: training_logs bez icu_zrodlo i icu_urzadzenie, strażnik pól trenera jak po 20261006' as wynik;
