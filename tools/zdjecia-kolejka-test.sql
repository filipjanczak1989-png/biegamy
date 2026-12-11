-- Test 20261269 kolejka zdjęć przepisów (runner: tools/zdjecia-kolejka-test.sh): jedna transakcja, zawsze wycofana.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.jako(p_rola text, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  execute 'set local role ' || p_rola;
  begin execute p_sql; w := 'ok'; exception when others then w := 'ERR ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.zajmij() returns uuid language plpgsql as $f$
declare v uuid;
begin
  select z.id into v from public.zdjecia_kolejka_zajmij() z;
  return v;
end $f$;

do $t$
declare a uuid := '0aaaaaaa-0000-4000-8000-0000000000a1'; b uuid := '0aaaaaaa-0000-4000-8000-0000000000a2'; c uuid := '0aaaaaaa-0000-4000-8000-0000000000a3';
  v uuid; n int;
begin
  -- K0 obiekty
  perform pg_temp.zakladam((select count(*) = 3 from information_schema.columns where table_schema = 'public' and table_name = 'recipes' and column_name in ('zdjecie_proby', 'zdjecie_proba_at', 'zdjecie_blad')), 'K0 kolumny prób recipes');
  perform pg_temp.zakladam(to_regclass('public.przepisy_zdjecia_licznik') is not null, 'K0 licznik');
  perform pg_temp.zakladam(to_regprocedure('public.zdjecia_kolejka_zajmij()') is not null and to_regprocedure('public.zdjecia_kolejka_jest_praca()') is not null, 'K0 funkcje');
  -- K1 uprawnienia i bezpieczeństwo
  perform pg_temp.zakladam(not has_function_privilege('anon', 'public.zdjecia_kolejka_zajmij()', 'EXECUTE') and not has_function_privilege('authenticated', 'public.zdjecia_kolejka_zajmij()', 'EXECUTE'), 'K1 zajmij niedostępna dla anon i authenticated');
  perform pg_temp.zakladam(has_function_privilege('service_role', 'public.zdjecia_kolejka_zajmij()', 'EXECUTE'), 'K1 zajmij dla service_role');
  perform pg_temp.zakladam(not has_function_privilege('anon', 'public.zdjecia_kolejka_jest_praca()', 'EXECUTE') and not has_function_privilege('authenticated', 'public.zdjecia_kolejka_jest_praca()', 'EXECUTE') and not has_function_privilege('service_role', 'public.zdjecia_kolejka_jest_praca()', 'EXECUTE'), 'K1 jest_praca dla nikogo z ról API');
  perform pg_temp.zakladam((select bool_and(p.prosecdef and 'search_path=""' = any (p.proconfig)) from pg_proc p where p.oid in ('public.zdjecia_kolejka_zajmij()'::regprocedure, 'public.zdjecia_kolejka_jest_praca()'::regprocedure)), 'K1 security definer i pusty search_path');
  perform pg_temp.zakladam(pg_temp.jako('anon', 'select * from public.zdjecia_kolejka_zajmij()') = 'ERR 42501' and pg_temp.jako('authenticated', 'select * from public.zdjecia_kolejka_zajmij()') = 'ERR 42501', 'K1 zajmij odrzucona dla anon i authenticated');
  perform pg_temp.zakladam(pg_temp.jako('authenticated', 'select 1 from public.przepisy_zdjecia_licznik') = 'ERR 42501' and pg_temp.jako('anon', 'select 1 from public.przepisy_zdjecia_licznik') = 'ERR 42501' and pg_temp.jako('service_role', 'select 1 from public.przepisy_zdjecia_licznik') = 'ERR 42501', 'K2 licznik zamknięty dla ról API');
  perform pg_temp.zakladam((select c.relrowsecurity from pg_class c where c.oid = 'public.przepisy_zdjecia_licznik'::regclass) and not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'przepisy_zdjecia_licznik'), 'K2 RLS włączone, bez polityk');
  perform pg_temp.zakladam(pg_temp.jako('service_role', 'select * from public.zdjecia_kolejka_zajmij()') = 'ok', 'K1 service_role wywoła zajmij');
  -- K3 cron
  perform pg_temp.zakladam((select count(*) from cron.job where jobname = 'zdjecia-przepisow-kolejka' and schedule = '*/2 * * * *' and command like '%/functions/v1/zdjecia-przepisow-kolejka%' and command like '%push_hook_secret%' and command like '%where public.zdjecia_kolejka_jest_praca()%') = 1, 'K3 cron co 2 minuty, sekret z Vault, tylko gdy jest praca');

  -- czyste pole: istniejące przepisy poza kolejką, licznik pusty
  update public.recipes set zdjecie_proby = 3;
  delete from public.przepisy_zdjecia_licznik;
  perform pg_temp.zakladam(public.zdjecia_kolejka_jest_praca() is false, 'K4 bez przepisów do obsłużenia: jest_praca = false');
  perform pg_temp.zakladam(pg_temp.zajmij() is null, 'K4 bez przepisów zajmij nic nie zwraca');

  insert into public.recipes (id, title, kcal, created_at) values (a, 'TEST A', 1, now() - interval '3 hours'), (b, 'TEST B', 1, now() - interval '2 hours'), (c, 'TEST C', 1, now() - interval '1 hour');
  perform pg_temp.zakladam(public.zdjecia_kolejka_jest_praca() is true, 'K5 są trzy przepisy: jest_praca = true');
  -- K6 kolejność i blokada
  perform pg_temp.zakladam(pg_temp.zajmij() = a, 'K6 pierwszy zajęty: najstarszy');
  perform pg_temp.zakladam((select zdjecie_proby = 1 and zdjecie_proba_at is not null from public.recipes where id = a), 'K6 próba zapisana (1, czas)');
  perform pg_temp.zakladam(pg_temp.zajmij() = b, 'K6 drugi: następny, zajęty A pominięty (blokada okna)');
  perform pg_temp.zakladam(pg_temp.zajmij() = c, 'K6 trzeci: C');
  perform pg_temp.zakladam(pg_temp.zajmij() is null and public.zdjecia_kolejka_jest_praca() is false, 'K6 czwarty: nic, jest_praca = false (wszystkie w oknie 10 min)');
  perform pg_temp.zakladam((select proby from public.przepisy_zdjecia_licznik where dzien = (now() at time zone 'utc')::date) = 3, 'K7 licznik dzienny = 3 zajęcia');
  -- K8 ponowna próba po oknie, maks. 3 próby
  update public.recipes set zdjecie_proba_at = now() - interval '5 minutes' where id = a;
  perform pg_temp.zakladam(public.zdjecia_kolejka_jest_praca() is false and pg_temp.zajmij() is null, 'K8 po 5 minutach A jeszcze zablokowany (okno 10 min)');
  update public.recipes set zdjecie_proba_at = now() - interval '11 minutes' where id = a;
  perform pg_temp.zakladam(public.zdjecia_kolejka_jest_praca() is true and pg_temp.zajmij() = a, 'K8 po 10 minutach A wraca do kolejki');
  perform pg_temp.zakladam((select zdjecie_proby from public.recipes where id = a) = 2, 'K8 druga próba');
  update public.recipes set zdjecie_proba_at = now() - interval '11 minutes' where id = a;
  v := pg_temp.zajmij();
  perform pg_temp.zakladam(v = a and (select zdjecie_proby from public.recipes where id = a) = 3, 'K8 trzecia próba');
  update public.recipes set zdjecie_proba_at = now() - interval '11 minutes' where id in (a, b, c);
  perform pg_temp.zakladam(pg_temp.zajmij() = b, 'K8 po trzech próbach A odpada, kolejny B (druga próba)');
  update public.recipes set zdjecie_proby = 3 where id in (b, c);
  update public.recipes set zdjecie_proba_at = now() - interval '11 minutes' where id in (a, b, c);
  perform pg_temp.zakladam(pg_temp.zajmij() is null and public.zdjecia_kolejka_jest_praca() is false, 'K8 wszystkie po 3 próbach: nic nie wraca');
  -- K9 przepis ze zdjęciem poza kolejką
  update public.recipes set zdjecie_proby = 0, zdjecie_proba_at = null where id = c;
  update public.recipes set zdjecie_sciezka = 'biblioteka/' || c::text || '.jpg' where id = c;
  perform pg_temp.zakladam(pg_temp.zajmij() is null, 'K9 przepis ze zdjęciem nie jest zajmowany');
  update public.recipes set zdjecie_sciezka = null where id = c;
  perform pg_temp.zakladam(pg_temp.zajmij() = c, 'K9 po zdjęciu ścieżki wraca');
  -- K10 dzienny limit 40
  update public.recipes set zdjecie_proby = 0, zdjecie_proba_at = null where id in (a, b);
  update public.przepisy_zdjecia_licznik set proby = 40 where dzien = (now() at time zone 'utc')::date;
  perform pg_temp.zakladam(public.zdjecia_kolejka_jest_praca() is false and pg_temp.zajmij() is null, 'K10 licznik 40: jest_praca = false i zajmij pusta');
  update public.przepisy_zdjecia_licznik set proby = 39 where dzien = (now() at time zone 'utc')::date;
  perform pg_temp.zakladam(public.zdjecia_kolejka_jest_praca() is true and pg_temp.zajmij() = a, 'K10 licznik 39: jeszcze jedno zajęcie');
  perform pg_temp.zakladam(pg_temp.zajmij() is null, 'K10 po 40 prób koniec na dziś');
  -- K11 nowy dzień zaczyna od zera
  update public.przepisy_zdjecia_licznik set dzien = (now() at time zone 'utc')::date - 1;
  perform pg_temp.zakladam(public.zdjecia_kolejka_jest_praca() is true and pg_temp.zajmij() = b, 'K11 wczorajszy licznik nie blokuje dziś');
  -- K12 ograniczenia
  perform pg_temp.zakladam(pg_temp.jako('postgres', 'update public.recipes set zdjecie_blad = repeat(''x'', 301) where id = ''' || a::text || '''') = 'ERR 23514', 'K12 zdjecie_blad do 300 znaków');
  perform pg_temp.zakladam(pg_temp.jako('postgres', 'update public.recipes set zdjecie_proby = 4 where id = ''' || a::text || '''') = 'ERR 23514', 'K12 zdjecie_proby do 3');
  select count(*) into n from public.recipes where id in (a, b, c);
  perform pg_temp.zakladam(n = 3, 'K12 przepisy testowe istnieją');
  raise notice 'TESTY ZDJECIA KOLEJKA ZIELONE: %', current_setting('test.n');
end $t$;
select 'TESTY ZDJECIA KOLEJKA ZIELONE' as wynik;
