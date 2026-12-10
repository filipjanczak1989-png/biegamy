-- Konkurs „Najlepsze zdjęcie biegowe 2026”: test migracji 20261263 (runner: tools/konkurs-test.sh), jedna transakcja, zawsze wycofana. Pomocniki jak w teście moderacji.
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
create or replace function pg_temp.wlasciciel(p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  begin execute p_sql; w := 'ok';
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  return w;
end $f$;
create or replace function pg_temp.wl_wart(p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  begin execute p_sql into w; w := coalesce(w, 'NULL');
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  return w;
end $f$;
create or replace function pg_temp.tr(p_ath uuid, p_km numeric, p_typ text, p_kiedy timestamptz) returns void language plpgsql as $f$
begin
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, external_type, logged_at, source, created_at)
  values (p_ath, p_km, '30:00', p_typ, 'Run', p_kiedy, 'manual', p_kiedy);
end $f$;
create or replace function pg_temp.wpis(p_ath uuid, p_kiedy timestamptz, p_foto boolean) returns uuid language plpgsql as $f$
declare v uuid := gen_random_uuid(); u uuid;
begin
  select a.user_id into u from public.athletes a where a.id = p_ath;
  insert into public.wpisy (id, athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at, created_at)
  values (v, p_ath, 'test konkursu', case when p_foto then u::text || '/' || gen_random_uuid()::text || '.jpg' end,
          case when p_foto then 'zatwierdzone' end, case when p_foto then 'model:test' end, case when p_foto then now() end, p_kiedy);
  return v;
end $f$;

create temp table _kon_konta (lit text primary key, uid uuid, ath uuid) on commit drop;

do $T$
declare
  us uuid[]; v uuid; vid uuid; k integer := 0; w text; j jsonb; n integer; l text;
  a uuid; a_u uuid; e uuid; e_u uuid; b uuid; b_u uuid; c uuid; c_u uuid; d uuid; d_u uuid; f uuid; f_u uuid; m uuid; m_u uuid; x uuid; x_u uuid;
  wa1 uuid; wa2 uuid; wa_stary uuid; wa_bez uuid; we1 uuid; wx1 uuid; wm1 uuid; fa1 text; sl text := 'najlepsze-zdjecie-2026'; odz text := 'konkurs-zdjecie-2026';
  koniec timestamptz;
begin
  if to_regprocedure('public.konkurs_zglos(uuid,boolean,text)') is null then
    if current_setting('test.wycofane', true) = '1' then
      perform pg_temp.zakladam(md5(pg_get_functiondef('public.achievements_chronione()'::regprocedure)) = '4fd5e01961b316b5272e07c606d420dd', 'W1: achievements_chronione wróciła do wersji sprzed migracji');
      perform pg_temp.zakladam(md5(pg_get_functiondef('public.spolecznosc_zdarzenie(text)'::regprocedure)) = '125b7bbe91823764893e26c147348dd9', 'W2: spolecznosc_zdarzenie wróciła');
      perform pg_temp.zakladam(md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure)) = '8f84420ff069a2a22862f49942ccc50f', 'W3: spolecznosc_brawo wróciła');
      perform pg_temp.zakladam(md5(pg_get_functiondef('public.wpis_zdjecie_widoczne(text)'::regprocedure)) = 'd05f176fa9dc60b1ee043d79941990bf', 'W4: wpis_zdjecie_widoczne wróciła');
      perform pg_temp.zakladam(md5(pg_get_functiondef('public.wpis_usun(uuid,text)'::regprocedure)) = 'c069ff29a7a4976fc3ed8998fd07d1ae', 'W5: wpis_usun wróciła');
      perform pg_temp.zakladam(md5(pg_get_functiondef('public.wpis_zdjecie_zdejmij(uuid)'::regprocedure)) = '07e1981d09740616d222d6c45cbfb104', 'W6: wpis_zdjecie_zdejmij wróciła');
      perform pg_temp.zakladam(to_regclass('public.konkursy') is null and to_regclass('public.konkurs_zgloszenia') is null, 'W7: tabel konkursu nie ma');
      perform pg_temp.zakladam(not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'konkurs\_%'), 'W8: funkcji konkurs_* nie ma');
      perform pg_temp.zakladam((select pg_get_constraintdef(c2.oid) from pg_constraint c2 where c2.conname = 'moderacja_dziennik_rodzaj_check') not like '%konkurs%', 'W9: CHECK dziennika znów bez rodzaju konkurs');
      raise exception 'FAIL 0: po wycofaniu nie ma funkcji konkursu (oczekiwane); 6 funkcji zgodnych z wersją sprzed migracji (md5), tabel i CHECK-a konkursu nie ma, asercji: %', current_setting('test.n', true);
    end if;
    raise exception 'FAIL 0: brak funkcji konkurs_zglos (bez wdrożenia: KON_Z_MIGRACJA=1)';
  end if;

  select array_agg(q.user_id order by q.created_at) into us
    from (select distinct on (d2.user_id) d2.user_id, d2.created_at from public.athletes d2 where d2.user_id is not null order by d2.user_id, d2.created_at) q;
  if coalesce(array_length(us, 1), 0) < 8 then raise exception 'FAIL 0: potrzebne 8 kont z user_id'; end if;
  foreach v in array us[1:8] loop
    k := k + 1;
    select a2.id into vid from public.athletes a2 where a2.user_id = v order by a2.created_at limit 1;
    insert into _kon_konta values ((array['a', 'e', 'b', 'c', 'd', 'f', 'm', 'x'])[k], v, vid);
  end loop;
  select ath, uid into a, a_u from _kon_konta where lit = 'a'; select ath, uid into e, e_u from _kon_konta where lit = 'e';
  select ath, uid into b, b_u from _kon_konta where lit = 'b'; select ath, uid into c, c_u from _kon_konta where lit = 'c';
  select ath, uid into d, d_u from _kon_konta where lit = 'd'; select ath, uid into f, f_u from _kon_konta where lit = 'f';
  select ath, uid into m, m_u from _kon_konta where lit = 'm'; select ath, uid into x, x_u from _kon_konta where lit = 'x';
  delete from public.moderatorzy;
  insert into public.moderatorzy (athlete_id) values (m);
  delete from public.blokady where blokujacy_id = any (array[a, e, b, c, d, f, m, x]) or zablokowany_id = any (array[a, e, b, c, d, f, m, x]);
  delete from public.wpisy where athlete_id = any (array[a, e, b, c, d, f, m, x]);
  delete from public.achievements where badge_id = odz;
  /* test działa też na bazie z prawdziwym konkursem: w tej (wycofanej) transakcji zaczyna od czystego konkursu nierozpoczętego */
  delete from public.konkurs_zgloszenia;
  delete from public.moderacja_dziennik where rodzaj = 'konkurs';
  update public.konkursy set start_at = null where slug = sl;
  update public.athletes set is_public = true, created_at = now() - interval '40 days' where id = any (array[a, b, c, d, f, m, x]);
  update public.athletes set is_public = false, created_at = now() - interval '40 days' where id = e;
  delete from public.training_logs where athlete_id = any (array[b, c, d, f, x, m]);
  foreach vid in array array[b, c, f, x, m] loop perform pg_temp.tr(vid, 5, 'Spokojny', now() - interval '3 days'); end loop;
  update auth.users set email_confirmed_at = now() - interval '30 days' where id = any (array[a_u, e_u, b_u, c_u, d_u, f_u, m_u, x_u]);
  update auth.users set email_confirmed_at = null where id = c_u;

  /* S: tabele i funkcje wewnętrzne poza zasięgiem przeglądarki, anon i EF */
  foreach l in array array['konkursy', 'konkurs_zgloszenia'] loop
    perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select count(*)::text from public.%I', l)) like 'ERR 42501%', 'S1: zalogowany nie czyta ' || l);
    perform pg_temp.zakladam(pg_temp.wartosc(null, format('select count(*)::text from public.%I', l)) like 'ERR 42501%', 'S2: anon nie czyta ' || l);
    perform pg_temp.zakladam(pg_temp.serwis(format('select count(*)::text from public.%I', l)) like 'ERR 42501%', 'S3: service role nie czyta ' || l);
    perform pg_temp.zakladam((select c2.relrowsecurity from pg_class c2 where c2.oid = ('public.' || l)::regclass) and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = l), 'S4: RLS bez polityk ' || l);
  end loop;
  foreach l in array array['public.konkurs_wpis_otwarty(uuid)', 'public.konkurs_glosy(text)', 'public.konkurs_zdejmij_zgloszenie(uuid,boolean)'] loop
    perform pg_temp.zakladam(not has_function_privilege('authenticated', l::regprocedure, 'execute') and not has_function_privilege('anon', l::regprocedure, 'execute') and not has_function_privilege('service_role', l::regprocedure, 'execute'), 'S5: funkcja wewnętrzna niedostępna dla przeglądarki, anon i EF: ' || l);
  end loop;
  foreach l in array array['public.konkurs_zglos(uuid,boolean,text)', 'public.konkurs_lista(text)', 'public.konkurs_wynik(text)', 'public.konkurs_wybierz(uuid,text)'] loop
    perform pg_temp.zakladam(has_function_privilege('authenticated', l::regprocedure, 'execute') and not has_function_privilege('anon', l::regprocedure, 'execute'), 'S6: tylko zalogowani wołają ' || l);
  end loop;
  foreach l in array array['konkurs_wpis_otwarty', 'konkurs_glosy', 'konkurs_zdejmij_zgloszenie', 'konkurs_zglos', 'konkurs_lista', 'konkurs_wynik', 'konkurs_wybierz'] loop
    perform pg_temp.zakladam((select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = l and p.prosecdef and p.proconfig = array['search_path=""']) = 1, 'S7: security definer z pustym search_path: ' || l);
  end loop;
  perform pg_temp.zakladam((select start_at is null from public.konkursy where slug = sl) and (select koniec_at = timestamptz '2026-12-31 23:59:59+01' from public.konkursy where slug = sl), 'S8: konkurs w bazie nierozpoczęty, koniec 31.12.2026 23:59 (Europe/Warsaw)');
  perform pg_temp.zakladam((select pg_get_constraintdef(c2.oid) from pg_constraint c2 where c2.conname = 'moderacja_dziennik_rodzaj_check') like '%konkurs%', 'S9: dziennik moderacji przyjmuje rodzaj konkurs');

  wa_stary := pg_temp.wpis(a, now() - interval '30 days', true);
  wa1 := pg_temp.wpis(a, now() - interval '12 days', true);
  wa2 := pg_temp.wpis(a, now() - interval '11 days', true);
  wa_bez := pg_temp.wpis(a, now() - interval '11 days', false);
  we1 := pg_temp.wpis(e, now() - interval '10 days', true);
  wx1 := pg_temp.wpis(x, now() - interval '9 days', true);
  wm1 := pg_temp.wpis(m, now() - interval '9 days', true);

  /* Z: zgłoszenie */
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true)::text', wa1));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_NIE_ROZPOCZETY%', 'Z1: przed startem zgłosić nie można (' || left(w, 80) || ')');
  perform pg_temp.zakladam(pg_temp.wartosc(null, format('select public.konkurs_zglos(%L, true)::text', wa1)) like 'ERR 42501%', 'Z2: anon nie zgłasza');
  update public.konkursy set start_at = now() - interval '20 days', koniec_at = now() + interval '20 days' where slug = sl;
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, false)::text', wa1));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_BRAK_ZGODY%', 'Z3: bez zgody nie ma zgłoszenia (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, null)::text', wa1));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_BRAK_ZGODY%', 'Z4: zgoda null to brak zgody');
  w := pg_temp.wartosc(b_u, format('select public.konkurs_zglos(%L, true)::text', wa1));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_WPIS_NIE_TWOJ%', 'Z5: cudzego wpisu nie zgłosisz (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true)::text', wa_bez));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_WPIS_BEZ_ZDJECIA%', 'Z6: wpis bez zdjęcia nie wchodzi (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true)::text', wa_stary));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_WPIS_ZA_STARY%', 'Z7: wpis sprzed startu nie wchodzi (' || left(w, 80) || ')');
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true, ''nie-ma-takiego'')::text', wa1));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_NIE_ISTNIEJE%', 'Z8: nieznany konkurs');
  perform pg_temp.zakladam(pg_temp.wlasciciel(format('update public.wpisy set ukryty_at = now() where id = %L', wa1)) = 'ok', 'Z9: przygotowanie: ukryty wpis');
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true)::text', wa1));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_WPIS_BEZ_ZDJECIA%', 'Z10: ukryty wpis nie wchodzi');
  perform pg_temp.wlasciciel(format('update public.wpisy set ukryty_at = null where id = %L', wa1));
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true)::text', wa1));
  perform pg_temp.zakladam(w like '%"ok": true%' and w like '%"podmiana": false%', 'Z11: zgłoszenie przyjęte (' || left(w, 80) || ')');
  perform pg_temp.zakladam((select count(*) from public.konkurs_zgloszenia where athlete_id = a) = 1 and (select zgoda_at is not null from public.konkurs_zgloszenia where wpis_id = wa1), 'Z12: jedno zgłoszenie z czasem zgody');
  perform pg_temp.zakladam((select count(*) from public.achievements where athlete_id = a and badge_id = odz) = 1, 'Z13: odznaka za zgłoszenie po moderacji');
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true)::text', wa1));
  perform pg_temp.zakladam(w like '%"podmiana": false%' and (select count(*) from public.konkurs_zgloszenia where athlete_id = a) = 1 and (select count(*) from public.achievements where athlete_id = a and badge_id = odz) = 1, 'Z14: powtórne zgłoszenie tego samego wpisu nic nie zmienia');
  w := pg_temp.polecenie(a_u, format('insert into public.achievements (athlete_id, badge_id) values (%L, %L)', e, odz));
  perform pg_temp.zakladam((select count(*) from public.achievements where athlete_id = e and badge_id = odz) = 0, 'Z15: przeglądarka nie przyzna sobie ani innym odznaki konkursowej (' || left(w, 60) || ')');
  w := pg_temp.polecenie(e_u, format('insert into public.achievements (athlete_id, badge_id) values (%L, %L)', e, odz));
  perform pg_temp.zakladam((select count(*) from public.achievements where athlete_id = e and badge_id = odz) = 0, 'Z16: własna odznaka konkursowa z przeglądarki odrzucona (' || left(w, 60) || ')');
  w := pg_temp.wartosc(e_u, format('select public.konkurs_zglos(%L, true)::text', we1));
  perform pg_temp.zakladam(w like '%"ok": true%', 'Z17: konto z profilem prywatnym zgłasza zdjęcie (zgoda zamiast profilu publicznego)');
  perform pg_temp.zakladam((select is_public is false from public.athletes where id = e), 'Z18: profil autora zostaje prywatny');
  w := pg_temp.wartosc(x_u, format('select public.konkurs_zglos(%L, true)::text', wx1));
  perform pg_temp.zakladam(w like '%"ok": true%', 'Z19: trzecie zgłoszenie');
  w := pg_temp.wartosc(m_u, format('select public.konkurs_zglos(%L, true)::text', wm1));
  perform pg_temp.zakladam(w like '%"ok": true%', 'Z20: moderator też może zgłosić własne zdjęcie');

  /* V: głosy (brawa) */
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || wa1));
  perform pg_temp.zakladam(w like '%"moje": true%' and w like '%"ile": 1%', 'V1: brawo na zgłoszeniu starszym niż 7 dni działa (' || left(w, 60) || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || we1));
  perform pg_temp.zakladam(w like '%"moje": true%', 'V2: brawo na zgłoszeniu autora z profilem prywatnym działa (' || left(w, 60) || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || wa2));
  perform pg_temp.zakladam(w like '%"blad": "brak"%', 'V3: brawo na zwykłym wpisie starszym niż 7 dni nadal odrzucone (okno 7 dni bez zmian) (' || left(w, 60) || ')');
  w := pg_temp.wartosc(a_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || wa1));
  perform pg_temp.zakladam(w like '%"blad": "wlasne"%', 'V4: brawo na własne zdjęcie odrzucone');
  w := pg_temp.wartosc(x_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || wa1));
  perform pg_temp.zakladam(w like '%"ile": 2%', 'V5: drugie brawo od innej osoby (' || left(w, 60) || ')');
  insert into public.spolecznosc_brawa (kto, komu, klucz) values (c, a, 'p:' || wa1), (d, a, 'p:' || wa1), (f, a, 'p:' || wa1);
  w := pg_temp.wlasciciel(format('insert into public.spolecznosc_brawa (kto, komu, klucz) values (%L, %L, %L)', b, a, 'p:' || wa1));
  perform pg_temp.zakladam(w like 'ERR 23505%', 'V6: druga reakcja tej samej osoby na to samo zdjęcie niemożliwa (' || left(w, 40) || ')');
  w := pg_temp.wlasciciel(format('insert into public.spolecznosc_brawa (kto, komu, klucz) values (%L, %L, %L)', a, a, 'p:' || wa1));
  perform pg_temp.zakladam(w like 'ERR 23514%', 'V7: reakcja na własne zdjęcie niemożliwa nawet z pominięciem funkcji (' || left(w, 40) || ')');
  /* brawa starsze niż 30 dni: zwykłe znikają, konkursowe zostają */
  insert into public.spolecznosc_brawa (kto, komu, klucz, utworzono) values (x, a, 'p:' || wa2, now() - interval '40 days'), (x, e, 'p:' || we1, now() - interval '40 days');
  perform pg_temp.wartosc(m_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || wx1));
  perform pg_temp.zakladam(not exists (select 1 from public.spolecznosc_brawa where klucz = 'p:' || wa2), 'V8: stare brawo zwykłego wpisu nadal kasowane po 30 dniach');
  perform pg_temp.zakladam(exists (select 1 from public.spolecznosc_brawa where klucz = 'p:' || we1 and kto = x), 'V9: stare brawo zgłoszenia konkursowego zostaje');

  /* G: wynik głosów: konto z potwierdzonym mailem i treningiem */
  perform pg_temp.wlasciciel(format('delete from public.spolecznosc_brawa where klucz = %L and kto = %L', 'p:' || we1, x));
  insert into public.blokady (blokujacy_id, zablokowany_id) values (a, f);
  j := pg_temp.wartosc(m_u, format('select public.konkurs_wynik(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam((select (o->>'glosy')::int from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text) = 2, 'G1: wa1: tylko b i x (c bez potwierdzonego maila, d bez treningu, f zablokowany nie liczą się), było: ' || (select o->>'glosy' from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text));
  perform pg_temp.zakladam((select (o->>'glosy')::int from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = we1::text) = 1, 'G2: we1: tylko b (zgłoszenie z profilem prywatnym liczy się tak samo)');
  perform pg_temp.zakladam((select (o->>'miejsce')::int from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text) = 1, 'G3: najwięcej głosów = miejsce 1');
  update auth.users set email_confirmed_at = now() where id = c_u;
  j := pg_temp.wartosc(m_u, format('select public.konkurs_wynik(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam((select (o->>'glosy')::int from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text) = 3, 'G4: po potwierdzeniu maila głos c się liczy (trening ma)');
  update auth.users set email_confirmed_at = null where id = c_u;
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, external_type, logged_at, source, created_at) values (d, 8, '30:00', 'odpoczynek', 'Run', now(), 'manual', now()), (d, 8, '30:00', '__badge__x', 'Run', now(), 'manual', now()), (d, 0.5, '30:00', 'Spokojny', 'Run', now(), 'manual', now());
  j := pg_temp.wartosc(m_u, format('select public.konkurs_wynik(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam((select (o->>'glosy')::int from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text) = 2, 'G5a: odpoczynek, wpis odznaki i trening poniżej 1 km nie dają głosu d, było: ' || (select o->>'glosy' from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text));
  perform pg_temp.tr(d, 2, 'Spokojny', now() - interval '1 day');
  j := pg_temp.wartosc(m_u, format('select public.konkurs_wynik(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam((select (o->>'glosy')::int from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text) = 3, 'G5: po pierwszym prawdziwym treningu głos d się liczy, było: ' || (select o->>'glosy' from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text));
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select public.konkurs_wynik(%L)::text', sl)) like 'ERR %KONKURS_TYLKO_MODERATOR%', 'G6: wynik tylko dla moderatorów (zwykły zalogowany)');
  perform pg_temp.zakladam(pg_temp.wartosc(null, format('select public.konkurs_wynik(%L)::text', sl)) like 'ERR 42501%', 'G7: anon nie woła wyniku');
  perform set_config('request.jwt.claims', '', true);   /* sesja właściciela bez tokenu, jak SQL Filipa */
  perform pg_temp.zakladam(pg_temp.wl_wart(format('select public.konkurs_wynik(%L)::text', sl)) not like 'ERR %', 'G8: właściciel bazy (Filip w SQL) odczyta wynik');
  perform pg_temp.wlasciciel(format('update public.wpisy set ukryty_at = now() where id = %L', wx1));
  j := pg_temp.wartosc(m_u, format('select public.konkurs_wynik(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam(not exists (select 1 from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wx1::text), 'G9: wpis ukryty po zgłoszeniach nie bierze udziału w wyniku');
  perform pg_temp.wlasciciel(format('update public.wpisy set ukryty_at = null where id = %L', wx1));

  /* L: lista konkursowa */
  j := pg_temp.wartosc(b_u, format('select public.konkurs_lista(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam(j->>'stan' = 'trwa' and jsonb_array_length(j->'wpisy') = 4, 'L1: lista trwającego konkursu: 4 zgłoszenia, było: ' || coalesce(jsonb_array_length(j->'wpisy')::text, 'NULL'));
  perform pg_temp.zakladam((select o->'autor_nazwa' = 'null'::jsonb from jsonb_array_elements(j->'wpisy') o where o->>'wpis_id' = we1::text), 'L2: autor z profilem prywatnym bez nazwy na liście');
  perform pg_temp.zakladam((select o->>'moje_brawo' = 'true' from jsonb_array_elements(j->'wpisy') o where o->>'wpis_id' = we1::text), 'L3: lista pokazuje moje brawo');
  perform pg_temp.zakladam((select (o->>'glosy')::int = 3 from jsonb_array_elements(j->'wpisy') o where o->>'wpis_id' = wa1::text), 'L4: lista podaje liczbę głosów');
  perform pg_temp.zakladam(pg_temp.wartosc(null, format('select public.konkurs_lista(%L)::text', sl)) like 'ERR 42501%', 'L5: anon nie widzi listy');
  j := pg_temp.wartosc(a_u, format('select public.konkurs_lista(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam(j->>'moje_zgloszenie' = wa1::text, 'L6: lista wskazuje moje zgłoszenie');
  perform pg_temp.zakladam(j::text not like '%' || a::text || '%' and j::text not like '%' || e::text || '%', 'L7: lista nie podaje identyfikatorów profili autorów (ścieżka zdjęcia zawiera id konta jak w wpisy_osoby)');

  insert into public.blokady (blokujacy_id, zablokowany_id) values (b, x);
  j := pg_temp.wartosc(b_u, format('select public.konkurs_lista(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam(jsonb_array_length(j->'wpisy') = 3 and not exists (select 1 from jsonb_array_elements(j->'wpisy') o where o->>'wpis_id' = wx1::text), 'L8: lista pomija zgłoszenia zablokowanych w obie strony');
  delete from public.blokady where blokujacy_id = b and zablokowany_id = x;

  /* P: zdjęcie czytelne dla zalogowanych mimo profilu prywatnego, tylko dla zgłoszenia */
  fa1 := (select zdjecie_sciezka from public.wpisy where id = we1);
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select public.wpis_zdjecie_widoczne(%L)::text', fa1)) = 'true', 'P1: zdjęcie zgłoszenia prywatnego autora widzi zalogowany');
  perform pg_temp.zakladam(pg_temp.wartosc(null, format('select public.wpis_zdjecie_widoczne(%L)::text', fa1)) like 'ERR 42501%' or pg_temp.wartosc(null, format('select public.wpis_zdjecie_widoczne(%L)::text', fa1)) in ('false', 'NULL'), 'P2: anon nie widzi zdjęcia');
  perform pg_temp.wlasciciel(format('delete from public.konkurs_zgloszenia where wpis_id = %L', we1));
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select public.wpis_zdjecie_widoczne(%L)::text', fa1)) = 'false', 'P3: poza konkursem zdjęcie prywatnego autora dalej niewidoczne');
  insert into public.konkurs_zgloszenia (wpis_id, konkurs, athlete_id, zgoda_at) values (we1, sl, e, now());
  insert into public.blokady (blokujacy_id, zablokowany_id) values (b, e);
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select public.wpis_zdjecie_widoczne(%L)::text', fa1)) = 'false', 'P4: blokada w obie strony nadal chowa zdjęcie');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || we1));
  perform pg_temp.zakladam(w like '%"blad": "brak"%', 'P5: zablokowanemu autorowi nie da się dać brawa (' || left(w, 50) || ')');
  delete from public.blokady where blokujacy_id = b and zablokowany_id = e;

  /* T: termin: zamrożenie i okno wyświetlania */
  koniec := (select koniec_at from public.konkursy where slug = sl);
  update public.spolecznosc_brawa set utworzono = utworzono - interval '2 hours' where klucz like 'p:%';   /* dotychczasowe brawa „sprzed terminu” */
  update public.konkursy set koniec_at = now() - interval '1 hour', start_at = now() - interval '25 days' where slug = sl;
  w := pg_temp.wartosc(c_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || wa1));
  perform pg_temp.zakladam(w like '%"blad": "zamkniete"%', 'T1: po terminie brawo na zgłoszeniu zamrożone (dodanie) (' || left(w, 50) || ')');
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawo(%L)::text', 'p:' || wa1));
  perform pg_temp.zakladam(w like '%"blad": "zamkniete"%', 'T2: po terminie nie da się cofnąć brawa');
  perform pg_temp.zakladam(exists (select 1 from public.spolecznosc_brawa where kto = b and klucz = 'p:' || wa1), 'T3: zamrożone brawo zostało');
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true)::text', wa2));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_ZAMKNIETY%', 'T4: po terminie nie ma zgłoszeń ani podmiany (' || left(w, 60) || ')');
  insert into public.spolecznosc_brawa (kto, komu, klucz, utworzono) values (m, a, 'p:' || wa1, now() + interval '1 minute');
  j := pg_temp.wartosc(m_u, format('select public.konkurs_wynik(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam((j->>'zamkniety')::boolean and (select (o->>'glosy')::int from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text) = 3, 'T5: brawo oddane po terminie nie liczy się (3 głosy: b, x, d; c bez maila), było: ' || (select o->>'glosy' from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa1::text));
  w := pg_temp.wartosc(b_u, format('select public.spolecznosc_brawa_osoby(%L)::text', 'p:' || wa1));
  perform pg_temp.zakladam(w not like 'ERR %', 'T6: lista osób z brawami nadal działa po terminie (okno plus 7 dni)');
  update public.konkursy set koniec_at = now() - interval '8 days' where slug = sl;
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select public.wpis_zdjecie_widoczne(%L)::text', fa1)) = 'false', 'T7: 7 dni po terminie zdjęcie prywatnego autora znów niewidoczne');
  update public.konkursy set koniec_at = koniec where slug = sl;
  delete from public.spolecznosc_brawa where kto = m and klucz = 'p:' || wa1;

  /* R: podmiana zdjęcia zeruje głosy poprzedniego */
  w := pg_temp.wartosc(a_u, format('select public.konkurs_zglos(%L, true)::text', wa2));
  perform pg_temp.zakladam(w like '%"podmiana": true%', 'R1: podmiana przyjęta (' || left(w, 60) || ')');
  perform pg_temp.zakladam((select count(*) from public.konkurs_zgloszenia where athlete_id = a) = 1 and exists (select 1 from public.konkurs_zgloszenia where wpis_id = wa2) and not exists (select 1 from public.konkurs_zgloszenia where wpis_id = wa1), 'R2: jedno zgłoszenie na osobę: nowe zastąpiło stare');
  perform pg_temp.zakladam(not exists (select 1 from public.spolecznosc_brawa where klucz = 'p:' || wa1), 'R3: głosy podmienionego zdjęcia zerowane');
  perform pg_temp.zakladam((select count(*) from public.achievements where athlete_id = a and badge_id = odz) = 1, 'R4: odznaka po podmianie jedna');
  j := pg_temp.wartosc(m_u, format('select public.konkurs_wynik(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam((select (o->>'glosy')::int from jsonb_array_elements(j->'publicznosc') o where o->>'wpis_id' = wa2::text) = 0, 'R5: nowe zdjęcie zaczyna od zera');

  /* M: wybór trenerów */
  w := pg_temp.wartosc(b_u, format('select public.konkurs_wybierz(%L)::text', wx1));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_TYLKO_MODERATOR%', 'M1: zwykły zalogowany nie wybiera (' || left(w, 60) || ')');
  perform pg_temp.zakladam(pg_temp.wartosc(null, format('select public.konkurs_wybierz(%L)::text', wx1)) like 'ERR 42501%', 'M2: anon nie wybiera');
  w := pg_temp.wartosc(m_u, format('select public.konkurs_wybierz(%L)::text', wm1));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_WYBOR_WLASNE%', 'M3: moderator nie wybierze własnego zdjęcia (' || left(w, 60) || ')');
  w := pg_temp.wartosc(m_u, format('select public.konkurs_wybierz(%L)::text', wa_bez));
  perform pg_temp.zakladam(w like 'ERR %KONKURS_WYBOR_BRAK%', 'M4: wybrać można tylko zgłoszenie');
  w := pg_temp.wartosc(m_u, format('select public.konkurs_wybierz(%L, %L)::text', wx1, 'kadr i emocje'));
  perform pg_temp.zakladam(w like '%"ok": true%', 'M5: moderator wybiera (' || left(w, 60) || ')');
  perform pg_temp.zakladam((select count(*) from public.konkurs_zgloszenia where wybor_trenera_at is not null) = 1 and (select wybral_id = m from public.konkurs_zgloszenia where wpis_id = wx1), 'M6: jeden wybór, zapisany kto wybrał');
  perform pg_temp.zakladam((select count(*) from public.moderacja_dziennik where rodzaj = 'konkurs' and obiekt_id = wx1 and moderator_id = m and powod = 'kadr i emocje') = 1, 'M7: wybór w dzienniku moderacji');
  w := pg_temp.wartosc(m_u, format('select public.konkurs_wybierz(%L)::text', wa2));
  perform pg_temp.zakladam(w like '%"ok": true%' and (select count(*) from public.konkurs_zgloszenia where wybor_trenera_at is not null) = 1 and (select wpis_id = wa2 from public.konkurs_zgloszenia where wybor_trenera_at is not null), 'M8: nowy wybór zastępuje stary (jedno zwycięstwo)');
  perform pg_temp.zakladam((select count(*) from public.moderacja_dziennik where rodzaj = 'konkurs') = 2, 'M9: oba wybory w dzienniku');
  w := pg_temp.wlasciciel(format('update public.konkurs_zgloszenia set wybor_trenera_at = now() where wpis_id = %L', wx1));
  perform pg_temp.zakladam(w like 'ERR 23505%', 'M10: baza nie pozwoli na dwa wybory w jednym konkursie (' || left(w, 40) || ')');
  j := pg_temp.wartosc(m_u, format('select public.konkurs_wynik(%L)::text', sl))::jsonb;
  perform pg_temp.zakladam(j->'wybor_trenerow'->>'wpis_id' = wa2::text, 'M11: wynik pokazuje wybór trenerów');

  /* O: odznaka a wycofanie lub zdjęcie zdjęcia */
  w := pg_temp.wartosc(a_u, format('select public.wpis_usun(%L)::text', wa2));
  perform pg_temp.zakladam(w like '%"ok": true%' and not exists (select 1 from public.konkurs_zgloszenia where wpis_id = wa2), 'O1: autor wycofuje zgłoszone zdjęcie: zgłoszenie znika (' || left(w, 60) || ')');
  perform pg_temp.zakladam((select count(*) from public.achievements where athlete_id = a and badge_id = odz) = 1, 'O2: odznaka zostaje, gdy autor sam wycofa zdjęcie');
  w := pg_temp.wartosc(m_u, format('select public.wpis_usun(%L, %L)::text', wx1, 'regulamin'));
  perform pg_temp.zakladam(w like '%"moderacja": true%' and not exists (select 1 from public.konkurs_zgloszenia where wpis_id = wx1), 'O3: moderator usuwa zgłoszony wpis: zgłoszenie znika (' || left(w, 60) || ')');
  perform pg_temp.zakladam((select count(*) from public.achievements where athlete_id = x and badge_id = odz) = 0, 'O4: odznaka znika, gdy moderator usunie wpis');
  perform pg_temp.zakladam((select count(*) from public.moderacja_dziennik where rodzaj = 'wpis' and obiekt_id = wx1) = 1, 'O5: usunięcie przez moderatora w dzienniku jak dotąd');
  perform pg_temp.zakladam((select count(*) from public.achievements where athlete_id = e and badge_id = odz) = 1, 'O6: odznaka e (przyznana przez zgłoszenie) jest');
  w := pg_temp.wl_wart(format('select public.wpis_zdjecie_zdejmij(%L)::text', we1));
  perform pg_temp.zakladam(w like '%"zdjecie_zdjete": true%' and not exists (select 1 from public.konkurs_zgloszenia where wpis_id = we1), 'O7: zdjęcie zdjęte przez admina wypada z konkursu (' || left(w, 60) || ')');
  perform pg_temp.zakladam((select count(*) from public.achievements where athlete_id = e and badge_id = odz) = 0, 'O8: odznaka znika, gdy admin zdejmie zdjęcie');
  perform pg_temp.zakladam((select count(*) from public.wpisy where id = we1) = 1, 'O9: wpis po zdjęciu zdjęcia zostaje');
  w := pg_temp.wartosc(e_u, format('select public.wpis_usun(%L)::text', we1));
  perform pg_temp.zakladam(w like '%"ok": true%', 'O10: dotychczasowe usuwanie własnego wpisu działa');

  /* W: wycofanie odmawia przy danych (sprawdzane osobno przez KON_WYCOFANIE_Z_DANYMI), tu dalsze reguły */
  w := pg_temp.wlasciciel(format('update public.konkursy set start_at = now() + interval ''1 day'', koniec_at = now() where slug = %L', sl));
  perform pg_temp.zakladam(w like 'ERR 23514%', 'X1: start po końcu odrzucony przez CHECK');
  wa1 := pg_temp.wpis(e, now(), true); wa2 := pg_temp.wpis(e, now(), true);
  perform pg_temp.wlasciciel(format('insert into public.konkurs_zgloszenia (wpis_id, konkurs, athlete_id, zgoda_at) values (%L, %L, %L, now())', wa1, sl, e));
  w := pg_temp.wlasciciel(format('insert into public.konkurs_zgloszenia (wpis_id, konkurs, athlete_id, zgoda_at) values (%L, %L, %L, now())', wa2, sl, e));
  perform pg_temp.zakladam(w like 'ERR 23505%', 'X4: jedno zgłoszenie na osobę wymuszone bazą (' || left(w, 40) || ')');
  w := pg_temp.wlasciciel('insert into public.konkursy (slug, tytul, koniec_at, odznaka) values (''zly slug'', ''abc'', now(), ''konkurs-x'')');
  perform pg_temp.zakladam(w like 'ERR 23514%', 'X2: zły slug odrzucony');
  w := pg_temp.wlasciciel('insert into public.konkursy (slug, tytul, koniec_at, odznaka) values (''inny-konkurs'', ''abc'', now(), ''bieg-x'')');
  perform pg_temp.zakladam(w like 'ERR 23514%', 'X3: odznaka konkursu musi zaczynać się od konkurs-');

  perform set_config('test.wynik', format('TESTY KONKURSU ZIELONE: %s asercji', current_setting('test.n')), true);
end $T$;

select current_setting('test.wynik') as wynik;
