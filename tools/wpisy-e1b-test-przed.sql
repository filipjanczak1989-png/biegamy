-- Wpisy E1b: część „przed” testu (runner: tools/wpisy-e1b-test.sh). Jedna transakcja, zawsze wycofana. Pomocniki, konta a–e, wpisy ze zdjęciami i odczyt
-- spolecznosc_tablica / wpisy_osoby / wpis_szczegol każdego konta w 5 sytuacjach PRZED migracją 20261255; po migracji odczyty bez pola zdjecie_sciezka muszą być identyczne.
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

create temp table _e1b_konta (lit text primary key, uid uuid, ath uuid) on commit drop;
create temp table _e1b_w (nazwa text primary key, id uuid, sciezka text) on commit drop;
create temp table _e1b_przed (syt integer, kto text, sql text, wynik text) on commit drop;
create or replace function pg_temp.bez_zdj(j jsonb) returns jsonb language plpgsql immutable as $f$
declare w jsonb; k text; v jsonb;
begin
  if jsonb_typeof(j) = 'object' then
    w := '{}'::jsonb;
    for k, v in select * from jsonb_each(j) loop if k <> 'zdjecie_sciezka' then w := w || jsonb_build_object(k, pg_temp.bez_zdj(v)); end if; end loop;
    return w;
  elsif jsonb_typeof(j) = 'array' then
    return coalesce((select jsonb_agg(pg_temp.bez_zdj(x.v) order by x.o) from jsonb_array_elements(j) with ordinality x(v, o)), '[]'::jsonb);
  end if;
  return j;
end $f$;
create or replace function pg_temp.plik(p_uid uuid) returns text language plpgsql as $f$
declare s text := p_uid::text || '/' || gen_random_uuid()::text || '.jpg';
begin
  insert into storage.objects (bucket_id, name) values ('wpisy-zdjecia', s);
  return s;
end $f$;
/* sytuacje widoczności wpisu W1 (konto a): 1 zwykła, 2 blokady (e blokuje a, a blokuje d), 3 W1 ukryty, 4 profil a prywatny (trener t widzi tekst), 5 zdjęcie W1 zdjęte przez admina */
create or replace function pg_temp.sytuacja(p_nr integer) returns void language plpgsql as $f$
declare v_a uuid := (select ath from _e1b_konta where lit = 'a'); v_w1 uuid := (select id from _e1b_w where nazwa = 'W1');
begin
  delete from public.blokady;
  update public.athletes set is_public = true where id in (select ath from _e1b_konta where ath is not null);
  update public.wpisy set ukryty_at = null where id = v_w1;
  update public.wpisy set zdjecie_sciezka = (select sciezka from _e1b_w where nazwa = 'W1'), zdjecie_status = 'zatwierdzone', zdjecie_ocenil = 'model:claude-opus-5-5', zdjecie_ocena_at = now()
   where id = v_w1 and zdjecie_sciezka is null;
  if p_nr = 2 then
    insert into public.blokady (blokujacy_id, zablokowany_id) values ((select ath from _e1b_konta where lit = 'e'), v_a), (v_a, (select ath from _e1b_konta where lit = 'd'));
  elsif p_nr = 3 then update public.wpisy set ukryty_at = now() where id = v_w1;
  elsif p_nr = 4 then update public.athletes set is_public = false where id = v_a;
  elsif p_nr = 5 then update public.wpisy set zdjecie_sciezka = null, zdjecie_status = 'odrzucone', zdjecie_ocenil = 'admin', zdjecie_ocena_at = now() where id = v_w1;
  end if;
end $f$;
create or replace function pg_temp.zapytania() returns setof text language sql as $f$
  select 'select public.spolecznosc_tablica(null::timestamptz, null::text, 50)::text'
  union all select format('select public.wpisy_osoby(%L, 50)::text', ath) from _e1b_konta where lit in ('a', 'b', 'd')
  union all select format('select public.wpis_szczegol(%L)::text', id) from _e1b_w
$f$;

delete from public.zgloszenia; delete from public.wpisy; delete from public.blokady;
do $B$
declare us uuid[]; v uuid; vid uuid; k integer := 0; v_lit text; v_t uuid; s text; r record; q text; w text;
begin
  select array_agg(q.user_id order by q.created_at) into us
    from (select distinct on (d.user_id) d.user_id, d.created_at from public.athletes d where d.user_id is not null order by d.user_id, d.created_at) q;
  if coalesce(array_length(us, 1), 0) < 5 then raise exception 'FAIL 0: potrzebne 5 kont z user_id'; end if;
  select c.id into v_t from public.coaches c where not (c.id = any (us[1:5])) order by c.id limit 1;
  if v_t is null then raise exception 'FAIL 0: potrzebny trener spoza kont a–e'; end if;
  foreach v in array us[1:5] loop
    k := k + 1; v_lit := (array['a', 'b', 'c', 'd', 'e'])[k];
    select a.id into vid from public.athletes a where a.user_id = v order by a.created_at limit 1;
    insert into _e1b_konta values (v_lit, v, vid);
  end loop;
  insert into _e1b_konta values ('t', v_t, null);
  update public.athletes set is_public = true, created_at = now() - interval '10 days' where id in (select ath from _e1b_konta where ath is not null);
  update public.athletes set coach_id = v_t where id = (select ath from _e1b_konta where lit = 'a');
  delete from public.training_logs where athlete_id in (select ath from _e1b_konta where ath is not null);
  delete from public.notifications where athlete_id in (select ath from _e1b_konta where ath is not null) or from_athlete_id in (select ath from _e1b_konta where ath is not null);
  for vid in select ath from _e1b_konta where lit in ('a', 'b', 'c', 'd', 'e') loop
    for k in 2..4 loop perform pg_temp.tr(vid, 5, 'Spokojny', now() - (k || ' days')::interval, 'manual'); end loop;
  end loop;
  /* W1: a, zdjęcie zatwierdzone; W2: a, sam tekst; W3: b, zdjęcie zdjęte przez admina; W4: d, zdjęcie odrzucone przez model (bez ścieżki); W5: d, zdjęcie zatwierdzone */
  for r in select * from (values ('W1', 'a', true), ('W2', 'a', false), ('W3', 'b', true), ('W4', 'd', false), ('W5', 'd', true)) x(nazwa, lit, ze_zdj) loop
    select uid into v from _e1b_konta where lit = r.lit;
    if r.ze_zdj then
      s := pg_temp.plik(v);
      perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
      execute 'set local role service_role';
      execute format('select public.wpis_dodaj_ze_zdjeciem(%L, %L, %L, %L)::text', v, 'Wpis ' || r.nazwa, s, 'claude-opus-5-5') into w;
      execute 'reset role';
      insert into _e1b_w values (r.nazwa, w::uuid, s);
    else
      insert into public.wpisy (athlete_id, tresc) values ((select ath from _e1b_konta where lit = r.lit), 'Wpis ' || r.nazwa) returning id into vid;
      insert into _e1b_w values (r.nazwa, vid, null);
    end if;
  end loop;
  /* komentarze pod W1 i W3 (4 pod każdym; szczegół pokazuje 3 ostatnie), żeby porównanie „przed/po” obejmowało też tę część odczytu */
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc, created_at)
  select w.id, k.ath, 'Komentarz ' || k.lit || ' ' || w.nazwa, now() - ((row_number() over (order by w.nazwa, k.lit)) || ' minutes')::interval
    from _e1b_w w cross join _e1b_konta k where w.nazwa in ('W1', 'W3') and k.lit in ('b', 'c', 'd', 'e');
  update public.wpisy set zdjecie_sciezka = null, zdjecie_status = 'odrzucone', zdjecie_ocenil = 'admin', zdjecie_ocena_at = now() where id = (select id from _e1b_w where nazwa = 'W3');
  update public.wpisy set zdjecie_status = 'odrzucone', zdjecie_ocenil = 'model:claude-opus-5-5', zdjecie_ocena_at = now() where id = (select id from _e1b_w where nazwa = 'W4');
  for k in 1..5 loop
    perform pg_temp.sytuacja(k);
    for r in select lit, uid from _e1b_konta union all select 'anon', null loop
      for q in select * from pg_temp.zapytania() loop
        insert into _e1b_przed values (k, r.lit, q, pg_temp.wartosc(r.uid, q));
      end loop;
    end loop;
  end loop;
end $B$;
