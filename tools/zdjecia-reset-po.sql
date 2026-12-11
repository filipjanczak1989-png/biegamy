create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
do $t$
declare r record;
begin
  select * into r from public.recipes where id = '0bbbbbbb-0000-4000-8000-0000000000a1';
  perform pg_temp.zakladam(r.zdjecie_proby = 0 and r.zdjecie_proba_at is null and r.zdjecie_blad is null, 'Z1 wyczerpany przepis bez zdjęcia dostał świeże próby (0, bez czasu, bez błędu)');
  select * into r from public.recipes where id = '0bbbbbbb-0000-4000-8000-0000000000a2';
  perform pg_temp.zakladam(r.zdjecie_proby = 2 and r.zdjecie_proba_at is not null and r.zdjecie_blad = 'inny blad', 'Z2 przepis w trakcie prób (2) bez zmian');
  select * into r from public.recipes where id = '0bbbbbbb-0000-4000-8000-0000000000a3';
  perform pg_temp.zakladam(r.zdjecie_proby = 3 and r.zdjecie_blad = 'stary blad' and r.zdjecie_sciezka is not null, 'Z3 przepis ze zdjęciem nietknięty');
  select * into r from public.recipes where id = '0bbbbbbb-0000-4000-8000-0000000000a4';
  perform pg_temp.zakladam(r.zdjecie_proby = 0 and r.zdjecie_blad is null, 'Z4 przepis bez prób bez zmian');
  perform pg_temp.zakladam(not exists (select 1 from public.recipes x where x.zdjecie_sciezka is null and x.zdjecie_proby >= 3), 'Z5 żaden przepis bez zdjęcia nie ma 3 prób');
  perform pg_temp.zakladam(public.zdjecia_kolejka_jest_praca() is true or (select coalesce(max(proby), 0) from public.przepisy_zdjecia_licznik where dzien = (now() at time zone 'utc')::date) >= 40, 'Z6 kolejka widzi pracę (albo wyczerpany limit dnia)');
  raise notice 'TESTY ZDJECIA RESET ZIELONE: %', current_setting('test.n');
end $t$;
select 'TESTY ZDJECIA RESET ZIELONE' as wynik;
