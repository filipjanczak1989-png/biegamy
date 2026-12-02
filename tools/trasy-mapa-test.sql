-- Testy 20261244_trasy_mapa.sql (MAPKI b: linia trasy dla innych, tylko przy zgodzie). Jedna transakcja, zawsze wycofana
-- (runner: tools/trasy-mapa-test.sh). Konta istniejące: A z trenerem (C = konto logowania trenera), X = obcy (nie A, nie trener A).
-- W transakcji A dostaje profil publiczny, zgodę, wpis treningu i linię; po rollback nic nie zostaje.
-- Sprawdza: tabela zamknięta dla klienta (RLS, zero polityk i uprawnień), zapis tylko przy zgodzie i profilu publicznym, odczyt tylko funkcją
-- (właściciel i trener widzą; obcy tylko przy zgodzie; bez zgody nikt), kasowanie przy cofnięciu zgody, profilu prywatnym i usunięciu treningu.
create or replace function pg_temp.mapa(p_uid uuid, p_log uuid) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  if p_uid is null then perform set_config('request.jwt.claims', '', true); else perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true); end if;
  execute 'set local role authenticated';
  r := public.trasa_mapa(p_log);
  execute 'reset role';
  return r;
end $f$;
create or replace function pg_temp.wprost(p_rola text, p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text; n bigint;
begin
  if p_uid is not null then perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true); end if;
  execute 'set local role ' || p_rola;
  begin execute p_sql; get diagnostics n = row_count; w := n::text; exception when others then w := 'BLAD ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;

do $T$
declare a uuid; a_u uuid; c_u uuid; x uuid; x_u uuid; lg uuid; lg2 uuid; lgx uuid; r jsonb; w text; n bigint;
  WZOR constant text := '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
begin
  if to_regclass('public.trasy_mapa') is null or to_regprocedure('public.trasa_mapa(uuid)') is null then raise exception 'FAIL 0: brak tabeli albo funkcji (bez wdrożenia: TM_Z_MIGRACJA=1)'; end if;

  -- M1. tabela zamknięta: RLS, zero polityk, zero uprawnień klienta; funkcje wyzwalaczy nie do wołania
  if not (select relrowsecurity from pg_class where oid = 'public.trasy_mapa'::regclass) then raise exception 'FAIL M1a: RLS wyłączone'; end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'trasy_mapa') then raise exception 'FAIL M1b: jest polityka'; end if;
  if exists (select 1 from information_schema.table_privileges where table_schema = 'public' and table_name = 'trasy_mapa' and grantee in ('anon', 'authenticated', 'PUBLIC')) then raise exception 'FAIL M1c: klient ma uprawnienia do tabeli'; end if;
  if has_function_privilege('anon', 'public.trasa_mapa(uuid)', 'EXECUTE') then raise exception 'FAIL M1d: anon wykona funkcję odczytu'; end if;
  if has_function_privilege('authenticated', 'public.athletes_trasy_mapa_kasuj()', 'EXECUTE') or has_function_privilege('authenticated', 'public.trasy_mapa_tylko_ze_zgoda()', 'EXECUTE') then raise exception 'FAIL M1e: klient wykona funkcję wyzwalacza'; end if;
  if current_setting('test.swieza', true) = '1' and (select count(*) from public.trasy_mapa) is distinct from 0 then raise exception 'FAIL M1f: świeża migracja zostawiła wiersze'; end if;

  -- konta
  select d.id, d.user_id, d.coach_id into a, a_u, c_u from public.athletes d
   where d.user_id is not null and d.coach_id is not null and d.coach_id <> d.user_id and (select count(*) from public.athletes q where q.user_id = d.user_id) = 1 order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak zawodnika z trenerem'; end if;
  select q.id, q.user_id into x, x_u from public.athletes q
   where q.user_id is not null and q.id <> a and q.user_id <> c_u and q.user_id <> a_u and q.coach_id is distinct from a_u order by q.created_at limit 1;
  if x is null then raise exception 'FAIL 0: brak obcego konta'; end if;
  update public.athletes set is_public = true, trasy_publiczne = true where id = a;
  update public.athletes set is_public = true, trasy_publiczne = false where id = x;
  insert into public.training_logs (athlete_id, training_type, distance_km, logged_at) values (a, 'Spokojny', 8, now() - interval '1 hour') returning id into lg;
  insert into public.training_logs (athlete_id, training_type, distance_km, logged_at) values (a, 'Spokojny', 6, now() - interval '2 hours') returning id into lg2;
  insert into public.training_logs (athlete_id, training_type, distance_km, logged_at) values (x, 'Spokojny', 5, now() - interval '1 hour') returning id into lgx;

  -- M2. zapis: przy zgodzie wchodzi; bez zgody, przy profilu prywatnym i z cudzym treningiem po cichu nie powstaje
  insert into public.trasy_mapa (log_id, athlete_id, linia) values (lg, a, WZOR), (lg2, a, WZOR);
  if (select count(*) from public.trasy_mapa where athlete_id = a) is distinct from 2 then raise exception 'FAIL M2a: linia konta ze zgodą nie weszła'; end if;
  insert into public.trasy_mapa (log_id, athlete_id, linia) values (lgx, x, WZOR);
  if exists (select 1 from public.trasy_mapa where athlete_id = x) then raise exception 'FAIL M2b: linia konta BEZ zgody weszła'; end if;
  update public.athletes set is_public = false, trasy_publiczne = true where id = x;
  insert into public.trasy_mapa (log_id, athlete_id, linia) values (lgx, x, WZOR);
  if exists (select 1 from public.trasy_mapa where athlete_id = x) then raise exception 'FAIL M2c: linia konta z profilem PRYWATNYM weszła'; end if;
  insert into public.trasy_mapa (log_id, athlete_id, linia) values (lgx, a, WZOR);
  if exists (select 1 from public.trasy_mapa where log_id = lgx) then raise exception 'FAIL M2d: linia przypięta do cudzego treningu weszła'; end if;
  begin insert into public.trasy_mapa (log_id, athlete_id, linia) values (lg, a, ''); raise exception 'FAIL M2e: przyjęto pustą linię';
  exception when check_violation then null; when unique_violation then null; end;

  -- M3. klient nie czyta ani nie pisze tabeli wprost (właściciel też nie)
  for w in select pg_temp.wprost(q.rola, q.uid, q.s) from (values
      ('authenticated', a_u, 'select 1 from public.trasy_mapa'), ('authenticated', x_u, 'select 1 from public.trasy_mapa'), ('anon', null::uuid, 'select 1 from public.trasy_mapa'),
      ('authenticated', a_u, 'delete from public.trasy_mapa'), ('authenticated', x_u, 'update public.trasy_mapa set linia = ''abcd'''),
      ('authenticated', x_u, format('insert into public.trasy_mapa (log_id, athlete_id, linia) values (%L, %L, ''abcd'')', lgx, x))) q(rola, uid, s) loop
    if w is distinct from 'BLAD 42501' then raise exception 'FAIL M3: klient dotknął tabeli wprost (%)', w; end if;
  end loop;
  if (select count(*) from public.trasy_mapa where athlete_id = a and linia = WZOR) is distinct from 2 then raise exception 'FAIL M3b: wiersze zmienione mimo odmów'; end if;

  -- M4. odczyt funkcją: właściciel i trener widzą (swoj = true), obcy przy zgodzie widzi (swoj = false), gość nic
  r := pg_temp.mapa(a_u, lg); if r->>'linia' is distinct from WZOR or (r->>'swoj')::boolean is distinct from true then raise exception 'FAIL M4a: właściciel: %', r; end if;
  r := pg_temp.mapa(c_u, lg); if r->>'linia' is distinct from WZOR or (r->>'swoj')::boolean is distinct from true then raise exception 'FAIL M4b: trener: %', r; end if;
  r := pg_temp.mapa(x_u, lg); if r->>'linia' is distinct from WZOR or (r->>'swoj')::boolean is distinct from false then raise exception 'FAIL M4c: obcy przy zgodzie autora: %', r; end if;
  if (select array_agg(k order by k) from jsonb_object_keys(r) k) is distinct from array['ksztalt', 'linia', 'swoj'] then raise exception 'FAIL M4d: pola odpowiedzi: %', r; end if;
  if pg_temp.mapa(null, lg) is not null then raise exception 'FAIL M4e: bez zalogowania funkcja coś oddała'; end if;
  if pg_temp.mapa(x_u, lgx) is not null or pg_temp.mapa(x_u, null) is not null or pg_temp.mapa(x_u, gen_random_uuid()) is not null then raise exception 'FAIL M4f: odpowiedź dla treningu bez linii'; end if;

  -- M5. zamek w samej funkcji: zgoda zniknęła, a wiersz jeszcze jest (wyzwalacz kasujący wyłączony na chwilę) → nikt obcy nie dostaje linii
  alter table public.athletes disable trigger athletes_trasy_mapa_kasuj;
  update public.athletes set trasy_publiczne = false where id = a;
  if (select count(*) from public.trasy_mapa where athlete_id = a) is distinct from 2 then raise exception 'FAIL M5 (narzędzie): wiersze miały zostać'; end if;
  if pg_temp.mapa(x_u, lg) is not null then raise exception 'FAIL M5a: obcy widzi linię BEZ zgody autora'; end if;
  update public.athletes set trasy_publiczne = true, is_public = false where id = a;
  if pg_temp.mapa(x_u, lg) is not null then raise exception 'FAIL M5b: obcy widzi linię przy profilu PRYWATNYM'; end if;
  update public.athletes set is_public = true where id = a;
  alter table public.athletes enable trigger athletes_trasy_mapa_kasuj;
  if pg_temp.mapa(x_u, lg) is null then raise exception 'FAIL M5c: po przywróceniu zgody linia powinna wrócić'; end if;

  -- M6. kasowanie: cofnięcie zgody przez właściciela (jak przełącznik w profilu) usuwa WSZYSTKIE jego linie od razu
  w := pg_temp.wprost('authenticated', a_u, format('update public.athletes set trasy_publiczne = false where id = %L', a));
  if w is distinct from '1' then raise exception 'FAIL M6a: właściciel nie cofnął zgody (%)', w; end if;
  if exists (select 1 from public.trasy_mapa where athlete_id = a) then raise exception 'FAIL M6b: po cofnięciu zgody linie zostały'; end if;
  if pg_temp.mapa(a_u, lg) is not null or pg_temp.mapa(x_u, lg) is not null then raise exception 'FAIL M6c: po cofnięciu zgody funkcja coś oddaje'; end if;
  -- ponowna zgoda niczego nie przywraca sama (linie wracają dopiero z dociągnięcia)
  update public.athletes set trasy_publiczne = true where id = a;
  if exists (select 1 from public.trasy_mapa where athlete_id = a) then raise exception 'FAIL M6d: linie wróciły same'; end if;

  -- M7. profil prywatny też kasuje; zwykła zmiana profilu nie
  insert into public.trasy_mapa (log_id, athlete_id, linia) values (lg, a, WZOR), (lg2, a, WZOR);
  update public.athletes set city = city where id = a;
  if (select count(*) from public.trasy_mapa where athlete_id = a) is distinct from 2 then raise exception 'FAIL M7a: zwykła zmiana profilu skasowała linie'; end if;
  update public.athletes set is_public = false where id = a;
  if exists (select 1 from public.trasy_mapa where athlete_id = a) then raise exception 'FAIL M7b: przy profilu prywatnym linie zostały'; end if;

  -- M8. usunięcie treningu usuwa jego linię (tak znika też przy usunięciu konta)
  update public.athletes set is_public = true where id = a;
  insert into public.trasy_mapa (log_id, athlete_id, linia) values (lg, a, WZOR), (lg2, a, WZOR);
  delete from public.training_logs where id = lg;
  if exists (select 1 from public.trasy_mapa where log_id = lg) or (select count(*) from public.trasy_mapa where athlete_id = a) is distinct from 1 then raise exception 'FAIL M8: linia usuniętego treningu została'; end if;

  -- M9. zgoda X nie kasuje ani nie odsłania niczego u A
  update public.athletes set trasy_publiczne = false where id = x;
  if (select count(*) from public.trasy_mapa where athlete_id = a) is distinct from 1 then raise exception 'FAIL M9: zmiana zgody X ruszyła linie A'; end if;

  raise exception 'TESTY MAPY DLA INNYCH ZIELONE: 31 asercji';
end $T$;
