-- Testy 20261250_wpisy_dane_i_bezpieczenstwo.sql (Wpisy C1). Jedna transakcja, zawsze wycofana (runner: tools/wpisy-c1-test.sh).
-- Cztery istniejące konta (nic nie zostaje po rollback): A (starsze, trzy dni treningowe), B (świeże, jedna doba, 0 dni treningowych), X (obce, dwa dni treningowe
-- przez granicę północy w Warszawie), Y (czwarte, do zgłoszeń: trzy różne konta zgłaszające to B, X, Y). Treningi tych kont są w transakcji kasowane i zakładane od nowa.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  if p_uid is null then execute 'set local role anon';
  else
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
  end if;
end $f$;
create or replace function pg_temp.wartosc(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  perform pg_temp.jako(p_uid);
  begin execute p_sql into w; w := coalesce(w, 'NULL');
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.polecenie(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  perform pg_temp.jako(p_uid);
  begin execute p_sql; w := 'ok';
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.waw(p_d date, p_t time) returns timestamptz language sql as $f$ select (p_d + p_t) at time zone 'Europe/Warsaw' $f$;
create or replace function pg_temp.tr(p_ath uuid, p_km numeric, p_typ text, p_kiedy timestamptz, p_src text) returns void language plpgsql as $f$
begin
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, external_type, logged_at, source, created_at)
  values (p_ath, p_km, '30:00', p_typ, 'Run', p_kiedy, p_src, p_kiedy);
end $f$;

do $T$
declare
  ids uuid[]; us uuid[]; a uuid; a_u uuid; b uuid; b_u uuid; x uuid; x_u uuid; y uuid; y_u uuid;
  w text; up jsonb; wid uuid; wid2 uuid; n bigint; i integer; sc text; t text; r record;
begin
  if current_setting('test.wycofane', true) = '1' then
      perform pg_temp.zakladam(to_regclass('public.wpisy') is null and to_regclass('public.blokady') is null and to_regclass('public.zgloszenia') is null, 'W1: po wycofaniu tabele zostały');
      perform pg_temp.zakladam(not exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname in ('wpisy_uprawnienia', 'wpis_dodaj', 'uzytkownik_zablokuj', 'uzytkownik_odblokuj', 'wpis_zglos')), 'W2: po wycofaniu funkcje zostały');
      perform pg_temp.zakladam((select file_size_limit from storage.buckets where id = 'profile-posts') is null and (select allowed_mime_types from storage.buckets where id = 'profile-posts') is null, 'W3: kubełek nie wrócił do stanu sprzed');
      perform pg_temp.zakladam(exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'profile-posts owner upload' and cmd = 'INSERT'), 'W4: polityka zapisu nie wróciła');
      perform pg_temp.zakladam(exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'training_logs_athlete_logged_at_idx'), 'W5: indeks miał zostać');
  end if;
  if to_regprocedure('public.wpisy_uprawnienia()') is null or to_regclass('public.wpisy') is null then raise exception 'FAIL 0: brak funkcji wpisy_uprawnienia albo tabeli wpisy (bez wdrożenia: WC_Z_MIGRACJA=1)'; end if;

  -- kształt i uprawnienia obiektów
  perform pg_temp.zakladam(exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'training_logs' and indexdef like '%(athlete_id, logged_at DESC)%' and indexdef not like '% WHERE %'), 'S1: brak pełnego indeksu training_logs (athlete_id, logged_at desc)');
  perform pg_temp.zakladam((select count(*) from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname in ('wpisy_uprawnienia', 'wpis_dodaj', 'uzytkownik_zablokuj', 'uzytkownik_odblokuj', 'wpis_zglos') and p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[]))) = 5, 'S2: nie wszystkie 5 funkcji ma security definer i pusty search_path');
  perform pg_temp.zakladam(has_function_privilege('authenticated', 'public.wpis_dodaj(text,text)', 'EXECUTE') and not has_function_privilege('anon', 'public.wpis_dodaj(text,text)', 'EXECUTE') and not has_function_privilege('anon', 'public.wpisy_uprawnienia()', 'EXECUTE') and not has_function_privilege('anon', 'public.wpis_zglos(uuid,text)', 'EXECUTE'), 'S3: uprawnienia do wykonania funkcji');
  perform pg_temp.zakladam((select count(*) from pg_constraint c where c.contype = 'f' and c.conrelid in ('public.wpisy'::regclass, 'public.blokady'::regclass, 'public.zgloszenia'::regclass) and c.confdeltype = 'c') = 5, 'S4: klucze obce wpisów, blokad i zgłoszeń muszą kasować kaskadowo (usuwanie konta)');
  perform pg_temp.zakladam((select file_size_limit from storage.buckets where id = 'profile-posts') = 1048576 and (select allowed_mime_types from storage.buckets where id = 'profile-posts') = array['image/jpeg'] and (select public from storage.buckets where id = 'profile-posts'), 'S5: kubełek profile-posts: limit 1 MB, image/jpeg, publiczny');
  perform pg_temp.zakladam(not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL') and (coalesce(qual, '') || coalesce(with_check, '')) like '%profile-posts%'), 'S6: polityka zapisu do profile-posts nadal istnieje');
  perform pg_temp.zakladam(exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'profile-posts public read' and cmd = 'SELECT'), 'S7: zniknął publiczny odczyt profile-posts');
  select md5(coalesce(string_agg(o.name, ',' order by o.name), '')) into t from storage.objects o where o.bucket_id = 'profile-posts';
  perform pg_temp.zakladam(t = (select h from _wc_przed), 'S8: zmieniły się obiekty w profile-posts');

  -- konta
  select array_agg(q.id order by q.created_at), array_agg(q.user_id order by q.created_at) into ids, us
    from (select distinct on (d.user_id) d.id, d.user_id, d.created_at from public.athletes d where d.user_id is not null order by d.user_id, d.created_at) q;
  if coalesce(array_length(ids, 1), 0) < 4 then raise exception 'FAIL 0: potrzebne 4 konta z user_id'; end if;
  a := ids[1]; a_u := us[1]; b := ids[2]; b_u := us[2]; x := ids[3]; x_u := us[3]; y := ids[4]; y_u := us[4];
  delete from public.training_logs where athlete_id in (a, b, x, y);
  update public.athletes set created_at = now() - interval '10 days' where id in (a, x, y);
  update public.athletes set created_at = now() - interval '1 day' where id = b;

  -- progi: B bez treningów
  up := pg_temp.wartosc(b_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam((up ->> 'dni_treningowe')::int = 0 and not (up ->> 'moze_tekst')::boolean and not (up ->> 'moze_zdjecie')::boolean, 'P1: konto bez treningów ma dni 0 i żadnych uprawnień');
  w := pg_temp.wartosc(b_u, 'select public.wpis_dodaj(''test'')::text');
  perform pg_temp.zakladam(w like 'ERR P0001|WPIS_ZA_MALO_TRENINGOW%', 'P2: wpis bez treningu przeszedł albo zły kod (' || w || ')');

  -- A: dzień 1 z dwoma treningami, 0,99 km, odpoczynek, odznaka: razem jeden dzień
  perform pg_temp.tr(a, 5, 'Spokojny', pg_temp.waw('2026-01-05', '08:00'), 'manual');
  perform pg_temp.tr(a, 3, 'Spokojny', pg_temp.waw('2026-01-05', '18:00'), 'intervals');
  perform pg_temp.tr(a, 0.99, 'Spokojny', pg_temp.waw('2026-01-06', '08:00'), 'manual');
  perform pg_temp.tr(a, 10, 'odpoczynek', pg_temp.waw('2026-01-07', '08:00'), 'manual');
  perform pg_temp.tr(a, 10, '__badge__test', pg_temp.waw('2026-01-08', '08:00'), 'manual');
  up := pg_temp.wartosc(a_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam((up ->> 'dni_treningowe')::int = 1 and (up ->> 'moze_tekst')::boolean and not (up ->> 'moze_zdjecie')::boolean, 'P3: dwa treningi jednego dnia, 0,99 km, odpoczynek i odznaka mają dać 1 dzień (jest ' || (up ->> 'dni_treningowe') || ')');
  perform pg_temp.tr(a, 1.0, 'Spokojny', pg_temp.waw('2026-01-09', '08:00'), 'ocr');
  up := pg_temp.wartosc(a_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam((up ->> 'dni_treningowe')::int = 2 and not (up ->> 'moze_zdjecie')::boolean, 'P4: dokładnie 1,0 km ze źródła ocr liczy się jako dzień; 2 dni to jeszcze bez zdjęcia');
  perform pg_temp.tr(a, 2.5, 'Spokojny', pg_temp.waw('2026-01-10', '08:00'), 'circuit');
  up := pg_temp.wartosc(a_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam((up ->> 'dni_treningowe')::int = 3 and (up ->> 'moze_zdjecie')::boolean and (up ->> 'wiek_konta_dni')::int = 10, 'P5: 3 dni i konto 10 dni = zdjęcie (' || up::text || ')');
  update public.athletes set created_at = now() - interval '2 days 23 hours' where id = a;
  up := pg_temp.wartosc(a_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam((up ->> 'dni_treningowe')::int = 3 and (up ->> 'wiek_konta_dni')::int = 2 and not (up ->> 'moze_zdjecie')::boolean, 'P6: konto młodsze niż 3 dni nie dostaje zdjęcia mimo 3 dni treningów');
  update public.athletes set created_at = now() - interval '3 days 1 hour' where id = a;
  up := pg_temp.wartosc(a_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam((up ->> 'moze_zdjecie')::boolean, 'P7: konto starsze niż 3 dni z 3 dniami dostaje zdjęcie');
  update public.athletes set created_at = now() - interval '10 days' where id = a;

  -- X: dwa treningi 23:30 i 00:30 w Warszawie (ta sama data UTC) to dwa dni
  perform pg_temp.tr(x, 6, 'Spokojny', pg_temp.waw('2026-01-10', '23:30'), 'manual');
  perform pg_temp.tr(x, 6, 'Spokojny', pg_temp.waw('2026-01-11', '00:30'), 'manual');
  select count(distinct (logged_at at time zone 'UTC')::date) into n from public.training_logs where athlete_id = x;
  perform pg_temp.zakladam(n = 1, 'P8: kontrola testu: oba treningi X mają tę samą datę UTC');
  up := pg_temp.wartosc(x_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam((up ->> 'dni_treningowe')::int = 2, 'P9: dzień liczony w Europe/Warsaw, nie w UTC (' || (up ->> 'dni_treningowe') || ')');

  -- B: 3 dni treningowe, ale konto ma dobę: bez zdjęcia
  perform pg_temp.tr(b, 4, 'Spokojny', pg_temp.waw('2026-01-05', '08:00'), 'manual');
  perform pg_temp.tr(b, 4, 'Spokojny', pg_temp.waw('2026-01-06', '08:00'), 'manual');
  perform pg_temp.tr(b, 4, 'Spokojny', pg_temp.waw('2026-01-07', '08:00'), 'manual');
  perform pg_temp.tr(y, 4, 'Spokojny', pg_temp.waw('2026-01-05', '08:00'), 'manual');
  sc := b_u::text || '/' || gen_random_uuid()::text || '.jpg';
  /* blizna-530: od E1 (20261254) przeglądarka w ogóle nie dodaje zdjęcia przez wpis_dodaj; zdjęcie idzie tylko przez EF wpis-zdjecie
     (wpis_dodaj_ze_zdjeciem), i tam działa reguła „3 dni treningowe i konto starsze niż 3 dni” sprawdzana tu wcześniej w wpis_dodaj */
  w := pg_temp.wartosc(b_u, format('select public.wpis_dodaj(''test'', %L)::text', sc));
  perform pg_temp.zakladam(w like 'ERR P0001|WPIS_ZDJECIE_TYLKO_Z_MODERACJA%', 'P10: zdjęcie przez wpis_dodaj przeszło albo zły kod (' || w || ')');
  begin perform public.wpis_dodaj_ze_zdjeciem(b_u, 'test', sc, 'claude-opus-5-5'); w := 'przeszło'; exception when others then w := sqlerrm; end;
  perform pg_temp.zakladam(w like 'WPIS_ZDJECIE_NIEDOSTEPNE%', 'P10b: zdjęcie z EF na koncie sprzed doby (3 dni treningowe) przeszło albo zły kod (' || w || ')');
  update public.athletes set created_at = now() - interval '10 days' where id = b;
  begin perform public.wpis_dodaj_ze_zdjeciem(b_u, 'test', sc, 'claude-opus-5-5'); w := 'przeszło'; exception when others then w := sqlerrm; end;
  perform pg_temp.zakladam(w like 'WPIS_ZDJECIE_BRAK_PLIKU%', 'P10c: to samo konto po 10 dniach przechodzi regułę wieku (dalej brak pliku) (' || w || ')');
  update public.athletes set created_at = now() - interval '1 day' where id = b;

  -- treść
  w := pg_temp.wartosc(a_u, 'select public.wpis_dodaj(''  ala ma kota  '')::text');
  perform pg_temp.zakladam(w !~ '^ERR', 'T1: wpis z dobrą treścią odrzucony (' || w || ')');
  wid := w::uuid;
  perform pg_temp.zakladam((select tresc from public.wpisy where id = wid) = 'ala ma kota' and (select athlete_id from public.wpisy where id = wid) = a and (select zdjecie_sciezka from public.wpisy where id = wid) is null and (select ukryty_at from public.wpisy where id = wid) is null, 'T2: wpis nie zapisany przycięty albo na złe konto');
  w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(%L)::text', repeat('ł', 280)));
  perform pg_temp.zakladam(w !~ '^ERR', 'T3: 280 znaków wielobajtowych odrzucone (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(%L)::text', repeat('ł', 281)));
  perform pg_temp.zakladam(w like 'ERR P0001|WPIS_TRESC_ZA_DLUGA%', 'T4: 281 znaków przeszło albo zły kod (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(%L)::text', ' ' || repeat('a', 280) || E'\n '));
  perform pg_temp.zakladam(w !~ '^ERR', 'T5: 280 znaków z białymi znakami po bokach odrzucone (przycinanie przed liczeniem) (' || w || ')');
  foreach t in array array['', '   ', E' \n\t ', null] loop
    w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(%L)::text', t));
    perform pg_temp.zakladam(w like 'ERR P0001|WPIS_TRESC_PUSTA%', 'T6: pusta treść [' || coalesce(t, 'null') || '] przeszła albo zły kod (' || w || ')');
  end loop;
  select count(*) into n from public.wpisy where athlete_id = a;
  perform pg_temp.zakladam(n = 3, 'T7: odrzucone wpisy nie mogą zostawić wierszy (jest ' || n || ', ma być 3)');
  /* blizna-530: E1 (20261254) dołożyło 3 ograniczenia zdjęć; lista nazw zamiast liczby */
  perform pg_temp.zakladam((select array_agg(conname::text order by conname) from pg_constraint where conrelid = 'public.wpisy'::regclass and contype = 'c')
    = array['wpisy_tresc_check', 'wpisy_zdjecie_ocenil_check', 'wpisy_zdjecie_sciezka_check', 'wpisy_zdjecie_spojne', 'wpisy_zdjecie_status_check'], 'T8: ograniczenia CHECK tabeli wpisy (C1: treść i ścieżka, E1: status, ocenił, spójność)');
  begin insert into public.wpisy (athlete_id, tresc) values (a, repeat('a', 281)); w := 'przeszło'; exception when check_violation then w := 'ok'; end;
  perform pg_temp.zakladam(w = 'ok', 'T9: CHECK 280 znaków na tabeli');
  begin insert into public.wpisy (athlete_id, tresc) values (a, ' x'); w := 'przeszło'; exception when check_violation then w := 'ok'; end;
  perform pg_temp.zakladam(w = 'ok', 'T10: CHECK nieprzyciętej treści');

  -- zdjęcie
  /* blizna-530: od E1 (20261254) zdjęcie dodaje tylko EF wpis-zdjecie przez wpis_dodaj_ze_zdjeciem (tam własna ścieżka i jej format);
     wpis_dodaj z przeglądarki odrzuca każdą ścieżkę. Wpis ze zdjęciem nadal powstaje dziś (ścieżką EF), więc liczniki L0–L3 bez zmian. */
  sc := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', sc);
  w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(''ze zdjęciem'', %L)::text', sc));
  perform pg_temp.zakladam(w like 'ERR P0001|WPIS_ZDJECIE_TYLKO_Z_MODERACJA%' and not exists (select 1 from public.wpisy where zdjecie_sciezka = sc), 'Z1: przeglądarka dodała zdjęcie przez wpis_dodaj albo zły kod (' || w || ')');
  begin wid2 := public.wpis_dodaj_ze_zdjeciem(a_u, 'ze zdjęciem', sc, 'claude-opus-5-5'); w := 'ok'; exception when others then w := sqlerrm; end;
  perform pg_temp.zakladam(w = 'ok' and (select zdjecie_sciezka from public.wpisy where id = wid2) = sc, 'Z1b: zdjęcie z własną ścieżką odrzucone w ścieżce EF (' || w || ')');
  foreach t in array array[x_u::text || '/' || gen_random_uuid()::text || '.jpg', a_u::text || '/../' || gen_random_uuid()::text || '.jpg', a_u::text || '/' || gen_random_uuid()::text || '.png',
                           a_u::text || '/abc.jpg', gen_random_uuid()::text || '.jpg', upper(a_u::text) || '/' || gen_random_uuid()::text || '.jpg', 'x/' || a_u::text || '/' || gen_random_uuid()::text || '.jpg'] loop
    w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(''ze zdjęciem'', %L)::text', t));
    perform pg_temp.zakladam(w like 'ERR P0001|WPIS_ZDJECIE_TYLKO_Z_MODERACJA%', 'Z2: zła ścieżka przez wpis_dodaj przeszła albo zły kod [' || t || '] (' || w || ')');
    begin perform public.wpis_dodaj_ze_zdjeciem(a_u, 'ze zdjęciem', t, 'claude-opus-5-5'); w := 'przeszło'; exception when others then w := sqlerrm; end;
    perform pg_temp.zakladam(w like 'WPIS_ZDJECIE_SCIEZKA%', 'Z2b: zła ścieżka w ścieżce EF przeszła albo zły kod [' || t || '] (' || w || ')');
  end loop;
  begin insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka) values (a, 'x', a_u::text || '/../' || gen_random_uuid()::text || '.jpg'); w := 'przeszło'; exception when check_violation then w := 'ok'; end;
  perform pg_temp.zakladam(w = 'ok', 'Z3: CHECK formatu ścieżki na tabeli');

  -- limit 10 na dobę (stare wpisy się nie liczą, limit jest na konto)
  insert into public.wpisy (athlete_id, tresc, created_at) select a, 'stary ' || g, now() - interval '2 days' from generate_series(1, 4) g;
  select count(*) into n from public.wpisy where athlete_id = a and (created_at at time zone 'Europe/Warsaw')::date = (now() at time zone 'Europe/Warsaw')::date;
  perform pg_temp.zakladam(n = 4, 'L0: kontrola: dziś 4 wpisy A (jest ' || n || '; test przy północy w Warszawie może się mylić)');
  for i in 1..6 loop
    w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(%L)::text', 'limit ' || i));
    perform pg_temp.zakladam(w !~ '^ERR', 'L1: wpis ' || i || ' z 6 odrzucony przed limitem (' || w || ')');
  end loop;
  w := pg_temp.wartosc(a_u, 'select public.wpis_dodaj(''jedenasty'')::text');
  perform pg_temp.zakladam(w like 'ERR P0001|WPIS_LIMIT_DOBOWY%', 'L2: 11. wpis dnia przeszedł albo zły kod (' || w || ')');
  select count(*) into n from public.wpisy where athlete_id = a;
  perform pg_temp.zakladam(n = 14, 'L3: razem 14 wpisów A (10 dziś i 4 sprzed dwóch dni), jest ' || n);
  w := pg_temp.wartosc(x_u, 'select public.wpis_dodaj(''inne konto ma swój limit'')::text');
  perform pg_temp.zakladam(w !~ '^ERR', 'L4: limit jednego konta zablokował inne (' || w || ')');

  -- brak bezpośredniego dostępu
  foreach t in array array['select count(*) from public.%s', 'insert into public.%s select * from public.%s where false', 'update public.%s set created_at = created_at where false', 'delete from public.%s where false'] loop
    for r in select unnest(array['wpisy', 'blokady', 'zgloszenia']) as tab loop
      w := pg_temp.polecenie(a_u, replace(t, '%s', r.tab));
      perform pg_temp.zakladam(w like 'ERR 42501%', 'D1: zalogowany ma dostęp do ' || r.tab || ' (' || t || '): ' || w);
      w := pg_temp.polecenie(null, replace(t, '%s', r.tab));
      perform pg_temp.zakladam(w like 'ERR 42501%', 'D2: anon ma dostęp do ' || r.tab || ' (' || t || '): ' || w);
    end loop;
  end loop;
  foreach t in array array['select public.wpisy_uprawnienia()', 'select public.wpis_dodaj(''x'')', 'select public.uzytkownik_zablokuj(gen_random_uuid())', 'select public.uzytkownik_odblokuj(gen_random_uuid())', 'select public.wpis_zglos(gen_random_uuid(), ''spam'')'] loop
    w := pg_temp.polecenie(null, t);
    perform pg_temp.zakladam(w like 'ERR 42501%', 'D3: anon wykonuje funkcję (' || t || '): ' || w);
  end loop;
  perform pg_temp.zakladam(not exists (select 1 from information_schema.column_privileges where table_schema = 'public' and table_name in ('wpisy', 'blokady', 'zgloszenia') and grantee in ('anon', 'authenticated', 'PUBLIC')), 'D4: uprawnienia kolumnowe dla przeglądarki');

  -- blokady
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_zablokuj(%L)::text', x));
  perform pg_temp.zakladam(w = 'true', 'B1: pierwsza blokada (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_zablokuj(%L)::text', x));
  perform pg_temp.zakladam(w = 'false', 'B2: powtórna blokada nie może dublować (' || w || ')');
  perform pg_temp.zakladam((select count(*) from public.blokady where blokujacy_id = a and zablokowany_id = x) = 1 and (select count(*) from public.blokady where blokujacy_id = x) = 0, 'B3: blokada jednostronna, jeden wiersz');
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_zablokuj(%L)::text', a));
  perform pg_temp.zakladam(w like 'ERR P0001|BLOKADA_SAMEGO_SIEBIE%', 'B4: blokada siebie (' || w || ')');
  w := pg_temp.wartosc(a_u, 'select public.uzytkownik_zablokuj(gen_random_uuid())::text');
  perform pg_temp.zakladam(w like 'ERR P0001|BLOKADA_NIE_ISTNIEJE%', 'B5: blokada nieistniejącego konta (' || w || ')');
  w := pg_temp.wartosc(a_u, 'select public.uzytkownik_zablokuj(null)::text');
  perform pg_temp.zakladam(w like 'ERR P0001|BLOKADA_SAMEGO_SIEBIE%', 'B6: blokada null (' || w || ')');
  begin insert into public.blokady (blokujacy_id, zablokowany_id) values (a, a); w := 'przeszło'; exception when check_violation then w := 'ok'; end;
  perform pg_temp.zakladam(w = 'ok', 'B7: CHECK nie samego siebie na tabeli');
  w := pg_temp.wartosc(b_u, format('select public.uzytkownik_odblokuj(%L)::text', x));
  perform pg_temp.zakladam(w = 'false' and (select count(*) from public.blokady where blokujacy_id = a and zablokowany_id = x) = 1, 'B8: odblokowanie cudzej blokady nic nie robi (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_odblokuj(%L)::text', x));
  perform pg_temp.zakladam(w = 'true' and (select count(*) from public.blokady where blokujacy_id = a) = 0, 'B9: odblokowanie (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_odblokuj(%L)::text', x));
  perform pg_temp.zakladam(w = 'false', 'B10: powtórne odblokowanie (' || w || ')');

  -- zgłoszenia
  wid2 := (select id from public.wpisy where athlete_id = a and tresc = 'limit 1');
  w := pg_temp.wartosc(b_u, format('select public.wpis_zglos(%L, ''spam'')::text', wid));
  perform pg_temp.zakladam(w::jsonb = '{"ok": true, "ukryty": false}'::jsonb, 'Zg1: pierwsze zgłoszenie (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.wpis_zglos(%L, ''obraza'')::text', wid));
  perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_JUZ_ISTNIEJE%', 'Zg2: to samo konto zgłosiło dwa razy (' || w || ')');
  begin insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod) values (b, wid, 'spam'); w := 'przeszło'; exception when unique_violation then w := 'ok'; end;
  perform pg_temp.zakladam(w = 'ok', 'Zg3: unikalność na tabeli');
  begin insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod) values (y, wid, 'zly'); w := 'przeszło'; exception when check_violation then w := 'ok'; end;
  perform pg_temp.zakladam(w = 'ok', 'Zg4: lista powodów na tabeli');
  w := pg_temp.wartosc(a_u, format('select public.wpis_zglos(%L, ''spam'')::text', wid));
  perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_WLASNY_WPIS%', 'Zg5: zgłoszenie własnego wpisu (' || w || ')');
  w := pg_temp.wartosc(x_u, format('select public.wpis_zglos(%L, ''zly'')::text', wid));
  perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_POWOD%', 'Zg6: powód spoza listy (' || w || ')');
  w := pg_temp.wartosc(x_u, format('select public.wpis_zglos(%L, null)::text', wid));
  perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_POWOD%', 'Zg7: powód null (' || w || ')');
  w := pg_temp.wartosc(x_u, 'select public.wpis_zglos(gen_random_uuid(), ''spam'')::text');
  perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_NIE_ISTNIEJE%', 'Zg8: nieistniejący wpis (' || w || ')');
  w := pg_temp.wartosc(x_u, format('select public.wpis_zglos(%L, ''inne'')::text', wid));
  perform pg_temp.zakladam(w::jsonb = '{"ok": true, "ukryty": false}'::jsonb and (select ukryty_at from public.wpisy where id = wid) is null, 'Zg9: dwa zgłoszenia nie ukrywają (' || w || ')');
  w := pg_temp.wartosc(y_u, format('select public.wpis_zglos(%L, ''prywatnosc'')::text', wid));
  perform pg_temp.zakladam(w::jsonb = '{"ok": true, "ukryty": true}'::jsonb and (select ukryty_at from public.wpisy where id = wid) is not null, 'Zg10: trzy różne konta ukrywają wpis (' || w || ')');
  perform pg_temp.zakladam((select count(*) from public.zgloszenia where wpis_id = wid) = 3 and (select ukryty_at from public.wpisy where id = wid2) is null, 'Zg11: trzy zgłoszenia i inny wpis nietknięty');
  perform pg_temp.zakladam((select count(*) from public.wpisy where athlete_id = a and ukryty_at is not null) = 1, 'Zg12: ukryty dokładnie jeden wpis');

  perform set_config('test.ok', '1', true);
end $T$;

create temp table _wc_wynik on commit drop as select 'TESTY WPISOW C1 ZIELONE: ' || current_setting('test.n') || ' asercji (indeks, progi 1 i 3 dni, dzień w Warszawie, treść 280 i przycinanie, zdjęcie i ścieżka, limit 10 na dobę, brak dostępu do tabel dla przeglądarki i anon, blokady, zgłoszenia i auto-ukrycie, kubełek profile-posts); transakcja wycofana' as komunikat;
select komunikat from _wc_wynik;
