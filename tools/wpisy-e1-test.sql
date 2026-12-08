-- Wpisy E1: test migracji 20261254 (runner: tools/wpisy-e1-test.sh), wszystko w jednej transakcji, zawsze wycofanej.
-- Konta a–e z części „przed” (a, b, d: zdjęcia dostępne; c: tylko tekst; e: bez treningów). Pliki w kubełku to wiersze storage.objects wstawione w transakcji
-- (bez bajtów; Storage API przy podpisywaniu adresu sprawdza ten sam SELECT na storage.objects z tokenem użytkownika, który tu sprawdzamy rolą authenticated).
create or replace function pg_temp.plik(p_uid uuid) returns text language plpgsql as $f$
declare s text := p_uid::text || '/' || gen_random_uuid()::text || '.jpg';
begin
  insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', s);
  return s;
end $f$;
create or replace function pg_temp.widzi(p_uid uuid, p_nazwa text) returns integer language plpgsql as $f$
declare w text;
begin
  w := pg_temp.wartosc(p_uid, format('select count(*)::text from storage.objects o where o.bucket_id = ''wpisy-zdjecia'' and o.name = %L', p_nazwa));
  if w like 'ERR%' then raise exception 'FAIL odczyt storage.objects: %', w; end if;
  return w::integer;
end $f$;
create or replace function pg_temp.zdj(p_uid uuid, p_tresc text, p_sciezka text, p_model text default 'claude-opus-5-5') returns text language sql as $f$
  select pg_temp.serwis(format('select public.wpis_dodaj_ze_zdjeciem(%L, %L, %L, %L)::text', p_uid, p_tresc, p_sciezka, p_model))
$f$;

do $T$
declare
  r record; w text; j jsonb; n integer; i integer;
  a uuid; b uuid; c uuid; d uuid; e uuid; a_u uuid; b_u uuid; c_u uuid; d_u uuid; e_u uuid;
  pa1 text; pa2 text; pa3 text; pa4 text; pb1 text; pd1 text; pobcy text; psier text;
  wa1 uuid; wa2 uuid; wa3 uuid; wb1 uuid; wd1 uuid; wt uuid; v uuid; x uuid;
begin
  if to_regprocedure('public.wpis_dodaj_ze_zdjeciem(uuid,text,text,text)') is null then raise exception 'FAIL 0: brak funkcji wpis_dodaj_ze_zdjeciem (bez wdrożenia: WE1_Z_MIGRACJA=1)'; end if;
  select ath, uid into a, a_u from _e1_konta where lit = 'a'; select ath, uid into b, b_u from _e1_konta where lit = 'b';
  select ath, uid into c, c_u from _e1_konta where lit = 'c'; select ath, uid into d, d_u from _e1_konta where lit = 'd';
  select ath, uid into e, e_u from _e1_konta where lit = 'e';
  delete from public.wpisy_zdjecia_log; delete from public.pliki_do_usuniecia;

  -- regresja: wpisy_uprawnienia i błędy wpis_dodaj bez zmian; nowa wewnętrzna funkcja daje ten sam wynik
  select count(*) into n from _e1_przed; perform pg_temp.zakladam(n = 11, 'R0: odczyty bazowe (' || n || ')');
  perform pg_temp.zakladam((select count(*) from _e1_przed where sql like '%wpisy_uprawnienia%' and wynik like '{%') = 5, 'R0b: pięć odczytów uprawnień bez błędu');
  for r in select p.viewer, p.sql, p.wynik from _e1_przed p loop
    w := pg_temp.wartosc(r.viewer, r.sql);
    perform pg_temp.zakladam(w is not distinct from r.wynik, 'R1: odczyt po migracji inny niż przed (' || left(r.sql, 80) || '): ' || left(w, 120) || ' vs ' || left(r.wynik, 120));
  end loop;
  for r in select k.uid from _e1_konta k loop
    perform pg_temp.zakladam(pg_temp.wartosc(r.uid, 'select public.wpisy_uprawnienia()::text') = (select public.wpisy_uprawnienia_dla(r.uid)::text), 'R2: wpisy_uprawnienia_dla = wpisy_uprawnienia');
  end loop;
  perform pg_temp.zakladam((pg_temp.wartosc(a_u, 'select public.wpisy_uprawnienia()::text'))::jsonb ->> 'moze_zdjecie' = 'true' and (pg_temp.wartosc(c_u, 'select public.wpisy_uprawnienia()::text'))::jsonb ->> 'moze_zdjecie' = 'false'
    and (pg_temp.wartosc(e_u, 'select public.wpisy_uprawnienia()::text'))::jsonb ->> 'moze_tekst' = 'false', 'R3: konta testowe mają oczekiwane uprawnienia');
  perform pg_temp.tr(c, 5, 'Spokojny', now() - interval '3 days', 'manual');
  j := (pg_temp.wartosc(c_u, 'select public.wpisy_uprawnienia()::text'))::jsonb;
  perform pg_temp.zakladam((j ->> 'dni_treningowe')::int = 2 and j ->> 'moze_zdjecie' = 'false' and public.wpisy_uprawnienia_dla(c_u) = j, 'R3b: dwa dni treningowe to jeszcze bez zdjęć (' || j::text || ')');
  w := pg_temp.wartosc(null, 'select public.wpisy_uprawnienia()::text'); perform pg_temp.zakladam(w like 'ERR 42501%', 'R4: anon bez wpisy_uprawnienia');
  begin perform public.wpisy_uprawnienia_dla(null); w := 'ok'; exception when others then w := sqlerrm; end;
  perform pg_temp.zakladam(w like 'WPIS_NIEZALOGOWANY%', 'R5: wpisy_uprawnienia_dla(null) = WPIS_NIEZALOGOWANY');

  -- kubełek i polityki
  perform pg_temp.zakladam(exists (select 1 from storage.buckets where id = 'wpisy-zdjecia' and public is false and file_size_limit = 1048576 and allowed_mime_types = array['image/jpeg']), 'B1: kubełek prywatny, 1 MB, tylko JPEG');
  perform pg_temp.zakladam((select count(*) from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%wpisy-zdjecia%') = 1, 'B2: jedna polityka kubełka');
  perform pg_temp.zakladam(exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname = 'wpisy_zdjecia_odczyt_widocznych' and p.cmd = 'SELECT' and p.roles = array['authenticated']::name[]), 'B3: polityka = SELECT dla zalogowanych');
  pobcy := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  w := pg_temp.polecenie(a_u, format('insert into storage.objects (bucket_id, name) values (''wpisy-zdjecia'', %L)', pobcy)); perform pg_temp.zakladam(w like 'ERR 42501%', 'B4: zalogowany nie zapisuje pliku do kubełka (' || left(w, 60) || ')');
  w := pg_temp.polecenie(null, format('insert into storage.objects (bucket_id, name) values (''wpisy-zdjecia'', %L)', pobcy)); perform pg_temp.zakladam(w like 'ERR 42501%', 'B5: anon nie zapisuje pliku do kubełka');
  psier := pg_temp.plik(a_u);
  w := pg_temp.polecenie(a_u, format('update storage.objects set name = name || ''x'' where bucket_id = ''wpisy-zdjecia'' and name = %L', psier)); perform pg_temp.zakladam(w = 'ok' and exists (select 1 from storage.objects where name = psier), 'B6: zalogowany nie zmienia pliku (0 wierszy)');
  w := pg_temp.polecenie(a_u, format('delete from storage.objects where bucket_id = ''wpisy-zdjecia'' and name = %L', psier)); perform pg_temp.zakladam(exists (select 1 from storage.objects where name = psier), 'B7: zalogowany nie kasuje pliku (' || left(w, 60) || ')');
  perform pg_temp.zakladam(pg_temp.widzi(a_u, psier) = 0 and pg_temp.widzi(b_u, psier) = 0, 'B8: plik bez wpisu (osierocony) niewidoczny nawet dla właściciela folderu');

  -- tabele i funkcje: nic dla przeglądarki
  perform pg_temp.zakladam((select count(*) from pg_class c2 where c2.oid in ('public.wpisy_zdjecia_log'::regclass, 'public.pliki_do_usuniecia'::regclass) and c2.relrowsecurity) = 2, 'T1: RLS na nowych tabelach');
  perform pg_temp.zakladam(not exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('wpisy_zdjecia_log', 'pliki_do_usuniecia')), 'T2: nowe tabele bez polityk');
  foreach w in array array['select count(*)::text from public.wpisy_zdjecia_log', 'select count(*)::text from public.pliki_do_usuniecia'] loop
    perform pg_temp.zakladam(pg_temp.wartosc(a_u, w) like 'ERR 42501%' and pg_temp.wartosc(null, w) like 'ERR 42501%', 'T3: przeglądarka nie czyta ' || w);
  end loop;
  w := pg_temp.polecenie(a_u, format('insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values (''wpisy-zdjecia'', %L, ''osierocony'')', psier)); perform pg_temp.zakladam(w like 'ERR 42501%', 'T4: przeglądarka nie dopisuje do kolejki');
  w := pg_temp.polecenie(a_u, format('insert into public.wpisy_zdjecia_log (athlete_id, wynik) values (%L, ''zatwierdzone'')', a)); perform pg_temp.zakladam(w like 'ERR 42501%', 'T5: przeglądarka nie pisze do logu');
  foreach w in array array[format('select public.wpis_dodaj_ze_zdjeciem(%L, ''x'', %L, ''m'')::text', a_u, psier), format('select public.wpis_zdjecie_limity(%L)::text', a_u), format('select public.wpisy_uprawnienia_dla(%L)::text', a_u)] loop
    perform pg_temp.zakladam(pg_temp.wartosc(a_u, w) like 'ERR 42501%' and pg_temp.wartosc(null, w) like 'ERR 42501%', 'T6: przeglądarka nie woła ' || left(w, 50));
  end loop;
  perform pg_temp.zakladam(pg_temp.wartosc(null, format('select public.wpis_zdjecie_widoczne(%L)::text', psier)) like 'ERR 42501%', 'T7: anon nie woła wpis_zdjecie_widoczne');
  perform pg_temp.zakladam(pg_temp.wartosc(a_u, format('select public.wpis_zdjecie_widoczne(%L)::text', psier)) = 'false', 'T8: zalogowany woła wpis_zdjecie_widoczne (potrzebne polityce)');
  perform pg_temp.zakladam(has_function_privilege('service_role', 'public.wpis_dodaj_ze_zdjeciem(uuid,text,text,text)', 'EXECUTE') and has_function_privilege('service_role', 'public.wpis_zdjecie_limity(uuid)', 'EXECUTE'), 'T9: service role woła funkcje zdjęć');
  perform pg_temp.zakladam(not has_function_privilege('authenticated', 'public.wpisy_zdjecie_do_kolejki()', 'EXECUTE') and not has_function_privilege('anon', 'public.wpisy_zdjecie_do_kolejki()', 'EXECUTE'), 'T10: funkcja wyzwalacza niedostępna');

  -- luka C1 zamknięta: przeglądarka nie podaje ścieżki
  pa1 := pg_temp.plik(a_u);
  w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(%L, %L)::text', 'Z przeglądarki', pa1)); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_TYLKO_Z_MODERACJA%', 'L1: wpis_dodaj odrzuca własną poprawną ścieżkę (' || left(w, 80) || ')');
  w := pg_temp.wartosc(c_u, format('select public.wpis_dodaj(%L, %L)::text', 'Z przeglądarki', 'zla')); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_TYLKO_Z_MODERACJA%', 'L2: każda niepusta ścieżka odrzucona');
  w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(%L, %L)::text', 'Sam tekst', '  ')); perform pg_temp.zakladam(w !~ '^ERR', 'L3: pusta ścieżka = zwykły wpis (' || left(w, 80) || ')');
  wt := w::uuid;
  perform pg_temp.zakladam((select zdjecie_sciezka is null and zdjecie_status is null and zdjecie_ocenil is null and zdjecie_ocena_at is null from public.wpisy where id = wt), 'L4: wpis tekstowy bez pól zdjęcia');
  w := pg_temp.polecenie(a_u, format('update public.wpisy set zdjecie_sciezka = %L, zdjecie_status = ''zatwierdzone'' where id = %L', pa1, wt)); perform pg_temp.zakladam(w like 'ERR 42501%', 'L5: przeglądarka nie zmienia wpisu wprost');
  w := pg_temp.polecenie(a_u, format('insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka) values (%L, ''x'', %L)', a, pa1)); perform pg_temp.zakladam(w like 'ERR 42501%', 'L6: przeglądarka nie wstawia wpisu wprost');

  -- wpis ze zdjęciem (service role)
  w := pg_temp.zdj(a_u, '  Zdjęcie z biegu  ', pa1); perform pg_temp.zakladam(w ~ '^[0-9a-f-]{36}$', 'Z1: wpis ze zdjęciem dodany (' || left(w, 100) || ')'); wa1 := w::uuid;
  perform pg_temp.zakladam((select athlete_id = a and tresc = 'Zdjęcie z biegu' and zdjecie_sciezka = pa1 and zdjecie_status = 'zatwierdzone' and zdjecie_ocenil = 'model:claude-opus-5-5' and zdjecie_ocena_at = now() from public.wpisy where id = wa1), 'Z2: ścieżka, status, kto i kiedy');
  w := pg_temp.zdj(a_u, 'x', pa1); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_SCIEZKA_ZAJETA%', 'Z3: ta sama ścieżka drugi raz (' || left(w, 80) || ')');
  w := pg_temp.zdj(a_u, 'x', b_u::text || '/' || gen_random_uuid()::text || '.jpg'); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_SCIEZKA:%', 'Z4: ścieżka cudzego konta');
  foreach w in array array[a_u::text || '/x.jpg', a_u::text || '/' || gen_random_uuid()::text || '.png', a_u::text || '/../' || gen_random_uuid()::text || '.jpg', '', null] loop
    perform pg_temp.zakladam(pg_temp.zdj(a_u, 'x', w) like '%WPIS_ZDJECIE_SCIEZKA:%', 'Z5: zła ścieżka ' || coalesce(w, 'null'));
  end loop;
  w := pg_temp.zdj(a_u, 'x', a_u::text || '/' || gen_random_uuid()::text || '.jpg'); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_BRAK_PLIKU%', 'Z6: brak pliku w kubełku (' || left(w, 80) || ')');
  x := gen_random_uuid(); insert into storage.objects (bucket_id, name) values ('profile-posts', a_u::text || '/' || x::text || '.jpg');
  w := pg_temp.zdj(a_u, 'x', a_u::text || '/' || x::text || '.jpg'); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_BRAK_PLIKU%', 'Z6b: plik o tej nazwie w innym kubełku się nie liczy (' || left(w, 80) || ')');
  pa2 := pg_temp.plik(a_u);
  foreach w in array array['Claude Opus', '', 'model:x', '-zly', repeat('a', 65)] loop
    perform pg_temp.zakladam(pg_temp.zdj(a_u, 'x', pa2, w) like '%WPIS_ZDJECIE_MODEL%', 'Z7: zły model ' || w);
  end loop;
  perform pg_temp.zakladam(pg_temp.serwis(format('select public.wpis_dodaj_ze_zdjeciem(%L, ''x'', %L, null)::text', a_u, pa2)) like '%WPIS_ZDJECIE_MODEL%', 'Z7b: model null');
  perform pg_temp.zakladam(pg_temp.zdj(a_u, '', pa2) like '%WPIS_TRESC_PUSTA%' and pg_temp.zdj(a_u, E' \n\t', pa2) like '%WPIS_TRESC_PUSTA%', 'Z8: pusta treść');
  perform pg_temp.zakladam(pg_temp.zdj(a_u, repeat('x', 281), pa2) like '%WPIS_TRESC_ZA_DLUGA%', 'Z9: 281 znaków');
  perform pg_temp.zakladam(pg_temp.zdj(null, 'x', pa2) like '%WPIS_NIEZALOGOWANY%', 'Z10: brak konta w wywołaniu');
  perform pg_temp.zakladam(pg_temp.zdj(gen_random_uuid(), 'x', pa2) like '%WPIS_BRAK_KONTA%', 'Z11: nieznane konto');
  x := gen_random_uuid(); insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', c_u::text || '/' || x::text || '.jpg');
  w := pg_temp.zdj(c_u, 'x', c_u::text || '/' || x::text || '.jpg'); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_NIEDOSTEPNE%', 'Z12: konto bez 3 dni treningowych (' || left(w, 80) || ')');
  x := gen_random_uuid(); insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', e_u::text || '/' || x::text || '.jpg');
  w := pg_temp.zdj(e_u, 'x', e_u::text || '/' || x::text || '.jpg'); perform pg_temp.zakladam(w like '%WPIS_ZA_MALO_TRENINGOW%', 'Z13: konto bez treningu');
  update public.athletes set created_at = now() - interval '2 days' where id = d;
  pd1 := pg_temp.plik(d_u); w := pg_temp.zdj(d_u, 'x', pd1); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_NIEDOSTEPNE%', 'Z14: konto młodsze niż 3 dni');
  update public.athletes set created_at = now() - interval '10 days' where id = d;
  w := pg_temp.zdj(a_u, repeat('ą', 280), pa2); perform pg_temp.zakladam(w ~ '^[0-9a-f-]{36}$', 'Z15: 280 znaków i drugie zdjęcie (' || left(w, 80) || ')'); wa2 := w::uuid;
  pa3 := pg_temp.plik(a_u); w := pg_temp.zdj(a_u, 'Trzecie', pa3); perform pg_temp.zakladam(w ~ '^[0-9a-f-]{36}$', 'Z16: trzecie zdjęcie dnia'); wa3 := w::uuid;
  pa4 := pg_temp.plik(a_u); w := pg_temp.zdj(a_u, 'Czwarte', pa4); perform pg_temp.zakladam(w like '%WPIS_ZDJECIE_LIMIT_DOBOWY%', 'Z17: czwarte zdjęcie dnia odrzucone (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_dodaj(%L)::text', 'Tekst po zdjęciach')); perform pg_temp.zakladam(w !~ '^ERR', 'Z18: limit zdjęć nie blokuje tekstu');
  update public.wpisy set created_at = now() - interval '2 days' where id = wa3;
  w := pg_temp.zdj(a_u, 'Czwarte jutro', pa4); perform pg_temp.zakladam(w ~ '^[0-9a-f-]{36}$', 'Z19: zdjęcie sprzed dni nie liczy się do doby');
  insert into public.wpisy (athlete_id, tresc, created_at) select b, 'masowy ' || g, now() - (g || ' minutes')::interval from generate_series(1, 10) g;
  pb1 := pg_temp.plik(b_u); w := pg_temp.zdj(b_u, 'Za dużo', pb1); perform pg_temp.zakladam(w like '%WPIS_LIMIT_DOBOWY%', 'Z20: limit 10 wpisów na dobę obejmuje wpisy ze zdjęciem');
  delete from public.wpisy where athlete_id = b and tresc like 'masowy %';
  w := pg_temp.zdj(b_u, 'Zdjęcie B', pb1); wb1 := w::uuid; perform pg_temp.zakladam(wb1 is not null, 'Z21: wpis B ze zdjęciem');

  -- spójność kolumn (CHECK), także z pominięciem funkcji
  x := gen_random_uuid();
  w := pg_temp.wlasciciel(format('insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka) values (%L, ''x'', %L)', a, a_u::text || '/' || x::text || '.jpg')); perform pg_temp.zakladam(w like 'ERR 23514%wpisy_zdjecie_spojne%', 'C1: ścieżka bez statusu (' || left(w, 90) || ')');
  w := pg_temp.wlasciciel(format('insert into public.wpisy (athlete_id, tresc, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at) values (%L, ''x'', ''zatwierdzone'', ''admin'', now())', a)); perform pg_temp.zakladam(w like 'ERR 23514%wpisy_zdjecie_spojne%', 'C2: zatwierdzone bez ścieżki');
  w := pg_temp.wlasciciel(format('insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at) values (%L, ''x'', %L, ''odrzucone'', ''admin'', now())', a, a_u::text || '/' || x::text || '.jpg')); perform pg_temp.zakladam(w like 'ERR 23514%wpisy_zdjecie_spojne%', 'C3: odrzucone ze ścieżką');
  w := pg_temp.wlasciciel(format('insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil) values (%L, ''x'', %L, ''zatwierdzone'', ''admin'')', a, a_u::text || '/' || x::text || '.jpg')); perform pg_temp.zakladam(w like 'ERR 23514%wpisy_zdjecie_spojne%', 'C4: brak daty oceny');
  w := pg_temp.wlasciciel(format('insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at) values (%L, ''x'', %L, ''zatwierdzone'', ''model:Zly Model'', now())', a, a_u::text || '/' || x::text || '.jpg')); perform pg_temp.zakladam(w like 'ERR 23514%wpisy_zdjecie_ocenil_check%', 'C5: zły zapis „kto ocenił”');
  w := pg_temp.wlasciciel(format('insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at) values (%L, ''x'', %L, ''oczekuje'', ''admin'', now())', a, a_u::text || '/' || x::text || '.jpg')); perform pg_temp.zakladam(w like 'ERR 23514%', 'C6: status spoza listy');
  w := pg_temp.wlasciciel(format('insert into public.wpisy (athlete_id, tresc, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at) values (%L, ''x'', ''oczekuje'', ''admin'', now())', a)); perform pg_temp.zakladam(w like 'ERR 23514%wpisy_zdjecie_status_check%', 'C6b: status spoza listy także bez ścieżki (' || left(w, 90) || ')');
  w := pg_temp.wlasciciel(format('insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at) values (%L, ''x'', %L, ''zatwierdzone'', ''admin'', now())', b, pa1)); perform pg_temp.zakladam(w like 'ERR 23505%', 'C7: ta sama ścieżka w dwóch wpisach (indeks unikalny)');

  -- odczyt pliku = widoczność wpisu (to samo sprawdza Storage API przy podpisywaniu adresu)
  perform pg_temp.zakladam(pg_temp.widzi(a_u, pa1) = 1 and pg_temp.widzi(b_u, pa1) = 1 and pg_temp.widzi(c_u, pa1) = 1, 'V1: autor i inni zalogowani widzą zatwierdzone zdjęcie publicznego wpisu');
  perform pg_temp.zakladam(pg_temp.wartosc(null, format('select count(*)::text from storage.objects where bucket_id = ''wpisy-zdjecia'' and name = %L', pa1)) = '0', 'V2: anon nie widzi');
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, 'select count(*)::text from storage.objects where bucket_id = ''wpisy-zdjecia''') = (select count(*)::text from public.wpisy where zdjecie_sciezka is not null), 'V3: zalogowany widzi w kubełku tylko pliki widocznych wpisów (bez osieroconych)');
  insert into public.blokady (blokujacy_id, zablokowany_id) values (a, b);
  perform pg_temp.zakladam(pg_temp.widzi(b_u, pa1) = 0 and pg_temp.widzi(a_u, pb1) = 0 and pg_temp.widzi(a_u, pa1) = 1 and pg_temp.widzi(c_u, pa1) = 1, 'V4: blokada w obie strony ukrywa zdjęcia, inni widzą');
  delete from public.blokady;
  insert into public.blokady (blokujacy_id, zablokowany_id) values (b, a);
  perform pg_temp.zakladam(pg_temp.widzi(b_u, pa1) = 0 and pg_temp.widzi(a_u, pb1) = 0, 'V5: blokada odwrotna też');
  delete from public.blokady;
  perform pg_temp.zakladam(pg_temp.widzi(b_u, pa1) = 1, 'V6: po zdjęciu blokady znów widać');
  update public.wpisy set ukryty_at = now() where id = wa1;
  perform pg_temp.zakladam(pg_temp.widzi(b_u, pa1) = 0 and pg_temp.widzi(a_u, pa1) = 1, 'V7: ukryty wpis: zdjęcie widzi tylko autor');
  update public.wpisy set ukryty_at = null where id = wa1;
  update public.athletes set is_public = false where id = a;
  perform pg_temp.zakladam(pg_temp.widzi(b_u, pa1) = 0 and pg_temp.widzi(a_u, pa1) = 1, 'V8: profil prywatny: zdjęcie widzi tylko autor');
  update public.athletes set is_public = true where id = a;
  /* zgodność z wpis_szczegol w każdej sytuacji: zdjęcie widać dokładnie wtedy, gdy wpis */
  for i in 1..4 loop
    if i = 2 then insert into public.blokady (blokujacy_id, zablokowany_id) values (c, a); end if;
    if i = 3 then update public.wpisy set ukryty_at = now() where id = wb1; end if;
    if i = 4 then update public.athletes set is_public = false where id = b; end if;
    for r in select k.uid, k.lit from _e1_konta k loop
      foreach x in array array[wa1, wa2, wb1] loop
        w := pg_temp.wartosc(r.uid, format('select (public.wpis_szczegol(%L) is not null)::text', x));
        perform pg_temp.zakladam(w = (pg_temp.widzi(r.uid, (select zdjecie_sciezka from public.wpisy where id = x)) = 1)::text, 'V9: zdjęcie widoczne ⇔ wpis widoczny (sytuacja ' || i || ', konto ' || r.lit || ', ' || w || ')');
      end loop;
    end loop;
  end loop;
  delete from public.blokady; update public.wpisy set ukryty_at = null where id = wb1; update public.athletes set is_public = true where id = b;

  -- kolejka kasowania
  w := pg_temp.wartosc(a_u, format('select public.wpis_usun(%L)::text', wa1)); j := w::jsonb;
  perform pg_temp.zakladam((j ->> 'ok')::boolean and j ->> 'zdjecie_sciezka' = pa1, 'K1: wpis_usun zwraca ścieżkę (' || left(w, 120) || ')');
  perform pg_temp.zakladam(exists (select 1 from public.pliki_do_usuniecia where kubelek = 'wpisy-zdjecia' and sciezka = pa1 and powod = 'wpis_usuniety' and proby = 0 and dodano = now()), 'K2: usunięty wpis = plik w kolejce');
  perform pg_temp.zakladam(pg_temp.widzi(a_u, pa1) = 0 and pg_temp.widzi(b_u, pa1) = 0, 'K3: plik usuniętego wpisu już nieczytelny (zanim zniknie z kubełka)');
  update public.wpisy set zdjecie_sciezka = null, zdjecie_status = 'odrzucone', zdjecie_ocenil = 'admin', zdjecie_ocena_at = now() where id = wa2;
  perform pg_temp.zakladam(exists (select 1 from public.pliki_do_usuniecia where sciezka = pa2 and powod = 'zdjecie_zdjete'), 'K4: zdjęcie zdjęte przez admina = plik w kolejce, wpis zostaje');
  perform pg_temp.zakladam((select zdjecie_status = 'odrzucone' and zdjecie_sciezka is null from public.wpisy where id = wa2), 'K5: wpis z odrzuconym zdjęciem zostaje bez ścieżki');
  select count(*) into n from public.pliki_do_usuniecia;
  update public.wpisy set tresc = 'Zmieniona treść' where id = wb1;
  delete from public.wpisy where id = wt;
  perform pg_temp.zakladam((select count(*) from public.pliki_do_usuniecia) = n, 'K6: zmiana treści i usunięcie wpisu tekstowego nie dodają nic do kolejki');
  insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values ('wpisy-zdjecia', pb1, 'osierocony');
  delete from public.athletes where id = b;
  perform pg_temp.zakladam((select count(*) from public.pliki_do_usuniecia where sciezka = pb1) = 1, 'K7: usunięcie konta (kaskada) bez dubla w kolejce');
  delete from public.pliki_do_usuniecia where sciezka = pb1; pb1 := null;
  x := gen_random_uuid(); insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', d_u::text || '/' || x::text || '.jpg');
  wd1 := pg_temp.zdj(d_u, 'D', d_u::text || '/' || x::text || '.jpg')::uuid;
  delete from public.athletes where id = d;
  perform pg_temp.zakladam(exists (select 1 from public.pliki_do_usuniecia where sciezka = d_u::text || '/' || x::text || '.jpg' and powod = 'wpis_usuniety'), 'K8: usunięcie konta kasuje wpis i dopisuje plik do kolejki');
  w := pg_temp.wlasciciel(format('insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values (''profile-posts'', %L, ''osierocony'')', pa1)); perform pg_temp.zakladam(w like 'ERR 23514%', 'K9: kolejka tylko dla kubełka wpisy-zdjecia');
  w := pg_temp.wlasciciel(format('insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values (''wpisy-zdjecia'', %L, ''inny'')', pa1)); perform pg_temp.zakladam(w like 'ERR 23514%', 'K10: powód spoza listy');

  -- limity moderacji
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', c_u))::jsonb;
  perform pg_temp.zakladam(j ->> 'mozna' = 'false' and j ->> 'powod' = 'uprawnienia', 'M1: konto bez uprawnień (' || j::text || ')');
  delete from public.wpisy where athlete_id = a and zdjecie_sciezka is not null;
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', a_u))::jsonb;
  perform pg_temp.zakladam(j ->> 'mozna' = 'true' and j ->> 'powod' is null and (j ->> 'proby_dzis')::int = 0 and (j ->> 'zdjecia_dzis')::int = 0 and (j ->> 'odrzucone_z_rzedu')::int = 0
    and (j ->> 'limit_prob')::int = 5 and (j ->> 'limit_zdjec')::int = 3 and (j ->> 'limit_odrzucen')::int = 3, 'M2: świeże konto (' || j::text || ')');
  insert into public.wpisy_zdjecia_log (athlete_id, kiedy, wynik) select a, now() - interval '2 days', 'odrzucone' from generate_series(1, 6);
  insert into public.wpisy_zdjecia_log (athlete_id, kiedy, wynik) values (a, now(), 'limit'), (a, now(), 'budzet'), (null, now(), 'budzet80');
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', a_u))::jsonb;
  perform pg_temp.zakladam(j ->> 'mozna' = 'true' and (j ->> 'proby_dzis')::int = 0 and (j ->> 'odrzucone_z_rzedu')::int = 0, 'M3: wczorajsze próby i wpisy limit/budżet się nie liczą (' || j::text || ')');
  insert into public.wpisy_zdjecia_log (athlete_id, kiedy, wynik) values (a, now() - interval '3 minutes', 'odrzucone'), (a, now() - interval '2 minutes', 'odrzucone');
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', a_u))::jsonb;
  perform pg_temp.zakladam(j ->> 'mozna' = 'true' and (j ->> 'odrzucone_z_rzedu')::int = 2, 'M4: dwa odrzucenia z rzędu jeszcze pozwalają');
  insert into public.wpisy_zdjecia_log (athlete_id, kiedy, wynik) values (a, now() - interval '1 minute', 'odrzucone');
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', a_u))::jsonb;
  perform pg_temp.zakladam(j ->> 'mozna' = 'false' and j ->> 'powod' = 'odrzucone_z_rzedu' and (j ->> 'odrzucone_z_rzedu')::int = 3 and (j ->> 'proby_dzis')::int = 3, 'M5: trzy odrzucenia z rzędu blokują (' || j::text || ')');
  insert into public.wpisy_zdjecia_log (athlete_id, kiedy, wynik) values (a, now(), 'zatwierdzone');
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', a_u))::jsonb;
  perform pg_temp.zakladam(j ->> 'mozna' = 'true' and (j ->> 'odrzucone_z_rzedu')::int = 0 and (j ->> 'proby_dzis')::int = 4, 'M6: zatwierdzenie zeruje serię odrzuceń (' || j::text || ')');
  insert into public.wpisy_zdjecia_log (athlete_id, kiedy, wynik) values (a, now(), 'blad');
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', a_u))::jsonb;
  perform pg_temp.zakladam(j ->> 'mozna' = 'false' and j ->> 'powod' = 'proby_dzis' and (j ->> 'proby_dzis')::int = 5, 'M7: piąta próba (także błąd) wyczerpuje dobę (' || j::text || ')');
  delete from public.wpisy_zdjecia_log where athlete_id = a;
  insert into public.wpisy_zdjecia_log (athlete_id, kiedy, wynik) values (a, now() - interval '10 minutes', 'zatwierdzone'), (a, now() - interval '9 minutes', 'odrzucone'), (a, now() - interval '8 minutes', 'odrzucone'),
    (a, now() - interval '7 minutes', 'zatwierdzone'), (a, now() - interval '6 minutes', 'odrzucone');
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', a_u))::jsonb;
  perform pg_temp.zakladam((j ->> 'odrzucone_z_rzedu')::int = 1, 'M7b: seria odrzuceń liczona od OSTATNIEGO zatwierdzenia (' || j::text || ')');
  delete from public.wpisy_zdjecia_log where athlete_id = a;
  for i in 1..3 loop x := gen_random_uuid(); insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', a_u::text || '/' || x::text || '.jpg'); perform pg_temp.zdj(a_u, 'L' || i, a_u::text || '/' || x::text || '.jpg'); end loop;
  j := pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', a_u))::jsonb;
  perform pg_temp.zakladam(j ->> 'mozna' = 'false' and j ->> 'powod' = 'zdjecia_dzis' and (j ->> 'zdjecia_dzis')::int = 3, 'M8: trzy zdjęcia dnia (' || j::text || ')');
  perform pg_temp.zakladam(pg_temp.serwis('select public.wpis_zdjecie_limity(null)::text') like '%WPIS_NIEZALOGOWANY%' and pg_temp.serwis(format('select public.wpis_zdjecie_limity(%L)::text', gen_random_uuid())) like '%WPIS_BRAK_KONTA%', 'M9: brak i nieznane konto');
  w := pg_temp.wlasciciel('insert into public.wpisy_zdjecia_log (athlete_id, wynik) values (null, ''blad'')'); perform pg_temp.zakladam(w like 'ERR 23514%', 'M10: wpis logu bez konta tylko dla budzet80');
  w := pg_temp.wlasciciel(format('insert into public.wpisy_zdjecia_log (athlete_id, wynik) values (%L, ''inne'')', a)); perform pg_temp.zakladam(w like 'ERR 23514%', 'M11: wynik spoza listy');
  w := pg_temp.wlasciciel(format('insert into public.wpisy_zdjecia_log (athlete_id, wynik, powod) values (%L, ''blad'', %L)', a, repeat('x', 201))); perform pg_temp.zakladam(w like 'ERR 23514%', 'M12: powód najwyżej 200 znaków');
  w := pg_temp.wlasciciel(format('insert into public.wpisy_zdjecia_log (athlete_id, wynik, tok_we) values (%L, ''blad'', -1)', a)); perform pg_temp.zakladam(w like 'ERR 23514%', 'M13: tokeny nieujemne');
  insert into public.wpisy_zdjecia_log (athlete_id, wynik) values (c, 'odrzucone');
  delete from public.athletes where id = c;
  perform pg_temp.zakladam(not exists (select 1 from public.wpisy_zdjecia_log where athlete_id = c), 'M14: log konta znika z kontem');

  perform pg_temp.zakladam(position('20261254' in pg_get_functiondef('public.wpis_dodaj(text,text)'::regprocedure)) > 0 and position('20261254' in pg_get_functiondef('public.wpisy_uprawnienia()'::regprocedure)) > 0, 'X1: obie przepisane funkcje noszą znacznik 20261254');
  perform pg_temp.zakladam((select count(*) from pg_trigger t where t.tgrelid = 'public.wpisy'::regclass and t.tgname = 'wpisy_zdjecie_do_kolejki' and not t.tgisinternal) = 1, 'X2: wyzwalacz kolejki na wpisy');
end $T$;

create temp table _we1_wynik on commit drop as select 'TESTY WPISOW E1 ZIELONE: ' || current_setting('test.n') || ' asercji (regresja uprawnień i wpis_dodaj, kubełek i polityka, luka C1, wpis ze zdjęciem, CHECK, widoczność = wpis_szczegol, blokady, kolejka kasowania, limity, anon)' as komunikat;
select komunikat from _we1_wynik;
