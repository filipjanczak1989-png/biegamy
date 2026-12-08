-- Moderacja Społeczności: test migracji 20261257 (runner: tools/moderacja-test.sh), jedna transakcja, zawsze wycofana. Pomocniki jak w teście E2.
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
/* service role (Edge Function): bez tokenu użytkownika */
create or replace function pg_temp.serwis(p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
  begin execute p_sql into w; w := coalesce(w, 'NULL');
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  execute 'reset role';
  return w;
end $f$;
/* jako właściciel (postgres), np. bezpośredni zapis z pominięciem funkcji */
create or replace function pg_temp.wlasciciel(p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  begin execute p_sql; w := 'ok';
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  return w;
end $f$;
create or replace function pg_temp.tr(p_ath uuid, p_km numeric, p_typ text, p_kiedy timestamptz, p_src text) returns void language plpgsql as $f$
begin
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, external_type, logged_at, source, created_at)
  values (p_ath, p_km, '30:00', p_typ, 'Run', p_kiedy, p_src, p_kiedy);
end $f$;


create temp table _mod_konta (lit text primary key, uid uuid, ath uuid) on commit drop;

do $T$
declare
  us uuid[]; v uuid; vid uuid; k integer := 0; w text; j jsonb; n integer; d0 integer;
  a uuid; a_u uuid; b uuid; b_u uuid; m uuid; m_u uuid; x uuid; x_u uuid;
  wa1 uuid; wa2 uuid; wa3 uuid; wa3b uuid; wa4 uuid; wa5 uuid; wa6 uuid; wm uuid; wk uuid; ck1 uuid; ck2 uuid; ck3 uuid; ck4 uuid; p2 text;
begin
  if to_regprocedure('public.wpis_usun(uuid,text)') is null then raise exception 'FAIL 0: brak funkcji wpis_usun(uuid, text) (bez wdrożenia: MOD_Z_MIGRACJA=1)'; end if;
  select array_agg(q.user_id order by q.created_at) into us
    from (select distinct on (d.user_id) d.user_id, d.created_at from public.athletes d where d.user_id is not null order by d.user_id, d.created_at) q;
  if coalesce(array_length(us, 1), 0) < 4 then raise exception 'FAIL 0: potrzebne 4 konta z user_id'; end if;
  foreach v in array us[1:4] loop
    k := k + 1;
    select a2.id into vid from public.athletes a2 where a2.user_id = v order by a2.created_at limit 1;
    insert into _mod_konta values ((array['a', 'b', 'm', 'x'])[k], v, vid);
  end loop;
  select ath, uid into a, a_u from _mod_konta where lit = 'a'; select ath, uid into b, b_u from _mod_konta where lit = 'b';
  select ath, uid into m, m_u from _mod_konta where lit = 'm'; select ath, uid into x, x_u from _mod_konta where lit = 'x';
  delete from public.moderatorzy;
  delete from public.blokady where blokujacy_id in (a, b, m, x) or zablokowany_id in (a, b, m, x);
  update public.athletes set is_public = true, created_at = now() - interval '10 days' where id in (a, b, m, x);
  delete from public.training_logs where athlete_id = a;
  for k in 2..4 loop perform pg_temp.tr(a, 5, 'Spokojny', now() - (k || ' days')::interval, 'manual'); end loop;
  select count(*) into d0 from public.moderacja_dziennik;

  /* S: tabele i funkcja pomocnicza poza zasięgiem przeglądarki i EF */
  foreach w in array array['moderatorzy', 'moderacja_dziennik'] loop
    perform pg_temp.zakladam(pg_temp.wartosc(m_u, format('select count(*)::text from public.%I', w)) like 'ERR 42501%', 'S1: zalogowany nie czyta ' || w);
    perform pg_temp.zakladam(pg_temp.wartosc(null, format('select count(*)::text from public.%I', w)) like 'ERR 42501%', 'S2: anon nie czyta ' || w);
    perform pg_temp.zakladam(pg_temp.serwis(format('select count(*)::text from public.%I', w)) like 'ERR 42501%', 'S3: service role nie czyta ' || w);
    perform pg_temp.zakladam((select c.relrowsecurity from pg_class c where c.oid = ('public.' || w)::regclass) and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = w), 'S4: RLS bez polityk ' || w);
  end loop;
  w := pg_temp.polecenie(x_u, format('insert into public.moderatorzy (athlete_id) values (%L)', x)); perform pg_temp.zakladam(w like 'ERR 42501%', 'S5: nikt nie dopisze się sam do moderatorów (' || left(w, 60) || ')');
  w := pg_temp.polecenie(x_u, format('insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id) values (%L, ''wpis'', %L, %L)', x, x, x)); perform pg_temp.zakladam(w like 'ERR 42501%', 'S6: przeglądarka nie pisze do dziennika');
  perform pg_temp.zakladam(pg_temp.wartosc(x_u, format('select public.wpisy_moderator_dla(%L)::text', x_u)) like 'ERR 42501%', 'S7: wpisy_moderator_dla niedostępna dla zalogowanego');
  perform pg_temp.zakladam(pg_temp.serwis(format('select public.wpisy_moderator_dla(%L)::text', x_u)) like 'ERR 42501%', 'S8: wpisy_moderator_dla niedostępna dla EF');
  perform pg_temp.zakladam(to_regprocedure('public.wpis_usun(uuid)') is null and to_regprocedure('public.wpis_komentarz_usun(uuid)') is null, 'S9: stare wersje jednoargumentowe zniknęły (jedna wersja każdej funkcji)');
  perform pg_temp.zakladam(not has_function_privilege('anon', 'public.wpis_usun(uuid,text)', 'EXECUTE') and not has_function_privilege('anon', 'public.wpis_komentarz_usun(uuid,text)', 'EXECUTE')
    and has_function_privilege('authenticated', 'public.wpis_usun(uuid,text)', 'EXECUTE') and has_function_privilege('authenticated', 'public.wpis_komentarz_usun(uuid,text)', 'EXECUTE')
    and has_function_privilege('service_role', 'public.wpis_usun(uuid,text)', 'EXECUTE'), 'S10: wykonują authenticated i service_role, anon nie');
  perform pg_temp.zakladam((select confdeltype from pg_constraint where conrelid = 'public.moderatorzy'::regclass and contype = 'f') = 'c'
    and (select confdeltype from pg_constraint where conrelid = 'public.moderacja_dziennik'::regclass and contype = 'f') = 'n', 'S11: usunięcie profilu: z moderatorów znika, w dzienniku zostaje wiersz bez moderatora');

  /* U: pole moderator w wpisy_uprawnienia */
  j := pg_temp.wartosc(m_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam(j -> 'moderator' = 'false'::jsonb, 'U1: przed dopisaniem moderator = false (' || j::text || ')');
  insert into public.moderatorzy (athlete_id) values (m);
  j := pg_temp.wartosc(m_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam(j -> 'moderator' = 'true'::jsonb and j ?& array['dni_treningowe', 'wiek_konta_dni', 'moze_tekst', 'moze_zdjecie'] and (select count(*) from jsonb_object_keys(j)) = 5, 'U2: moderator = true, reszta pól bez zmian (' || j::text || ')');
  j := pg_temp.wartosc(a_u, 'select public.wpisy_uprawnienia()::text')::jsonb;
  perform pg_temp.zakladam(j -> 'moderator' = 'false'::jsonb and (j ->> 'moze_zdjecie')::boolean, 'U3: zwykłe konto moderator = false, uprawnienia jak dotąd (' || j::text || ')');
  perform pg_temp.zakladam(pg_temp.wartosc(m_u, 'select public.wpisy_uprawnienia()::text') = public.wpisy_uprawnienia_dla(m_u)::text, 'U4: wpisy_uprawnienia = wpisy_uprawnienia_dla (E1 R2)');
  perform pg_temp.zakladam(pg_temp.wartosc(null, 'select public.wpisy_uprawnienia()::text') like 'ERR 42501%', 'U5: anon bez wpisy_uprawnienia');

  /* dane: wpisy A (jeden ze zdjęciem jak z EF), komentarze B pod wpisem A, brawo X dla wpisu A */
  insert into public.wpisy (athlete_id, tresc) values (a, 'Moderacja 1') returning id into wa1;
  p2 := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', p2);
  w := pg_temp.serwis(format('select public.wpis_dodaj_ze_zdjeciem(%L, %L, %L, %L)::text', a_u, 'Moderacja ze zdjęciem', p2, 'claude-opus-5-5'));
  perform pg_temp.zakladam(w ~ '^[0-9a-f-]{36}$', 'P0: wpis ze zdjęciem (' || left(w, 80) || ')'); wa2 := w::uuid;
  insert into public.wpisy (athlete_id, tresc) values (a, 'Moderacja 3') returning id into wa3;
  insert into public.wpisy (athlete_id, tresc) values (a, 'Moderacja 3b') returning id into wa3b;
  insert into public.wpisy (athlete_id, tresc) values (a, 'Moderacja 4') returning id into wa4;
  insert into public.wpisy (athlete_id, tresc) values (a, 'Moderacja 5') returning id into wa5;
  insert into public.wpisy (athlete_id, tresc) values (a, 'Moderacja 6') returning id into wa6;
  insert into public.wpisy (athlete_id, tresc) values (m, 'Wpis moderatora') returning id into wm;
  insert into public.wpisy (athlete_id, tresc) values (a, 'Wpis z komentarzami') returning id into wk;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wk, b, 'k1') returning id into ck1;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wk, b, 'k2') returning id into ck2;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wk, b, 'k3') returning id into ck3;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wk, a, 'k4') returning id into ck4;
  insert into public.spolecznosc_brawa (kto, komu, klucz) values (x, a, 'p:' || wa1::text);

  /* D: wpis_usun */
  w := pg_temp.wartosc(x_u, format('select public.wpis_usun(%L)::text', wa4)); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'D1: obcy nie usuwa (' || left(w, 60) || ')');
  w := pg_temp.wartosc(x_u, format('select public.wpis_usun(%L, %L)::text', wa4, 'spam')); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'D2: obcy z powodem też nie');
  perform pg_temp.zakladam(exists (select 1 from public.wpisy where id = wa4), 'D2b: wpis po odmowach na miejscu');
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(p_wpis_id => %L, p_powod => %L)::text', wa1, '  spam  '));
  perform pg_temp.zakladam(w::jsonb = '{"ok": true, "moderacja": true, "zdjecie_w_kolejce": false}'::jsonb, 'D3: moderator usuwa cudzy wpis (' || w || ')');
  perform pg_temp.zakladam(not exists (select 1 from public.wpisy where id = wa1) and not exists (select 1 from public.spolecznosc_brawa where klucz = 'p:' || wa1::text), 'D3b: wpis i jego brawa zniknęły');
  perform pg_temp.zakladam((select count(*) from public.moderacja_dziennik where moderator_id = m and rodzaj = 'wpis' and obiekt_id = wa1 and wpis_id = wa1 and not bylo_zdjecie and powod = 'spam' and kiedy = now()) = 1, 'D3c: wiersz dziennika z przyciętym powodem');
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(%L)::text', wa2));
  perform pg_temp.zakladam(w::jsonb = '{"ok": true, "moderacja": true, "zdjecie_w_kolejce": true}'::jsonb and position(a_u::text in w) = 0, 'D4: wpis ze zdjęciem, bez ścieżki cudzego pliku w odpowiedzi (' || w || ')');
  perform pg_temp.zakladam((select count(*) from public.pliki_do_usuniecia where kubelek = 'wpisy-zdjecia' and sciezka = p2 and powod = 'wpis_usuniety') = 1, 'D4b: zdjęcie w kolejce istniejącym wyzwalaczem');
  perform pg_temp.zakladam((select count(*) from public.moderacja_dziennik where obiekt_id = wa2 and bylo_zdjecie and powod is null) = 1, 'D4c: dziennik: było zdjęcie, bez powodu');
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(%L, %L)::text', wa4, repeat('ą', 201))); perform pg_temp.zakladam(w like 'ERR P0001|MODERACJA_POWOD_ZA_DLUGI%', 'D5: powód 201 znaków (' || left(w, 60) || ')');
  perform pg_temp.zakladam(exists (select 1 from public.wpisy where id = wa4) and not exists (select 1 from public.moderacja_dziennik where obiekt_id = wa4), 'D5b: po odmowie wpis jest, dziennik pusty');
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(%L, %L)::text', wa4, repeat('ą', 200))); perform pg_temp.zakladam((w::jsonb ->> 'ok')::boolean, 'D6: powód 200 znaków przechodzi');
  perform pg_temp.zakladam((select char_length(powod) from public.moderacja_dziennik where obiekt_id = wa4) = 200, 'D6b: powód 200 znaków w dzienniku');
  w := pg_temp.wartosc(a_u, format('select public.wpis_usun(%L, %L)::text', wa3, 'mój powód')); perform pg_temp.zakladam(w::jsonb = '{"ok": true, "zdjecie_sciezka": null}'::jsonb, 'D7: autor jak dotąd, powód pominięty (' || w || ')');
  w := pg_temp.wartosc(a_u, format('select public.wpis_usun(%L)::text', wa3b)); perform pg_temp.zakladam(w::jsonb = '{"ok": true, "zdjecie_sciezka": null}'::jsonb, 'D7b: wywołanie z samym id działa jak dotąd');
  perform pg_temp.zakladam(not exists (select 1 from public.moderacja_dziennik where obiekt_id in (wa3, wa3b)), 'D7c: usunięcie przez autora bez wpisu w dzienniku');
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(%L, %L)::text', wm, 'własny')); perform pg_temp.zakladam(w::jsonb = '{"ok": true, "zdjecie_sciezka": null}'::jsonb and not exists (select 1 from public.moderacja_dziennik where obiekt_id = wm), 'D8: moderator usuwa własny wpis jako autor');
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(%L)::text', gen_random_uuid())); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'D9: nieistniejący');
  w := pg_temp.wartosc(m_u, 'select public.wpis_usun(null)::text'); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'D9b: null');
  w := pg_temp.wartosc(null, format('select public.wpis_usun(%L)::text', wa5)); perform pg_temp.zakladam(w like 'ERR 42501%', 'D10: anon nie usuwa');
  insert into public.blokady (blokujacy_id, zablokowany_id) values (a, m);
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(%L)::text', wa5)); perform pg_temp.zakladam((w::jsonb ->> 'moderacja')::boolean, 'D11: blokada autora nie zatrzymuje moderatora (' || left(w, 60) || ')');
  w := pg_temp.serwis(format('select public.wpis_usun(%L)::text', wa6)); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK_KONTA%', 'D12: service role bez konta nie usuwa');

  /* K: wpis_komentarz_usun */
  w := pg_temp.wartosc(x_u, format('select public.wpis_komentarz_usun(%L, %L)::text', ck1, 'x')); perform pg_temp.zakladam(w like '%KOMENTARZ_USUN_BRAK%', 'K1: obcy nie usuwa komentarza');
  w := pg_temp.wartosc(m_u, format('select public.wpis_komentarz_usun(p_komentarz_id => %L, p_powod => %L)::text', ck1, 'obraza'));
  perform pg_temp.zakladam(w::jsonb = '{"ok": true, "moderacja": true}'::jsonb and not exists (select 1 from public.wpisy_komentarze where id = ck1), 'K2: moderator usuwa cudzy komentarz (' || w || ')');
  perform pg_temp.zakladam((select count(*) from public.moderacja_dziennik where moderator_id = m and rodzaj = 'komentarz' and obiekt_id = ck1 and wpis_id = wk and not bylo_zdjecie and powod = 'obraza') = 1, 'K2b: dziennik komentarza');
  w := pg_temp.wartosc(b_u, format('select public.wpis_komentarz_usun(%L, %L)::text', ck2, 'x')); perform pg_temp.zakladam(w::jsonb = '{"ok": true}'::jsonb, 'K3: autor komentarza jak dotąd');
  w := pg_temp.wartosc(a_u, format('select public.wpis_komentarz_usun(%L)::text', ck3)); perform pg_temp.zakladam(w::jsonb = '{"ok": true}'::jsonb, 'K4: autor wpisu jak dotąd, samo id');
  perform pg_temp.zakladam(not exists (select 1 from public.moderacja_dziennik where obiekt_id in (ck2, ck3)), 'K4b: bez wpisu w dzienniku');
  w := pg_temp.wartosc(m_u, format('select public.wpis_komentarz_usun(%L, %L)::text', ck4, repeat('x', 201))); perform pg_temp.zakladam(w like '%MODERACJA_POWOD_ZA_DLUGI%' and exists (select 1 from public.wpisy_komentarze where id = ck4), 'K5: za długi powód, komentarz zostaje');
  w := pg_temp.wartosc(null, format('select public.wpis_komentarz_usun(%L)::text', ck4)); perform pg_temp.zakladam(w like 'ERR 42501%', 'K6: anon nie usuwa');
  w := pg_temp.wartosc(m_u, format('select public.wpis_komentarz_usun(%L)::text', gen_random_uuid())); perform pg_temp.zakladam(w like '%KOMENTARZ_USUN_BRAK%', 'K7: nieistniejący');

  /* R: dziennik w sumie i odebranie roli */
  perform pg_temp.zakladam((select count(*) from public.moderacja_dziennik) = d0 + 5, 'R1: w dzienniku dokładnie 5 nowych wierszy (4 wpisy, 1 komentarz)');
  delete from public.moderatorzy where athlete_id = m;
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(%L)::text', wa6)); perform pg_temp.zakladam(w like 'ERR P0001|WPIS_USUN_BRAK%', 'R2: po skreśleniu z moderatorów nie usuwa cudzego');
  w := pg_temp.wartosc(m_u, format('select public.wpis_komentarz_usun(%L)::text', ck4)); perform pg_temp.zakladam(w like '%KOMENTARZ_USUN_BRAK%', 'R3: ani cudzego komentarza');
  perform pg_temp.zakladam((pg_temp.wartosc(m_u, 'select public.wpisy_uprawnienia()::text'))::jsonb -> 'moderator' = 'false'::jsonb, 'R4: pole moderator wraca na false');

  raise notice 'ok';
  perform set_config('test.wynik', 'TESTY MODERACJI ZIELONE: ' || current_setting('test.n') || ' asercji', true);
end $T$;
select current_setting('test.wynik') as wynik;
