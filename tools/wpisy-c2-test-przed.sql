-- Wpisy C2: część „przed” testu (runner: tools/wpisy-c2-test.sh). Jedna transakcja, zawsze wycofana. Najpierw pomocniki testowe, potem odczyt stanu STARYCH funkcji tablicy
-- (przed migracją 20261251) dla czterech kont; po migracji test porównuje te same odczyty bajt w bajt (regresja kluczy t:, z:, u:, o:, „Dziś”, listy braw).
-- Zegar transakcji jest stały (now() w jednej transakcji), więc okna „7 dni” i „24 h” są te same przed i po.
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

create temp table _c2_przed (viewer uuid, nazwa text, sql text, wynik text) on commit drop;
-- czysty stan wpisów i blokad w tej transakcji: odczyt przed i po dotyczy tych samych danych
delete from public.zgloszenia; delete from public.wpisy; delete from public.blokady;
do $B$
declare us uuid[]; v uuid; k text; s text; kl text[];
begin
  select array_agg(q.user_id order by q.created_at) into us
    from (select distinct on (d.user_id) d.user_id, d.created_at from public.athletes d where d.user_id is not null order by d.user_id, d.created_at) q;
  if coalesce(array_length(us, 1), 0) < 4 then raise exception 'FAIL 0: potrzebne 4 konta z user_id'; end if;
  foreach v in array us[1:4] loop
    foreach s in array array['select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text', 'select public.spolecznosc_tablica(null, null, 50, ''obserwowani'')::text',
                             'select public.spolecznosc_tablica(null, null, 3, ''wszyscy'')::text', 'select public.spolecznosc_dzis()::text'] loop
      insert into _c2_przed values (v, 'lista', s, pg_temp.wartosc(v, s));
    end loop;
  end loop;
  select array_agg(distinct e ->> 'klucz') into kl
    from (select jsonb_array_elements(pg_temp.wartosc(us[1], 'select public.spolecznosc_tablica(null, null, 50, ''wszyscy'')::text')::jsonb -> 'zdarzenia') e) q;
  foreach k in array coalesce(kl, array[]::text[]) loop
    foreach v in array us[1:2] loop
      foreach s in array array[format('select coalesce(jsonb_agg(to_jsonb(z)), ''[]''::jsonb)::text from public.spolecznosc_zdarzenie(%L) z', k), format('select public.spolecznosc_brawa_osoby(%L)::text', k)] loop
        insert into _c2_przed values (v, 'klucz', s, pg_temp.odczyt(v, s));
      end loop;
    end loop;
  end loop;
  foreach s in array array['select public.spolecznosc_brawa_osoby(''t:nie-uuid'')::text', 'select public.spolecznosc_brawa_osoby(null)::text', 'select coalesce(jsonb_agg(to_jsonb(z)), ''[]''::jsonb)::text from public.spolecznosc_zdarzenie(''p:nie-uuid'') z'] loop
    insert into _c2_przed values (us[1], 'zle', s, pg_temp.odczyt(us[1], s));
  end loop;
end $B$;
