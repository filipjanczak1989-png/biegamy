-- Testy po skutku migracji 20261285 (blizna 641): pytania „czy to ten sam trening”. Jedna transakcja, zawsze wycofana (ostatnia linia rzuca wyjątek).
-- Dwa konta zawodników wybiera z bazy w chwili testu. Dodaje im próbne treningi na 77,7 km z przedwczoraj. Prawdziwych treningów nie dotyka.
create function pg_temp.wpis(p_konto uuid, p_zapisany timestamptz, p_czas text default '7:30:00', p_typ text default 'Spokojny', p_km numeric default 77.7, p_dzien timestamptz default null)
returns uuid language sql as $f$
  insert into public.training_logs (id, athlete_id, training_type, distance_km, duration, feel, comment, logged_at, created_at, source, external_source, external_id)
  values (gen_random_uuid(), p_konto, p_typ, p_km, p_czas, 'good', 'próba', coalesce(p_dzien, date_trunc('day', now() - interval '2 days', 'Europe/Warsaw') + interval '12 hours'),
          p_zapisany, 'manual', 'app', gen_random_uuid()::text)
  returning id $f$;
create function pg_temp.zegarek(p_konto uuid, p_start timestamptz, p_import timestamptz, p_czas text default '7:31:00')
returns uuid language sql as $f$
  insert into public.training_logs (id, athlete_id, training_type, distance_km, duration, pace, heart_rate, elevation_gain, comment, logged_at, created_at, source, external_source, external_id, icu_urzadzenie)
  values (gen_random_uuid(), p_konto, 'Spokojny', 77.72, p_czas, '5:48', 141, 320, E'Bieg z zegarka\nnogi lekkie', p_start, p_import, 'intervals', 'intervals', 'proba-' || gen_random_uuid(), 'Zegarek próbny')
  returning id $f$;

do $T$
declare
  n int := 0; u1 uuid; u2 uuid; k1 uuid; k2 uuid; f text;
  d0 timestamptz := date_trunc('day', now() - interval '2 days', 'Europe/Warsaw');   -- przedwczoraj, północ w Warszawie
  a uuid; b uuid; z uuid; z2 uuid; j jsonb; p jsonb; a0 jsonb; b0 jsonb; z0 jsonb; a1 jsonb;
begin
  if to_regprocedure('public.powtorki_moje()') is null or to_regprocedure('public.powtorka_odpowiedz(uuid, uuid)') is null or to_regprocedure('public.powtorka_cofnij(uuid)') is null
     or to_regclass('public.powtorki_decyzje') is null then
    raise exception 'FAIL 0: brak tabeli albo funkcji powtórek (migracja 20261285 niewdrożona albo wycofana)';
  end if;
  select x.user_id, x.id into u1, k1 from (select distinct on (q.user_id) q.user_id, q.id, q.created_at from public.athletes q where q.user_id is not null order by q.user_id, q.created_at) x
   order by x.created_at limit 1;
  select x.user_id, x.id into u2, k2 from (select distinct on (q.user_id) q.user_id, q.id, q.created_at from public.athletes q where q.user_id is not null order by q.user_id, q.created_at) x
   where x.user_id <> u1 order by x.created_at desc limit 1;
  if k1 is null or k2 is null then raise exception 'FAIL 0: brak dwóch kont do testu'; end if;
  update public.powtorki_ustawienia set od = d0 + interval '20 hours 59 minutes';   -- próbny import jest z 21:00

  -- 1. dwa wpisy (zapisane w południe i o 20:00), zegarek dosłał o 21:00 bieg od 4:00: jedno pytanie, dwa wpisy od najwcześniej zapisanego
  a := pg_temp.wpis(k1, d0 + interval '12 hours'); b := pg_temp.wpis(k1, d0 + interval '20 hours');
  z := pg_temp.zegarek(k1, d0 + interval '4 hours', d0 + interval '21 hours');
  insert into public.trasy (log_id, athlete_id, ksztalt) values (z, k1, 'proba');
  insert into public.log_comments (log_id, athlete_id, body, created_at) values (z, k2, 'brawo', now());
  insert into public.log_reactions (log_id, athlete_id, reaction_type) values (z, k2, 'fire'), (z, k1, 'fire'), (a, k1, 'fire');
  insert into public.spolecznosc_brawa (kto, komu, klucz) values (k2, k1, 't:' || z::text);
  select to_jsonb(l) into a0 from public.training_logs l where l.id = a;
  select to_jsonb(l) into b0 from public.training_logs l where l.id = b;
  select to_jsonb(l) into z0 from public.training_logs l where l.id = z;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.powtorki_moje();
  p := jsonb_path_query_first(j -> 'pytania', '$[*] ? (@.id == $id)', jsonb_build_object('id', z));
  if p is null then raise exception 'FAIL 1a: nie ma pytania'; end if;
  if p #>> '{wpisy,0,id}' is distinct from a::text or p #>> '{wpisy,1,id}' is distinct from b::text or jsonb_array_length(p -> 'wpisy') <> 2 then raise exception 'FAIL 1b: inne wpisy w pytaniu, liczba %', jsonb_array_length(p -> 'wpisy'); end if;
  if (p ->> 'km')::numeric is distinct from 77.72 or p ->> 'czas' is distinct from '7:31:00' or (p ->> 'bieg')::boolean is distinct from true or (p ->> 'start')::timestamptz is distinct from d0 + interval '4 hours'
     or p #>> '{wpisy,0,opis}' is distinct from 'próba' or (p #>> '{wpisy,1,zapisany}')::timestamptz is distinct from d0 + interval '20 hours' then raise exception 'FAIL 1c: treść pytania'; end if;
  begin perform 1 from public.powtorki_decyzje; raise exception 'FAIL 1d: tabela widoczna'; exception when insufficient_privilege then null; end;
  begin update public.powtorki_ustawienia set od = now(); raise exception 'FAIL 1e: data startu do zmiany z przeglądarki'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.powtorki__pary(k1); raise exception 'FAIL 1f: funkcja pomocnicza dostępna'; exception when insufficient_privilege then null; end;
  begin perform public.powtorki__zapisz(b, a0); raise exception 'FAIL 1g: zapis pomocniczy dostępny'; exception when insufficient_privilege then null; end;
  n := n + 7;

  -- 2. cudze i złe dane niczego nie zmieniają
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  if jsonb_path_exists(public.powtorki_moje(), '$.**.id ? (@ == $id)', jsonb_build_object('id', z)) then raise exception 'FAIL 2a: drugie konto widzi cudze pytanie'; end if;
  if public.powtorka_odpowiedz(z, a) is distinct from 'nieaktualne' or public.powtorka_odpowiedz(z) is distinct from 'nieaktualne' or public.powtorka_cofnij(z) is distinct from 'nieaktualne' then
    raise exception 'FAIL 2b: odpowiedź za kogoś'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  if public.powtorka_odpowiedz(null, a) is distinct from 'zle-dane' or public.powtorka_cofnij(null) is distinct from 'zle-dane' then raise exception 'FAIL 2c: puste dane'; end if;
  if public.powtorka_odpowiedz(z, z) is distinct from 'nieaktualne' or public.powtorka_odpowiedz(a, b) is distinct from 'nieaktualne'
     or public.powtorka_odpowiedz(z, gen_random_uuid()) is distinct from 'nieaktualne' then raise exception 'FAIL 2d: para spoza pytania'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  if public.powtorka_odpowiedz(z, a) is distinct from 'odmowa' or public.powtorka_cofnij(z) is distinct from 'odmowa'
     or public.powtorki_moje() is distinct from '{"pytania": [], "cofnij": []}'::jsonb then raise exception 'FAIL 2e: konto bez profilu'; end if;
  execute 'reset role';
  if (select count(*) from public.training_logs l where l.id in (a, b, z)) is distinct from 3::bigint or exists (select 1 from public.powtorki_decyzje x where x.zegarek_id = z) then
    raise exception 'FAIL 2f: coś się zmieniło'; end if;
  n := n + 6;

  -- 3. „To ten sam trening”: zostaje wpis człowieka z danymi z zegarka, osobny wiersz znika, dopiski przechodzą
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.powtorka_odpowiedz(z, a) is distinct from 'polaczony' then raise exception 'FAIL 3a'; end if;
  if public.powtorka_odpowiedz(z, a) is distinct from 'polaczony' or public.powtorka_odpowiedz(z, b) is distinct from 'nieaktualne' or public.powtorka_odpowiedz(z) is distinct from 'nieaktualne' then
    raise exception 'FAIL 3b: druga odpowiedź'; end if;
  j := public.powtorki_moje();
  p := jsonb_path_query_first(j -> 'cofnij', '$[*] ? (@.id == $id)', jsonb_build_object('id', z));
  if jsonb_path_exists(j -> 'pytania', '$[*] ? (@.id == $id)', jsonb_build_object('id', z)) or p ->> 'decyzja' is distinct from 'ten_sam' or (p ->> 'km')::numeric is distinct from 77.72
     or (p ->> 'start')::timestamptz is distinct from d0 + interval '4 hours' then raise exception 'FAIL 3c: odpowiedź do cofnięcia'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  if jsonb_path_exists(public.powtorki_moje(), '$.**.id ? (@ == $id)', jsonb_build_object('id', z)) or public.powtorka_odpowiedz(z, a) is distinct from 'nieaktualne'
     or public.powtorka_cofnij(z) is distinct from 'nieaktualne' then raise exception 'FAIL 3i: drugie konto widzi albo cofa cudzą odpowiedź'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  execute 'reset role';
  select to_jsonb(l) into a1 from public.training_logs l where l.id = a;
  if exists (select 1 from public.training_logs l where l.id = z) or (select to_jsonb(l) from public.training_logs l where l.id = b) is distinct from b0 then
    raise exception 'FAIL 3d: osobny wiersz został albo ruszony drugi wpis'; end if;
  foreach f in array array['distance_km', 'duration', 'training_type', 'logged_at', 'created_at', 'feel', 'source'] loop
    if a1 -> f is distinct from a0 -> f then raise exception 'FAIL 3e: zmienione pole człowieka %', f; end if;
  end loop;
  foreach f in array array['heart_rate', 'pace', 'elevation_gain', 'external_id', 'external_source', 'icu_urzadzenie'] loop
    if a1 -> f is distinct from z0 -> f then raise exception 'FAIL 3f: brak danych z zegarka %', f; end if;
  end loop;
  if a1 ->> 'comment' is distinct from E'próba\nnogi lekkie' then raise exception 'FAIL 3g: notatka'; end if;
  if not exists (select 1 from public.trasy t where t.log_id = a) or (select count(*) from public.log_comments q where q.log_id = a) is distinct from 1::bigint
     or (select count(*) from public.log_reactions q where q.log_id = a) is distinct from 2::bigint or not exists (select 1 from public.spolecznosc_brawa q where q.klucz = 't:' || a::text) then
    raise exception 'FAIL 3h: trasa, komentarz, reakcja albo brawo'; end if;
  n := n + 9;

  -- 4. cofnięcie: oba wiersze wracają co do pola, trasa, komentarz, reakcje i brawo też, pytanie się pojawia
  execute 'set local role authenticated';
  if public.powtorka_cofnij(z) is distinct from 'cofniety' or public.powtorka_cofnij(z) is distinct from 'nieaktualne' then raise exception 'FAIL 4a'; end if;
  if not jsonb_path_exists(public.powtorki_moje() -> 'pytania', '$[*] ? (@.id == $id)', jsonb_build_object('id', z)) then raise exception 'FAIL 4b: pytanie nie wróciło'; end if;
  execute 'reset role';
  if (select to_jsonb(l) from public.training_logs l where l.id = a) is distinct from a0 or (select to_jsonb(l) from public.training_logs l where l.id = z) is distinct from z0 then
    raise exception 'FAIL 4c: wiersze inne niż przed połączeniem'; end if;
  if not exists (select 1 from public.trasy t where t.log_id = z) then raise exception 'FAIL 4d: trasa'; end if;
  if (select array_agg(q.log_id) from public.log_comments q where q.log_id in (a, z)) is distinct from array[z] then raise exception 'FAIL 4e: komentarz został przy wpisie'; end if;
  if (select count(*) from public.log_reactions q where q.log_id = z) is distinct from 2::bigint or (select count(*) from public.log_reactions q where q.log_id = a) is distinct from 1::bigint then
    raise exception 'FAIL 4f: reakcje, także ta dana przy obu treningach'; end if;
  if (select array_agg(q.klucz) from public.spolecznosc_brawa q where q.klucz in ('t:' || a::text, 't:' || z::text)) is distinct from array['t:' || z::text] then raise exception 'FAIL 4g: brawo'; end if;
  n := n + 7;

  -- 5. poprawka zrobiona po połączeniu przeżywa cofnięcie, a wpis z własną trasą odzyskuje własną
  insert into public.trasy (log_id, athlete_id, ksztalt) values (a, k1, 'moja');
  execute 'set local role authenticated';
  perform public.powtorka_odpowiedz(z, a);
  update public.training_logs set heart_rate = 150, comment = 'poprawione' where id = a;
  execute 'reset role';
  insert into public.log_comments (log_id, athlete_id, body, created_at) values (a, k2, 'po połączeniu', now());
  if (select t.ksztalt from public.trasy t where t.log_id = a) is distinct from 'moja' then raise exception 'FAIL 5b: trasa z zegarka zastąpiła własną'; end if;
  execute 'set local role authenticated';
  perform public.powtorka_cofnij(z);
  execute 'reset role';
  if (select t.ksztalt from public.trasy t where t.log_id = a) is distinct from 'moja' or (select t.ksztalt from public.trasy t where t.log_id = z) is distinct from 'proba' then raise exception 'FAIL 5c: trasy po cofnięciu'; end if;
  if (select q.log_id from public.log_comments q where q.body = 'po połączeniu' and q.athlete_id = k2 and q.log_id in (a, z)) is distinct from a then raise exception 'FAIL 5d: komentarz dodany po połączeniu'; end if;
  execute 'set local role authenticated';
  if not exists (select 1 from public.training_logs l where l.id = a and l.heart_rate = 150 and l.comment = 'poprawione' and l.pace is not distinct from a0 ->> 'pace' and l.external_source = 'app') then
    raise exception 'FAIL 5a: poprawka zniknęła albo zostały dane z zegarka'; end if;
  n := n + 4;

  -- 6. „To osobny trening”: nic nie znika, pytanie nie wraca, odpowiedź da się cofnąć
  if public.powtorka_odpowiedz(z) is distinct from 'osobny' or public.powtorka_odpowiedz(z) is distinct from 'osobny' then raise exception 'FAIL 6a'; end if;
  j := public.powtorki_moje();
  if jsonb_path_exists(j -> 'pytania', '$[*] ? (@.id == $id)', jsonb_build_object('id', z))
     or jsonb_path_query_first(j -> 'cofnij', '$[*] ? (@.id == $id)', jsonb_build_object('id', z)) ->> 'decyzja' is distinct from 'osobny'
     or (select count(*) from public.training_logs l where l.id in (a, b, z)) <> 3 then raise exception 'FAIL 6b: odpowiedź do cofnięcia albo liczba treningów'; end if;
  if public.powtorka_cofnij(z) is distinct from 'cofniety' or not jsonb_path_exists(public.powtorki_moje() -> 'pytania', '$[*] ? (@.id == $id)', jsonb_build_object('id', z)) then
    raise exception 'FAIL 6c'; end if;
  execute 'reset role';
  n := n + 3;

  -- 7. o co nie pytamy
  delete from public.training_logs where id in (a, b);
  if exists (select 1 from public.powtorki__pary(k1) q where q.zegarek_id = z) then raise exception 'FAIL 7a: pytanie bez wpisu'; end if;
  perform pg_temp.wpis(k1, d0 + interval '6 hours', '7:30:00', 'Spokojny', 77.9);               -- zapisany w trakcie biegu, dystans inny niż przyjmuje import
  perform pg_temp.wpis(k1, d0 + interval '6 hours', '6:30:00');                                 -- to samo z czasem
  perform pg_temp.wpis(k1, d0 + interval '22 hours');                                           -- zapisany po imporcie
  perform pg_temp.wpis(k1, d0 + interval '20 hours', '5:00:00');                                -- inny czas
  perform pg_temp.wpis(k1, d0 + interval '20 hours', '7:30:00', 'Rower');                       -- inna klasa
  perform pg_temp.wpis(k1, d0 + interval '20 hours', '7:30:00', 'Spokojny', 81.61);             -- dystans inny o ponad 5 %
  perform pg_temp.wpis(k1, d0 + interval '20 hours', '7:30:00', 'Spokojny', 77.7, d0 - interval '12 hours');   -- inny dzień
  perform pg_temp.wpis(k2, d0 + interval '20 hours');                                           -- cudzy
  b := pg_temp.wpis(k1, d0 + interval '19 hours'); update public.training_logs set external_source = 'intervals' where id = b;   -- połączony już z innym biegiem
  if exists (select 1 from public.powtorki__pary(k1) q where q.zegarek_id = z) then raise exception 'FAIL 7b: pytanie o inny trening'; end if;
  a := pg_temp.wpis(k1, d0 + interval '20 hours', null);                                        -- bez czasu: pytamy
  if (select count(*) from public.powtorki__pary(k1) q where q.zegarek_id = z and q.wpis_id = a) <> 1 then raise exception 'FAIL 7c: brak pytania przy wpisie bez czasu'; end if;
  delete from public.training_logs where id = a;
  a := pg_temp.wpis(k1, d0 + interval '6 hours');                                               -- odhaczony przed końcem biegu, dystans i czas zgodne
  if (select count(*) from public.powtorki__pary(k1) q where q.zegarek_id = z and q.wpis_id = a) <> 1 then raise exception 'FAIL 7f: brak pytania przy wpisie zrobionym z góry'; end if;
  delete from public.training_logs where id = a;
  a := pg_temp.wpis(k1, d0 + interval '20 hours', '6:05:00', 'Spokojny', 81.6);                 -- wpisany po biegu na oko
  if (select count(*) from public.powtorki__pary(k1) q where q.zegarek_id = z and q.wpis_id = a) <> 1 then raise exception 'FAIL 7g: brak pytania przy zaokrąglonym wpisie'; end if;
  z2 := pg_temp.zegarek(k1, d0 - interval '3 hours', d0 + interval '21 hours', '3:01:00');      -- nocny: start o 21:00 dzień wcześniej, meta minutę po północy
  b := pg_temp.wpis(k1, d0 + interval '10 minutes', '3:00:00');
  if (select count(*) from public.powtorki__pary(k1) q where q.zegarek_id = z2 and q.wpis_id = b) <> 1 then raise exception 'FAIL 7h: brak pytania o bieg przez północ'; end if;
  execute 'set local role authenticated';
  if (select array_agg(s.id order by s.id) from public.powtorki_sporne() s where s.id in (z, z2)) is distinct from (select array_agg(x order by x) from unnest(array[z, z2]) x)
     or (select s.km from public.powtorki_sporne() s where s.id = z) is distinct from 77.72 then raise exception 'FAIL 7i: sporne bez pytania albo bez kilometrów'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.powtorki_sporne() s where s.id in (z, z2)) then raise exception 'FAIL 7j: cudze sporne'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  execute 'reset role';
  delete from public.training_logs where id in (z2, b);
  update public.powtorki_ustawienia set od = d0 + interval '21 hours 1 second';
  if exists (select 1 from public.powtorki__pary(k1) q where q.zegarek_id = z) then raise exception 'FAIL 7d: pytanie o import sprzed daty startu'; end if;
  update public.powtorki_ustawienia set od = d0 + interval '20 hours 59 minutes';
  b := pg_temp.wpis(k1, d0 - interval '19 days 4 hours', '7:30:00', 'Spokojny', 77.7, d0 - interval '19 days 12 hours');   -- dawny trening, wczytany dopiero teraz
  z2 := pg_temp.zegarek(k1, d0 - interval '19 days 20 hours', d0 + interval '21 hours');
  if exists (select 1 from public.powtorki__pary(k1) q where q.zegarek_id = z2) then raise exception 'FAIL 7e: pytanie o trening sprzed 14 dni'; end if;
  n := n + 10;

  -- 8. kopia do cofnięcia znika po 14 dniach sama (zadanie co godzinę, bez udziału strony) i razem z wpisem
  execute 'set local role authenticated';
  if public.powtorka_odpowiedz(z, a) is distinct from 'polaczony' then raise exception 'FAIL 8a'; end if;
  execute 'reset role';
  update public.powtorki_decyzje set kiedy = now() - interval '15 days' where zegarek_id = z;
  execute 'set local role authenticated';
  if public.powtorka_cofnij(z) is distinct from 'nieaktualne' then raise exception 'FAIL 8b: cofnięcie po 14 dniach'; end if;
  execute 'reset role';
  execute (select j.command from cron.job j where j.jobname = 'powtorki-kopie-14d' and j.active);
  if exists (select 1 from public.powtorki_decyzje x where x.zegarek_id = z) then raise exception 'FAIL 8c: kopia starsza niż 14 dni została'; end if;
  delete from public.training_logs where id = a;
  z2 := pg_temp.zegarek(k1, d0 + interval '4 hours', d0 + interval '21 hours'); b := pg_temp.wpis(k1, d0 + interval '20 hours', null);
  execute 'set local role authenticated';
  if public.powtorka_odpowiedz(z2, b) is distinct from 'polaczony' then raise exception 'FAIL 8d'; end if;
  delete from public.training_logs where id = b;
  execute 'reset role';
  if exists (select 1 from public.powtorki_decyzje x where x.zegarek_id = z2) then raise exception 'FAIL 8e: kopia przeżyła usunięcie wpisu'; end if;
  n := n + 5;

  -- 9. bez logowania nie ma nic
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  begin perform public.powtorki_moje(); raise exception 'FAIL 9a'; exception when insufficient_privilege then null; end;
  begin perform public.powtorka_odpowiedz(z, a); raise exception 'FAIL 9b'; exception when insufficient_privilege then null; end;
  begin perform public.powtorka_cofnij(z); raise exception 'FAIL 9c'; exception when insufficient_privilege then null; end;
  begin perform public.powtorki_sporne(); raise exception 'FAIL 9d'; exception when insufficient_privilege then null; end;
  execute 'reset role';
  n := n + 4;

  raise exception 'TESTY POWTOREK ZIELONE: % asercji (transakcja wycofana)', n;
end $T$;
