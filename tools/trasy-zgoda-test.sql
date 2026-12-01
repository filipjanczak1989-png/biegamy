-- Testy 20261238_trasy_zgoda.sql (MAPKI, etap „zgoda”). Jedna transakcja, zawsze wycofana (runner: tools/trasy-zgoda-test.sh).
-- Konta (istniejące, nic nie zostaje po rollback): A z trenerem (C = konto logowania trenera), X bez związku z A ani z C.
-- Sprawdza: domyślnie fałsz i bez pustych wartości; właściciel czyta i zmienia swoją zgodę; trener czyta, ale nie zmienia; obcy nie czyta
-- i nie zmienia; anon bez dostępu; widok public_athletes bez tej kolumny.
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $f$;
create or replace function pg_temp.czytaj(p_uid uuid, p_ath uuid) returns text language plpgsql as $f$
declare w text := 'brak';
begin
  perform pg_temp.jako(p_uid);
  begin execute 'select trasy_publiczne::text from public.athletes where id = $1' into w using p_ath; exception when others then w := sqlstate; end;
  execute 'reset role';
  return coalesce(w, 'brak');
end $f$;
create or replace function pg_temp.zmien(p_uid uuid, p_ath uuid, p_na boolean) returns text language plpgsql as $f$
declare n integer; w text;
begin
  if p_uid is null then execute 'set local role anon'; else perform pg_temp.jako(p_uid); end if;
  begin execute 'update public.athletes set trasy_publiczne = $2 where id = $1' using p_ath, p_na; get diagnostics n = row_count; w := n::text;
  exception when others then w := sqlstate; end;
  execute 'reset role';
  return w;
end $f$;

do $T$
declare a uuid; a_u uuid; c_u uuid; x uuid; x_u uuid; w text; k record; n bigint;
begin
  select data_type, is_nullable, column_default into k from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_publiczne';
  if not found then raise exception 'FAIL 0: brak kolumny athletes.trasy_publiczne (bez wdrożenia: TZ_Z_MIGRACJA=1)'; end if;
  if k.data_type is distinct from 'boolean' or k.is_nullable is distinct from 'NO' or k.column_default is distinct from 'false' then raise exception 'FAIL Z1: kolumna ma inny kształt niż boolean, bez pustych, domyślnie fałsz'; end if;
  execute 'select count(*) from public.athletes where trasy_publiczne is null' into n;
  if n is distinct from 0 then raise exception 'FAIL Z2: są konta bez wartości zgody'; end if;
  if current_setting('test.swieza', true) = '1' then
    execute 'select count(*) from public.athletes where trasy_publiczne' into n;
    if n is distinct from 0 then raise exception 'FAIL Z3: świeża migracja włączyła zgodę % kontom', n; end if;
  end if;

  select d.id, d.user_id, d.coach_id into a, a_u, c_u from public.athletes d where d.user_id is not null and d.coach_id is not null and d.coach_id <> d.user_id order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak zawodnika z trenerem'; end if;
  select q.id, q.user_id into x, x_u from public.athletes q
   where q.user_id is not null and q.id <> a and q.user_id <> c_u and q.coach_id is distinct from c_u and q.coach_id is distinct from a_u order by q.created_at limit 1;
  if x is null then raise exception 'FAIL 0: brak obcego konta'; end if;
  execute 'update public.athletes set trasy_publiczne = false where id in ($1, $2)' using a, x;

  w := pg_temp.czytaj(a_u, a); if w is distinct from 'false' then raise exception 'FAIL Z4: właściciel nie czyta swojej zgody (%)', w; end if;
  w := pg_temp.czytaj(c_u, a); if w is distinct from 'false' then raise exception 'FAIL Z5: trener nie czyta zgody podopiecznego (%)', w; end if;
  w := pg_temp.czytaj(x_u, a); if w is distinct from 'brak' then raise exception 'FAIL Z6: obcy czyta cudzą zgodę (%)', w; end if;

  w := pg_temp.zmien(x_u, a, true); if w is distinct from '0' then raise exception 'FAIL Z7: obcy zmienił cudzą zgodę (%)', w; end if;
  w := pg_temp.zmien(c_u, a, true); if w is distinct from '0' then raise exception 'FAIL Z8: trener zmienił zgodę podopiecznego (%)', w; end if;
  w := pg_temp.zmien(null, a, true); if w is distinct from '42501' then raise exception 'FAIL Z9: anon nie dostał odmowy przy zmianie (%)', w; end if;
  execute 'select trasy_publiczne::text from public.athletes where id = $1' into w using a;
  if w is distinct from 'false' then raise exception 'FAIL Z10: zgoda zmieniła się mimo odmów'; end if;

  w := pg_temp.zmien(a_u, a, true); if w is distinct from '1' then raise exception 'FAIL Z11: właściciel nie włączył swojej zgody (%)', w; end if;
  w := pg_temp.czytaj(a_u, a); if w is distinct from 'true' then raise exception 'FAIL Z12: po włączeniu właściciel czyta %', w; end if;
  execute 'select trasy_publiczne::text from public.athletes where id = $1' into w using x;
  if w is distinct from 'false' then raise exception 'FAIL Z13: włączenie u jednego konta zmieniło inne'; end if;
  w := pg_temp.zmien(a_u, a, false); if w is distinct from '1' then raise exception 'FAIL Z14: właściciel nie wyłączył swojej zgody (%)', w; end if;

  execute 'set local role anon';
  begin execute 'select trasy_publiczne from public.athletes limit 1'; w := 'ok'; exception when others then w := sqlstate; end;
  execute 'reset role';
  if w is distinct from '42501' then raise exception 'FAIL Z15: anon czyta kolumnę zgody (%)', w; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'public_athletes' and column_name = 'trasy_publiczne') then raise exception 'FAIL Z16: kolumna w widoku public_athletes'; end if;
end $T$;

create temp table _tz_wynik on commit drop as select 'TESTY ZGODY NA TRASY ZIELONE: 16 asercji (domyślnie fałsz, właściciel czyta i zmienia, trener tylko czyta, obcy i anon nic); transakcja wycofana' komunikat;
select komunikat from _tz_wynik;
