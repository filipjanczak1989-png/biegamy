-- Wpisy E2: test migracji 20261256 (runner: tools/wpisy-e2-test.sh), jedna transakcja, zawsze wycofana. Pomocniki jak w teście E1.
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


create temp table _e2_konta (lit text primary key, uid uuid, ath uuid) on commit drop;
delete from public.zgloszenia; delete from public.wpisy; delete from public.blokady; delete from public.pliki_do_usuniecia;

do $T$
declare
  us uuid[]; v uuid; vid uuid; k integer := 0; w text; j jsonb; n integer;
  a uuid; a_u uuid; b_u uuid; p1 text; p_stary text; p_swiezy text; p_inny text; p_uzywany text; wa uuid; wu uuid; x uuid := gen_random_uuid();
begin
  if to_regprocedure('public.wpis_zdjecie_zdejmij(uuid)') is null then raise exception 'FAIL 0: brak funkcji wpis_zdjecie_zdejmij (bez wdrożenia: WE2_Z_MIGRACJA=1)'; end if;
  select array_agg(q.user_id order by q.created_at) into us
    from (select distinct on (d.user_id) d.user_id, d.created_at from public.athletes d where d.user_id is not null order by d.user_id, d.created_at) q;
  if coalesce(array_length(us, 1), 0) < 2 then raise exception 'FAIL 0: potrzebne 2 konta z user_id'; end if;
  foreach v in array us[1:2] loop
    k := k + 1;
    select a2.id into vid from public.athletes a2 where a2.user_id = v order by a2.created_at limit 1;
    insert into _e2_konta values ((array['a', 'b'])[k], v, vid);
  end loop;
  select ath, uid into a, a_u from _e2_konta where lit = 'a'; select uid into b_u from _e2_konta where lit = 'b';
  update public.athletes set is_public = true, created_at = now() - interval '10 days' where id in (select ath from _e2_konta);
  delete from public.training_logs where athlete_id in (select ath from _e2_konta);
  for k in 2..4 loop perform pg_temp.tr(a, 5, 'Spokojny', now() - (k || ' days')::interval, 'manual'); end loop;

  /* wpis ze zdjęciem jak z EF */
  p1 := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', p1);
  w := pg_temp.serwis(format('select public.wpis_dodaj_ze_zdjeciem(%L, %L, %L, %L)::text', a_u, 'Wpis ze zdjęciem', p1, 'claude-opus-5-5'));
  perform pg_temp.zakladam(w ~ '^[0-9a-f-]{36}$', 'P0: wpis ze zdjęciem (' || left(w, 80) || ')'); wa := w::uuid;

  /* A: zdejmowanie tylko przez właściciela */
  w := pg_temp.wartosc(a_u, format('select public.wpis_zdjecie_zdejmij(%L)::text', wa)); perform pg_temp.zakladam(w like 'ERR 42501%', 'A1: autor (authenticated) nie zdejmie (' || left(w, 60) || ')');
  w := pg_temp.wartosc(b_u, format('select public.wpis_zdjecie_zdejmij(%L)::text', wa)); perform pg_temp.zakladam(w like 'ERR 42501%', 'A2: inne konto nie zdejmie');
  w := pg_temp.wartosc(null, format('select public.wpis_zdjecie_zdejmij(%L)::text', wa)); perform pg_temp.zakladam(w like 'ERR 42501%', 'A3: anon nie zdejmie');
  w := pg_temp.serwis(format('select public.wpis_zdjecie_zdejmij(%L)::text', wa)); perform pg_temp.zakladam(w like 'ERR 42501%', 'A4: service role (EF) nie zdejmie');
  perform pg_temp.zakladam((select zdjecie_sciezka from public.wpisy where id = wa) = p1, 'A5: po odmowach zdjęcie nadal na miejscu');
  j := public.wpis_zdjecie_zdejmij(wa);
  perform pg_temp.zakladam(j ->> 'zdjecie_zdjete' = 'true' and j ->> 'plik_w_kolejce' = 'true' and j ->> 'wpis_id' = wa::text, 'A6: właściciel zdejmuje (' || j::text || ')');
  perform pg_temp.zakladam((select zdjecie_sciezka is null and zdjecie_status = 'odrzucone' and zdjecie_ocenil = 'admin' and zdjecie_ocena_at = now() and tresc = 'Wpis ze zdjęciem' from public.wpisy where id = wa),
    'A7: wpis zostaje, bez zdjęcia, status odrzucone, ocenił admin');
  perform pg_temp.zakladam((select count(*) from public.pliki_do_usuniecia where sciezka = p1 and powod = 'zdjecie_zdjete' and kubelek = 'wpisy-zdjecia') = 1, 'A8: plik w kolejce jako zdjecie_zdjete');
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select public.wpis_szczegol(%L)::text', wa)) <> 'NULL', 'A9: wpis dalej widoczny dla innych');
  perform pg_temp.zakladam(pg_temp.wartosc(b_u, format('select count(*)::text from storage.objects o where o.bucket_id = ''wpisy-zdjecia'' and o.name = %L', p1)) = '0', 'A10: zdjętego pliku nikt nie odczyta (nie czekając na sprzątanie)');
  begin perform public.wpis_zdjecie_zdejmij(wa); w := 'ok'; exception when others then w := sqlerrm; end;
  perform pg_temp.zakladam(w like 'WPIS_BEZ_ZDJECIA:%', 'A11: drugie zdjęcie = błąd (' || w || ')');
  begin perform public.wpis_zdjecie_zdejmij(x); w := 'ok'; exception when others then w := sqlerrm; end;
  perform pg_temp.zakladam(w like 'WPIS_NIE_ISTNIEJE:%', 'A12: nieistniejący wpis = błąd (' || w || ')');
  begin perform public.wpis_zdjecie_zdejmij(null); w := 'ok'; exception when others then w := sqlerrm; end;
  perform pg_temp.zakladam(w like 'WPIS_NIE_ISTNIEJE:%', 'A13: null = błąd');

  /* O: osierocone pliki do kolejki */
  delete from public.pliki_do_usuniecia;
  p_stary := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  p_swiezy := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  p_inny := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  p_uzywany := a_u::text || '/' || gen_random_uuid()::text || '.jpg';
  insert into storage.objects (bucket_id, name, created_at) values ('wpisy-zdjecia', p_stary, now() - interval '2 hours'), ('wpisy-zdjecia', p_swiezy, now() - interval '50 minutes'),
    ('profile-posts', p_inny, now() - interval '2 hours'), ('wpisy-zdjecia', p_uzywany, now() - interval '2 hours');
  w := pg_temp.serwis(format('select public.wpis_dodaj_ze_zdjeciem(%L, %L, %L, %L)::text', a_u, 'Drugi', p_uzywany, 'claude-opus-5-5'));
  perform pg_temp.zakladam(w ~ '^[0-9a-f-]{36}$', 'O0: wpis do starego pliku (' || left(w, 80) || ')'); wu := w::uuid;
  n := public.wpisy_zdjecia_osierocone();
  perform pg_temp.zakladam(n = 1 and (select count(*) from public.pliki_do_usuniecia) = 1
    and exists (select 1 from public.pliki_do_usuniecia where sciezka = p_stary and powod = 'osierocony' and kubelek = 'wpisy-zdjecia'),
    'O1: tylko stary plik bez wpisu (świeży, używany i z innego kubełka zostają) (' || n || ')');
  perform pg_temp.zakladam(public.wpisy_zdjecia_osierocone() = 0 and (select count(*) from public.pliki_do_usuniecia) = 1, 'O2: drugie wywołanie nic nie dubluje');
  perform pg_temp.zakladam(not exists (select 1 from public.pliki_do_usuniecia where sciezka = p1), 'O3: plik zdjęty wcześniej, ale już nie w kubełku, nie wraca (brak obiektu)');
  w := pg_temp.wartosc(a_u, 'select public.wpisy_zdjecia_osierocone()::text'); perform pg_temp.zakladam(w like 'ERR 42501%', 'O4: zalogowany nie woła');
  w := pg_temp.wartosc(null, 'select public.wpisy_zdjecia_osierocone()::text'); perform pg_temp.zakladam(w like 'ERR 42501%', 'O5: anon nie woła');
  w := pg_temp.serwis('select public.wpisy_zdjecia_osierocone()::text'); perform pg_temp.zakladam(w like 'ERR 42501%', 'O6: service role nie woła');

  /* C: cron */
  perform pg_temp.zakladam((select count(*) from cron.job where jobname = 'wpisy-zdjecia-sprzatanie' and schedule = '*/15 * * * *' and active
    and command like '%public.wpisy_zdjecia_osierocone()%' and command like '%/functions/v1/wpisy-zdjecia-sprzatanie''%'
    and command like '%''x-push-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''push_hook_secret'')%') = 1, 'C1: cron co 15 min: osierocone, potem EF z sekretem z Vault');
  perform pg_temp.zakladam(position('osierocone' in (select command from cron.job where jobname = 'wpisy-zdjecia-sprzatanie')) < position('net.http_post' in (select command from cron.job where jobname = 'wpisy-zdjecia-sprzatanie')),
    'C2: najpierw kolejka osieroconych, potem sprzątanie');
end $T$;

create temp table _we2_wynik on commit drop as select 'TESTY WPISOW E2 ZIELONE: ' || current_setting('test.n') || ' asercji (zdejmowanie tylko przez właściciela, kolejka, osierocone, cron)' as komunikat;
select komunikat from _we2_wynik;
