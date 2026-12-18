-- Test 20261281 usuwanie konta: zgody i pola intervals_* (runner: tools/usuwanie-zgody-test.sh). Jedna transakcja, zawsze wycofana.
-- Konta biorę z bazy w chwili testu (dwa najstarsze konta zawodników niebędące trenerami); wiersze próbne giną przy rollback.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- wynik polecenia jako tekst: 'ok' albo 'ERR <sqlstate>'
create or replace function pg_temp.polecenie(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin execute p_sql; w := 'ok'; exception when others then w := 'ERR ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.ile(p_tekst text, p_wzor text) returns integer language sql immutable as $f$
  select (length(p_tekst) - length(replace(p_tekst, p_wzor, ''))) / length(p_wzor);
$f$;
do $t$
declare
  a uuid; b uuid; ath_a uuid; ath_b uuid; src text; w text; n_b integer; r record;
begin
  select x.user_id, x.id into a, ath_a from public.athletes x
   where x.user_id is not null and x.full_name is distinct from 'Usunięty użytkownik'
     and not exists (select 1 from public.coaches c where c.id = x.user_id)
   order by x.created_at limit 1;
  select x.user_id, x.id into b, ath_b from public.athletes x
   where x.user_id is not null and x.user_id is distinct from a and x.full_name is distinct from 'Usunięty użytkownik'
     and not exists (select 1 from public.coaches c where c.id = x.user_id)
   order by x.created_at limit 1;
  perform pg_temp.zakladam(a is not null and b is not null and a is distinct from b, 'Z0 są dwa konta zawodników niebędące trenerami');

  select p.prosrc into src from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure;
  perform pg_temp.zakladam(pg_temp.ile(src, 'DELETE FROM public.zgody              WHERE konto = v_uid;') = 1, 'Z1 funkcja kasuje zgody konta (raz, po auth.uid, nie athletes.id)');
  perform pg_temp.zakladam(pg_temp.ile(src, 'intervals_athlete_id = NULL, intervals_connected_at = NULL, intervals_can_write = false, intervals_can_wellness = false, intervals_token_dead_at = NULL,') = 1, 'Z2 funkcja zeruje pięć pól intervals_* (raz)');
  perform pg_temp.zakladam(position('DELETE FROM public.zgody' in src) < position('UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;' in src)
     and position('UPDATE public.athletes SET' in src) < position('intervals_athlete_id = NULL' in src)
     and position('strava_connected_at = NULL,' in src) < position('intervals_athlete_id = NULL' in src)
     and position('intervals_token_dead_at = NULL,' in src) < position('UPDATE public.profiles SET' in src),
     'Z3 obie zmiany stoją w swoich miejscach (zgody przed client_errors, pola w UPDATE athletes)');
  perform pg_temp.zakladam(position('DELETE FROM public.plan_prosby' in src) > 0 and position('DELETE FROM public.przepisy_ulubione' in src) > 0
     and position('DELETE FROM public.dzis_nowe_konta' in src) > 0 and position('DELETE FROM public.intervals_credentials' in src) > 0
     and position('UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;' in src) > 0, 'Z4 dotychczasowe kroki funkcji na miejscu');
  perform pg_temp.zakladam((select p.prosecdef and p.proconfig = array['search_path=pg_catalog, public'] and p.proowner::regrole::text = 'postgres'
     and p.proacl::text = '{postgres=X/postgres,authenticated=X/postgres}' from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure),
     'Z5 security definer, search_path, właściciel i uprawnienia bez zmian');

  insert into public.zgody (konto, nr, wersja, wyrazona, wycofana) values
    (a, 3, 'test-627b', now() - interval '2 days', now() - interval '1 day'),
    (b, 3, 'test-627b', now() - interval '2 days', now() - interval '1 day');
  insert into public.zgody (konto, nr, wersja)
    select a, 7, 'test-627b' where not exists (select 1 from public.zgody z where z.konto = a and z.nr = 7 and z.wycofana is null);
  perform pg_temp.zakladam((select count(*) from public.zgody z where z.konto = a) >= 2, 'Z6 przed wywołaniem konto A ma zgody (aktywną i wycofaną)');
  select count(*) into n_b from public.zgody z where z.konto = b;
  update public.athletes set intervals_athlete_id = 'i0627001', intervals_connected_at = now(), intervals_can_write = true, intervals_can_wellness = true, intervals_token_dead_at = now() where id = ath_a;
  update public.athletes set intervals_athlete_id = 'i0627002', intervals_connected_at = now(), intervals_can_write = true, intervals_can_wellness = true, intervals_token_dead_at = null where id = ath_b;

  w := pg_temp.polecenie(a, 'select public.delete_my_account()');
  perform pg_temp.zakladam(w is not distinct from 'ok', 'Z7 delete_my_account przeszło, było: ' || coalesce(w, 'NULL'));
  perform pg_temp.zakladam((select count(*) from public.zgody z where z.konto = a) = 0, 'Z8 zgody konta A: 0 (także wycofane)');
  perform pg_temp.zakladam((select count(*) from public.zgody z where z.konto = b) = n_b, 'Z9 zgody konta B nietknięte');
  select x.full_name, x.intervals_athlete_id, x.intervals_connected_at, x.intervals_can_write, x.intervals_can_wellness, x.intervals_token_dead_at into r from public.athletes x where x.id = ath_a;
  perform pg_temp.zakladam(r.full_name is not distinct from 'Usunięty użytkownik', 'Z10 konto A zanonimizowane (funkcja przeszła całą treść)');
  perform pg_temp.zakladam(r.intervals_athlete_id is null and r.intervals_connected_at is null and r.intervals_can_write is not distinct from false
     and r.intervals_can_wellness is not distinct from false and r.intervals_token_dead_at is null, 'Z11 pięć pól intervals_* konta A w stanie „niepołączony”');
  select x.intervals_athlete_id, x.intervals_connected_at, x.intervals_can_write, x.intervals_can_wellness into r from public.athletes x where x.id = ath_b;
  perform pg_temp.zakladam(r.intervals_athlete_id is not distinct from 'i0627002' and r.intervals_connected_at is not null and r.intervals_can_write is not distinct from true
     and r.intervals_can_wellness is not distinct from true, 'Z12 pola intervals_* konta B nietknięte');
  raise exception 'TESTY USUWANIE ZGODY ZIELONE: % asercji (transakcja wycofana)', current_setting('test.n');
end $t$;
