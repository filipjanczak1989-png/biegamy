-- Test 20261284 kasacja kluczy API intervals.icu (runner: tools/klucze-api-test.sh). Jedna transakcja, zawsze wycofana.
-- Tryb po_dacie: najpierw tools/klucze-api-test-przed.sql (konta próbne X, Y, Z), chwila 31.12.2026 00:00:01, migracja dwa razy, potem ten plik.
-- Tryb zywa (po zastosowaniu 31.12): tylko stan bazy.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
do $t$
declare
  x uuid := nullif(current_setting('test.x', true), '')::uuid;
  y uuid := nullif(current_setting('test.y', true), '')::uuid;
  z uuid := nullif(current_setting('test.z', true), '')::uuid;
  r record;
  zostalo boolean;
begin
  perform pg_temp.zakladam(not exists (select 1 from public.intervals_credentials c where c.api_key is not null), 'A1 w intervals_credentials nie ma kluczy API');
  if exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'intervals_connections' and c.column_name = 'api_key') then
    execute 'select exists (select 1 from public.intervals_connections where api_key is not null)' into zostalo;
    perform pg_temp.zakladam(zostalo is false, 'A2 w intervals_connections nie ma kluczy API');
  end if;
  if x is not null then
    perform pg_temp.zakladam(not exists (select 1 from public.intervals_credentials c where c.athlete_id = x), 'A3 konto X (tylko klucz): poświadczenia usunięte');
    select a.intervals_athlete_id, a.intervals_connected_at, a.intervals_can_write, a.intervals_can_wellness, a.intervals_token_dead_at into r from public.athletes a where a.id = x;
    perform pg_temp.zakladam(r.intervals_athlete_id is null and r.intervals_connected_at is null and r.intervals_can_write is not distinct from false
       and r.intervals_can_wellness is not distinct from false and r.intervals_token_dead_at is null, 'A4 konto X: pięć pól intervals_* w stanie „niepołączony”');
    perform pg_temp.zakladam(not exists (select 1 from public.intervals_status s where s.athlete_id = x), 'A5 konto X: wiersz intervals_status usunięty');
    perform pg_temp.zakladam((select count(*) from public.training_logs t where t.athlete_id = x)::text = current_setting('test.x_treningi')
       and (select count(*) from public.wellness w where w.athlete_id = x)::text = current_setting('test.x_wellness'), 'A6 konto X: treningi i wellness zostają');
    select c.api_key, c.access_token into r from public.intervals_credentials c where c.athlete_id = y;
    perform pg_temp.zakladam(r.api_key is null and r.access_token is not distinct from 'test-token-627b-y', 'A7 konto Y (klucz i token): klucz wyzerowany, token zostaje');
    perform pg_temp.zakladam((select a.intervals_athlete_id from public.athletes a where a.id = y) is not distinct from 'i0627012', 'A8 konto Y dalej połączone');
    select c.api_key, c.access_token into r from public.intervals_credentials c where c.athlete_id = z;
    perform pg_temp.zakladam(r.api_key is null and r.access_token is not distinct from 'test-token-627b-z'
       and exists (select 1 from public.intervals_status s where s.athlete_id = z)
       and (select a.intervals_athlete_id from public.athletes a where a.id = z) is not distinct from 'i0627013', 'A9 konto Z (tylko token) nietknięte');
  end if;
  raise exception 'TESTY KLUCZE API ZIELONE: % asercji (transakcja wycofana)', current_setting('test.n');
end $t$;
