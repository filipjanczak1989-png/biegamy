-- Test po wdrożeniu 20261270 (runner: tools/zdjecia-reset-test.sh bez zmiennych): stan prawdziwej bazy, w wycofanej transakcji, bez wstawiania danych.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
do $t$
begin
  perform pg_temp.zakladam(exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'recipes' and c.column_name = 'zdjecie_proby')
    and to_regprocedure('public.zdjecia_kolejka_zajmij()') is not null, 'Z0 kolejka (20261269) jest w bazie');
  perform pg_temp.zakladam(not exists (select 1 from public.recipes x where x.zdjecie_sciezka is null and x.zdjecie_proby >= 3), 'Z5 żaden przepis bez zdjęcia nie ma wyczerpanych 3 prób');
  raise notice 'TESTY ZDJECIA RESET ZIELONE (po wdrożeniu): %', current_setting('test.n');
end $t$;
select 'TESTY ZDJECIA RESET ZIELONE (po wdrozeniu)' as wynik;
