-- Test 20261290 usuwanie konta: dane społeczności (runner: tools/usuwanie-spolecznosc-test.sh). Jedna transakcja, zawsze wycofana.
-- Konta biorę z bazy w chwili testu (dwa najstarsze konta zawodników niebędące trenerami; lokalnie są to konta z atrapy); wiersze próbne giną przy rollback.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.polecenie(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin execute p_sql; w := 'ok'; exception when others then w := 'ERR ' || sqlstate || ' ' || sqlerrm; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.ile(p_tekst text, p_wzor text) returns integer language sql immutable as $f$
  select (length(p_tekst) - length(replace(p_tekst, p_wzor, ''))) / length(p_wzor);
$f$;
do $t$
declare
  a uuid; b uuid; ath_a uuid; ath_b uuid; trener uuid; src text; w text; linia text;
  wpis_a uuid; wpis_b uuid; kom_a_u_b uuid; kom_b_u_a uuid; kom_b_u_b uuid; plik_a text; plik_b text; kotwica integer;
begin
  select x.user_id, x.id into a, ath_a from public.athletes x
   where x.user_id is not null and x.full_name is distinct from 'Usunięty użytkownik'
     and not exists (select 1 from public.coaches c where c.id = x.user_id)
   order by x.created_at limit 1;
  select x.user_id, x.id into b, ath_b from public.athletes x
   where x.user_id is not null and x.user_id is distinct from a and x.full_name is distinct from 'Usunięty użytkownik'
     and not exists (select 1 from public.coaches c where c.id = x.user_id)
   order by x.created_at limit 1;
  select c.id into trener from public.coaches c limit 1;
  perform pg_temp.zakladam(a is not null and b is not null and a is distinct from b and trener is not null, 'S0 są dwa konta zawodników niebędące trenerami i trener');

  select p.prosrc into src from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure;
  kotwica := position('UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;' in src);
  foreach linia in array array[
    'DELETE FROM public.komentarze_zgloszenia WHERE zglaszajacy_id = v_athlete_id;',
    'DELETE FROM public.zgloszenia            WHERE zglaszajacy_id = v_athlete_id;',
    'DELETE FROM public.wpisy_komentarze      WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.wpisy                 WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.spolecznosc_brawa     WHERE kto = v_athlete_id OR komu = v_athlete_id;',
    'DELETE FROM public.blokady               WHERE blokujacy_id = v_athlete_id OR zablokowany_id = v_athlete_id;',
    'DELETE FROM public.prosby_trenera        WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.moderatorzy           WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.wpisy_zdjecia_log     WHERE athlete_id = v_athlete_id;',
    'DELETE FROM public.czeslaw_zgloszenia    WHERE kto = v_uid;',
    'DELETE FROM public.czeslaw_testerzy      WHERE user_id = v_uid;'] loop
    perform pg_temp.zakladam(pg_temp.ile(src, linia) = 1 and position(linia in src) < kotwica, 'S1 linia w funkcji dokładnie raz i przed kotwicą client_errors: ' || linia);
  end loop;
  perform pg_temp.zakladam(position('SELECT id' in src) < position('DELETE FROM public.komentarze_zgloszenia' in src)
     and position('DELETE FROM public.czeslaw_testerzy' in src) < position('UPDATE public.athletes SET' in src),
     'S2 blok stoi po odczycie v_athlete_id i przed anonimizacją wiersza athletes');
  perform pg_temp.zakladam((select p.prosecdef and p.proconfig = array['search_path=pg_catalog, public']
     and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('public', p.oid, 'execute')
     from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure),
     'S3 security definer, search_path i uprawnienia bez zmian');

  plik_a := a::text || '/' || gen_random_uuid()::text || '.jpg';
  plik_b := b::text || '/' || gen_random_uuid()::text || '.jpg';
  insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at)
    values (ath_a, 'test 650 wpis A', plik_a, 'zatwierdzone', 'admin', now()) returning id into wpis_a;
  insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at)
    values (ath_b, 'test 650 wpis B', plik_b, 'zatwierdzone', 'admin', now()) returning id into wpis_b;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wpis_b, ath_a, 'test 650 A pod B') returning id into kom_a_u_b;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wpis_a, ath_b, 'test 650 B pod A') returning id into kom_b_u_a;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc) values (wpis_b, ath_b, 'test 650 B pod B') returning id into kom_b_u_b;
  insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod) values (ath_a, wpis_b, 'spam'), (ath_b, wpis_a, 'spam');
  insert into public.komentarze_zgloszenia (zglaszajacy_id, komentarz_id, powod) values (ath_a, kom_b_u_b, 'spam'), (ath_b, kom_a_u_b, 'spam');
  insert into public.spolecznosc_brawa (kto, komu, klucz) values (ath_a, ath_b, 'test-650-a-dla-b'), (ath_b, ath_a, 'test-650-b-dla-a');
  insert into public.blokady (blokujacy_id, zablokowany_id) values (ath_a, ath_b), (ath_b, ath_a) on conflict do nothing;
  insert into public.prosby_trenera (athlete_id, coach_id, status, rozpatrzono) values (ath_a, trener, 'wycofana', now()), (ath_b, trener, 'wycofana', now());
  insert into public.moderatorzy (athlete_id) values (ath_a), (ath_b) on conflict do nothing;
  insert into public.wpisy_zdjecia_log (athlete_id, wynik) values (ath_a, 'zatwierdzone'), (ath_b, 'zatwierdzone');
  insert into public.czeslaw_testerzy (user_id) values (a), (b) on conflict do nothing;
  insert into public.czeslaw_zgloszenia (kto, rola, tryb, zrodlo, odpowiedz) values (a, 'tester', 'ogolny', 'mozg', 'test 650'), (b, 'tester', 'ogolny', 'mozg', 'test 650');
  perform pg_temp.zakladam((select count(*) from public.wpisy where athlete_id = ath_a) >= 1 and (select count(*) from public.spolecznosc_brawa where kto = ath_a or komu = ath_a) >= 2
     and (select count(*) from public.czeslaw_zgloszenia where kto = a) >= 1, 'S4 przed wywołaniem konto A ma dane społeczności');

  w := pg_temp.polecenie(a, 'select public.delete_my_account()');
  perform pg_temp.zakladam(w is not distinct from 'ok', 'S5 delete_my_account przeszło, było: ' || coalesce(w, 'NULL'));

  perform pg_temp.zakladam((select count(*) from public.wpisy where athlete_id = ath_a) = 0, 'S6 wpisy konta A: 0');
  perform pg_temp.zakladam((select count(*) from public.wpisy_komentarze where athlete_id = ath_a) = 0, 'S7 komentarze konta A (także pod cudzym wpisem): 0');
  perform pg_temp.zakladam(not exists (select 1 from public.wpisy_komentarze where id = kom_b_u_a), 'S8 komentarz B pod wpisem A znika razem z wpisem');
  perform pg_temp.zakladam(exists (select 1 from public.pliki_do_usuniecia where kubelek = 'wpisy-zdjecia' and sciezka = plik_a and powod = 'wpis_usuniety'),
     'S9 zdjęcie wpisu A stoi w kolejce kasowania plików');
  perform pg_temp.zakladam((select count(*) from public.zgloszenia where zglaszajacy_id = ath_a or wpis_id = wpis_a) = 0
     and (select count(*) from public.komentarze_zgloszenia where zglaszajacy_id = ath_a or komentarz_id = kom_a_u_b) = 0, 'S10 zgłoszenia konta A i zgłoszenia jego treści: 0');
  perform pg_temp.zakladam((select count(*) from public.spolecznosc_brawa where kto = ath_a or komu = ath_a) = 0, 'S11 brawa dane i otrzymane przez A: 0');
  perform pg_temp.zakladam((select count(*) from public.blokady where blokujacy_id = ath_a or zablokowany_id = ath_a) = 0, 'S12 blokady z udziałem A: 0');
  perform pg_temp.zakladam((select count(*) from public.prosby_trenera where athlete_id = ath_a) = 0 and (select count(*) from public.moderatorzy where athlete_id = ath_a) = 0
     and (select count(*) from public.wpisy_zdjecia_log where athlete_id = ath_a) = 0, 'S13 prośby o trenera, rola moderatora i dziennik zdjęć konta A: 0');
  perform pg_temp.zakladam((select count(*) from public.czeslaw_zgloszenia where kto = a) = 0 and (select count(*) from public.czeslaw_testerzy where user_id = a) = 0,
     'S14 zgłoszenia i wpis testera Czesława konta A: 0');

  perform pg_temp.zakladam(exists (select 1 from public.wpisy where id = wpis_b) and exists (select 1 from public.wpisy_komentarze where id = kom_b_u_b)
     and not exists (select 1 from public.pliki_do_usuniecia where sciezka = plik_b), 'S15 wpis B, jego komentarz i zdjęcie nietknięte');
  perform pg_temp.zakladam((select count(*) from public.prosby_trenera where athlete_id = ath_b) >= 1 and exists (select 1 from public.moderatorzy where athlete_id = ath_b)
     and (select count(*) from public.wpisy_zdjecia_log where athlete_id = ath_b) >= 1 and (select count(*) from public.czeslaw_zgloszenia where kto = b) >= 1
     and exists (select 1 from public.czeslaw_testerzy where user_id = b), 'S16 pozostałe dane konta B nietknięte');
  perform pg_temp.zakladam((select x.full_name from public.athletes x where x.id = ath_a) is not distinct from 'Usunięty użytkownik', 'S17 konto A zanonimizowane (funkcja przeszła całą treść)');
  raise exception 'TESTY USUWANIE SPOLECZNOSC ZIELONE: % asercji (transakcja wycofana)', current_setting('test.n');
end $t$;
