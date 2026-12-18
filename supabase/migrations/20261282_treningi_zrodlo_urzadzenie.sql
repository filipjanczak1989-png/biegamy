-- 20261282_treningi_zrodlo_urzadzenie.sql (blizna 627b, paczka 627b): źródło i urządzenie treningu z zegarka w training_logs.
-- PO CO: warunki API intervals.icu (pkt 11.2, Załącznik 1): flagi źródła i nazwę urządzenia zachowujemy i używamy do oznaczeń, a dane z Garmina
--   podpisujemy „Garmin [model]” (decyzja Filipa 17.12, pkt 9: dwie kolumny i podpis przy treningu). intervals oddaje w aktywności pole source
--   (GARMIN_CONNECT, COROS, POLAR…) i device_name („Garmin Forerunner 965”). Zapisują je intervals-sync, intervals-webhook, wydmuszka
--   i wzbogacenie wpisu ręcznego (js/zrodlo-zegarka.mjs); szczegół treningu w profilu podpisuje trening z Garmina.
-- CO:
--   1) icu_zrodlo text (do 40 znaków) i icu_urzadzenie text (do 80 znaków, jak intervals_status.zrodlo i .urzadzenie). NULL = wpis ręczny
--      albo trening sprzed 627b (bez uzupełniania wstecz: starych wartości nie ma skąd wziąć bez zapytań do intervals).
--   2) training_logs_guard_coach_fields porównuje kolumny jawnie, po jednej: kolumna niewymieniona nie jest chroniona (patrz 20261006), więc
--      trener mógłby podpisać trening zawodnika cudzą marką. Dwie linie dla nowych kolumn, z treści funkcji w bazie (kotwica dokładnie raz).
-- UPRAWNIENIA bez zmian i sprawdzone: authenticated ma na training_logs uprawnienia tabelowe (migawka supabase/schema/rls/training_logs.txt),
--   nowe kolumny je dziedziczą; anon nic. Widok public_training_logs ma jawną listę kolumn i nowych nie pokazuje (samokontrola niżej):
--   obcy widz nie widzi urządzenia.
-- KOLEJNOŚĆ: migracja PRZED wdrożeniem funkcji 627b (intervals-sync, intervals-webhook zapisują nowe kolumny; bez nich import pada).
-- Test po skutku (w transakcji, zawsze wycofanej): tools/zrodlo-zegarka-test.sh (przed wdrożeniem z trybem pelny).
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-627b/supabase/migrations/20261282_treningi_zrodlo_urzadzenie.sql"
-- Wycofanie: 20261282_WYCOFANIE_treningi_zrodlo_urzadzenie.sql (najpierw funkcje sprzed 627b).
begin;
set local lock_timeout = '5s';

alter table public.training_logs add column if not exists icu_zrodlo text;
alter table public.training_logs add column if not exists icu_urzadzenie text;
alter table public.training_logs drop constraint if exists training_logs_icu_zrodlo_dlugosc;
alter table public.training_logs add constraint training_logs_icu_zrodlo_dlugosc check (icu_zrodlo is null or char_length(icu_zrodlo) between 1 and 40);
alter table public.training_logs drop constraint if exists training_logs_icu_urzadzenie_dlugosc;
alter table public.training_logs add constraint training_logs_icu_urzadzenie_dlugosc check (icu_urzadzenie is null or char_length(icu_urzadzenie) between 1 and 80);
comment on column public.training_logs.icu_zrodlo is 'Źródło treningu z intervals.icu (pole source: GARMIN_CONNECT, COROS, POLAR…), wielkie litery. NULL = wpis ręczny albo sprzed 627b (20261282).';
comment on column public.training_logs.icu_urzadzenie is 'Urządzenie z intervals.icu (device_name, np. Garmin Forerunner 965). Podpis „Garmin <model>” w szczególe treningu (627b, 20261282).';

do $u82$
declare
  def text;
  ile integer;
  k text := E'if new.planned_training_id is distinct from old.planned_training_id then zmienione := array_append(zmienione, ''planned_training_id''); end if;';
  n text := E'if new.planned_training_id is distinct from old.planned_training_id then zmienione := array_append(zmienione, ''planned_training_id''); end if;\n'
         || E'  if new.icu_zrodlo is distinct from old.icu_zrodlo then zmienione := array_append(zmienione, ''icu_zrodlo''); end if;\n'
         || E'  if new.icu_urzadzenie is distinct from old.icu_urzadzenie then zmienione := array_append(zmienione, ''icu_urzadzenie''); end if;';
begin
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.training_logs_guard_coach_fields()');
  if def is null then
    raise exception '20261282: brak funkcji training_logs_guard_coach_fields; nic nie zapisane';
  end if;
  if position('new.icu_zrodlo is distinct from old.icu_zrodlo' in def) = 0 then
    ile := (length(def) - length(replace(def, k, ''))) / length(k);
    if ile is distinct from 1 then
      raise exception '20261282: training_logs_guard_coach_fields ma inną treść niż znana (kotwica planned_training_id % razy); nic nie zapisane', ile;
    end if;
    execute replace(def, k, n);
  end if;
end $u82$;

do $u82$
declare
  src text;
begin
  if (select count(*) from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'training_logs'
       and c.column_name in ('icu_zrodlo', 'icu_urzadzenie') and c.data_type = 'text' and c.is_nullable = 'YES') is distinct from 2 then
    raise exception '20261282: brak kolumn icu_zrodlo i icu_urzadzenie (text, null dozwolony); nic nie zapisane';
  end if;
  if (select count(*) from pg_constraint x where x.conrelid = 'public.training_logs'::regclass and x.convalidated
       and x.conname in ('training_logs_icu_zrodlo_dlugosc', 'training_logs_icu_urzadzenie_dlugosc')) is distinct from 2 then
    raise exception '20261282: brak sprawdzonych warunków długości; nic nie zapisane';
  end if;
  if exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'public_training_logs'
       and c.column_name in ('icu_zrodlo', 'icu_urzadzenie')) then
    raise exception '20261282: widok public_training_logs pokazuje źródło albo urządzenie obcym; nic nie zapisane';
  end if;
  if has_column_privilege('anon', 'public.training_logs', 'icu_zrodlo', 'select') or has_column_privilege('anon', 'public.training_logs', 'icu_urzadzenie', 'select') then
    raise exception '20261282: anon czyta nowe kolumny; nic nie zapisane';
  end if;
  select p.prosrc into src from pg_proc p where p.oid = 'public.training_logs_guard_coach_fields()'::regprocedure;
  if position('new.icu_zrodlo is distinct from old.icu_zrodlo' in src) = 0 or position('new.icu_urzadzenie is distinct from old.icu_urzadzenie' in src) = 0 then
    raise exception '20261282: strażnik pól trenera nie chroni nowych kolumn; nic nie zapisane';
  end if;
end $u82$;

notify pgrst, 'reload schema';
commit;

select 'ZASTOSOWANO 20261282: training_logs.icu_zrodlo i icu_urzadzenie, strażnik pól trenera z nowymi kolumnami' as wynik;
