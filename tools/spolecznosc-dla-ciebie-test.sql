-- Testy 20261248: karta „Dla Ciebie” (brawa z nieprzeczytanych wpisów dzwonka, 48 h, jeden wiersz na zdarzenie; obserwacje 48 h; pusta karta),
-- „Ktoś z BiegaMy” w jednej funkcji imienia i skrót e-maila w powiadomieniu o rejestracji. Jedna transakcja, zawsze wycofana
-- (runner: tools/spolecznosc-dla-ciebie-test.sh). Konta: pięć istniejących profili; ich prawdziwe brawa, wpisy „brawa”, odznaki i obserwacje z ostatnich
-- dni znikają TYLKO w tej transakcji (prawdziwa aktywność nie może wywrócić liczb testu).
create or replace function pg_temp.sdc_jako(p_uid uuid, p_co text, p_klucz text default null) returns jsonb language plpgsql as $f$
declare r jsonb; n int;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if p_co = 'brawo' then r := public.spolecznosc_brawo(p_klucz);
  elsif p_co = 'tablica' then r := public.spolecznosc_tablica(null, null, 50, 'wszyscy');
  elsif p_co = 'przeczytaj' then
    update public.notifications set read = true where type = 'brawa' and klucz = p_klucz;   -- to samo zapytanie co strona (RLS: tylko własne)
    get diagnostics n = row_count; r := to_jsonb(n);
  end if;
  execute 'reset role';
  return r;
end $f$;
create or replace function pg_temp.sdc_braw(r jsonb, p_klucz text) returns jsonb language sql as $f$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements(coalesce(r->'dla_ciebie', '[]'::jsonb)) x where x->>'rodzaj' = 'brawa' and (p_klucz is null or x->>'klucz' = p_klucz)
$f$;
create or replace function pg_temp.sdc_obs(r jsonb, p_id uuid) returns int language sql as $f$
  select count(*)::int from jsonb_array_elements(coalesce(r->'dla_ciebie', '[]'::jsonb)) x where x->>'rodzaj' = 'obserwuje' and x->>'id' = p_id::text
$f$;

do $T$
declare
  n int := 0; ids uuid[]; uids uuid[];
  v uuid; a uuid; b uuid; c uuid; d uuid; v_u uuid; a_u uuid; b_u uuid; c_u uuid; d_u uuid;
  lg uuid; kt text; r jsonb; x jsonb; wiad text; nowe uuid; zast text;
begin
  if position('n.read is not true' in pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) = 0 then
    raise exception 'FAIL 0: „dla Ciebie” w wersji sprzed 20261248 (bez wdrożenia: SDC_Z_MIGRACJA=1)';
  end if;
  select array_agg(id order by created_at), array_agg(user_id order by created_at) into ids, uids
    from (select x.id, x.user_id, x.created_at from public.athletes x where x.user_id is not null order by x.created_at limit 5) q;
  v := ids[1]; a := ids[2]; b := ids[3]; c := ids[4]; d := ids[5];
  v_u := uids[1]; a_u := uids[2]; b_u := uids[3]; c_u := uids[4]; d_u := uids[5];
  delete from public.spolecznosc_brawa where kto = any (ids) or komu = any (ids);
  delete from public.notifications where athlete_id = any (ids) and type = 'brawa';
  delete from public.achievements where athlete_id = any (ids) and earned_at > now() - interval '8 days';
  delete from public.follows where (following_id = any (ids) or follower_id = any (ids)) and created_at > now() - interval '8 days';
  update public.athletes set is_public = true,  full_name = 'Widz Testowy'               where id = v;
  update public.athletes set is_public = true,  full_name = 'Autorka Testowa'            where id = a;
  update public.athletes set is_public = true,  full_name = 'ktos.testowy@przyklad.test' where id = b;
  update public.athletes set is_public = false, full_name = 'Cichy Testowy'              where id = c;
  update public.athletes set is_public = true,  full_name = '  Al  Bo  '                 where id = d;
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, logged_at, source)
  values (a, 6, '33:00', 'Spokojny', now() - interval '2 seconds', 'manual') returning id into lg;
  kt := 't:' || lg::text;

  -- 1. jedna funkcja imienia: „Ktoś z BiegaMy” dla e-maila i krótkiego pierwszego wyrazu; zwykłe imię bez zmian
  zast := public.spolecznosc_imie('ktos@przyklad.test');
  if zast is distinct from 'Ktoś z BiegaMy' or public.spolecznosc_imie('Al Bo') is distinct from 'Ktoś z BiegaMy' or public.spolecznosc_imie('  Ola  Nowak ') is distinct from 'Ola' then
    raise exception 'FAIL 1a: zastępnik imienia: %', zast; end if;
  if position('''Zawodnik''' in pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) > 0 or position('public.spolecznosc_imie(a.full_name)' in pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) = 0 then
    raise exception 'FAIL 1b: kafel Dziś ma własną kopię reguły imienia'; end if;
  n := n + 2;

  -- 2. brawa od czterech osób: JEDEN wiersz na zdarzenie, najnowsze imię, liczba wszystkich; e-mail w imieniu → „Ktoś z BiegaMy” (karta i dzwonek)
  perform pg_temp.sdc_jako(v_u, 'brawo', kt); perform pg_temp.sdc_jako(c_u, 'brawo', kt); perform pg_temp.sdc_jako(d_u, 'brawo', kt); perform pg_temp.sdc_jako(b_u, 'brawo', kt);
  r := pg_temp.sdc_jako(a_u, 'tablica');
  x := pg_temp.sdc_braw(r, kt);
  if jsonb_array_length(x) <> 1 then raise exception 'FAIL 2a: wierszy na zdarzenie: %', x; end if;
  if (x->0->>'ile')::int <> 4 or jsonb_array_length(x->0->'osoby') <> 1 or x->0->'osoby'->0->>'imie' is distinct from 'Ktoś z BiegaMy' or x->0->'co'->>'typ' <> 'Spokojny' then
    raise exception 'FAIL 2b: wiersz: %', x; end if;
  select message into wiad from public.notifications where athlete_id = a and type = 'brawa' and klucz = kt;
  if wiad is distinct from 'Ktoś z BiegaMy i 3 inne osoby — brawa za Twój trening: Spokojny 6 km' then raise exception 'FAIL 2c: dzwonek: %', wiad; end if;
  if r::text ~ '(przyklad|ktos\.testowy)' or wiad ~ '@' then raise exception 'FAIL 2d: e-mail w karcie albo w dzwonku'; end if;
  n := n + 4;

  -- 3. osoba z profilem prywatnym jako najnowsza: autor widzi imię, bez id
  perform pg_temp.sdc_jako(c_u, 'brawo', kt); perform pg_temp.sdc_jako(c_u, 'brawo', kt);
  x := pg_temp.sdc_braw(pg_temp.sdc_jako(a_u, 'tablica'), kt);
  if x->0->'osoby'->0->>'imie' is distinct from 'Cichy' or jsonb_typeof(x->0->'osoby'->0->'id') <> 'null' then raise exception 'FAIL 3a: prywatna u autora: %', x; end if;
  if jsonb_array_length(pg_temp.sdc_braw(pg_temp.sdc_jako(v_u, 'tablica'), null)) <> 0 then raise exception 'FAIL 3b: cudze brawa w „dla Ciebie” innej osoby'; end if;
  n := n + 2;

  -- 4. wspólny stan z dzwonkiem: przeczytane (zapytanie strony) = znika z karty; inna osoba nie oznaczy cudzego; nowe brawo = wraca
  if (pg_temp.sdc_jako(v_u, 'przeczytaj', kt))::int <> 0 then raise exception 'FAIL 4a: obcy oznaczył cudzy wpis jako przeczytany'; end if;
  if jsonb_array_length(pg_temp.sdc_braw(pg_temp.sdc_jako(a_u, 'tablica'), kt)) <> 1 then raise exception 'FAIL 4b: wpis zniknął bez przeczytania'; end if;
  if (pg_temp.sdc_jako(a_u, 'przeczytaj', kt))::int <> 1 then raise exception 'FAIL 4c: autor nie oznaczył swojego wpisu'; end if;
  if jsonb_array_length(pg_temp.sdc_braw(pg_temp.sdc_jako(a_u, 'tablica'), kt)) <> 0 then raise exception 'FAIL 4d: przeczytany wpis dalej w karcie'; end if;
  update public.notifications set read = true where athlete_id = a and type = 'brawa' and klucz = kt;   -- jak otwarcie dzwonka (wszystkie)
  perform pg_temp.sdc_jako(d_u, 'brawo', kt); perform pg_temp.sdc_jako(d_u, 'brawo', kt);   -- cofnięcie i znowu: nowe brawo
  x := pg_temp.sdc_braw(pg_temp.sdc_jako(a_u, 'tablica'), kt);
  if jsonb_array_length(x) <> 1 or x->0->'osoby'->0->>'imie' is distinct from 'Ktoś z BiegaMy' then raise exception 'FAIL 4e: nowe brawo nie wróciło do karty: %', x; end if;
  n := n + 5;

  -- 5. 48 h od ostatniego brawa (czas wpisu w dzwonku); w dzwonku wpis zostaje
  update public.notifications set created_at = now() - interval '47 hours' where athlete_id = a and type = 'brawa' and klucz = kt;
  if jsonb_array_length(pg_temp.sdc_braw(pg_temp.sdc_jako(a_u, 'tablica'), kt)) <> 1 then raise exception 'FAIL 5a: wpis sprzed 47 h zniknął'; end if;
  update public.notifications set created_at = now() - interval '49 hours' where athlete_id = a and type = 'brawa' and klucz = kt;
  if jsonb_array_length(pg_temp.sdc_braw(pg_temp.sdc_jako(a_u, 'tablica'), kt)) <> 0 then raise exception 'FAIL 5b: wpis sprzed 49 h dalej w karcie'; end if;
  if not exists (select 1 from public.notifications where athlete_id = a and type = 'brawa' and klucz = kt) then raise exception 'FAIL 5c: wpis zniknął z dzwonka'; end if;
  n := n + 3;

  -- 6. „obserwuje Cię”: 48 h (bez stanu przeczytane)
  insert into public.follows (follower_id, following_id, created_at) values (v, a, now() - interval '47 hours');
  if pg_temp.sdc_obs(pg_temp.sdc_jako(a_u, 'tablica'), v) <> 1 then raise exception 'FAIL 6a: obserwacja sprzed 47 h'; end if;
  update public.follows set created_at = now() - interval '49 hours' where follower_id = v and following_id = a;
  if pg_temp.sdc_obs(pg_temp.sdc_jako(a_u, 'tablica'), v) <> 0 then raise exception 'FAIL 6b: obserwacja sprzed 49 h dalej w karcie'; end if;
  n := n + 2;

  -- 7. nic nowego = pusta karta (strona wtedy chowa sekcję)
  delete from public.follows where following_id = a and created_at > now() - interval '3 days';
  update public.notifications set read = true where athlete_id = a and type = 'brawa';
  r := pg_temp.sdc_jako(a_u, 'tablica');
  if jsonb_typeof(r->'dla_ciebie') <> 'array' or jsonb_array_length(r->'dla_ciebie') <> 0 then raise exception 'FAIL 7a: karta nie jest pusta: %', r->'dla_ciebie'; end if;
  n := n + 1;

  -- 8. profil autora prywatny: wiersz braw znika (zdarzenia nie ma na tablicy)
  update public.notifications set read = false, created_at = now() where athlete_id = a and type = 'brawa' and klucz = kt;
  update public.athletes set is_public = false where id = a;
  if jsonb_array_length(pg_temp.sdc_braw(pg_temp.sdc_jako(a_u, 'tablica'), kt)) <> 0 then raise exception 'FAIL 8a: brawa przy profilu prywatnym autora'; end if;
  update public.athletes set is_public = true where id = a;
  n := n + 1;

  -- 9. powiadomienie o rejestracji: e-mail w imieniu skrócony do „fi…@…”, pełny e-mail ani domena nigdy w treści
  insert into public.athletes (full_name) values ('filip.testowy@przyklad.test') returning id into nowe;
  select message into wiad from public.notifications where type = 'new_athlete' and from_athlete_id = nowe;
  if wiad is null or position('Nowa rejestracja: fi…@… — ' in wiad) <> 1 then raise exception 'FAIL 9a: rejestracja z e-mailem: %', coalesce(wiad, '(brak wpisu)'); end if;
  if wiad ~ '(filip\.testowy|przyklad|@przyklad)' then raise exception 'FAIL 9b: pełny e-mail albo domena w treści'; end if;
  insert into public.athletes (full_name) values ('Jan Testowy') returning id into nowe;
  select message into wiad from public.notifications where type = 'new_athlete' and from_athlete_id = nowe;
  if position('Nowa rejestracja: Jan Testowy — ' in coalesce(wiad, '')) <> 1 then raise exception 'FAIL 9c: zwykłe imię zmienione: %', wiad; end if;
  insert into public.athletes (full_name) values ('Ola o@przyklad.test') returning id into nowe;
  select message into wiad from public.notifications where type = 'new_athlete' and from_athlete_id = nowe;
  if position('Nowa rejestracja: Ola o…@… — ' in coalesce(wiad, '')) <> 1 then raise exception 'FAIL 9d: imię z e-mailem: %', wiad; end if;
  insert into public.athletes (full_name) values ('') returning id into nowe;
  select message into wiad from public.notifications where type = 'new_athlete' and from_athlete_id = nowe;
  if position('Nowa rejestracja: Nowy użytkownik — ' in coalesce(wiad, '')) <> 1 then raise exception 'FAIL 9e: puste imię: %', wiad; end if;
  n := n + 5;

  create temp table if not exists _sdc_wynik (wynik text) on commit drop;
  insert into _sdc_wynik values ('TESTY DLA CIEBIE ZIELONE: ' || n || ' asercji');
end $T$;
select wynik from _sdc_wynik;
