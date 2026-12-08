-- Testy 20261251_wpisy_tablica_i_blokady.sql (Wpisy C2). Ciąg dalszy po tools/wpisy-c2-test-przed.sql (pomocniki i odczyt „przed” w tej samej transakcji, zawsze wycofanej).
-- Cztery istniejące konta, nic nie zostaje po rollback: A (autor, z trenerem), B, X, Y (Y bez treningów aż do zgłoszeń). Test nie zależy od północy w Warszawie: nie ma asercji
-- na dzień kalendarzowy; wpisy i treningi mają czasy względem stałego zegara transakcji.
do $T$
declare
  us uuid[]; a uuid; a_u uuid; c_u uuid; b uuid; b_u uuid; x uuid; x_u uuid; y uuid; y_u uuid;
  r record; w text; j jsonb; tk text; ok text; kp text; kp2 text; kp3 text; w1 uuid; w2 uuid; w3 uuid; n bigint; i integer; t text; ids text[]; strona jsonb; dalej text; razem integer;
begin
  if current_setting('test.wycofane', true) = '1' then
    perform pg_temp.zakladam(not exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname in ('wpisy_osoby', 'wpis_usun', 'moje_blokady', 'spolecznosc_zablokowani')), 'W1: po wycofaniu nowe funkcje zostały');
    for r in select * from (values
      ('public.spolecznosc_zdarzenie(text)', 'ec1018bc2e2ab357daa8232faa667e18'), ('public.spolecznosc_brawo(text)', 'd83f1ae385cedcaec7637d6ad0ab8b41'), ('public.spolecznosc_brawa_osoby(text)', '7f7a1027312f14b035487b453ad20791'),
      ('public.spolecznosc_tablica(timestamptz,text,integer,text)', '49e60dfa9426439ae8b93e0dcd502b07'), ('public.spolecznosc_dzis()', '958af6f2e2e46fa7594ad5a8ca8eaeb5'), ('public.wpis_zglos(uuid,text)', '31ce974cbed352ee3a3787fa774c42b7')
    ) v(sygnatura, skrot) loop
      perform pg_temp.zakladam(md5(pg_get_functiondef(r.sygnatura::regprocedure)) = r.skrot, 'W2: po wycofaniu ' || r.sygnatura || ' ma inną treść niż przed C2');
    end loop;
    perform pg_temp.zakladam(to_regclass('public.wpisy') is not null and to_regclass('public.blokady') is not null and to_regclass('public.zgloszenia') is not null, 'W3: tabele z C1 miały zostać');
    perform pg_temp.zakladam(not exists (select 1 from pg_indexes where schemaname = 'public' and indexname in ('wpisy_created_idx', 'blokady_zablokowany_idx')), 'W4: indeksy C2 miały zniknąć');
  end if;
  if to_regprocedure('public.wpisy_osoby(uuid,integer,timestamptz)') is null then raise exception 'FAIL 0: brak funkcji wpisy_osoby (bez wdrożenia: WC2_Z_MIGRACJA=1)'; end if;

  -- regresja: stare odczyty po migracji identyczne jak przed (te same dane, ten sam zegar transakcji)
  perform pg_temp.zakladam((select count(*) from _c2_przed where nazwa = 'klucz' and sql like '%''t:%') >= 1, 'R0: w danych nie było żadnego zdarzenia t: do porównania');
  perform pg_temp.zakladam(not exists (select 1 from _c2_przed where wynik like 'ERR %' and nazwa <> 'zle'), 'R0c: odczyt bazowy zakończył się błędem (porównanie byłoby puste): ' || coalesce((select left(wynik, 120) from _c2_przed where wynik like 'ERR %' and nazwa <> 'zle' limit 1), ''));
  select count(*) into n from _c2_przed; perform pg_temp.zakladam(n >= 20, 'R0b: za mało odczytów bazowych (' || n || ')');
  for r in select p.viewer, p.nazwa, p.sql, p.wynik from _c2_przed p loop
    w := pg_temp.odczyt(r.viewer, r.sql);
    perform pg_temp.zakladam(w is not distinct from r.wynik, 'R1: odczyt po migracji inny niż przed (' || r.nazwa || ': ' || left(r.sql, 90) || ')');
  end loop;

  -- konta
  select d.id, d.user_id, d.coach_id into a, a_u, c_u from public.athletes d where d.user_id is not null and d.coach_id is not null and d.coach_id <> d.user_id order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak zawodnika z trenerem'; end if;
  select array_agg(q.id), array_agg(q.user_id) into us, ids from (select d.id, d.user_id from public.athletes d where d.user_id is not null and d.user_id not in (a_u, c_u) order by d.created_at limit 3) q;
  if coalesce(array_length(us, 1), 0) < 3 then raise exception 'FAIL 0: potrzebne 3 inne konta'; end if;
  b := us[1]; x := us[2]; y := us[3];
  select user_id into b_u from public.athletes where id = b; select user_id into x_u from public.athletes where id = x; select user_id into y_u from public.athletes where id = y;
  update public.athletes set is_public = true, created_at = now() - interval '10 days' where id in (a, b, x, y);
  delete from public.training_logs where athlete_id in (a, b, x, y);
  delete from public.achievements where athlete_id in (a, b, x, y);
  delete from public.follows where follower_id in (a, b, x, y) or following_id in (a, b, x, y);
  delete from public.notifications where athlete_id in (a, b, x, y) and type in ('brawa', 'follow');
  perform pg_temp.tr(a, 5, 'Spokojny', now() - interval '1 second', 'manual');
  perform pg_temp.tr(b, 5, 'Spokojny', now() - interval '2 seconds', 'manual');
  perform pg_temp.tr(x, 5, 'Spokojny', now() - interval '3 seconds', 'manual');
  select 't:' || l.id::text into tk from public.training_logs l where l.athlete_id = a order by l.logged_at desc limit 1;
  insert into public.achievements (athlete_id, badge_id, earned_at) values (a, 'pierwszy_krok', now() - interval '1 hour');
  select 'o:' || a::text || ':' || ((earned_at at time zone 'Europe/Warsaw')::date)::text into ok from public.achievements where athlete_id = a and badge_id = 'pierwszy_krok';
  insert into public.follows (follower_id, following_id, created_at) values (b, a, now() - interval '1 hour'), (x, a, now() - interval '2 hours');

  -- wpis na tablicy i w zdarzeniu
  w := pg_temp.wartosc(a_u, 'select public.wpis_dodaj(''wpis A jawny'')::text'); perform pg_temp.zakladam(w !~ '^ERR', 'N0: wpis A nie dodany (' || w || ')'); w1 := w::uuid; kp := 'p:' || w1::text;
  w := pg_temp.wartosc(a_u, 'select public.wpis_dodaj(''wpis A który zostanie ukryty'')::text'); w2 := w::uuid; kp2 := 'p:' || w2::text;
  w := pg_temp.wartosc(b_u, 'select public.wpis_dodaj(''wpis B'')::text'); perform pg_temp.zakladam(w !~ '^ERR', 'N0b: wpis B nie dodany (' || w || ')');
  update public.wpisy set ukryty_at = now() where id = w2;
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, kp) is not null and pg_temp.ma(j, kp) ->> 'rodzaj' = 'wpis' and pg_temp.ma(j, kp) ->> 'tresc' = 'wpis A jawny' and pg_temp.ma(j, kp) -> 'zdjecie_sciezka' = 'null'::jsonb
    and (pg_temp.ma(j, kp) ->> 'brawa')::int = 0 and (pg_temp.ma(j, kp) ->> 'moje')::boolean is false and (pg_temp.ma(j, kp) ->> 'ja')::boolean is false and (pg_temp.ma(j, kp) ->> 'id')::uuid = a, 'N1: wpis A na tablicy B (rodzaj, treść, zdjęcie null, brawa, moje, ja)');
  perform pg_temp.zakladam(pg_temp.ma(j, tk) is not null and pg_temp.ma(j, ok) is not null, 'N2: trening i odznaki A na tablicy B (stare rodzaje działają)');
  perform pg_temp.zakladam(pg_temp.ma(j, kp2) is null, 'N3: ukryty wpis jest na tablicy');
  j := pg_temp.wartosc(a_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam((pg_temp.ma(j, kp) ->> 'ja')::boolean is true and pg_temp.ma(j, kp2) is null, 'N4: własny wpis A ma ja=true, ukryty nie widać nawet autorowi');
  select count(*) into n from jsonb_array_elements(j -> 'zdarzenia') e where e ->> 'rodzaj' = 'wpis' and (e ->> 'id')::uuid = a; perform pg_temp.zakladam(n = 1, 'N5: dokładnie jeden jawny wpis A');
  /* blizna-530: od E1 (20261254) ścieżka zdjęcia wymaga statusu (CHECK wpisy_zdjecie_spojne), od E1b (20261255) odczyty oddają ścieżkę
     zatwierdzonego zdjęcia temu, kto może odczytać plik (publiczny profil A, B bez blokady); szczegółowe przypadki w tools/wpisy-e1b-test.sh */
  t := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', t);
  insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at, created_at)
  values (a, 'wpis ze ścieżką zdjęcia', t, 'zatwierdzone', 'model:claude-opus-5-5', now(), now() - interval '1 minute') returning id into w3;
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, 'p:' || w3::text) is not null and pg_temp.ma(j, 'p:' || w3::text) ->> 'zdjecie_sciezka' = t, 'N5b: tablica nie oddaje ścieżki zatwierdzonego zdjęcia widzowi profilu (E1b)');
  j := pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L, 50)::text', a))::jsonb;
  perform pg_temp.zakladam((select e ->> 'zdjecie_sciezka' from jsonb_array_elements(j -> 'wpisy') e where e ->> 'tresc' = 'wpis ze ścieżką zdjęcia') = t, 'N5c: lista wpisów osoby nie oddaje ścieżki zatwierdzonego zdjęcia (E1b)');
  delete from public.wpisy where id = w3;
  j := pg_temp.wartosc(y_u, 'select public.spolecznosc_tablica(null, null, 50, ''obserwowani'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, kp) is null, 'N6: Y nie obserwuje A, więc w zakresie obserwowani wpisu nie ma');
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''obserwowani'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, kp) is not null, 'N7: B obserwuje A, więc wpis jest w zakresie obserwowani');
  update public.athletes set is_public = false where id = a;
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, kp) is null and pg_temp.ma(j, tk) is null, 'N8: profil prywatny: ani wpisu, ani treningu na tablicy');
  w := pg_temp.wartosc_wl(b_u, format('select coalesce(jsonb_agg(to_jsonb(z)), ''[]''::jsonb)::text from public.spolecznosc_zdarzenie(%L) z', kp)); perform pg_temp.zakladam(w = '[]', 'N9: zdarzenie wpisu prywatnego profilu zwrócone (' || left(w, 200) || ')');
  update public.athletes set is_public = true where id = a;
  w := pg_temp.wartosc_wl(b_u, format('select coalesce(jsonb_agg(to_jsonb(z)), ''[]''::jsonb)::text from public.spolecznosc_zdarzenie(%L) z', kp));
  perform pg_temp.zakladam((w::jsonb -> 0 -> 'opis' ->> 'rodzaj') = 'wpis' and (w::jsonb -> 0 ->> 'komu')::uuid = a, 'N10: zdarzenie wpisu: rodzaj wpis, autor');
  foreach t in array array['p:', 'p:abc', 'p:' || gen_random_uuid()::text, 'P:' || gen_random_uuid()::text, 'p:' || gen_random_uuid()::text || 'x'] loop
    w := pg_temp.wartosc_wl(b_u, format('select coalesce(jsonb_agg(to_jsonb(z)), ''[]''::jsonb)::text from public.spolecznosc_zdarzenie(%L) z', t)); perform pg_temp.zakladam(w = '[]', 'N11: zły albo nieistniejący klucz p: zwraca zdarzenie [' || t || ']');
  end loop;
  update public.wpisy set created_at = now() - interval '8 days' where id = w1;
  w := pg_temp.wartosc_wl(b_u, format('select coalesce(jsonb_agg(to_jsonb(z)), ''[]''::jsonb)::text from public.spolecznosc_zdarzenie(%L) z', kp)); perform pg_temp.zakladam(w = '[]', 'N12: wpis starszy niż 7 dni jest zdarzeniem');
  update public.wpisy set created_at = now() where id = w1;

  -- brawa dla wpisu
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"ile": 1, "moje": true}'::jsonb, 'BR1: pierwsze brawo B (' || w || ')');
  select count(*) into n from public.notifications where athlete_id = a and type = 'brawa' and klucz = kp and message like '% brawa za Twój wpis'; perform pg_temp.zakladam(n = 1, 'BR2: powiadomienie o brawie dla autora wpisu (jedno, „brawa za Twój wpis”): ' || n);
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"ile": 0, "moje": false}'::jsonb, 'BR3: cofnięcie brawa (' || w || ')');
  select count(*) into n from public.notifications where athlete_id = a and type = 'brawa' and klucz = kp; perform pg_temp.zakladam(n = 0, 'BR3b: cofnięcie zostawiło powiadomienie');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"ile": 1, "moje": true}'::jsonb, 'BR4: brawo B ponownie (' || w || ')');
  w := pg_temp.wartosc(x_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"ile": 2, "moje": true}'::jsonb, 'BR5: brawo X, jedno na osobę (' || w || ')');
  w := pg_temp.wartosc(y_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"ile": 3, "moje": true}'::jsonb, 'BR6: brawo Y (' || w || ')');
  select count(*) into n from public.spolecznosc_brawa where klucz = kp; perform pg_temp.zakladam(n = 3, 'BR6b: dokładnie 3 wiersze braw (' || n || ')');
  w := pg_temp.wartosc(a_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"blad": "wlasne"}'::jsonb, 'BR7: własne brawo (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', kp2)); perform pg_temp.zakladam(w::jsonb = '{"blad": "brak"}'::jsonb, 'BR8: brawo dla ukrytego wpisu (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || gen_random_uuid()::text)); perform pg_temp.zakladam(w::jsonb = '{"blad": "brak"}'::jsonb, 'BR9: brawo dla nieistniejącego wpisu (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawa_osoby(%L)::text', kp2)); perform pg_temp.zakladam(w = 'NULL', 'BR10: lista braw ukrytego wpisu (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.spolecznosc_brawa_osoby(%L)::text', kp)); j := w::jsonb;
  perform pg_temp.zakladam((j ->> 'ile')::int = 3 and jsonb_array_length(j -> 'osoby') = 3, 'BR11: lista braw wpisu dla autora (' || left(w, 120) || ')');
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam((pg_temp.ma(j, kp) ->> 'brawa')::int = 3 and (pg_temp.ma(j, kp) ->> 'moje')::boolean is true, 'BR12: tablica pokazuje 3 brawa i moje');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', tk)); perform pg_temp.zakladam(w::jsonb = '{"ile": 1, "moje": true}'::jsonb, 'BR13: brawo dla treningu (stare klucze działają): ' || w);
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', ok)); perform pg_temp.zakladam(w::jsonb = '{"ile": 1, "moje": true}'::jsonb, 'BR14: brawo dla odznak (stare klucze działają): ' || w);

  -- blokada w obie strony na całej tablicy
  insert into public.follows (follower_id, following_id, created_at) select y, a, now() - interval '3 hours' where not exists (select 1 from public.follows f where f.follower_id = y and f.following_id = a);
  j := pg_temp.wartosc(a_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  select count(*) into n from jsonb_array_elements(j -> 'dla_ciebie') e where e ->> 'rodzaj' = 'obserwuje' and (e ->> 'id')::uuid = b; perform pg_temp.zakladam(n = 1, 'BL0: kontrola: B obserwuje A i jest w Dla Ciebie');
  w := pg_temp.wartosc(b_u, format('select public.uzytkownik_zablokuj(%L)::text', a)); perform pg_temp.zakladam(w = 'true', 'BL1: blokada B → A (' || w || ')');
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, kp) is null and pg_temp.ma(j, tk) is null and pg_temp.ma(j, ok) is null, 'BL2: blokujący B widzi zdarzenia A (wpis, trening albo odznaki)');
  select count(*) into n from jsonb_array_elements(j -> 'zdarzenia') e where (e ->> 'id')::uuid = a; perform pg_temp.zakladam(n = 0, 'BL3: B widzi jakiekolwiek zdarzenie A (' || n || ')');
  j := pg_temp.wartosc(a_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  select count(*) into n from jsonb_array_elements(j -> 'zdarzenia') e where (e ->> 'id')::uuid = b; perform pg_temp.zakladam(n = 0, 'BL4: zablokowany A widzi zdarzenia B (' || n || ')');
  perform pg_temp.zakladam(pg_temp.ma(j, kp) is not null and (pg_temp.ma(j, kp) ->> 'brawa')::int = 2, 'BL5: A widzi własny wpis, a brawa zablokowanego B nie liczą się (jest ' || coalesce(pg_temp.ma(j, kp) ->> 'brawa', 'brak') || ')');
  select count(*) into n from jsonb_array_elements(j -> 'dla_ciebie') e where e ->> 'rodzaj' = 'obserwuje' and (e ->> 'id')::uuid = b; perform pg_temp.zakladam(n = 0, 'BL6: Dla Ciebie pokazuje „obserwuje” od zablokowanego');
  select count(*) into n from jsonb_array_elements(j -> 'dla_ciebie') e where e ->> 'rodzaj' = 'obserwuje' and (e ->> 'id')::uuid in (x, y); perform pg_temp.zakladam(n = 2, 'BL6b: pozostali obserwujący zniknęli z Dla Ciebie (' || n || ')');
  j := pg_temp.wartosc(x_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, kp) is not null and pg_temp.ma(j, tk) is not null and (pg_temp.ma(j, kp) ->> 'brawa')::int = 3, 'BL7: osoba trzecia X widzi wszystko, także 3 brawa');
  j := pg_temp.wartosc(x_u, 'select public.spolecznosc_dzis()::text')::jsonb;
  select count(*) into n from jsonb_array_elements(j -> 'biegi') e where (e ->> 'id')::uuid in (a, b); perform pg_temp.zakladam(n = 2, 'BL8: kontrola: X w Dziś widzi A i B (' || n || ')');
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_dzis()::text')::jsonb;
  select count(*) into n from jsonb_array_elements(j -> 'biegi') e where (e ->> 'id')::uuid = a; perform pg_temp.zakladam(n = 0, 'BL9: Dziś pokazuje B bieg zablokowanego A');
  j := pg_temp.wartosc(a_u, 'select public.spolecznosc_dzis()::text')::jsonb;
  select count(*) into n from jsonb_array_elements(j -> 'biegi') e where (e ->> 'id')::uuid = b; perform pg_temp.zakladam(n = 0, 'BL10: Dziś pokazuje A bieg B');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"blad": "brak"}'::jsonb, 'BL11: B daje brawo wpisowi A mimo blokady (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', tk)); perform pg_temp.zakladam(w::jsonb = '{"blad": "brak"}'::jsonb, 'BL12: B daje brawo treningowi A mimo blokady (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', ok)); perform pg_temp.zakladam(w::jsonb = '{"blad": "brak"}'::jsonb, 'BL12b: B daje brawo odznakom A mimo blokady (' || w || ')');
  select 't:' || l.id::text into t from public.training_logs l where l.athlete_id = x order by l.logged_at desc limit 1;
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', t)); perform pg_temp.zakladam(w::jsonb = '{"ile": 1, "moje": true}'::jsonb, 'BL12c: B (zablokowany względem A) daje brawo osobie trzeciej X (' || translate(w, '"', '''') || ')');
  w := pg_temp.wartosc(a_u, format('select public.spolecznosc_brawo(%L)::text', t)); perform pg_temp.zakladam(w::jsonb = '{"ile": 1, "moje": true}'::jsonb, 'BL12d: licznik braw u A nie liczy zablokowanego B przy zdarzeniu osoby trzeciej (' || translate(w, '"', '''') || ')');
  select 'p:' || id::text into kp3 from public.wpisy where athlete_id = b limit 1;
  w := pg_temp.wartosc(a_u, format('select public.spolecznosc_brawo(%L)::text', kp3)); perform pg_temp.zakladam(w::jsonb = '{"blad": "brak"}'::jsonb, 'BL13: zablokowany A daje brawo wpisowi B (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.spolecznosc_brawa_osoby(%L)::text', kp)); j := w::jsonb;
  perform pg_temp.zakladam((j ->> 'ile')::int = 2 and jsonb_array_length(j -> 'osoby') = 2, 'BL14: lista braw A nie pokazuje zablokowanego B (' || left(w, 100) || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawa_osoby(%L)::text', kp)); perform pg_temp.zakladam(w = 'NULL', 'BL15: B widzi listę braw wpisu A mimo blokady (' || left(w, 60) || ')');
  w := pg_temp.wartosc(y_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"ile": 2, "moje": false}'::jsonb, 'BL16: osoba trzecia Y cofa brawo, liczy brawa B i X, bo dla niej B nie jest zablokowany (' || translate(w, '"', '''') || ')');
  w := pg_temp.wartosc(y_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"ile": 3, "moje": true}'::jsonb, 'BL16b: Y daje brawo ponownie (' || translate(w, '"', '''') || ')');
  w := pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L)::text', a)); perform pg_temp.zakladam((w::jsonb -> 'wpisy') = '[]'::jsonb, 'BL17: B widzi wpisy zablokowanego A na profilu');
  w := pg_temp.wartosc(a_u, format('select public.wpisy_osoby(%L)::text', b)); perform pg_temp.zakladam((w::jsonb -> 'wpisy') = '[]'::jsonb, 'BL18: A widzi wpisy B na profilu mimo blokady');
  w := pg_temp.wartosc(b_u, 'select public.moje_blokady()::text'); j := w::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j) = 1 and (j -> 0 ->> 'id')::uuid = a and (select array_agg(k order by k) from jsonb_object_keys(j -> 0) k) = array['id', 'imie', 'kiedy'], 'BL19: lista blokad B (id, imię, kiedy) (' || left(w, 120) || ')');
  perform pg_temp.zakladam(j -> 0 ->> 'imie' = public.spolecznosc_imie((select full_name from public.athletes where id = a)), 'BL19b: imię na liście blokad zgodne z regułą Społeczności');
  perform pg_temp.zakladam(pg_temp.wartosc(a_u, 'select public.moje_blokady()::text') = '[]' and pg_temp.wartosc(x_u, 'select public.moje_blokady()::text') = '[]', 'BL20: zablokowany i osoba trzecia mają pustą listę blokad');
  w := pg_temp.wartosc(b_u, format('select public.uzytkownik_odblokuj(%L)::text', a)); perform pg_temp.zakladam(w = 'true', 'BL21: odblokowanie (' || w || ')');
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, kp) is not null and pg_temp.ma(j, tk) is not null and pg_temp.ma(j, ok) is not null, 'BL22: po odblokowaniu B znów widzi zdarzenia A');
  w := pg_temp.wartosc(a_u, format('select public.spolecznosc_brawa_osoby(%L)::text', kp)); perform pg_temp.zakladam((w::jsonb ->> 'ile')::int = 3, 'BL23: po odblokowaniu brawa B znów się liczą (' || left(w, 60) || ')');

  -- lista wpisów osoby: strony, widoczność, trener
  insert into public.wpisy (athlete_id, tresc, created_at) select a, 'starszy ' || g, now() - (g || ' minutes')::interval from generate_series(1, 5) g;
  insert into public.wpisy (athlete_id, tresc, created_at) values (a, 'sprzed 8 dni', now() - interval '8 days');
  j := pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L, 2)::text', a))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'wpisy') = 2 and j -> 'dalej' <> 'null'::jsonb and (j -> 'wpisy' -> 0 ->> 'klucz') = kp, 'WO1: pierwsza strona: 2 wpisy, najnowszy to w1, jest dalej');
  ids := array[]::text[]; razem := 0; dalej := null;
  for i in 1..10 loop
    j := pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L, 2, %L)::text', a, dalej))::jsonb;
    ids := ids || array(select e ->> 'id' from jsonb_array_elements(j -> 'wpisy') e); razem := razem + jsonb_array_length(j -> 'wpisy');
    exit when j -> 'dalej' = 'null'::jsonb; dalej := j ->> 'dalej';
  end loop;
  perform pg_temp.zakladam(razem = 7 and (select count(distinct v) from unnest(ids) v) = 7, 'WO2: strony po 2 dają razem 7 różnych wpisów jawnych (jest ' || razem || ')');
  j := pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L, 50)::text', a))::jsonb;
  perform pg_temp.zakladam((select count(*) from jsonb_array_elements(j -> 'wpisy') e where (e ->> 'ukryty')::boolean) = 0 and not exists (select 1 from jsonb_array_elements(j -> 'wpisy') e where e ->> 'klucz' = kp2), 'WO3: cudzy widzi ukryty wpis');
  perform pg_temp.zakladam((select bool_and((e ->> 'ja')::boolean is false) from jsonb_array_elements(j -> 'wpisy') e) and (j -> 'wpisy' -> 0 ->> 'brawa')::int = 3 and (j -> 'wpisy' -> 0 ->> 'brawo_mozliwe')::boolean is true
    and (select (e ->> 'brawo_mozliwe')::boolean from jsonb_array_elements(j -> 'wpisy') e where e ->> 'tresc' = 'sprzed 8 dni') is false and (j -> 'wpisy' -> 0 -> 'zdjecie_sciezka') = 'null'::jsonb, 'WO4: pola wpisu na profilu (ja, brawa, brawo_mozliwe, zdjęcie null)');
  j := pg_temp.wartosc(a_u, format('select public.wpisy_osoby(%L, 50)::text', a))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'wpisy') = 8 and (select count(*) from jsonb_array_elements(j -> 'wpisy') e where (e ->> 'ukryty')::boolean) = 1 and (select bool_and((e ->> 'ja')::boolean) from jsonb_array_elements(j -> 'wpisy') e)
    and (select bool_and((e ->> 'brawo_mozliwe')::boolean is false) from jsonb_array_elements(j -> 'wpisy') e), 'WO5: właściciel widzi własne wpisy z ukrytym (8) i flagą, bez brawo_mozliwe');
  update public.athletes set is_public = false where id = a;
  perform pg_temp.zakladam((pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L, 50)::text', a))::jsonb -> 'wpisy') = '[]'::jsonb, 'WO6: profil prywatny: obcy nie widzi wpisów');
  j := pg_temp.wartosc(c_u, format('select public.wpisy_osoby(%L, 50)::text', a))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'wpisy') = 7 and not exists (select 1 from jsonb_array_elements(j -> 'wpisy') e where (e ->> 'ukryty')::boolean) and (j -> 'wpisy' -> 0 ->> 'brawo_mozliwe')::boolean is false, 'WO7: trener widzi wpisy swojego zawodnika (7, bez ukrytych) także przy profilu prywatnym');
  perform pg_temp.zakladam((pg_temp.wartosc(x_u, format('select public.wpisy_osoby(%L, 50)::text', a))::jsonb -> 'wpisy') = '[]'::jsonb, 'WO8: obcy (nie trener) przy profilu prywatnym');
  perform pg_temp.zakladam((pg_temp.wartosc(c_u, format('select public.wpisy_osoby(%L, 50)::text', b))::jsonb -> 'wpisy') = '[]'::jsonb or exists (select 1 from public.athletes where id = b and coach_id = c_u), 'WO9: trener nie widzi cudzych zawodników poza swoimi (profil jawny: widzi jak obcy)');
  update public.athletes set is_public = true where id = a;
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L, 0)::text', a))::jsonb -> 'wpisy' <> '[]'::jsonb, 'WO10: limit 0 jest podnoszony do 1');
  perform pg_temp.zakladam((pg_temp.wartosc(b_u, 'select public.wpisy_osoby(gen_random_uuid(), 5)::text')::jsonb -> 'wpisy') = '[]'::jsonb and pg_temp.wartosc(null, format('select public.wpisy_osoby(%L)', a)) like 'ERR 42501%', 'WO11: nieistniejąca osoba pusto, anon 42501');

  -- zgłoszenia tylko z moze_tekst i nie własne
  w := pg_temp.wartosc(a_u, 'select public.wpis_dodaj(''wpis do zgłoszeń'')::text'); w3 := w::uuid;
  w := pg_temp.wartosc(y_u, format('select public.wpis_zglos(%L, ''spam'')::text', w3)); perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_ZA_MALO_TRENINGOW%', 'ZG1: konto bez treningu zgłosiło (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_zglos(%L, ''spam'')::text', w3)); perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_WLASNY_WPIS%', 'ZG2: własny wpis (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.uzytkownik_zablokuj(%L)::text', a)); w := pg_temp.wartosc(b_u, format('select public.wpis_zglos(%L, ''spam'')::text', w3));
  perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_NIE_ISTNIEJE%', 'ZG3: zgłoszenie wpisu osoby zablokowanej (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.uzytkownik_odblokuj(%L)::text', a));
  w := pg_temp.wartosc(b_u, format('select public.wpis_zglos(%L, ''spam'')::text', w3)); perform pg_temp.zakladam(w::jsonb = '{"ok": true, "ukryty": false}'::jsonb, 'ZG4: zgłoszenie B (' || w || ')');
  w := pg_temp.wartosc(x_u, format('select public.wpis_zglos(%L, ''inne'')::text', w3)); perform pg_temp.zakladam(w::jsonb = '{"ok": true, "ukryty": false}'::jsonb, 'ZG5: zgłoszenie X (' || w || ')');
  perform pg_temp.tr(y, 3, 'Spokojny', now() - interval '4 seconds', 'manual');
  w := pg_temp.wartosc(y_u, format('select public.wpis_zglos(%L, ''prywatnosc'')::text', w3)); perform pg_temp.zakladam(w::jsonb = '{"ok": true, "ukryty": true}'::jsonb, 'ZG6: po treningu Y może zgłosić, trzecie zgłoszenie ukrywa (' || w || ')');
  perform pg_temp.zakladam((select ukryty_at is not null from public.wpisy where id = w3) and (select count(*) from public.zgloszenia where wpis_id = w3) = 3, 'ZG7: wpis ukryty po 3 zgłoszeniach');
  j := pg_temp.wartosc(x_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb; perform pg_temp.zakladam(pg_temp.ma(j, 'p:' || w3::text) is null, 'ZG8: zgłoszony i ukryty wpis jest na tablicy');
  w := pg_temp.wartosc(a_u, format('select public.wpis_zglos(%L, ''xx'')::text', gen_random_uuid())); perform pg_temp.zakladam(w like 'ERR P0001|ZGLOSZENIE_POWOD%', 'ZG9: zły powód (' || w || ')');

  -- usuwanie
  w := pg_temp.wartosc(b_u, format('select public.wpis_usun(%L)::text', w1)); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'US1: B usunął cudzy wpis (' || w || ')');
  w := pg_temp.wartosc(b_u, 'select public.wpis_usun(null)::text'); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'US2: null (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.wpis_usun(%L)::text', gen_random_uuid())); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'US3: nieistniejący (' || w || ')');
  perform pg_temp.zakladam(exists (select 1 from public.wpisy where id = w1) and (select count(*) from public.spolecznosc_brawa where klucz = kp) >= 2, 'US4: nieudane usunięcia ruszyły wpis albo brawa');
  insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod) values (b, w1, 'spam');
  w := pg_temp.wartosc(a_u, format('select public.wpis_usun(%L)::text', w1)); perform pg_temp.zakladam(w::jsonb = '{"ok": true, "zdjecie_sciezka": null}'::jsonb, 'US5: usunięcie własnego wpisu (' || w || ')');
  perform pg_temp.zakladam(not exists (select 1 from public.wpisy where id = w1) and not exists (select 1 from public.spolecznosc_brawa where klucz = kp) and not exists (select 1 from public.notifications where klucz = kp)
    and not exists (select 1 from public.zgloszenia where wpis_id = w1), 'US6: usunięcie zostawiło wpis, brawa, powiadomienie albo zgłoszenie');
  perform pg_temp.zakladam(exists (select 1 from public.wpisy where id = w2) and exists (select 1 from public.wpisy where id = w3), 'US7: usunięto też inne wpisy');
  w := pg_temp.wartosc(a_u, format('select public.wpis_usun(%L)::text', w1)); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'US8: drugie usunięcie (' || w || ')');
  j := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb; perform pg_temp.zakladam(pg_temp.ma(j, kp) is null, 'US9: usunięty wpis nadal na tablicy');

  -- limit godzinny braw nadal działa dla wpisów
  insert into public.wpisy (athlete_id, tresc) values (a, 'wpis do limitu') returning id into w1; kp := 'p:' || w1::text;
  insert into public.spolecznosc_brawa (kto, komu, klucz) select x, a, 'f:' || gen_random_uuid()::text from generate_series(1, 60);
  w := pg_temp.wartosc(x_u, format('select public.spolecznosc_brawo(%L)::text', kp)); perform pg_temp.zakladam(w::jsonb = '{"blad": "limit"}'::jsonb, 'LM1: limit 60/h dla wpisu (' || w || ')');

  -- dostęp i uprawnienia
  foreach t in array array['select public.wpisy_osoby(gen_random_uuid())', 'select public.wpis_usun(gen_random_uuid())', 'select public.moje_blokady()', 'select public.spolecznosc_tablica()', 'select public.spolecznosc_dzis()',
                           'select public.spolecznosc_brawo(''t:x'')', 'select public.spolecznosc_brawa_osoby(''p:x'')', 'select public.wpis_zglos(gen_random_uuid(), ''spam'')'] loop
    w := pg_temp.polecenie(null, t); perform pg_temp.zakladam(w like 'ERR 42501%', 'DO1: anon wykonuje ' || t || ': ' || w);
  end loop;
  w := pg_temp.polecenie(a_u, 'select public.spolecznosc_zablokowani(gen_random_uuid())'); perform pg_temp.zakladam(w like 'ERR 42501%', 'DO2: zalogowany wykonuje pomocnika blokad (' || w || ')');
  w := pg_temp.polecenie(null, 'select public.spolecznosc_zablokowani(gen_random_uuid())'); perform pg_temp.zakladam(w like 'ERR 42501%', 'DO3: anon wykonuje pomocnika blokad (' || w || ')');
  perform pg_temp.zakladam((select count(*) from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname in ('wpisy_osoby', 'wpis_usun', 'moje_blokady', 'spolecznosc_zablokowani', 'spolecznosc_zdarzenie', 'spolecznosc_brawo', 'spolecznosc_brawa_osoby', 'spolecznosc_tablica', 'spolecznosc_dzis', 'wpis_zglos')
    and p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[]))) = 10, 'DO4: nie wszystkie 10 funkcji ma security definer i pusty search_path');
  perform pg_temp.zakladam(exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'wpisy_created_idx' and indexdef like '%(created_at DESC)%WHERE%') and exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'blokady_zablokowany_idx'), 'DO5: indeksy C2');
  perform pg_temp.zakladam(not exists (select 1 from information_schema.column_privileges where table_schema = 'public' and table_name in ('wpisy', 'blokady', 'zgloszenia') and grantee in ('anon', 'authenticated', 'PUBLIC')), 'DO6: uprawnienia kolumnowe dla przeglądarki');
end $T$;

create temp table _wc2_wynik on commit drop as select 'TESTY WPISOW C2 ZIELONE: ' || current_setting('test.n') || ' asercji (regresja starych kluczy i Dziś, wpis na tablicy i profilu, ukryte, blokada w obie strony na całej tablicy, brawa dla wpisów i ich lista, push, limit, zgłoszenia tylko z treningiem, usuwanie, moje blokady, dostęp); transakcja wycofana' as komunikat;
select komunikat from _wc2_wynik;
