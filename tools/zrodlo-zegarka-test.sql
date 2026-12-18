-- Test 20261282 źródło i urządzenie treningu (runner: tools/zrodlo-zegarka-test.sh). Jedna transakcja, zawsze wycofana.
-- Trening biorę z bazy w chwili testu (najnowszy trening zawodnika z trenerem); zmiany próbne giną przy rollback.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- polecenie jako zalogowany (p_uid) albo jako właściciel bazy (p_uid null): 'ok' albo 'ERR <sqlstate>'
create or replace function pg_temp.polecenie(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  if p_uid is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
  end if;
  begin execute p_sql; w := 'ok'; exception when others then w := 'ERR ' || sqlstate; end;
  if p_uid is not null then execute 'reset role'; end if;
  return w;
end $f$;
do $t$
declare
  l uuid; wl uuid; tr uuid; w text; r record;
begin
  perform pg_temp.zakladam((select count(*) from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'training_logs'
     and c.column_name in ('icu_zrodlo', 'icu_urzadzenie') and c.data_type = 'text' and c.is_nullable = 'YES') = 2, 'K1 kolumny icu_zrodlo i icu_urzadzenie (text, null dozwolony)');
  perform pg_temp.zakladam((select count(*) from pg_constraint x where x.conrelid = 'public.training_logs'::regclass and x.convalidated
     and x.conname in ('training_logs_icu_zrodlo_dlugosc', 'training_logs_icu_urzadzenie_dlugosc')) = 2, 'K2 dwa sprawdzone warunki długości');
  perform pg_temp.zakladam(col_description('public.training_logs'::regclass, (select a.attnum from pg_attribute a where a.attrelid = 'public.training_logs'::regclass and a.attname = 'icu_zrodlo')) like 'Źródło treningu z intervals.icu%'
     and col_description('public.training_logs'::regclass, (select a.attnum from pg_attribute a where a.attrelid = 'public.training_logs'::regclass and a.attname = 'icu_urzadzenie')) like 'Urządzenie z intervals.icu%', 'K3 opisy kolumn');

  select t.id, x.user_id, x.coach_id into l, wl, tr from public.training_logs t join public.athletes x on x.id = t.athlete_id
   where x.coach_id is not null and x.user_id is not null and x.coach_id is distinct from x.user_id
     and (select count(*) from public.athletes y where y.user_id = x.user_id) = 1
   order by t.logged_at desc nulls last limit 1;
  perform pg_temp.zakladam(l is not null, 'K4 jest trening zawodnika z trenerem');

  w := pg_temp.polecenie(null, format('update public.training_logs set icu_zrodlo = %L, icu_urzadzenie = %L where id = %L', repeat('Z', 40), repeat('u', 80), l));
  perform pg_temp.zakladam(w is not distinct from 'ok', 'K5 40 i 80 znaków mieszczą się, było: ' || coalesce(w, 'NULL'));
  w := pg_temp.polecenie(null, format('update public.training_logs set icu_zrodlo = %L where id = %L', repeat('Z', 41), l));
  perform pg_temp.zakladam(w is not distinct from 'ERR 23514', 'K6 41 znaków źródła odrzucone, było: ' || coalesce(w, 'NULL'));
  w := pg_temp.polecenie(null, format('update public.training_logs set icu_urzadzenie = %L where id = %L', repeat('u', 81), l));
  perform pg_temp.zakladam(w is not distinct from 'ERR 23514', 'K7 81 znaków urządzenia odrzucone, było: ' || coalesce(w, 'NULL'));
  w := pg_temp.polecenie(null, format('update public.training_logs set icu_zrodlo = %L where id = %L', '', l));
  perform pg_temp.zakladam(w is not distinct from 'ERR 23514', 'K8 pusty tekst odrzucony (brak = NULL), było: ' || coalesce(w, 'NULL'));
  w := pg_temp.polecenie(null, format('update public.training_logs set icu_zrodlo = %L, icu_urzadzenie = %L where id = %L', 'GARMIN_CONNECT', 'Garmin Forerunner 965', l));
  perform pg_temp.zakladam(w is not distinct from 'ok', 'K9 zapis przykładowych wartości, było: ' || coalesce(w, 'NULL'));

  w := pg_temp.polecenie(tr, format('update public.training_logs set coach_comment = %L where id = %L', 'test-627b', l));
  perform pg_temp.zakladam(w is not distinct from 'ok' and (select t.coach_comment from public.training_logs t where t.id = l) is not distinct from 'test-627b',
     'K10 trener zmienia swoje pole tego treningu (ma dostęp do wiersza), było: ' || coalesce(w, 'NULL'));
  w := pg_temp.polecenie(tr, format('update public.training_logs set icu_zrodlo = %L where id = %L', 'COROS', l));
  perform pg_temp.zakladam(w is not distinct from 'ERR 42501', 'K11 trener nie zmienia źródła zawodnika (strażnik pól), było: ' || coalesce(w, 'NULL'));
  w := pg_temp.polecenie(tr, format('update public.training_logs set icu_urzadzenie = %L where id = %L', 'Inny zegarek', l));
  perform pg_temp.zakladam(w is not distinct from 'ERR 42501', 'K12 trener nie zmienia urządzenia zawodnika (strażnik pól), było: ' || coalesce(w, 'NULL'));
  select t.icu_zrodlo, t.icu_urzadzenie into r from public.training_logs t where t.id = l;
  perform pg_temp.zakladam(r.icu_zrodlo is not distinct from 'GARMIN_CONNECT' and r.icu_urzadzenie is not distinct from 'Garmin Forerunner 965', 'K13 wartości po próbach trenera bez zmian');
  w := pg_temp.polecenie(wl, format('update public.training_logs set icu_urzadzenie = %L where id = %L', 'Garmin Fenix 8', l));
  perform pg_temp.zakladam(w is not distinct from 'ok' and (select t.icu_urzadzenie from public.training_logs t where t.id = l) is not distinct from 'Garmin Fenix 8',
     'K14 właściciel zmienia swoje urządzenie, było: ' || coalesce(w, 'NULL'));

  perform pg_temp.zakladam(not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'public_training_logs'
     and c.column_name in ('icu_zrodlo', 'icu_urzadzenie')), 'K15 widok publiczny bez źródła i urządzenia');
  perform pg_temp.zakladam(not has_column_privilege('anon', 'public.training_logs', 'icu_zrodlo', 'select') and not has_column_privilege('anon', 'public.training_logs', 'icu_urzadzenie', 'select')
     and has_column_privilege('authenticated', 'public.training_logs', 'icu_urzadzenie', 'select'), 'K16 anon nic, zalogowany czyta (RLS: swoje i podopiecznych)');
  raise exception 'TESTY ZRODLO ZEGARKA ZIELONE: % asercji (transakcja wycofana)', current_setting('test.n');
end $t$;
