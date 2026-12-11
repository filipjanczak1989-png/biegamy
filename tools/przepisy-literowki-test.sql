-- Test 20261271 (poprawki tytułów i opisów przepisów) w wycofanej transakcji; runner: tools/przepisy-literowki-test.sh.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
do $t$
begin
  perform pg_temp.zakladam((select title from public.recipes where id = '58f2c908-f7ad-46db-908a-383acd61d7d6') is not distinct from 'Jajecznica z podsmażaną wołowiną i pieczarkami', 'L1 tytuł jajecznicy poprawiony');
  perform pg_temp.zakladam((select title from public.recipes where id = '9200c2f8-1ced-4ffc-a280-537e7b3845cf') is not distinct from 'Filet z dorsza z warzywami i kaszą jaglaną', 'L2 tytuł fileta z dorsza poprawiony');
  perform pg_temp.zakladam(not exists (select 1 from public.recipes where title ~* 'skanaliz' or description ~* '(przeklopa|lekkowiątkowe|zdowych|proporacja|spokojoną|drobionego|bogatej białku|kasję pełnę)'), 'L3 żadne z błędnych słów nie zostało w bazie');
  perform pg_temp.zakladam((select count(*) from public.recipes) = 20, 'L4 nadal 20 przepisów biblioteki');
  perform pg_temp.zakladam(not exists (select 1 from public.recipes where title is null or description is null or char_length(title) > 60), 'L5 tytuły niepuste i do 60 znaków');
  perform pg_temp.zakladam((select count(*) from public.recipes where zdjecie_sciezka is not null) >= 19, 'L6 zdjęcia przepisów nietknięte');
  raise notice 'TESTY LITEROWKI ZIELONE: %', current_setting('test.n');
end $t$;
select 'TESTY LITEROWKI ZIELONE' as wynik;
