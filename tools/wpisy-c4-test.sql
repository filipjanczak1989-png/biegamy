-- Wpisy C4: test migracji 20261253 (runner: tools/wpisy-c4-test.sh), wszystko w jednej transakcji, zawsze wycofanej.
-- Konta (dane żywej bazy, zmiany giną przy rollbacku): A, B, C, D (cztery pierwsze z user_id; każdy ma trening od 1 km i profil publiczny) oraz E (bez treningów).
-- Sprawdzane na rzeczywistych politykach i uprawnieniach (rola authenticated z tokenem), nie na kopii logiki. Żadnych wartości zależnych od północy w Warszawie:
-- wiersze „dzisiejsze” mają created_at = now() (transakcja ma stały zegar), starsze wstawiamy z przesunięciem o godziny.
do $T$
declare
  us uuid[]; ids uuid[]; r record; n integer; w text; w2 text; j jsonb; i integer; e_id uuid; e_u uuid;
  a uuid; b uuid; c uuid; d uuid; a_u uuid; b_u uuid; c_u uuid; d_u uuid;
  wa uuid; wb uuid; wc uuid; wd uuid; c1 uuid; c2 uuid; c3 uuid; c4 uuid; c5 uuid; c6 uuid; c7 uuid; cn uuid;
  ia text; ic text; id_ text; kl text; oczek integer; strona1 jsonb; strona2 jsonb; tabl jsonb; ev jsonb; dalej text;
begin
  if to_regprocedure('public.wpis_komentarz_dodaj(uuid,text)') is null then raise exception 'FAIL 0: brak funkcji wpis_komentarz_dodaj (bez wdrożenia: WC4_Z_MIGRACJA=1)'; end if;

  -- regresja: stare odczyty (tablica, dzień, wpisy osoby, powiadomienia) po migracji identyczne jak przed, poza dopisanym polem „komentarze”
  select count(*) into n from _c4_przed; perform pg_temp.zakladam(n >= 24, 'R0: za mało odczytów bazowych (' || n || ')');
  perform pg_temp.zakladam(not exists (select 1 from _c4_przed where wynik like 'ERR %'), 'R0c: odczyt bazowy zakończył się błędem: ' || coalesce((select left(wynik, 160) from _c4_przed where wynik like 'ERR %' limit 1), ''));
  perform pg_temp.zakladam((select count(*) from _c4_przed where sql like '%wpisy_osoby%' and wynik like '%Wpis testowy%') >= 8, 'R0d: wpisy_osoby bez wpisów (porównanie byłoby puste)');
  perform pg_temp.zakladam((select count(*) from _c4_przed where sql like '%spolecznosc_tablica%' and wynik like '%Wpis testowy%') >= 4, 'R0e: tablica bez wpisów (porównanie byłoby puste)');
  for r in select p.viewer, p.nazwa, p.sql, p.wynik from _c4_przed p loop
    w := pg_temp.wartosc(r.viewer, r.sql);
    w := regexp_replace(regexp_replace(w, ', "komentarze": [0-9]+', '', 'g'), '"komentarze": [0-9]+, ', '', 'g');
    perform pg_temp.zakladam(w is not distinct from regexp_replace(regexp_replace(r.wynik, ', "komentarze": [0-9]+', '', 'g'), '"komentarze": [0-9]+, ', '', 'g'), 'R1: odczyt po migracji inny niż przed (' || left(r.sql, 100) || ')');
  end loop;
  perform pg_temp.zakladam(pg_temp.wartosc((select viewer from _c4_przed limit 1), 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text') like '%"komentarze": 0%', 'R2: nowe pole komentarze w tablicy (0 na starcie)');
  perform pg_temp.zakladam(pg_temp.wartosc((select viewer from _c4_przed limit 1), format('select public.wpisy_osoby(%L)::text', (select a.id from public.athletes a where a.user_id = (select viewer from _c4_przed limit 1) order by a.created_at limit 1))) like '%"komentarze": 0%', 'R3: nowe pole komentarze w wpisy_osoby (0 na starcie)');

  -- konta
  select array_agg(x.user_id order by w3.tresc) into us from public.wpisy w3 join public.athletes x on x.id = w3.athlete_id where w3.tresc like 'Wpis testowy %';
  a_u := us[1]; b_u := us[2]; c_u := us[3]; d_u := us[4];
  select x.id into a from public.athletes x where x.user_id = a_u and exists (select 1 from public.wpisy w3 where w3.athlete_id = x.id) limit 1; select x.id into b from public.athletes x where x.user_id = b_u and exists (select 1 from public.wpisy w3 where w3.athlete_id = x.id) limit 1;
  select x.id into c from public.athletes x where x.user_id = c_u and exists (select 1 from public.wpisy w3 where w3.athlete_id = x.id) limit 1; select x.id into d from public.athletes x where x.user_id = d_u and exists (select 1 from public.wpisy w3 where w3.athlete_id = x.id) limit 1;
  select x.id, x.user_id into e_id, e_u from public.athletes x where x.user_id is not null and x.user_id <> all (us[1:4]) order by x.created_at limit 1;
  if e_id is null then raise exception 'FAIL 0: brak piątego konta'; end if;
  delete from public.training_logs where athlete_id = e_id;
  select w2_.id into wa from public.wpisy w2_ where w2_.athlete_id = a; select w2_.id into wb from public.wpisy w2_ where w2_.athlete_id = b;
  select w2_.id into wc from public.wpisy w2_ where w2_.athlete_id = c; select w2_.id into wd from public.wpisy w2_ where w2_.athlete_id = d;
  select public.spolecznosc_imie(full_name) into ia from public.athletes where id = a; select public.spolecznosc_imie(full_name) into ic from public.athletes where id = c;
  delete from public.wpisy_komentarze; delete from public.komentarze_zgloszenia; delete from public.notifications where type = 'wpis_komentarz';

  -- uprawnienia i bezpieczeństwo tabel
  perform pg_temp.zakladam((select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename in ('wpisy_komentarze', 'komentarze_zgloszenia')) = 0, 'T1: tabele komentarzy bez polityk');
  perform pg_temp.zakladam((select count(*) from pg_class c where c.oid in ('public.wpisy_komentarze'::regclass, 'public.komentarze_zgloszenia'::regclass) and c.relrowsecurity) = 2, 'T2: RLS włączone na obu tabelach');
  w := pg_temp.wartosc(a_u, 'select count(*) from public.wpisy_komentarze'); perform pg_temp.zakladam(w like 'ERR 42501%', 'T3: zalogowany nie czyta tabeli komentarzy (' || left(w, 60) || ')');
  w := pg_temp.wartosc(null, 'select count(*) from public.wpisy_komentarze'); perform pg_temp.zakladam(w like 'ERR 42501%', 'T4: anon nie czyta tabeli komentarzy (' || left(w, 60) || ')');
  w := pg_temp.wartosc(a_u, 'select count(*) from public.komentarze_zgloszenia'); perform pg_temp.zakladam(w like 'ERR 42501%', 'T5: zalogowany nie czyta zgłoszeń komentarzy (' || left(w, 60) || ')');
  w := pg_temp.polecenie(a_u, format('insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (%L, %L, ''x'')', wb, a)); perform pg_temp.zakladam(w like 'ERR 42501%', 'T6: zalogowany nie wstawia komentarza wprost (' || left(w, 60) || ')');
  foreach w in array array['public.wpis_komentarz_dodaj(uuid,text)', 'public.wpis_komentarze(uuid,integer,timestamptz)', coalesce(to_regprocedure('public.wpis_komentarz_usun(uuid,text)'), to_regprocedure('public.wpis_komentarz_usun(uuid)'))::text /* 20261257: p_powod */, 'public.wpis_komentarz_zglos(uuid,text)', 'public.wpis_szczegol(uuid)'] loop
    perform pg_temp.zakladam(not has_function_privilege('anon', w, 'EXECUTE') and has_function_privilege('authenticated', w, 'EXECUTE'), 'T7: uprawnienia ' || w);
  end loop;
  foreach w in array array['public.wpis_widoczny_autor(uuid,uuid)', 'public.wpis_komentarze_strona(uuid,uuid,uuid,integer,timestamptz)', 'public.wpisy_komentarze_kasuj_powiadomienia()'] loop
    perform pg_temp.zakladam(not has_function_privilege('anon', w, 'EXECUTE') and not has_function_privilege('authenticated', w, 'EXECUTE'), 'T8: pomocnik wewnętrzny niedostępny: ' || w);
  end loop;
  w := pg_temp.wartosc(null, format('select public.wpis_komentarz_dodaj(%L, ''x'')::text', wb)); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN1: anon nie komentuje (' || left(w, 60) || ')');
  w := pg_temp.wartosc(null, format('select public.wpis_komentarze(%L)::text', wb)); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN2: anon nie czyta komentarzy');
  w := pg_temp.wartosc(null, format('select public.wpis_szczegol(%L)::text', wb)); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN3: anon nie czyta wpisu');
  w := pg_temp.wartosc(null, format('select public.wpis_komentarz_usun(%L)::text', wb)); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN4: anon nie usuwa');
  w := pg_temp.wartosc(null, format('select public.wpis_komentarz_zglos(%L, ''spam'')::text', wb)); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN5: anon nie zgłasza');
  w := pg_temp.wartosc(a_u, format('select public.wpis_widoczny_autor(%L, %L)::text', wb, a)); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN6: zalogowany nie woła pomocnika widoczności');

  -- walidacja treści i uprawnień
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, '')); perform pg_temp.zakladam(w like '%KOMENTARZ_TRESC_PUSTA%', 'V1: pusty komentarz (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, E' \t\n ')); perform pg_temp.zakladam(w like '%KOMENTARZ_TRESC_PUSTA%', 'V2: same białe znaki');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, repeat('x', 281))); perform pg_temp.zakladam(w like '%KOMENTARZ_TRESC_ZA_DLUGA%', 'V3: 281 znaków odrzucone (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, repeat('ą', 280))); perform pg_temp.zakladam(w not like 'ERR%', 'V4: 280 znaków przyjęte (' || left(w, 80) || ')');
  delete from public.wpisy_komentarze;
  w := pg_temp.wartosc(e_u, format('select public.wpis_komentarz_dodaj(%L, ''Cześć'')::text', wb)); perform pg_temp.zakladam(w like '%KOMENTARZ_ZA_MALO_TRENINGOW%', 'V5: konto bez treningu nie komentuje (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''Cześć'')::text', gen_random_uuid())); perform pg_temp.zakladam(w like '%KOMENTARZ_WPIS_NIE_ISTNIEJE%', 'V6: nieistniejący wpis');

  -- komentowanie i powiadomienia
  c1 := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, 'Cześć   z  biegu!'))::uuid;
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarze(%L)::text', wb)); j := w::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 1 and (j -> 'komentarze' -> 0 ->> 'tresc') = 'Cześć   z  biegu!' and (j -> 'komentarze' -> 0 ->> 'ja')::boolean and (j -> 'komentarze' -> 0 ->> 'moje')::boolean and (j -> 'komentarze' -> 0 ->> 'moge_usunac')::boolean and j -> 'dalej' = 'null'::jsonb, 'K1: autor widzi swój komentarz z flagami (' || left(w, 200) || ')');
  perform pg_temp.zakladam((j -> 'komentarze' -> 0 -> 'autor' ->> 'imie') = ia and (j -> 'komentarze' -> 0 -> 'autor' ->> 'id') = a::text and (j -> 'komentarze' -> 0 ? 'ukryty') and not (j -> 'komentarze' -> 0 ->> 'ukryty')::boolean, 'K1b: imię i id autora, ukryty = false');
  j := pg_temp.wartosc(b_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb;
  perform pg_temp.zakladam(not (j -> 'komentarze' -> 0 ->> 'moje')::boolean and (j -> 'komentarze' -> 0 ->> 'moge_usunac')::boolean, 'K2: autor wpisu może usunąć cudzy komentarz');
  j := pg_temp.wartosc(d_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 1 and not (j -> 'komentarze' -> 0 ->> 'moge_usunac')::boolean and not (j -> 'komentarze' -> 0 ->> 'ja')::boolean, 'K3: obcy nie może usunąć komentarza');
  select count(*) into n from public.notifications where type = 'wpis_komentarz' and athlete_id = b and from_athlete_id = a and klucz = 'p:' || wb::text || ':k:' || c1::text and not read;
  perform pg_temp.zakladam(n = 1, 'N1: autor wpisu dostał powiadomienie z kluczem wpisu i komentarza (' || n || ')');
  select message into w from public.notifications where type = 'wpis_komentarz' and athlete_id = b;
  perform pg_temp.zakladam(w = ia || ': Cześć z biegu!', 'N2: tekst "Imię: początek" ze ściśniętymi spacjami (' || coalesce(w, 'brak') || ')');
  perform pg_temp.zakladam(not exists (select 1 from public.notifications where type = 'wpis_komentarz' and athlete_id = a), 'N3: piszący nie dostaje powiadomienia o własnym komentarzu');
  perform pg_temp.zakladam(not exists (select 1 from public.notifications n2 where n2.type = 'wpis_komentarz' and (n2.message ~ '[0-9a-f]{8}-[0-9a-f]{4}-' or n2.message like '%@%')), 'N3b: w tekście powiadomienia brak UUID i adresów');
  c2 := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, 'Druga osoba'))::uuid;
  select count(*), min(message), min(klucz) into n, w, kl from public.notifications where type = 'wpis_komentarz' and athlete_id = b;
  perform pg_temp.zakladam(n = 1 and w = '2 nowe komentarze' and kl = 'p:' || wb::text || ':k:' || c2::text, 'N4: w ciągu godziny jedno powiadomienie z licznikiem i kluczem ostatniego komentarza (' || n || ', ' || coalesce(w, '') || ')');
  select count(*), min(message) into n, w from public.notifications where type = 'wpis_komentarz' and athlete_id = a;
  perform pg_temp.zakladam(n = 1 and w = ic || ': Druga osoba', 'N5: wcześniejszy komentujący dostał powiadomienie (' || n || ', ' || coalesce(w, '') || ')');
  perform pg_temp.zakladam(not exists (select 1 from public.notifications where type = 'wpis_komentarz' and athlete_id in (c, d)), 'N6: ani piszący, ani osoba bez komentarza nie dostają powiadomienia');
  update public.notifications set created_at = now() - interval '2 hours' where type = 'wpis_komentarz' and athlete_id = b;
  c3 := pg_temp.wartosc(d_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, 'Trzecia osoba'))::uuid;
  select count(*) into n from public.notifications where type = 'wpis_komentarz' and athlete_id = b;
  perform pg_temp.zakladam(n = 2, 'N7: po godzinie nowe powiadomienie (' || n || ')');
  select count(*), min(message) into n, w from public.notifications where type = 'wpis_komentarz' and athlete_id = a;
  perform pg_temp.zakladam(n = 1 and w = '2 nowe komentarze', 'N8: licznik 2 nowych komentarzy dla wcześniejszego komentującego (' || n || ', ' || coalesce(w, '') || ')');
  select count(*) into n from public.notifications where type = 'wpis_komentarz' and athlete_id = c;
  perform pg_temp.zakladam(n = 1, 'N9: C (komentował wcześniej) dostał powiadomienie od D (' || n || ')');
  select count(*), md5(coalesce(string_agg(id::text || klucz || message || read::text, '|' order by id::text), '')) into n, w2 from public.notifications where type = 'wpis_komentarz' and athlete_id = b;
  c4 := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, 'Odpowiedź autora wpisu'))::uuid;
  perform pg_temp.zakladam((select count(*) from public.notifications where type = 'wpis_komentarz' and athlete_id = b) = n
    and (select md5(coalesce(string_agg(id::text || klucz || message || read::text, '|' order by id::text), '')) from public.notifications where type = 'wpis_komentarz' and athlete_id = b) = w2, 'N10: autor wpisu komentujący własny wpis nie dostaje ani nowego, ani zmienionego powiadomienia');
  perform pg_temp.zakladam((select count(*) from public.notifications where type = 'wpis_komentarz' and athlete_id = a and from_athlete_id = b) = 1, 'N10b: komentujący dostał odpowiedź autora');
  w := pg_temp.wartosc(a_u, 'select n.klucz || ''|'' || n.type from public.notifications n where n.type = ''wpis_komentarz'' limit 1');
  perform pg_temp.zakladam(w like 'p:%:k:%|wpis_komentarz', 'N11: zalogowany czyta powiadomienia typu komentarza (' || left(w, 80) || ')');
  w := pg_temp.polecenie(a_u, format('insert into public.notifications (athlete_id, from_athlete_id, type, message, klucz) values (%L, %L, ''wpis_komentarz'', ''x'', ''p:x:k:y'')', b, a));
  perform pg_temp.zakladam(w like 'ERR%', 'N12: przeglądarka nie może sama wstawić powiadomienia typu komentarza (' || left(w, 80) || ')');

  update public.notifications set read = true where type = 'wpis_komentarz' and athlete_id = b;
  c5 := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wb, 'Kolejny w tej godzinie'))::uuid;
  perform pg_temp.zakladam((select bool_and(not read) from public.notifications where type = 'wpis_komentarz' and athlete_id = b and created_at > now() - interval '1 hour') and (select bool_and(read) from public.notifications where type = 'wpis_komentarz' and athlete_id = b and created_at <= now() - interval '1 hour'), 'N13: komentarz w oknie godziny znów oznacza powiadomienie jako nieprzeczytane, starsze zostaje przeczytane');
  c5 := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, %L)::text', wd, repeat('x', 100)))::uuid;
  select message into w from public.notifications where type = 'wpis_komentarz' and athlete_id = d and klucz = 'p:' || wd::text || ':k:' || c5::text;
  perform pg_temp.zakladam(w = ia || ': ' || repeat('x', 60), 'N14: początek komentarza w powiadomieniu ucięty do 60 znaków (' || coalesce(length(w)::text, 'brak') || ')');
  delete from public.wpisy_komentarze where wpis_id = wd; delete from public.notifications where type = 'wpis_komentarz' and athlete_id = d;

  -- limit dobowy 30 (wiersze „dzisiejsze” z now(); bez zależności od północy)
  delete from public.wpisy_komentarze where athlete_id = a;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) select wb, a, 'masowy ' || g from generate_series(1, 29) g;
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''trzydziesty'')::text', wb)); perform pg_temp.zakladam(w not like 'ERR%', 'L1: 30. komentarz przyjęty (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''trzydziesty pierwszy'')::text', wb)); perform pg_temp.zakladam(w like '%KOMENTARZ_LIMIT_DOBOWY%', 'L2: 31. komentarz odrzucony (' || left(w, 80) || ')');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_dodaj(%L, ''inne konto'')::text', wb)); perform pg_temp.zakladam(w not like 'ERR%', 'L3: limit liczony na konto');
  delete from public.wpisy_komentarze where athlete_id = a and tresc like 'masowy %';
  delete from public.wpisy_komentarze where wpis_id = wb; delete from public.notifications where type = 'wpis_komentarz';

  -- ukryty wpis i wpis konta z profilem prywatnym
  update public.wpisy set ukryty_at = now() where id = wb;
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''Cześć'')::text', wb)); perform pg_temp.zakladam(w like '%KOMENTARZ_WPIS_NIE_ISTNIEJE%', 'H1: pod ukrytym wpisem nie komentuje się');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_dodaj(%L, ''Cześć'')::text', wb)); perform pg_temp.zakladam(w like '%KOMENTARZ_WPIS_NIE_ISTNIEJE%', 'H1b: autor też nie komentuje własnego ukrytego wpisu');
  w := pg_temp.wartosc(a_u, format('select coalesce(public.wpis_komentarze(%L)::text, ''NULL'')', wb)); perform pg_temp.zakladam(w = 'NULL', 'H2: lista komentarzy ukrytego wpisu dla obcego pusta (null)');
  w := pg_temp.wartosc(a_u, format('select coalesce(public.wpis_szczegol(%L)::text, ''NULL'')', wb)); perform pg_temp.zakladam(w = 'NULL', 'H3: wpis_szczegol ukrytego wpisu dla obcego = null');
  w := pg_temp.wartosc(b_u, format('select (public.wpis_szczegol(%L) ->> ''ukryty'')', wb)); perform pg_temp.zakladam(w = 'true', 'H4: autor widzi własny ukryty wpis z flagą (' || w || ')');
  update public.wpisy set ukryty_at = null where id = wb;
  update public.athletes set is_public = false where id = b;
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''Cześć'')::text', wb)); perform pg_temp.zakladam(w like '%KOMENTARZ_WPIS_NIE_ISTNIEJE%', 'H5: pod wpisem konta z profilem prywatnym nie komentuje się');
  w := pg_temp.wartosc(a_u, format('select coalesce(public.wpis_szczegol(%L)::text, ''NULL'')', wb)); perform pg_temp.zakladam(w = 'NULL', 'H6: wpis_szczegol konta prywatnego dla obcego = null');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_dodaj(%L, ''Sam do siebie'')::text', wb)); perform pg_temp.zakladam(w not like 'ERR%', 'H7: własny wpis zawsze można komentować (' || left(w, 80) || ')');
  update public.athletes set is_public = true where id = b;
  delete from public.wpisy_komentarze where wpis_id = wb; delete from public.notifications where type = 'wpis_komentarz';

  -- blokada w obie strony (bez wyjątku trenera: jak tablica)
  c1 := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''Od A'')::text', wb))::uuid;
  c2 := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_dodaj(%L, ''Od C'')::text', wb))::uuid;
  c3 := pg_temp.wartosc(d_u, format('select public.wpis_komentarz_dodaj(%L, ''Od D'')::text', wb))::uuid;
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_zablokuj(%L)::text', c)); perform pg_temp.zakladam(w = 'true', 'B0: blokada A -> C (' || left(w, 60) || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''x'')::text', wc)); perform pg_temp.zakladam(w like '%KOMENTARZ_WPIS_NIE_ISTNIEJE%', 'B1: zablokowanego wpisu nie komentuję');
  w := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_dodaj(%L, ''x'')::text', wa)); perform pg_temp.zakladam(w like '%KOMENTARZ_WPIS_NIE_ISTNIEJE%', 'B2: blokujący jest dla zablokowanego niewidoczny (druga strona)');
  w := pg_temp.wartosc(a_u, format('select coalesce(public.wpis_szczegol(%L)::text, ''NULL'')', wc)); perform pg_temp.zakladam(w = 'NULL', 'B3: wpis_szczegol wpisu zablokowanego = null');
  w := pg_temp.wartosc(c_u, format('select coalesce(public.wpis_szczegol(%L)::text, ''NULL'')', wa)); perform pg_temp.zakladam(w = 'NULL', 'B3b: wpis_szczegol wpisu blokującego = null (druga strona)');
  j := pg_temp.wartosc(a_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 2 and not exists (select 1 from jsonb_array_elements(j -> 'komentarze') e where e ->> 'id' = c2::text), 'B4: A nie widzi komentarza C (' || jsonb_array_length(j -> 'komentarze') || ')');
  j := pg_temp.wartosc(c_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 2 and not exists (select 1 from jsonb_array_elements(j -> 'komentarze') e where e ->> 'id' = c1::text), 'B5: C nie widzi komentarza A (druga strona)');
  j := pg_temp.wartosc(d_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 3, 'B6: osoba spoza blokady widzi wszystkie 3');
  perform pg_temp.zakladam((pg_temp.wartosc(a_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb -> 'zdarzenia') @> jsonb_build_array(jsonb_build_object('klucz', 'p:' || wb::text, 'komentarze', 2)), 'B7: licznik komentarzy w tablicy nie liczy zablokowanego');
  perform pg_temp.zakladam((pg_temp.wartosc(d_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb -> 'zdarzenia') @> jsonb_build_array(jsonb_build_object('klucz', 'p:' || wb::text, 'komentarze', 3)), 'B7b: ten sam wpis dla osoby spoza blokady: 3');
  perform pg_temp.zakladam(position('"komentarze": 2' in pg_temp.wartosc(a_u, format('select public.wpisy_osoby(%L)::text', b))) > 0, 'B7c: wpisy_osoby: licznik bez zablokowanego');
  perform pg_temp.zakladam((pg_temp.wartosc(a_u, format('select public.wpis_szczegol(%L)::text', wb))::jsonb ->> 'komentarze') = '2' and (pg_temp.wartosc(d_u, format('select public.wpis_szczegol(%L)::text', wb))::jsonb ->> 'komentarze') = '3', 'B7d: wpis_szczegol: licznik widziany przez pytającego');
  select count(*) into n from public.notifications where type = 'wpis_komentarz' and athlete_id = a;
  delete from public.notifications where type = 'wpis_komentarz' and athlete_id in (a, c);
  c5 := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_dodaj(%L, ''Z blokady'')::text', wb))::uuid;
  perform pg_temp.zakladam(not exists (select 1 from public.notifications where type = 'wpis_komentarz' and athlete_id = a), 'B8: blokujący nie dostaje powiadomienia o komentarzu zablokowanego');
  perform pg_temp.zakladam(exists (select 1 from public.notifications where type = 'wpis_komentarz' and athlete_id = b and from_athlete_id = c), 'B8b: autor wpisu dostaje powiadomienie');
  c6 := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_dodaj(%L, ''Autor odpowiada'')::text', wb))::uuid;
  perform pg_temp.zakladam(not exists (select 1 from public.notifications where type = 'wpis_komentarz' and athlete_id = a and from_athlete_id = c) and exists (select 1 from public.notifications where type = 'wpis_komentarz' and athlete_id = a and from_athlete_id = b), 'B9: powiadomienia idą do niezablokowanych');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_zglos(%L, ''spam'')::text', c5)); perform pg_temp.zakladam(w like '%ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE%', 'B10: komentarza zablokowanego nie zgłaszam (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_usun(%L)::text', c5)); perform pg_temp.zakladam(w like '%KOMENTARZ_USUN_BRAK%', 'B11: obcy komentarz zablokowanego nie do usunięcia przez A');
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_odblokuj(%L)::text', c)); perform pg_temp.zakladam(w = 'true', 'B12: odblokowanie');
  j := pg_temp.wartosc(a_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 5, 'B13: po odblokowaniu komentarze C znów widoczne (' || jsonb_array_length(j -> 'komentarze') || ')');
  delete from public.wpisy_komentarze where wpis_id = wb; delete from public.notifications where type = 'wpis_komentarz';

  -- usuwanie: autor komentarza, autor wpisu, obcy
  c1 := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''Do usunięcia przez autora'')::text', wb))::uuid;
  c2 := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_dodaj(%L, ''Do usunięcia przez autora wpisu'')::text', wb))::uuid;
  c3 := pg_temp.wartosc(d_u, format('select public.wpis_komentarz_dodaj(%L, ''Cudzy'')::text', wb))::uuid;
  w := pg_temp.wartosc(d_u, format('select public.wpis_komentarz_usun(%L)::text', c1)); perform pg_temp.zakladam(w like '%KOMENTARZ_USUN_BRAK%', 'U1: obcy nie usuwa (' || left(w, 80) || ')');
  w := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_usun(%L)::text', c1)); perform pg_temp.zakladam(w like '%KOMENTARZ_USUN_BRAK%', 'U1b: inny komentujący nie usuwa cudzego komentarza');
  w := pg_temp.wartosc(e_u, format('select public.wpis_komentarz_usun(%L)::text', c1)); perform pg_temp.zakladam(w like '%KOMENTARZ_USUN_BRAK%', 'U1c: konto bez treningu też nie usuwa cudzego');
  perform pg_temp.zakladam((select count(*) from public.wpisy_komentarze where wpis_id = wb) = 3, 'U2: nieudane usunięcia nic nie zmieniły');
  w := pg_temp.wartosc(a_u, format('select (public.wpis_komentarz_usun(%L) ->> ''ok'')', c1)); perform pg_temp.zakladam(w = 'true', 'U3: autor usuwa swój komentarz (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select (public.wpis_komentarz_usun(%L) ->> ''ok'')', c2)); perform pg_temp.zakladam(w = 'true', 'U4: autor wpisu usuwa cudzy komentarz (' || w || ')');
  perform pg_temp.zakladam((select count(*) from public.wpisy_komentarze where wpis_id = wb) = 1, 'U5: zostaje jeden komentarz');
  perform pg_temp.zakladam(not exists (select 1 from public.notifications where type = 'wpis_komentarz' and klucz in ('p:' || wb::text || ':k:' || c1::text, 'p:' || wb::text || ':k:' || c2::text)), 'U6: usunięcie komentarza kasuje jego powiadomienia');
  perform pg_temp.zakladam(exists (select 1 from public.notifications where type = 'wpis_komentarz' and athlete_id = b and from_athlete_id = d), 'U6b: powiadomienia innych komentarzy zostają');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_usun(%L)::text', c1)); perform pg_temp.zakladam(w like '%KOMENTARZ_USUN_BRAK%', 'U7: ponowne usunięcie: brak komentarza');

  -- zgłoszenia i automatyczne ukrycie po trzech różnych kontach
  delete from public.wpisy_komentarze where wpis_id = wb; delete from public.notifications where type = 'wpis_komentarz';
  c7 := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''Do zgłoszenia'')::text', wb))::uuid;
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_zglos(%L, ''spam'')::text', c7)); perform pg_temp.zakladam(w like '%ZGLOSZENIE_KOMENTARZA_WLASNY%', 'Z1: własnego komentarza nie zgłaszam (' || left(w, 80) || ')');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_zglos(%L, ''bzdura'')::text', c7)); perform pg_temp.zakladam(w like '%ZGLOSZENIE_KOMENTARZA_POWOD%', 'Z2: powód spoza listy');
  w := pg_temp.wartosc(e_u, format('select public.wpis_komentarz_zglos(%L, ''spam'')::text', c7)); perform pg_temp.zakladam(w like '%ZGLOSZENIE_KOMENTARZA_ZA_MALO_TRENINGOW%', 'Z3: konto bez treningu nie zgłasza (' || left(w, 80) || ')');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_zglos(%L, ''spam'')::text', gen_random_uuid())); perform pg_temp.zakladam(w like '%ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE%', 'Z4: nieistniejący komentarz');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_zglos(%L, ''spam'')::text', c7)); perform pg_temp.zakladam(w = '{"ok": true, "ukryty": false}', 'Z5: pierwsze zgłoszenie (' || w || ')');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_zglos(%L, ''obraza'')::text', c7)); perform pg_temp.zakladam(w like '%ZGLOSZENIE_KOMENTARZA_JUZ_ISTNIEJE%', 'Z6: to samo konto drugi raz');
  w := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_zglos(%L, ''obraza'')::text', c7)); perform pg_temp.zakladam(w = '{"ok": true, "ukryty": false}', 'Z7: drugie zgłoszenie: jeszcze widoczny (' || w || ')');
  j := pg_temp.wartosc(d_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb; perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 1, 'Z8: przy dwóch zgłoszeniach nadal widoczny');
  w := pg_temp.wartosc(d_u, format('select public.wpis_komentarz_zglos(%L, ''inne'')::text', c7)); perform pg_temp.zakladam(w = '{"ok": true, "ukryty": true}', 'Z9: trzecie różne konto ukrywa (' || w || ')');
  j := pg_temp.wartosc(b_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb; perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 0, 'Z10: ukryty komentarz zniknął dla innych');
  j := pg_temp.wartosc(a_u, format('select public.wpis_komentarze(%L)::text', wb))::jsonb; perform pg_temp.zakladam(jsonb_array_length(j -> 'komentarze') = 1 and (j -> 'komentarze' -> 0 ->> 'ukryty')::boolean, 'Z11: autor widzi własny ukryty komentarz z flagą');
  perform pg_temp.zakladam((pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb -> 'zdarzenia') @> jsonb_build_array(jsonb_build_object('klucz', 'p:' || wb::text, 'komentarze', 0)), 'Z12: licznik w tablicy nie liczy ukrytego (dla innych)');
  perform pg_temp.zakladam((pg_temp.wartosc(a_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb -> 'zdarzenia') @> jsonb_build_array(jsonb_build_object('klucz', 'p:' || wb::text, 'komentarze', 1)), 'Z12b: autor widzi własny ukryty w liczniku');
  perform pg_temp.zakladam(position('"komentarze": 0' in pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L)::text', b))) > 0, 'Z13: wpisy_osoby: licznik bez ukrytego');
  perform pg_temp.zakladam((select count(*) from public.komentarze_zgloszenia where komentarz_id = c7) = 3, 'Z14: trzy zgłoszenia zapisane');
  perform pg_temp.zakladam(position('"komentarze": 1' in pg_temp.wartosc(a_u, format('select public.wpisy_osoby(%L)::text', b))) > 0, 'Z13b: wpisy_osoby: autor widzi własny ukryty komentarz w liczniku');
  begin insert into public.komentarze_zgloszenia (zglaszajacy_id, komentarz_id, powod) values (a, c7, 'x'); raise exception 'FAIL T9: powód spoza listy przyjęty w tabeli'; exception when check_violation then null; end;
  begin insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wb, a, repeat('y', 281)); raise exception 'FAIL T10: 281 znaków przyjęte w tabeli'; exception when check_violation then null; end;
  begin insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wb, a, ' z'); raise exception 'FAIL T10b: tekst ze spacją na początku przyjęty w tabeli'; exception when check_violation then null; end;
  perform pg_temp.zakladam(exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'wpisy_komentarze_wpis_created_idx' and indexdef like '%(wpis_id, created_at)%'), 'T11: indeks (wpis, czas) istnieje');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_zglos(%L, ''spam'')::text', c7)); perform pg_temp.zakladam(w like '%ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE%', 'Z15: ukrytego cudzego komentarza nie da się zgłosić ponownie');
  select count(*) into n from public.notifications where type = 'wpis_komentarz' and athlete_id = a;
  c5 := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_dodaj(%L, ''Po ukryciu cudzego'')::text', wb))::uuid;
  perform pg_temp.zakladam((select count(*) from public.notifications where type = 'wpis_komentarz' and athlete_id = a) = n, 'Z16: autor ukrytego komentarza nie dostaje powiadomień o kolejnych');
  perform pg_temp.zakladam(exists (select 1 from public.notifications where type = 'wpis_komentarz' and athlete_id = b and klucz = 'p:' || wb::text || ':k:' || c5::text), 'Z16b: autor wpisu nadal dostaje');
  update public.wpisy set ukryty_at = now() where id = wb;
  w := pg_temp.wartosc(d_u, format('select public.wpis_komentarz_zglos(%L, ''spam'')::text', c5)); perform pg_temp.zakladam(w like '%ZGLOSZENIE_KOMENTARZA_NIE_ISTNIEJE%', 'Z17: komentarza pod ukrytym wpisem nie zgłaszam (' || left(w, 80) || ')');
  update public.wpisy set ukryty_at = null where id = wb;
  delete from public.wpisy_komentarze where wpis_id = wb; delete from public.notifications where type = 'wpis_komentarz';

  -- strony komentarzy (stałe created_at), limit odbiorców powiadomienia i wpis_szczegol
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc, created_at)
    select wd, o.id, 'Komentarz ' || o.rn, now() - ((o.rn + 1) || ' minutes')::interval
      from (select x.id, row_number() over (order by x.created_at, x.id) as rn from public.athletes x where x.id not in (a, d) and x.user_id is not null limit 25) o;
  select count(*) into oczek from public.wpisy_komentarze where wpis_id = wd;
  c1 := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_dodaj(%L, ''Najnowszy'')::text', wd))::uuid;
  select count(*) into n from public.notifications where type = 'wpis_komentarz' and klucz = 'p:' || wd::text || ':k:' || c1::text;
  perform pg_temp.zakladam(n = least(20, (select count(*) from (select distinct athlete_id from public.wpisy_komentarze where wpis_id = wd and id <> c1 union select d) q where q.athlete_id <> a)), 'P0: najwyżej 20 odbiorców powiadomienia (' || n || ')');
  perform pg_temp.zakladam(n <= 20, 'P0b: nigdy więcej niż 20 odbiorców');
  perform pg_temp.zakladam(exists (select 1 from public.notifications where type = 'wpis_komentarz' and klucz = 'p:' || wd::text || ':k:' || c1::text and athlete_id = d), 'P0c: autor wpisu zawsze w odbiorcach (pierwszy w kolejności)');
  oczek := oczek + 1;
  w := pg_temp.wartosc(d_u, format('select public.wpis_komentarze(%L, 20)::text', wd)); strona1 := w::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(strona1 -> 'komentarze') = least(20, oczek), 'P1: pierwsza strona ma ' || least(20, oczek) || ' (' || jsonb_array_length(strona1 -> 'komentarze') || ')');
  perform pg_temp.zakladam((strona1 -> 'komentarze' -> (jsonb_array_length(strona1 -> 'komentarze') - 1) ->> 'id') = c1::text, 'P2: najnowszy komentarz na końcu pierwszej strony (rosnąco)');
  perform pg_temp.zakladam((select bool_and((e1 ->> 'kiedy')::timestamptz <= (e2 ->> 'kiedy')::timestamptz) from (select e, lead(e) over () as e2 from jsonb_array_elements(strona1 -> 'komentarze') e) s(e1, e2) where e2 is not null), 'P3: strona rosnąco po czasie');
  perform pg_temp.zakladam((strona1 -> 'dalej' is not null and strona1 ->> 'dalej' is not null) = (oczek > 20), 'P4: dalej tylko gdy są starsze (' || coalesce(strona1 ->> 'dalej', 'null') || ')');
  if oczek > 20 then
    dalej := strona1 ->> 'dalej';
    perform pg_temp.zakladam(dalej::timestamptz = (strona1 -> 'komentarze' -> 0 ->> 'kiedy')::timestamptz, 'P5: dalej = czas najstarszego z strony');
    w := pg_temp.wartosc(d_u, format('select public.wpis_komentarze(%L, 50, %L)::text', wd, dalej)); strona2 := w::jsonb;
    perform pg_temp.zakladam(jsonb_array_length(strona2 -> 'komentarze') = oczek - 20 and strona2 ->> 'dalej' is null, 'P6: druga strona ma resztę (' || jsonb_array_length(strona2 -> 'komentarze') || ')');
    perform pg_temp.zakladam((select count(distinct e ->> 'id') from jsonb_array_elements((strona1 -> 'komentarze') || (strona2 -> 'komentarze')) e) = oczek, 'P7: strony się nie powtarzają i obejmują wszystko');
  end if;
  w := pg_temp.wartosc(d_u, format('select public.wpis_komentarze(%L, %s)::text', wd, least(oczek, 50)));
  perform pg_temp.zakladam(jsonb_array_length(w::jsonb -> 'komentarze') = least(oczek, 50) and (w::jsonb ->> 'dalej' is null) = (oczek <= 50), 'P7b: strona dokładnie wielkości zbioru nie ma „dalej” (' || coalesce(w::jsonb ->> 'dalej', 'null') || ')');
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc, created_at) select wd, a, 'Dodatkowy ' || g, now() - ((200 + g) || ' minutes')::interval from generate_series(1, 30) g;
  oczek := oczek + 30;
  w := pg_temp.wartosc(d_u, format('select public.wpis_komentarze(%L, 0)::text', wd)); perform pg_temp.zakladam(jsonb_array_length(w::jsonb -> 'komentarze') = 1, 'P8: limit 0 sprowadzony do 1');
  w := pg_temp.wartosc(d_u, format('select public.wpis_komentarze(%L, 1000)::text', wd)); perform pg_temp.zakladam(jsonb_array_length(w::jsonb -> 'komentarze') = least(50, oczek), 'P9: limit obcięty do 50');

  tabl := pg_temp.wartosc(b_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  ev := pg_temp.ma(tabl, 'p:' || wd::text);
  j := pg_temp.wartosc(b_u, format('select public.wpis_szczegol(%L)::text', wd))::jsonb;
  perform pg_temp.zakladam(ev is not null and j is not null, 'S0: wpis jest na tablicy i w szczególe');
  perform pg_temp.zakladam((select bool_and(ev -> k2 is not distinct from j -> k2) from unnest(array['rodzaj', 'klucz', 'id', 'imie', 'miasto', 'awatar', 'kiedy', 'brawa', 'moje', 'ja', 'tresc', 'zdjecie_sciezka', 'komentarze']) k2), 'S1: wpis_szczegol zawiera te same pola co zdarzenie z tablicy');
  perform pg_temp.zakladam(jsonb_array_length(j -> 'ostatnie_komentarze') = 3 and (j -> 'ostatnie_komentarze' -> 2 ->> 'id') = c1::text, 'S2: trzy ostatnie komentarze, najnowszy na końcu');
  perform pg_temp.zakladam((j ->> 'komentarze')::int = oczek, 'S3: liczba komentarzy (' || (j ->> 'komentarze') || ' vs ' || oczek || ')');
  w := pg_temp.wartosc(b_u, format('select coalesce(public.wpis_szczegol(%L)::text, ''NULL'')', gen_random_uuid())); perform pg_temp.zakladam(w = 'NULL', 'S4: nieistniejący wpis = null');
  perform pg_temp.zakladam(position('"komentarze": ' || oczek::text in pg_temp.wartosc(b_u, format('select public.wpisy_osoby(%L)::text', d))) > 0, 'S5: wpisy_osoby zgodne z liczbą komentarzy');

  -- usunięcie wpisu: komentarze, zgłoszenia i powiadomienia znikają
  insert into public.komentarze_zgloszenia (zglaszajacy_id, komentarz_id, powod) select b, c1, 'spam';
  perform pg_temp.zakladam(exists (select 1 from public.notifications where type = 'wpis_komentarz' and klucz like 'p:' || wd::text || ':k:%'), 'D0: powiadomienia komentarzy wpisu istnieją przed usunięciem');
  w := pg_temp.wartosc(d_u, format('select (public.wpis_usun(%L) ->> ''ok'')', wd)); perform pg_temp.zakladam(w = 'true', 'D1: wpis usunięty (' || w || ')');
  perform pg_temp.zakladam(not exists (select 1 from public.wpisy_komentarze where wpis_id = wd) and not exists (select 1 from public.komentarze_zgloszenia where komentarz_id = c1), 'D2: komentarze i zgłoszenia zniknęły kaskadą');
  perform pg_temp.zakladam(not exists (select 1 from public.notifications where type = 'wpis_komentarz' and klucz like 'p:' || wd::text || ':k:%'), 'D3: powiadomienia komentarzy usuniętego wpisu zniknęły');
  w := pg_temp.wartosc(a_u, format('select coalesce(public.wpis_szczegol(%L)::text, ''NULL'')', wd)); perform pg_temp.zakladam(w = 'NULL', 'D4: usunięty wpis = null');

  -- usunięcie konta komentującego kasuje jego komentarze
  c1 := pg_temp.wartosc(c_u, format('select public.wpis_komentarz_dodaj(%L, ''Znikne z kontem'')::text', wb))::uuid;
  delete from public.athletes where id = c;
  perform pg_temp.zakladam(not exists (select 1 from public.wpisy_komentarze where id = c1) and not exists (select 1 from public.notifications where type = 'wpis_komentarz' and klucz = 'p:' || wb::text || ':k:' || c1::text), 'D6: usunięcie konta kasuje komentarze i ich powiadomienia');

  perform pg_temp.zakladam(position('20261253' in pg_get_functiondef('public.spolecznosc_tablica(timestamptz,text,integer,text)'::regprocedure)) > 0 and position('20261253' in pg_get_functiondef('public.wpisy_osoby(uuid,integer,timestamptz)'::regprocedure)) > 0, 'M1: obie przepisane funkcje noszą znacznik 20261253');
end $T$;

create temp table _wc4_wynik on commit drop as select 'TESTY WPISOW C4 ZIELONE: ' || current_setting('test.n') || ' asercji (regresja starych odczytów, komentowanie i limity, ukryte i prywatne wpisy, blokada w obie strony, usuwanie, zgłoszenia, strony, powiadomienia, wpis_szczegol, kaskady, anon)' as komunikat;
select komunikat from _wc4_wynik;
