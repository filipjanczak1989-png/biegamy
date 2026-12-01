-- Test uprawnień „cudzy trening” (blizna-447). Jedna transakcja, zawsze wycofana (runner: tools/szczegol-obcy-test.sh). Bez migracji: sprawdza bazę taką, jaka jest.
-- Konta (istniejące, nic nie zostaje po rollback): A z profilem publicznym i trenerem, X obcy (ani A, ani trener A).
-- Sprawdza, że obcy NIE przeczyta zapytaniem: tabeli treningów (tętno, opis, notatki trenera), zapisanych szczegółów z zegarka ani kształtu trasy;
-- widok publiczny oddaje wyłącznie pola jawne; anon nie czyta nic; właściciel i trener dalej czytają.
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $f$;
create or replace function pg_temp.pytaj(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  if p_uid is null then execute 'set local role anon'; else perform pg_temp.jako(p_uid); end if;
  begin execute p_sql into w; exception when others then w := 'BLAD ' || sqlstate; end;
  execute 'reset role';
  return coalesce(w, 'null');
end $f$;

do $T$
declare a uuid; a_u uuid; c_u uuid; x_u uuid; log_a uuid; w text; kol text; byl_publiczny boolean;
begin
  select d.id, d.user_id, d.coach_id, d.is_public into a, a_u, c_u, byl_publiczny from public.athletes d
   where d.user_id is not null and d.coach_id is not null and d.coach_id <> d.user_id order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak zawodnika z trenerem'; end if;
  select q.user_id into x_u from public.athletes q
   where q.user_id is not null and q.id <> a and q.user_id <> c_u and q.coach_id is distinct from c_u and q.coach_id is distinct from a_u order by q.created_at limit 1;
  if x_u is null then raise exception 'FAIL 0: brak obcego konta'; end if;

  update public.athletes set is_public = true, hr_public = true where id = a;   -- najgorszy przypadek: profil publiczny, tętno „widoczne”
  insert into public.training_logs (athlete_id, distance_km, duration, pace, heart_rate, comment, coach_comment, training_type, logged_at, source, external_source, external_id, cadence, elevation_gain)
    values (a, 8, '40:00', '5:00', 151, 'opis prywatny testu', 'notatka trenera testu', 'Spokojny', now() - interval '1 hour', 'intervals', 'intervals', 'i990000001', 172, 54) returning id into log_a;
  insert into public.intervals_activities (athlete_id, intervals_activity_id, linked_training_log_id, start_date_local, raw_data)
    values (a, 'i990000001', log_a, now() - interval '1 hour', '{"ok":true,"v":3,"series":{"hr":[150]}}'::jsonb);
  insert into public.trasy (log_id, athlete_id, ksztalt, ksztalt_pub, dystans_m) values (log_a, a, '??_ibE_ibE', '??_ibE_ibE', 8000);

  -- obcy: tabela treningów zamknięta (żadnego wiersza, więc ani tętna, ani opisu, ani notatek)
  w := pg_temp.pytaj(x_u, format('select count(*)::text from public.training_logs where id = %L', log_a));
  if w is distinct from '0' then raise exception 'FAIL S1: obcy czyta wiersz z tabeli treningów (%)', w; end if;
  w := pg_temp.pytaj(x_u, format('select coalesce(max(heart_rate::text) || max(comment) || max(coach_comment), ''nic'') from public.training_logs where athlete_id = %L', a));
  if w is distinct from 'nic' then raise exception 'FAIL S2: obcy czyta tętno, opis albo notatkę trenera (%)', w; end if;
  -- obcy: widok publiczny oddaje wiersz, ale tylko pola jawne
  w := pg_temp.pytaj(x_u, format('select training_type || ''|'' || distance_km::text || ''|'' || duration || ''|'' || pace || ''|'' || elevation_gain::text from public.public_training_logs where id = %L', log_a));
  if w is distinct from 'Spokojny|8|40:00|5:00|54' and w is distinct from 'Spokojny|8.0|40:00|5:00|54' and w is distinct from 'Spokojny|8.00|40:00|5:00|54' then raise exception 'FAIL S3: widok publiczny nie oddaje pól jawnych (%)', w; end if;
  select string_agg(column_name, ',' order by column_name) into kol from information_schema.columns where table_schema = 'public' and table_name = 'public_training_logs';
  if kol is distinct from 'athlete_id,distance_km,duration,elevation_gain,external_id,id,logged_at,pace,source,strava_link,training_id,training_type' then
    raise exception 'FAIL S4: widok publiczny ma inne kolumny niż jawne (%)', kol; end if;
  foreach kol in array array['heart_rate', 'comment', 'coach_comment', 'cadence', 'feel', 'calories', 'icu_load', 'icu_intensity', 'attachment_url'] loop
    w := pg_temp.pytaj(x_u, format('select %I::text from public.public_training_logs where id = %L', kol, log_a));
    if w is distinct from 'BLAD 42703' then raise exception 'FAIL S5: widok publiczny oddaje pole % (%)', kol, w; end if;
  end loop;
  -- obcy: zapisane szczegóły z zegarka (pełne, z tętnem) i kształt trasy zamknięte
  w := pg_temp.pytaj(x_u, format('select count(*)::text from public.intervals_activities where athlete_id = %L', a));
  if w is distinct from '0' then raise exception 'FAIL S6: obcy czyta zapisane szczegóły z zegarka (%)', w; end if;
  w := pg_temp.pytaj(x_u, format('select count(*)::text from public.trasy where log_id = %L', log_a));
  if w is distinct from '0' then raise exception 'FAIL S7: obcy czyta kształt trasy (%)', w; end if;
  -- anon: nic
  w := pg_temp.pytaj(null, 'select count(*)::text from public.training_logs');
  if w not like 'BLAD %' and w is distinct from '0' then raise exception 'FAIL S8: anon czyta tabelę treningów (%)', w; end if;
  w := pg_temp.pytaj(null, 'select count(*)::text from public.public_training_logs');
  if w not like 'BLAD %' then raise exception 'FAIL S9: anon czyta widok publiczny (%)', w; end if;
  w := pg_temp.pytaj(null, 'select count(*)::text from public.trasy');
  if w not like 'BLAD %' then raise exception 'FAIL S10: anon czyta trasy (%)', w; end if;
  -- właściciel i trener dalej czytają całość
  w := pg_temp.pytaj(a_u, format('select heart_rate::text || ''|'' || comment from public.training_logs where id = %L', log_a));
  if w is distinct from '151|opis prywatny testu' then raise exception 'FAIL S11: właściciel nie czyta swojego treningu (%)', w; end if;
  w := pg_temp.pytaj(c_u, format('select heart_rate::text from public.training_logs where id = %L', log_a));
  if w is distinct from '151' then raise exception 'FAIL S12: trener nie czyta treningu podopiecznego (%)', w; end if;
  w := pg_temp.pytaj(a_u, format('select count(*)::text from public.trasy where log_id = %L', log_a));
  if w is distinct from '1' then raise exception 'FAIL S13: właściciel nie czyta swojej trasy (%)', w; end if;
  w := pg_temp.pytaj(c_u, format('select count(*)::text from public.trasy where log_id = %L', log_a));
  if w is distinct from '1' then raise exception 'FAIL S14: trener nie czyta trasy podopiecznego (%)', w; end if;
  -- profil prywatny: widok publiczny też milknie
  update public.athletes set is_public = false where id = a;
  w := pg_temp.pytaj(x_u, format('select count(*)::text from public.public_training_logs where id = %L', log_a));
  if w is distinct from '0' then raise exception 'FAIL S15: widok publiczny oddaje trening z profilu prywatnego (%)', w; end if;
end $T$;

create temp table _so_wynik on commit drop as select 'TESTY CUDZEGO TRENINGU ZIELONE: 15 asercji (obcy bez tętna, opisu, notatek, szczegółów z zegarka i trasy; widok tylko z polami jawnymi; anon nic); transakcja wycofana' komunikat;
select komunikat from _so_wynik;
