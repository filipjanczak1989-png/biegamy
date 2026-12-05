-- Wpisy C3: część „przed” testu (runner: tools/wpisy-c3-test.sh). Jedna transakcja, zawsze wycofana. Najpierw pomocniki testowe, potem odczyt stanu STARYCH widoków, polityk i funkcji (przed migracją 20261252)
-- dla czterech kont; po migracji, przy zerowej liczbie blokad, te same odczyty muszą być identyczne (regresja starych ścieżek). Zegar transakcji jest stały.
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
/* spolecznosc_zdarzenie jest wewnętrzna (bez EXECUTE dla przeglądarki): wołamy ją jako właściciel, ale z tożsamością pytającego w tokenie (auth.uid()) */
create or replace function pg_temp.wartosc_wl(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  begin execute p_sql into w; w := coalesce(w, 'NULL');
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  return w;
end $f$;
create or replace function pg_temp.odczyt(p_uid uuid, p_sql text) returns text language plpgsql as $f$
begin
  if p_sql like '%spolecznosc_zdarzenie%' then return pg_temp.wartosc_wl(p_uid, p_sql); end if;
  return pg_temp.wartosc(p_uid, p_sql);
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
create or replace function pg_temp.waw(p_d date, p_t time) returns timestamptz language sql as $f$ select (p_d + p_t) at time zone 'Europe/Warsaw' $f$;
create or replace function pg_temp.tr(p_ath uuid, p_km numeric, p_typ text, p_kiedy timestamptz, p_src text) returns void language plpgsql as $f$
begin
  insert into public.training_logs (athlete_id, distance_km, duration, training_type, external_type, logged_at, source, created_at)
  values (p_ath, p_km, '30:00', p_typ, 'Run', p_kiedy, p_src, p_kiedy);
end $f$;
create or replace function pg_temp.ma(p_tablica jsonb, p_klucz text) returns jsonb language sql as $f$
  select e from jsonb_array_elements(coalesce(p_tablica -> 'zdarzenia', '[]'::jsonb)) e where e ->> 'klucz' = p_klucz limit 1
$f$;

create temp table _c3_przed (viewer uuid, nazwa text, sql text, wynik text) on commit drop;
delete from public.zgloszenia; delete from public.wpisy; delete from public.blokady;
do $B$
declare us uuid[]; v uuid; s text; vid uuid; t text;
begin
  select array_agg(q.user_id order by q.created_at) into us
    from (select distinct on (d.user_id) d.user_id, d.created_at from public.athletes d where d.user_id is not null order by d.user_id, d.created_at) q;
  if coalesce(array_length(us, 1), 0) < 4 then raise exception 'FAIL 0: potrzebne 4 konta z user_id'; end if;
  foreach v in array us[1:4] loop
    select a.id into vid from public.athletes a where a.user_id = v order by a.created_at limit 1;
    foreach t in array array['public.public_athletes', 'public.public_training_logs', 'public.achievements', 'public.follows', 'public.friendships', 'public.peer_messages', 'public.log_comments', 'public.duels'] loop
      insert into _c3_przed values (v, 'lista', format('select count(*)::text || '':'' || md5(coalesce(string_agg(x.id::text, '','' order by x.id::text), '''')) from %s x', t),
        pg_temp.wartosc(v, format('select count(*)::text || '':'' || md5(coalesce(string_agg(x.id::text, '','' order by x.id::text), '''')) from %s x', t)));
    end loop;
    foreach s in array array['select coalesce(string_agg(public.obserwujacy_liczba(x.id)::text, '','' order by x.id::text), '''') from public.public_athletes x',
                             'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text', 'select public.spolecznosc_dzis()::text',
                             format('select public.wpisy_osoby(%L)::text', vid)] loop
      insert into _c3_przed values (v, 'funkcja', s, pg_temp.wartosc(v, s));
    end loop;
  end loop;
end $B$;
