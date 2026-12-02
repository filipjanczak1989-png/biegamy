-- Test po skutku 20261245 (nowe Dziś dla wszystkich), część 1: po migracji. W transakcji z .sh, zawsze wycofanej. Nie wypisuje kont.
-- Odpowiedź RPC jako konkretne konto sprawdza pomocnicza funkcja tworzona w tej transakcji (znika z wycofaniem).
create function public._test_dzis_wszyscy_jako(u uuid) returns text language plpgsql as $f$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v := public.dzis_wersja();
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  return v;
end $f$;

do $test$
declare n int := 0; z uuid; bez uuid; pr uuid; nz uuid;
begin
  -- 0. przełącznik z 20261225 jest, funkcja niezmieniona (dalej czyta nowe_dla_wszystkich), anon bez EXECUTE
  if to_regclass('public.dzis_ustawienia') is null or to_regprocedure('public.dzis_wersja()') is null then raise exception 'FAIL 0a: brak przełącznika (20261225)'; end if;
  if pg_get_functiondef('public.dzis_wersja()'::regprocedure) not like '%nowe_dla_wszystkich%' then raise exception 'FAIL 0b: dzis_wersja bez reguły nowe_dla_wszystkich'; end if;
  if has_function_privilege('anon', 'public.dzis_wersja()', 'execute') then raise exception 'FAIL 0c: anon woła dzis_wersja'; end if;
  n := n + 3;

  -- 1. po 20261245: oba ustawienia true
  if (select count(*) from public.dzis_ustawienia where klucz in ('nowe_wlaczone', 'nowe_dla_wszystkich') and wartosc = 'true') <> 2 then
    raise exception 'FAIL 1: nie oba ustawienia true (migracja 20261245 nie weszła)'; end if;
  n := n + 1;

  -- 2. konta do sprawdzenia (nie wypisujemy): zawodnik z trenerem i bez trenera SPOZA listy dzis_nowe_konta (sprawdzamy drogę „dla wszystkich”,
  --    nie listę), konto próby akcji (startujący akcji testowej 'proba'), konto bez wiersza zawodnika (jeśli takie jest)
  select a.user_id into z from public.athletes a where a.user_id is not null and a.coach_id is not null and not exists (select 1 from public.dzis_nowe_konta k where k.user_id = a.user_id) order by a.id limit 1;
  select a.user_id into bez from public.athletes a where a.user_id is not null and a.coach_id is null and not exists (select 1 from public.dzis_nowe_konta k where k.user_id = a.user_id) order by a.id limit 1;
  select t.user_id into pr from public.akcje ak join public.akcja_startujacy s on s.akcja_id = ak.id join public.athletes t on t.id = s.athlete_id where ak.slug = 'proba' and ak.testowa and t.user_id is not null order by t.id limit 1;
  select u.id into nz from auth.users u where not exists (select 1 from public.athletes a where a.user_id = u.id) order by u.id limit 1;
  if z is null or bez is null or pr is null then raise exception 'FAIL 2: brak konta do testu (z trenerem / bez trenera / próba akcji)'; end if;
  n := n + 1;

  -- 3. wszyscy „nowy”: zawodnik z trenerem, bez trenera, konto próby akcji; konto bez wiersza zawodnika też (front i tak pokaże pierwsze kroki)
  if public._test_dzis_wszyscy_jako(z) <> 'nowy' then raise exception 'FAIL 3a: zawodnik z trenerem nie dostaje nowego'; end if;
  if public._test_dzis_wszyscy_jako(bez) <> 'nowy' then raise exception 'FAIL 3b: zawodnik bez trenera nie dostaje nowego'; end if;
  if public._test_dzis_wszyscy_jako(pr) <> 'nowy' then raise exception 'FAIL 3c: konto próby akcji nie dostaje nowego'; end if;
  if nz is not null and public._test_dzis_wszyscy_jako(nz) <> 'nowy' then raise exception 'FAIL 3d: konto bez wiersza zawodnika nie dostaje nowego z RPC'; end if;
  n := n + 4;

  perform set_config('bm.test_dzis_wszyscy_n', n::text, true);
  perform set_config('bm.test_dzis_wszyscy_bez', bez::text, true);
end $test$;
