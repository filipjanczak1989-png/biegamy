-- Wpisy E1: część „przed” testu (runner: tools/wpisy-e1-test.sh). Jedna transakcja, zawsze wycofana. Pomocniki testowe, konta testowe z treningami i odczyt
-- wpisy_uprawnienia() każdego konta PRZED migracją 20261254; po migracji te same odczyty muszą być identyczne (wpisy_uprawnienia liczy już przez wpisy_uprawnienia_dla).
-- Zegar transakcji jest stały; treningi i wpisy „dzisiejsze” mają czas now() albo wcześniejszy o godziny, starsze o pełne dni (bez zależności od północy).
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

create temp table _e1_konta (lit text primary key, uid uuid, ath uuid) on commit drop;
create temp table _e1_przed (viewer uuid, sql text, wynik text) on commit drop;
delete from public.zgloszenia; delete from public.wpisy; delete from public.blokady;
do $B$
declare us uuid[]; v uuid; vid uuid; k integer := 0; v_lit text; s text;
begin
  select array_agg(q.user_id order by q.created_at) into us
    from (select distinct on (d.user_id) d.user_id, d.created_at from public.athletes d where d.user_id is not null order by d.user_id, d.created_at) q;
  if coalesce(array_length(us, 1), 0) < 5 then raise exception 'FAIL 0: potrzebne 5 kont z user_id'; end if;
  foreach v in array us[1:5] loop
    k := k + 1; v_lit := (array['a', 'b', 'c', 'd', 'e'])[k];
    select a.id into vid from public.athletes a where a.user_id = v order by a.created_at limit 1;
    insert into _e1_konta values (v_lit, v, vid);
  end loop;
  update public.athletes set is_public = true, created_at = now() - interval '10 days' where id in (select ath from _e1_konta);
  delete from public.training_logs where athlete_id in (select ath from _e1_konta);
  delete from public.notifications where athlete_id in (select ath from _e1_konta) or from_athlete_id in (select ath from _e1_konta);
  /* a, b, d: 3 dni treningowe (zdjęcia dostępne); c: 1 dzień (tylko tekst); e: bez treningów */
  for vid in select ath from _e1_konta where lit in ('a', 'b', 'd') loop
    for k in 2..4 loop perform pg_temp.tr(vid, 5, 'Spokojny', now() - (k || ' days')::interval, 'manual'); end loop;
  end loop;
  perform pg_temp.tr((select ath from _e1_konta where lit = 'c'), 5, 'Spokojny', now() - interval '2 days', 'manual');
  perform pg_temp.tr((select ath from _e1_konta where lit = 'e'), 0.5, 'Spokojny', now() - interval '2 days', 'manual');
  for v in select uid from _e1_konta loop
    foreach s in array array['select public.wpisy_uprawnienia()::text', format('select public.wpis_dodaj(%L)::text', '')] loop
      insert into _e1_przed values (v, s, pg_temp.wartosc(v, s));
    end loop;
  end loop;
  insert into _e1_przed values (null, 'select public.wpisy_uprawnienia()::text', pg_temp.wartosc(null, 'select public.wpisy_uprawnienia()::text'));
end $B$;
