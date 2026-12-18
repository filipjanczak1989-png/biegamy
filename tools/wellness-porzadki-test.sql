-- Test 20261283 porządki wellness (runner: tools/wellness-porzadki-test.sh). Jedna transakcja, zawsze wycofana.
-- Tryb migracja: najpierw tools/wellness-porzadki-test-przed.sql (stan przed i wiersze próbne), potem migracja dwa razy, potem ten plik.
-- Tryb zywa (po wdrożeniu): tylko stan bazy, bez porównania z „przed”.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
do $t$
declare
  ath uuid := nullif(current_setting('test.ath', true), '')::uuid;
  p record;
  r record;
  warunek text;
  n_puste integer;
begin
  perform pg_temp.zakladam(not exists (select 1 from public.wellness w where w.weight is not null or w.sleep_score is not null or w.vo2max is not null or w.spo2 is not null),
     'W1 w wellness nie ma wagi, oceny snu, VO2max ani SpO2');
  select string_agg(format('%I is null', c.column_name), ' and ' order by c.ordinal_position) into warunek
    from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = 'wellness' and c.column_name not in ('athlete_id', 'date', 'updated_at', 'created_at', 'id');
  execute 'select count(*) from public.wellness where ' || warunek into n_puste;
  perform pg_temp.zakladam(n_puste = 0, 'W2 bez wierszy, w których nie została żadna wartość (było: ' || n_puste || ')');
  if to_regclass('pg_temp.przed_627b') is not null then
    select * into p from pg_temp.przed_627b;
    perform pg_temp.zakladam(ath is not null, 'W3 wiersze próbne przygotowane');
    perform pg_temp.zakladam((select count(w.resting_hr) from public.wellness w) = p.rhr and (select count(w.hrv) from public.wellness w) = p.hrv
       and (select count(w.sleep_secs) from public.wellness w) = p.sen and (select count(w.readiness) from public.wellness w) = p.gotowosc,
       'W4 tętno spoczynkowe, HRV, sen i gotowość nietknięte (liczba wartości jak przed)');
    perform pg_temp.zakladam((select count(*) from public.wellness w) <= p.wiersze, 'W5 wierszy nie przybyło');
    perform pg_temp.zakladam(not exists (select 1 from public.wellness w where w.athlete_id = ath and w.date in (date '1990-01-01', date '1990-01-03')),
       'W6 wiersze tylko z SpO2 albo z wagą i oceną snu usunięte');
    select w.hrv, w.vo2max into r from public.wellness w where w.athlete_id = ath and w.date = date '1990-01-02';
    perform pg_temp.zakladam(r.hrv is not distinct from 55 and r.vo2max is null, 'W7 wiersz z HRV i VO2max: HRV zostaje, VO2max znika');
    select w.resting_hr, w.sleep_secs, w.readiness into r from public.wellness w where w.athlete_id = ath and w.date = date '1990-01-04';
    perform pg_temp.zakladam(r.resting_hr is not distinct from 48 and r.sleep_secs is not distinct from 27000 and r.readiness is not distinct from 80,
       'W8 wiersz z czterema używanymi polami bez zmian');
  end if;
  raise exception 'TESTY WELLNESS PORZADKI ZIELONE: % asercji (transakcja wycofana)', current_setting('test.n');
end $t$;
