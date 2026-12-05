-- Wpisy C3: test migracji 20261252 (runner: tools/wpisy-c3-test.sh), wszystko w jednej transakcji, zawsze wycofanej.
-- Konta (dane żywej bazy, zmiany ginął przy rollbacku): A (ma trenera), B, X, Y. Para zwykła: A blokuje B. Para trener-zawodnik: X jest trenerem Y, Y blokuje X.
-- Sprawdzane na rzeczywistych politykach RLS (rola authenticated z tokenem), nie na kopii logiki.
do $T$
declare
  us uuid[]; ids uuid[]; r record; n integer; w text; j jsonb; i integer; ok boolean;
  a uuid; b uuid; x uuid; y uuid; a_u uuid; b_u uuid; x_u uuid; y_u uuid; c_u uuid;
  la uuid; lb uuid; lx uuid; ly uuid; kk text; dt text; dd integer; ds text; ik text;
  u1 uuid; u2 uuid; i1 uuid; i2 uuid; l2 uuid; e text; typ text; m1 text; m2 text; imie_b text;
begin
  if to_regprocedure('public.kontakt_zablokowani_moje()') is null then raise exception 'FAIL 0: brak funkcji kontakt_zablokowani_moje (bez wdrożenia: WC3_Z_MIGRACJA=1)'; end if;

  -- regresja: stare odczyty po migracji identyczne jak przed, przy zerowej liczbie blokad
  select count(*) into n from _c3_przed; perform pg_temp.zakladam(n >= 40, 'R0: za mało odczytów bazowych (' || n || ')');
  perform pg_temp.zakladam(not exists (select 1 from _c3_przed where wynik like 'ERR %'), 'R0c: odczyt bazowy zakończył się błędem: ' || coalesce((select left(wynik, 160) from _c3_przed where wynik like 'ERR %' limit 1), ''));
  perform pg_temp.zakladam((select count(*) from _c3_przed where nazwa = 'lista' and sql like '%public_athletes%' and wynik not like '0:%') >= 3, 'R0d: widok osób pusty (porównanie byłoby puste)');
  for r in select p.viewer, p.nazwa, p.sql, p.wynik from _c3_przed p loop
    w := pg_temp.wartosc(r.viewer, r.sql);
    perform pg_temp.zakladam(w is not distinct from r.wynik, 'R1: odczyt po migracji inny niż przed (' || r.nazwa || ': ' || left(r.sql, 100) || ')');
  end loop;

  -- konta
  /* para trener-zawodnik: X to konto trenera z własnym profilem zawodnika, Y to jego zawodnik (coach_id wskazuje user_id X; trenera nie da się ustawić wprost, więc bierzemy istniejącą parę) */
  select tr.id, tr.user_id, za.id, za.user_id into x, x_u, y, y_u
    from public.athletes za join public.athletes tr on tr.user_id = za.coach_id
   where tr.id <> za.id and za.user_id is not null and tr.user_id is not null order by za.created_at limit 1;
  if x is null then raise exception 'FAIL 0: brak pary trener (z własnym profilem) - zawodnik'; end if;
  select d.id, d.user_id, d.coach_id into a, a_u, c_u from public.athletes d where d.user_id is not null and d.coach_id is not null and d.coach_id <> d.user_id and d.user_id not in (x_u, y_u) and d.coach_id not in (x_u, y_u) order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak zawodnika z trenerem spoza pary'; end if;
  select d.id, d.user_id into b, b_u from public.athletes d where d.user_id is not null and d.user_id not in (a_u, c_u, x_u, y_u) and coalesce(d.coach_id, a_u) not in (x_u, y_u) order by d.created_at limit 1;
  if b is null then raise exception 'FAIL 0: brak czwartego konta'; end if;
  update public.athletes set is_public = true, created_at = now() - interval '10 days' where id in (a, b, x, y);
  select type, duration_days, status into dt, dd, ds from public.duels limit 1;
  dt := coalesce(dt, 'km'); dd := coalesce(dd, 7); ds := coalesce(ds, 'pending');
  delete from public.notifications where athlete_id in (a, b, x, y) or from_athlete_id in (a, b, x, y);
  delete from public.spolecznosc_brawa where kto in (a, b, x, y) or komu in (a, b, x, y);
  delete from public.follows where follower_id in (a, b, x, y) or following_id in (a, b, x, y);
  delete from public.friendships where requester_id in (a, b, x, y) or addressee_id in (a, b, x, y);
  delete from public.peer_messages where from_id in (a, b, x, y) or to_id in (a, b, x, y);
  delete from public.log_comments where athlete_id in (a, b, x, y);
  delete from public.duels where challenger_id in (a, b, x, y) or opponent_id in (a, b, x, y);
  delete from public.achievements where athlete_id in (a, b, x, y);
  delete from public.training_logs where athlete_id in (a, b, x, y);
  perform pg_temp.tr(a, 5, 'Spokojny', now() - interval '1 second', 'manual');
  perform pg_temp.tr(b, 5, 'Spokojny', now() - interval '2 seconds', 'manual');
  perform pg_temp.tr(x, 5, 'Spokojny', now() - interval '3 seconds', 'manual');
  perform pg_temp.tr(y, 5, 'Spokojny', now() - interval '4 seconds', 'manual');
  select l.id into la from public.training_logs l where l.athlete_id = a; select l.id into lb from public.training_logs l where l.athlete_id = b;
  select l.id into lx from public.training_logs l where l.athlete_id = x; select l.id into ly from public.training_logs l where l.athlete_id = y;
  insert into public.achievements (athlete_id, badge_id, earned_at) values (a, 'pierwszy_krok', now() - interval '1 hour'), (b, 'pierwszy_krok', now() - interval '1 hour'),
    (x, 'pierwszy_krok', now() - interval '1 hour'), (y, 'pierwszy_krok', now() - interval '1 hour');
  select public.spolecznosc_imie(full_name) into imie_b from public.athletes where id = b;

  -- pomocnicy: zbiór kontaktów zablokowanych (przed blokadą puste)
  w := pg_temp.wartosc(a_u, 'select public.kontakt_zablokowani_moje()::text'); perform pg_temp.zakladam(w = '{}', 'H0: przed blokadą zbiór pusty (' || w || ')');
  w := pg_temp.wartosc(null, 'select public.kontakt_zablokowani_moje()::text'); perform pg_temp.zakladam(w like 'ERR 42501%', 'H0b: anon nie woła pomocnika (' || left(w, 60) || ')');

  -- DANE PRZED BLOKADĄ: obserwowanie, znajomość, rozmowa, pojedynek (pary A-B i X-Y)
  insert into public.follows (follower_id, following_id) values (a, b), (b, a), (x, y), (y, x);
  insert into public.friendships (requester_id, addressee_id, status) values (a, b, 'accepted'), (x, y, 'pending');
  insert into public.peer_messages (from_id, to_id, body) values (a, b, 'czesc'), (x, y, 'czesc');
  insert into public.duels (challenger_id, opponent_id, type, duration_days, status) values (a, b, dt, dd, ds);
  insert into public.follows (follower_id, following_id) values (y, a);
  insert into public.friendships (requester_id, addressee_id, status) values (y, a, 'accepted');
  insert into public.peer_messages (from_id, to_id, body) values (y, a, 'kontrola');
  insert into public.duels (challenger_id, opponent_id, type, duration_days, status) values (y, a, dt, dd, ds);
  insert into public.log_comments (log_id, athlete_id, body) values (la, y, 'kontrola');

  -- blokady: A blokuje B (zwykła), Y blokuje X (trener-zawodnik)
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_zablokuj(%L)::text', b)); perform pg_temp.zakladam(w = 'true', 'B1: A blokuje B (' || w || ')');
  w := pg_temp.wartosc(y_u, format('select public.uzytkownik_zablokuj(%L)::text', x)); perform pg_temp.zakladam(w = 'true', 'B2: Y blokuje X (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_zablokuj(%L)::text', b)); perform pg_temp.zakladam(w = 'false', 'B3: ponowna blokada nic nie robi (' || w || ')');
  perform pg_temp.zakladam((select count(*) from public.follows where (follower_id = a and following_id = b) or (follower_id = b and following_id = a)) = 0, 'K1: blokada kasuje obserwowanie w obie strony');
  perform pg_temp.zakladam((select count(*) from public.friendships where (requester_id = a and addressee_id = b) or (requester_id = b and addressee_id = a)) = 0, 'K2: blokada kasuje znajomość w obie strony');
  perform pg_temp.zakladam((select count(*) from public.peer_messages where (from_id = a and to_id = b) or (from_id = b and to_id = a)) = 1, 'K3: wiadomości zostają w bazie');
  perform pg_temp.zakladam((select count(*) from public.duels where (challenger_id = a and opponent_id = b) or (challenger_id = b and opponent_id = a)) = 1, 'K4: pojedynek zostaje w bazie');
  perform pg_temp.zakladam((select count(*) from public.follows where follower_id = y and following_id = a) = 1 and (select count(*) from public.friendships where requester_id = y and addressee_id = a) = 1, 'K5: obserwowanie i znajomość osób spoza blokady bez zmian');
  perform pg_temp.zakladam((select count(*) from public.follows where (follower_id = x and following_id = y) or (follower_id = y and following_id = x)) = 2
                           and (select count(*) from public.friendships where requester_id = x and addressee_id = y) = 1, 'K6: para trener-zawodnik: blokada NIE kasuje obserwowania ani znajomości');
  w := pg_temp.wartosc(a_u, 'select public.kontakt_zablokowani_moje()::text'); perform pg_temp.zakladam(w::uuid[] = array[b], 'H1: zbiór A = {B} (' || w || ')');
  w := pg_temp.wartosc(b_u, 'select public.kontakt_zablokowani_moje()::text'); perform pg_temp.zakladam(w::uuid[] = array[a], 'H2: zbiór B = {A}, blokada w obie strony (' || w || ')');
  w := pg_temp.wartosc(y_u, 'select public.kontakt_zablokowani_moje()::text'); perform pg_temp.zakladam(w = '{}', 'H3: zbiór Y pusty, trener wyłączony (' || w || ')');
  w := pg_temp.wartosc(x_u, 'select public.kontakt_zablokowani_moje()::text'); perform pg_temp.zakladam(w = '{}', 'H4: zbiór X pusty, zawodnik wyłączony (' || w || ')');
  w := pg_temp.wartosc_wl(y_u, format('select public.spolecznosc_zablokowani(%L)::text', y)); perform pg_temp.zakladam(w::uuid[] = array[x], 'H5: tablica nadal blokuje parę trener-zawodnik (' || w || ')');

  -- DANE PO BLOKADZIE (jak po starym kliencie, bez RLS): to, czego blokada ma nie pokazać
  insert into public.follows (follower_id, following_id) values (a, b), (b, a);
  insert into public.friendships (requester_id, addressee_id, status) values (a, b, 'accepted');
  insert into public.peer_messages (from_id, to_id, body) values (b, a, 'po blokadzie');
  insert into public.log_comments (log_id, athlete_id, body) values (la, b, 'komentarz B'), (lb, a, 'komentarz A');
  update public.follows set created_at = now() where follower_id = a and following_id = b;

  for i in 1..2 loop
    if i = 1 then u1 := a_u; i1 := a; u2 := b_u; i2 := b; l2 := lb; e := 'A→B';
    else u1 := b_u; i1 := b; u2 := a_u; i2 := a; l2 := la; e := 'B→A'; end if;
    -- zapisy
    w := pg_temp.polecenie(u1, format('insert into public.follows (follower_id, following_id) values (%L, %L)', i1, i2)); perform pg_temp.zakladam(w like 'ERR 42501%' or w like 'ERR 23505%', 'F1 ' || e || ': nie można obserwować (' || left(w, 80) || ')');
    delete from public.follows where follower_id = i1 and following_id = i2;
    w := pg_temp.polecenie(u1, format('insert into public.follows (follower_id, following_id) values (%L, %L)', i1, i2)); perform pg_temp.zakladam(w like 'ERR 42501%', 'F1b ' || e || ': nie można obserwować po usunięciu starego wiersza (' || left(w, 80) || ')');
    insert into public.follows (follower_id, following_id) values (i1, i2);
    delete from public.friendships where requester_id in (a, b) and addressee_id in (a, b);
    w := pg_temp.polecenie(u1, format('insert into public.friendships (requester_id, addressee_id, status) values (%L, %L, ''pending'')', i1, i2)); perform pg_temp.zakladam(w like 'ERR 42501%', 'P1 ' || e || ': nie można wysłać prośby o znajomość (' || left(w, 80) || ')');
    insert into public.friendships (requester_id, addressee_id, status) values (a, b, 'accepted');
    w := pg_temp.wartosc(u1, format('with u as (update public.friendships set status = ''pending'' where requester_id = %L and addressee_id = %L returning 1) select count(*) from u', a, b)); perform pg_temp.zakladam(w = '0', 'P2 ' || e || ': nie można zmienić statusu znajomości (' || w || ')');
    /* UPDATE bez WHERE nie czyta wierszy przez politykę SELECT: blokadę musi zatrzymać sama polityka UPDATE */
    w := pg_temp.polecenie(u1, 'update public.friendships set status = ''rejected''');
    perform pg_temp.zakladam((select status from public.friendships where requester_id = a and addressee_id = b) = 'accepted', 'P2b ' || e || ': UPDATE bez WHERE nie zmienia znajomości zablokowanej pary (' || w || ')');
    update public.friendships set status = 'accepted' where status = 'rejected';
    w := pg_temp.polecenie(u1, format('insert into public.peer_messages (from_id, to_id, body) values (%L, %L, ''x'')', i1, i2)); perform pg_temp.zakladam(w like 'ERR 42501%', 'M1 ' || e || ': nie można wysłać wiadomości mimo przyjętej znajomości (' || left(w, 80) || ')');
    w := pg_temp.polecenie(u1, format('insert into public.log_comments (log_id, athlete_id, body) values (%L, %L, ''x'')', l2, i1)); perform pg_temp.zakladam(w like 'ERR 42501%', 'C1 ' || e || ': nie można komentować treningu (' || left(w, 80) || ')');
    insert into public.duels (challenger_id, opponent_id, type, duration_days, status) values (a, b, dt, dd, ds);
    w := pg_temp.polecenie(u1, format('insert into public.duels (challenger_id, opponent_id, type, duration_days, status) values (%L, %L, %L, %s, %L)', i1, i2, dt, dd, ds)); perform pg_temp.zakladam(w like 'ERR 42501%', 'D1 ' || e || ': nie można rzucić wyzwania (' || left(w, 80) || ')');
    w := pg_temp.wartosc(u1, format('with u as (update public.duels set status = status where challenger_id in (%L, %L) and opponent_id in (%L, %L) returning 1) select count(*) from u', a, b, a, b)); perform pg_temp.zakladam(w = '0', 'D2 ' || e || ': nie można zmienić pojedynku (' || w || ')');
    -- powiadomienia (źródło pushy): każdy typ ma pod spodem prawdziwy wiersz relacji, a mimo to wstawienie jest odrzucone
    insert into public.peer_messages (from_id, to_id, body) values (i1, i2, 'pod powiadomienie');
    insert into public.log_comments (log_id, athlete_id, body) values (l2, i1, 'pod powiadomienie');
    foreach typ in array array['follow', 'friend_request', 'friend_accepted', 'chat', 'comment', 'duel'] loop
      w := pg_temp.polecenie(u1, format('insert into public.notifications (athlete_id, from_athlete_id, type, message) values (%L, %L, %L, ''test'')', i2, i1, typ));
      perform pg_temp.zakladam(w like 'ERR 42501%', 'N1 ' || e || ' ' || typ || ': powiadomienie odrzucone (' || left(w, 80) || ')');
    end loop;
    -- odczyty
    w := pg_temp.wartosc(u1, format('select count(*) from public.follows where follower_id = %L or following_id = %L', i2, i2)); perform pg_temp.zakladam(w = '0', 'F2 ' || e || ': obserwowanie drugiej strony niewidoczne (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.friendships where requester_id = %L or addressee_id = %L', i2, i2)); perform pg_temp.zakladam(w = '0', 'P3 ' || e || ': znajomość niewidoczna (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.peer_messages where from_id = %L or to_id = %L', i2, i2)); perform pg_temp.zakladam(w = '0', 'M2 ' || e || ': rozmowa znika z listy (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.log_comments where athlete_id = %L', i2)); perform pg_temp.zakladam(w = '0', 'C2 ' || e || ': komentarze drugiej strony niewidoczne (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.duels where challenger_id = %L or opponent_id = %L', i2, i2)); perform pg_temp.zakladam(w = '0', 'D3 ' || e || ': pojedynki z drugą stroną niewidoczne (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.public_athletes where id = %L', i2)); perform pg_temp.zakladam(w = '0', 'V1 ' || e || ': profil drugiej strony niewidoczny (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.public_training_logs where athlete_id = %L', i2)); perform pg_temp.zakladam(w = '0', 'V2 ' || e || ': treningi drugiej strony niewidoczne (' || w || ')');
    w := pg_temp.wartosc(u1, format('select public.obserwujacy_liczba(%L)::text', i2)); perform pg_temp.zakladam(w = 'NULL', 'L1 ' || e || ': licznik obserwujących drugiej strony pusty (' || w || ')');
    w := pg_temp.wartosc(u1, format('select public.wpisy_osoby(%L)::text', i2)); perform pg_temp.zakladam((w::jsonb -> 'wpisy') = '[]'::jsonb, 'W1 ' || e || ': wpisy drugiej strony niewidoczne');
    w := pg_temp.wartosc(u1, format('select count(*) from public.public_athletes where id = %L', i1)); perform pg_temp.zakladam(w = '1', 'V3 ' || e || ': własny profil nadal widoczny (' || w || ')');
  end loop;
  perform pg_temp.zakladam((select count(*) from public.peer_messages where (from_id = a and to_id = b) or (from_id = b and to_id = a)) >= 3 and (select count(*) from public.log_comments where athlete_id in (a, b)) >= 2, 'M3: dane zostają w bazie, tylko niewidoczne');

  -- osoba trzecia (Y, niezablokowany względem A i B) nadal wszystko widzi i może: kontrola, że blokada nie jest ślepa
  insert into public.wpisy (athlete_id, tresc) values (a, 'wpis A'), (b, 'wpis B');
  w := pg_temp.wartosc(y_u, format('select count(*) from public.public_athletes where id in (%L, %L)', a, b)); perform pg_temp.zakladam(w = '2', 'T1: osoba trzecia widzi oba profile (' || w || ')');
  w := pg_temp.wartosc(y_u, format('select count(*) from public.public_training_logs where athlete_id in (%L, %L)', a, b)); perform pg_temp.zakladam(w = '2', 'T2: osoba trzecia widzi treningi obu (' || w || ')');
  w := pg_temp.wartosc(y_u, format('select count(*) from public.log_comments where log_id in (%L, %L)', la, lb)); perform pg_temp.zakladam(w::int >= 3, 'T4: osoba trzecia widzi komentarze (' || w || ')');
  w := pg_temp.wartosc(y_u, format('select jsonb_array_length(public.wpisy_osoby(%L) -> ''wpisy'')::text', a)); perform pg_temp.zakladam(w = '1', 'T5: osoba trzecia widzi wpis A (' || w || ')');
  w := pg_temp.wartosc(y_u, format('select public.obserwujacy_liczba(%L)::text', a)); perform pg_temp.zakladam(w ~ '^[0-9]+$' and w::int = (select count(*) from public.follows where following_id = a), 'T6: osoba trzecia widzi pełny licznik obserwujących A, bez filtra (' || w || ')');
  w := pg_temp.polecenie(y_u, format('insert into public.follows (follower_id, following_id) values (%L, %L)', y, b)); perform pg_temp.zakladam(w = 'ok', 'T7: osoba trzecia może obserwować B (' || left(w, 80) || ')');
  w := pg_temp.polecenie(y_u, format('insert into public.log_comments (log_id, athlete_id, body) values (%L, %L, ''kontrola'')', lb, y)); perform pg_temp.zakladam(w = 'ok', 'T8: osoba trzecia może komentować trening B (' || left(w, 80) || ')');
  w := pg_temp.polecenie(y_u, format('insert into public.peer_messages (from_id, to_id, body) values (%L, %L, ''kontrola'')', y, a)); perform pg_temp.zakladam(w = 'ok', 'T9: osoba trzecia może pisać do znajomej A (' || left(w, 80) || ')');
  w := pg_temp.polecenie(y_u, format('insert into public.duels (challenger_id, opponent_id, type, duration_days, status) values (%L, %L, %L, %s, %L)', y, b, dt, dd, ds)); perform pg_temp.zakladam(w = 'ok', 'T10: osoba trzecia może rzucić wyzwanie B (' || left(w, 80) || ')');
  insert into public.follows (follower_id, following_id) values (y, a) on conflict do nothing;
  insert into public.friendships (requester_id, addressee_id, status) values (y, b, 'accepted');
  insert into public.duels (challenger_id, opponent_id, type, duration_days, status) values (y, a, dt, dd, ds);
  foreach typ in array array['follow', 'friend_request', 'friend_accepted', 'chat', 'comment', 'duel'] loop
    w := pg_temp.polecenie(y_u, format('insert into public.notifications (athlete_id, from_athlete_id, type, message) values (%L, %L, %L, ''test'')', a, y, typ));
    perform pg_temp.zakladam(w = 'ok', 'N2 ' || typ || ': powiadomienie osoby trzeciej przechodzi (' || left(w, 80) || ')');
  end loop;
  w := pg_temp.polecenie(y_u, format('insert into public.notifications (athlete_id, from_athlete_id, type, message) values (%L, %L, ''follow'', ''test'')', b, y)); perform pg_temp.zakladam(w = 'ok', 'N2b: powiadomienie osoby trzeciej dla B przechodzi (' || left(w, 80) || ')');
  perform pg_temp.zakladam((select count(*) from public.notifications where athlete_id = b and from_athlete_id = a) = 0 and (select count(*) from public.notifications where athlete_id = a and from_athlete_id = b) = 0, 'N3: między A i B nie powstało żadne powiadomienie');

  -- liczniki w powiadomieniu o brawach liczą jak tablica (bez zablokowanych)
  kk := 't:' || la::text;
  insert into public.spolecznosc_brawa (kto, komu, klucz) values (b, a, kk), (y, a, kk);
  perform public.spolecznosc_brawa_powiadom(a, kk, true);
  select message into m1 from public.notifications where athlete_id = a and type = 'brawa' and klucz = kk;
  delete from public.spolecznosc_brawa where kto = b and klucz = kk;
  perform public.spolecznosc_brawa_powiadom(a, kk, true);
  select message into m2 from public.notifications where athlete_id = a and type = 'brawa' and klucz = kk;
  perform pg_temp.zakladam(m1 is not null and m1 = m2, 'BR1: powiadomienie o brawach bez zablokowanego B jest takie samo jak po jego usunięciu (' || coalesce(left(m1, 70), 'brak') || ' / ' || coalesce(left(m2, 70), 'brak') || ')');
  perform pg_temp.zakladam(m1 not like '%' || imie_b || '%' or imie_b = public.spolecznosc_imie((select full_name from public.athletes where id = y)), 'BR2: w powiadomieniu nie ma imienia zablokowanego');
  insert into public.spolecznosc_brawa (kto, komu, klucz) values (b, a, kk);
  delete from public.notifications where athlete_id = a and type = 'brawa' and klucz = kk;
  delete from public.spolecznosc_brawa where kto = y and klucz = kk;
  perform public.spolecznosc_brawa_powiadom(a, kk, true);
  perform pg_temp.zakladam(not exists (select 1 from public.notifications where athlete_id = a and type = 'brawa' and klucz = kk), 'BR3: gdy jedyne brawo jest od zablokowanego, powiadomienia nie ma');

  -- PARA TRENER-ZAWODNIK (X trener Y, Y blokuje X): kanały kontaktu zostają, tablica zostaje zablokowana
  update public.friendships set status = 'accepted' where requester_id = x and addressee_id = y;
  for i in 1..2 loop
    if i = 1 then u1 := x_u; i1 := x; u2 := y_u; i2 := y; l2 := ly; e := 'X→Y'; else u1 := y_u; i1 := y; u2 := x_u; i2 := x; l2 := lx; e := 'Y→X'; end if;
    delete from public.follows where follower_id = i1 and following_id = i2;
    w := pg_temp.polecenie(u1, format('insert into public.follows (follower_id, following_id) values (%L, %L)', i1, i2)); perform pg_temp.zakladam(w = 'ok', 'Z1 ' || e || ': trener-zawodnik może obserwować mimo blokady (' || left(w, 80) || ')');
    w := pg_temp.polecenie(u1, format('insert into public.log_comments (log_id, athlete_id, body) values (%L, %L, ''z'')', l2, i1)); perform pg_temp.zakladam(w = 'ok', 'Z2 ' || e || ': trener-zawodnik może komentować (' || left(w, 80) || ')');
    w := pg_temp.polecenie(u1, format('insert into public.peer_messages (from_id, to_id, body) values (%L, %L, ''z'')', i1, i2)); perform pg_temp.zakladam(w = 'ok', 'Z3 ' || e || ': rozmowa znajomych trener-zawodnik nie jest przerywana przez blokadę (' || left(w, 80) || ')');
    w := pg_temp.polecenie(u1, format('insert into public.duels (challenger_id, opponent_id, type, duration_days, status) values (%L, %L, %L, %s, %L)', i1, i2, dt, dd, ds)); perform pg_temp.zakladam(w = 'ok', 'Z4 ' || e || ': trener-zawodnik może rzucić wyzwanie (' || left(w, 80) || ')');
    foreach typ in array array['follow', 'comment', 'duel', 'athlete_message'] loop
      w := pg_temp.polecenie(u1, format('insert into public.notifications (athlete_id, from_athlete_id, type, message) values (%L, %L, %L, ''z'')', i2, i1, typ));
      perform pg_temp.zakladam(w = 'ok' or (typ = 'athlete_message' and i1 = x), 'Z5 ' || e || ' ' || typ || ': powiadomienie trener-zawodnik przechodzi (' || left(w, 80) || ')');
    end loop;
  end loop;
  for i in 1..2 loop
    if i = 1 then u1 := x_u; i1 := x; u2 := y_u; i2 := y; e := 'X→Y'; else u1 := y_u; i1 := y; u2 := x_u; i2 := x; e := 'Y→X'; end if;
    w := pg_temp.wartosc(u1, format('select count(*) from public.public_athletes where id = %L', i2)); perform pg_temp.zakladam(w = '1', 'Z6 ' || e || ': profil widoczny (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.public_training_logs where athlete_id = %L', i2)); perform pg_temp.zakladam(w = '1', 'Z7 ' || e || ': treningi widoczne (' || w || ')');
    w := pg_temp.wartosc(u1, format('select public.obserwujacy_liczba(%L)::text', i2)); perform pg_temp.zakladam(w ~ '^[0-9]+$', 'Z9 ' || e || ': licznik obserwujących widoczny (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.log_comments where athlete_id = %L', i2)); perform pg_temp.zakladam(w::int >= 1, 'Z10 ' || e || ': komentarze widoczne (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.duels where challenger_id = %L or opponent_id = %L', i2, i2)); perform pg_temp.zakladam(w::int >= 1, 'Z11 ' || e || ': pojedynki widoczne (' || w || ')');
    w := pg_temp.wartosc(u1, format('select count(*) from public.follows where follower_id = %L or following_id = %L', i2, i2)); perform pg_temp.zakladam(w::int >= 1, 'Z12 ' || e || ': obserwowanie widoczne (' || w || ')');
  end loop;
  insert into public.wpisy (athlete_id, tresc) values (x, 'wpis X'), (y, 'wpis Y');
  w := pg_temp.wartosc(y_u, format('select jsonb_array_length(public.wpisy_osoby(%L) -> ''wpisy'')::text', x)); perform pg_temp.zakladam(w = '1', 'Z13: profil trenera: wpisy widoczne mimo blokady (' || w || ')');
  w := pg_temp.wartosc(x_u, format('select jsonb_array_length(public.wpisy_osoby(%L) -> ''wpisy'')::text', y)); perform pg_temp.zakladam(w = '1', 'Z14: profil zawodnika: wpisy widoczne mimo blokady (' || w || ')');
  j := pg_temp.wartosc(y_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(pg_temp.wartosc(a_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb, 't:' || lx::text) is not null, 'Z15a: kontrola: osoba trzecia widzi trening X na tablicy');
  perform pg_temp.zakladam(pg_temp.ma(j, 't:' || lx::text) is null and not exists (select 1 from jsonb_array_elements(j -> 'zdarzenia') e2 where e2 ->> 'rodzaj' = 'wpis' and (e2 ->> 'id')::uuid = x), 'Z15: tablica Społeczności nadal ukrywa zdarzenia i wpisy pary trener-zawodnik (Y nie widzi X)');
  j := pg_temp.wartosc(x_u, 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb;
  perform pg_temp.zakladam(pg_temp.ma(j, 't:' || ly::text) is null, 'Z16: tablica Społeczności nadal ukrywa zdarzenia pary trener-zawodnik (X nie widzi Y)');
  kk := 't:' || ly::text;
  insert into public.spolecznosc_brawa (kto, komu, klucz) values (x, y, kk), (a, y, kk);
  perform public.spolecznosc_brawa_powiadom(y, kk, true);
  select message into m1 from public.notifications where athlete_id = y and type = 'brawa' and klucz = kk;
  delete from public.spolecznosc_brawa where kto = x and klucz = kk; perform public.spolecznosc_brawa_powiadom(y, kk, true);
  select message into m2 from public.notifications where athlete_id = y and type = 'brawa' and klucz = kk;
  perform pg_temp.zakladam(m1 is not null and m1 = m2, 'Z17: brawa pary trener-zawodnik liczone jak na tablicy (bez zablokowanego)');

  -- odblokowanie: ukryte rozmowy wracają, obserwowanie i znajomość skasowane przy blokadzie NIE wracają
  perform pg_temp.zakladam((select count(*) from public.follows where follower_id = a and following_id = b) = 1, 'U0: wiersz obserwowania wstawiony po blokadzie istnieje');
  delete from public.follows where follower_id in (a, b) and following_id in (a, b);
  delete from public.friendships where requester_id in (a, b) and addressee_id in (a, b);
  w := pg_temp.wartosc(a_u, format('select public.uzytkownik_odblokuj(%L)::text', b)); perform pg_temp.zakladam(w = 'true', 'U1: odblokowanie (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select count(*) from public.peer_messages where from_id = %L or to_id = %L', b, b)); perform pg_temp.zakladam(w::int >= 3, 'U2: po odblokowaniu rozmowa znów na liście (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select count(*) from public.follows where follower_id = %L or following_id = %L', b, b)); perform pg_temp.zakladam(w = '0', 'U3: odblokowanie nie przywraca obserwowania (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select count(*) from public.friendships where requester_id = %L or addressee_id = %L', b, b)); perform pg_temp.zakladam(w = '0', 'U4: odblokowanie nie przywraca znajomości (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select count(*) from public.public_athletes where id = %L', b)); perform pg_temp.zakladam(w = '1', 'U5: po odblokowaniu profil znów widoczny (' || w || ')');
  w := pg_temp.polecenie(a_u, format('insert into public.follows (follower_id, following_id) values (%L, %L)', a, b)); perform pg_temp.zakladam(w = 'ok', 'U6: po odblokowaniu można obserwować (' || left(w, 80) || ')');

  -- anon bez zmian i bez dostępu do nowych rzeczy
  foreach w in array array['public.kontakt_zablokowani(uuid)', 'public.kontakt_zablokowani_moje()', 'public.kontakt_log_zablokowany(uuid)'] loop
    perform pg_temp.zakladam(not has_function_privilege('anon', w, 'EXECUTE'), 'AN1: anon nie wykonuje ' || w);
  end loop;
  perform pg_temp.zakladam(not has_function_privilege('authenticated', 'public.kontakt_zablokowani(uuid)', 'EXECUTE'), 'AN2: pomocnik wewnętrzny niedostępny dla zalogowanych');
  perform pg_temp.zakladam(not has_table_privilege('anon', 'public.public_athletes', 'SELECT') and not has_table_privilege('anon', 'public.public_training_logs', 'SELECT'), 'AN3: anon nadal nie czyta widoków');
  w := pg_temp.wartosc(null, 'select count(*) from public.public_athletes'); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN4: anon dostaje brak uprawnień do widoku (' || left(w, 60) || ')');
  w := pg_temp.wartosc(null, format('select public.kontakt_log_zablokowany(%L)::text', la)); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN5: anon nie wywoła pomocnika komentarzy (' || left(w, 60) || ')');
  w := pg_temp.wartosc(b_u, format('select public.kontakt_zablokowani(%L)::text', a)); perform pg_temp.zakladam(w like 'ERR 42501%', 'AN6: zalogowany nie pyta o cudze blokady (' || left(w, 60) || ')');
  perform pg_temp.zakladam(not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.policyname like 'blok\_%' and (p.permissive <> 'RESTRICTIVE' or p.roles <> array['authenticated']::name[])), 'AN7: wszystkie nowe polityki restrykcyjne i tylko dla zalogowanych');
  perform pg_temp.zakladam((select count(*) from pg_policies p where p.schemaname = 'public' and p.policyname like 'blok\_%') = 13, 'AN8: dokładnie 13 nowych polityk');
  perform pg_temp.zakladam(not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename in ('messages', 'prosby_trenera', 'athletes') and p.policyname like 'blok\_%'), 'AN9: czat trenera, prośby do trenera i athletes bez nowych polityk');
  perform pg_temp.zakladam(position('20261252' in pg_get_functiondef('public.uzytkownik_zablokuj(uuid)'::regprocedure)) > 0 and (select count(*) from pg_class c where c.relname in ('public_athletes', 'public_training_logs') and 'security_invoker=on' = any (coalesce(c.reloptions, array[]::text[]))) = 0, 'AN10: widoki zachowały tryb uprawnień');

end $T$;

create temp table _wc3_wynik on commit drop as select 'TESTY WPISOW C3 ZIELONE: ' || current_setting('test.n') || ' asercji (regresja starych ścieżek, blokada w obie strony na 14 miejscach, wyjątek trener-zawodnik, powiadomienia, odblokowanie, anon bez zmian); transakcja wycofana' as komunikat;
select komunikat from _wc3_wynik;
