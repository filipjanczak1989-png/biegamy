-- Testy 20261249_athletes_okladka_scena.sql (okładka profilu: wybrana scena). Jedna transakcja, zawsze wycofana (runner: tools/okladka-scena-test.sh).
-- Konta (istniejące, nic nie zostaje po rollback): A z trenerem (C = konto logowania trenera), X bez związku z A ani z C.
-- Sprawdza: kształt kolumny i ograniczenia formatu (dobre i złe nazwy), NULL domyślnie, właściciel czyta i zmienia scenę, trener czyta, ale nie zmienia, obcy nie czyta
-- i nie zmienia, anon bez dostępu do kolumny w tabeli i w widoku, zalogowany czyta scenę cudzego publicznego profilu z widoku, widok ma 18 kolumn i stare 9 dla anon,
-- brak wyzwalacza UPDATE bez listy kolumn na athletes.
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $f$;
create or replace function pg_temp.czytaj(p_uid uuid, p_ath uuid) returns text language plpgsql as $f$
declare w text := 'brak';
begin
  perform pg_temp.jako(p_uid);
  begin execute 'select coalesce(okladka_scena, ''NULL'') from public.athletes where id = $1' into w using p_ath; exception when others then w := sqlstate; end;
  execute 'reset role';
  return coalesce(w, 'brak');
end $f$;
create or replace function pg_temp.zmien(p_uid uuid, p_ath uuid, p_na text) returns text language plpgsql as $f$
declare n integer; w text;
begin
  if p_uid is null then execute 'set local role anon'; else perform pg_temp.jako(p_uid); end if;
  begin execute 'update public.athletes set okladka_scena = $2 where id = $1' using p_ath, p_na; get diagnostics n = row_count; w := n::text;
  exception when others then w := sqlstate; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.z_widoku(p_uid uuid, p_ath uuid) returns text language plpgsql as $f$
declare w text := 'brak';
begin
  if p_uid is null then execute 'set local role anon'; else perform pg_temp.jako(p_uid); end if;
  begin execute 'select coalesce(okladka_scena, ''NULL'') from public.public_athletes where id = $1' into w using p_ath; exception when others then w := sqlstate; end;
  execute 'reset role';
  return coalesce(w, 'brak');
end $f$;

do $T$
declare a uuid; a_u uuid; c_u uuid; x uuid; x_u uuid; w text; k record; n bigint; zle text;
begin
  if current_setting('test.wycofane', true) = '1' then
    -- po WYCOFANIU: kolumny w tabeli nie ma, widok ma dalej 18 kolumn, okladka_scena w widoku zawsze NULL, uprawnienia widoku bez zmian
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'okladka_scena') then raise exception 'FAIL W1: po wycofaniu kolumna została'; end if;
    if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'public_athletes') is distinct from 18 then raise exception 'FAIL W2: widok po wycofaniu nie ma 18 kolumn'; end if;
    execute 'select count(*) from public.public_athletes where okladka_scena is not null' into n;
    if n is distinct from 0 then raise exception 'FAIL W3: po wycofaniu widok pokazuje scenę (%)', n; end if;
    if has_table_privilege('anon', 'public.public_athletes', 'SELECT') or has_column_privilege('anon', 'public.public_athletes', 'okladka_scena', 'SELECT') then raise exception 'FAIL W4: anon ma za dużo w widoku po wycofaniu'; end if;
    if not has_column_privilege('anon', 'public.public_athletes', 'pb_5k', 'SELECT') or not has_table_privilege('authenticated', 'public.public_athletes', 'SELECT') then raise exception 'FAIL W5: uprawnienia widoku zmienione po wycofaniu'; end if;
  end if;
  select data_type, is_nullable, column_default into k from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'okladka_scena';
  if not found then raise exception 'FAIL 0: brak kolumny athletes.okladka_scena (bez wdrożenia: OS_Z_MIGRACJA=1)'; end if;
  if k.data_type is distinct from 'text' or k.is_nullable is distinct from 'YES' or k.column_default is not null then raise exception 'FAIL S1: kolumna ma inny kształt niż text null bez domyślnej (%, %, %)', k.data_type, k.is_nullable, k.column_default; end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.athletes'::regclass and conname = 'athletes_okladka_scena_format') then raise exception 'FAIL S2: brak ograniczenia formatu'; end if;
  if current_setting('test.swieza', true) = '1' then
    execute 'select count(*) from public.athletes where okladka_scena is not null' into n;
    if n is distinct from 0 then raise exception 'FAIL S3: świeża migracja ustawiła scenę % kontom', n; end if;
  end if;

  select d.id, d.user_id, d.coach_id into a, a_u, c_u from public.athletes d where d.user_id is not null and d.coach_id is not null and d.coach_id <> d.user_id order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak zawodnika z trenerem'; end if;
  select q.id, q.user_id into x, x_u from public.athletes q
   where q.user_id is not null and q.id <> a and q.user_id <> c_u and q.coach_id is distinct from c_u and q.coach_id is distinct from a_u order by q.created_at limit 1;
  if x is null then raise exception 'FAIL 0: brak obcego konta'; end if;
  execute 'update public.athletes set okladka_scena = null, is_public = true where id in ($1, $2)' using a, x;

  w := pg_temp.czytaj(a_u, a); if w is distinct from 'NULL' then raise exception 'FAIL S4: właściciel nie czyta pustej sceny (%)', w; end if;
  w := pg_temp.czytaj(c_u, a); if w is distinct from 'NULL' then raise exception 'FAIL S5: trener nie czyta sceny podopiecznego (%)', w; end if;
  w := pg_temp.zmien(x_u, a, 'lato-jezioro'); if w is distinct from '0' then raise exception 'FAIL S6: obcy zmienił cudzą scenę (%)', w; end if;
  w := pg_temp.zmien(c_u, a, 'lato-jezioro'); if w is distinct from '0' then raise exception 'FAIL S7: trener zmienił scenę podopiecznego (%)', w; end if;
  w := pg_temp.zmien(null, a, 'lato-jezioro'); if w is distinct from '42501' then raise exception 'FAIL S8: anon nie dostał odmowy przy zmianie (%)', w; end if;
  w := pg_temp.czytaj(a_u, a); if w is distinct from 'NULL' then raise exception 'FAIL S9: scena zmieniła się mimo odmów (%)', w; end if;

  w := pg_temp.zmien(a_u, a, 'lato-jezioro'); if w is distinct from '1' then raise exception 'FAIL S10: właściciel nie ustawił swojej sceny (%)', w; end if;
  w := pg_temp.czytaj(a_u, a); if w is distinct from 'lato-jezioro' then raise exception 'FAIL S11: właściciel czyta %', w; end if;
  w := pg_temp.czytaj(c_u, a); if w is distinct from 'lato-jezioro' then raise exception 'FAIL S12: trener czyta %', w; end if;
  w := pg_temp.czytaj(a_u, x); if w is distinct from 'NULL' and w is distinct from 'brak' then raise exception 'FAIL S13: ustawienie sceny u jednego konta zmieniło inne (%)', w; end if;
  execute 'select coalesce(okladka_scena, ''NULL'') from public.athletes where id = $1' into w using x;
  if w is distinct from 'NULL' then raise exception 'FAIL S14: scena obcego konta zmieniona (%)', w; end if;

  -- format: dobre nazwy przechodzą, złe dostają 23514 (naruszenie ograniczenia)
  foreach zle in array array['jesien-zolwik', 'zima-a', 'wiosna-trojka-przyjaciol', 'lato-1-2-3'] loop
    w := pg_temp.zmien(a_u, a, zle); if w is distinct from '1' then raise exception 'FAIL S15: dobra nazwa % odrzucona (%)', zle, w; end if;
  end loop;
  foreach zle in array array['Lato-jezioro', 'lato', 'lato-', 'lato_jezioro', 'jesień-zolwik', 'lato-jezioro.webp', 'lato-jezioro ', 'lato-Jezioro', 'zima/../x', 'lato-jezioro; drop', 'inna-scena', '', 'lato-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'] loop
    w := pg_temp.zmien(a_u, a, zle); if w is distinct from '23514' then raise exception 'FAIL S16: zła nazwa [%] przeszła albo dała inny błąd (%)', zle, w; end if;
  end loop;
  w := pg_temp.czytaj(a_u, a); if w is distinct from 'lato-1-2-3' then raise exception 'FAIL S17: po odrzuceniach scena inna niż ostatnia dobra (%)', w; end if;
  w := pg_temp.zmien(a_u, a, 'lato-jezioro'); w := pg_temp.zmien(a_u, a, null); if w is distinct from '1' then raise exception 'FAIL S18: właściciel nie wrócił do automatu (NULL): %', w; end if;
  w := pg_temp.czytaj(a_u, a); if w is distinct from 'NULL' then raise exception 'FAIL S19: po powrocie do automatu %', w; end if;
  w := pg_temp.zmien(a_u, a, 'zima-easy'); if w is distinct from '1' then raise exception 'FAIL S20: nazwa z katalogu odrzucona (%)', w; end if;

  -- widok cudzego profilu
  w := pg_temp.z_widoku(x_u, a); if w is distinct from 'zima-easy' then raise exception 'FAIL S21: zalogowany nie czyta sceny cudzego publicznego profilu z widoku (%)', w; end if;
  w := pg_temp.z_widoku(null, a); if w is distinct from '42501' then raise exception 'FAIL S22: anon czyta scenę z widoku (%)', w; end if;
  execute 'set local role anon';
  begin execute 'select id, full_name, avatar_url, goal, race_goals, pb_marathon, pb_half, pb_10k, pb_5k from public.public_athletes limit 1'; w := 'ok'; exception when others then w := sqlstate; end;
  execute 'reset role';
  if w is distinct from 'ok' then raise exception 'FAIL S23: anon stracił stare kolumny widoku (%)', w; end if;
  execute 'set local role anon';
  begin execute 'select okladka_scena from public.athletes limit 1'; w := 'ok'; exception when others then w := sqlstate; end;
  execute 'reset role';
  if w is distinct from '42501' then raise exception 'FAIL S24: anon czyta kolumnę sceny w tabeli (%)', w; end if;
  execute 'update public.athletes set is_public = false where id = $1' using a;
  w := pg_temp.z_widoku(x_u, a); if w is distinct from 'brak' then raise exception 'FAIL S25: profil prywatny pokazuje scenę w widoku (%)', w; end if;
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'public_athletes') is distinct from 18 then raise exception 'FAIL S26: widok nie ma 18 kolumn'; end if;
  select count(*) into n from pg_trigger g where g.tgrelid = 'public.athletes'::regclass and not g.tgisinternal and (g.tgtype & 16) <> 0 and g.tgattr::text = '';
  if n is distinct from 0 then raise exception 'FAIL S27: na athletes jest wyzwalacz UPDATE bez listy kolumn (%)', n; end if;
end $T$;

create temp table _os_wynik on commit drop as select 'TESTY OKLADKI PROFILU ZIELONE: 27 asercji (kształt, format nazw dobre i złe, właściciel ustawia i wraca do automatu, trener tylko czyta, obcy i anon nic, widok dla zalogowanych, anon bez sceny, widok prywatny ukryty); transakcja wycofana' komunikat;
select komunikat from _os_wynik;
