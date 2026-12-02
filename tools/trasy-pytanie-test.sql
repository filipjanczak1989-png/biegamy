-- Testy 20261243_trasy_pytanie.sql (MAPKI: pytanie o kształt tras). Jedna transakcja, zawsze wycofana (runner: tools/trasy-pytanie-test.sh).
-- Konta: A = istniejące konto z zapisanym połączeniem z intervals, X = inne konto. W transakcji dostają stan wyjściowy (profil publiczny,
-- zgoda wyłączona, bez odpowiedzi); po rollback nic nie zostaje.
-- Sprawdza: kiedy pytamy (publiczny + zegarek + brak zgody + brak odpowiedzi), każdą z przyczyn milczenia, „tak”, „nie teraz” i powrót po 30 dniach,
-- przełącznik w profilu jako odpowiedź, brak wpływu na cudze konto, gościa, uprawnienia i to, że sama migracja nikomu nie włącza zgody.
create or replace function pg_temp.pyt(p_uid uuid) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.trasy_pytanie();
  execute 'reset role';
  return r;
end $f$;
create or replace function pg_temp.odp(p_uid uuid, p_tak boolean) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.trasy_pytanie_odpowiedz(p_tak);
  execute 'reset role';
  return r;
end $f$;
create or replace function pg_temp.profil(p_uid uuid, p_ath uuid, p_na boolean) returns text language plpgsql as $f$
declare n integer; w text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin update public.athletes set trasy_publiczne = p_na where id = p_ath; get diagnostics n = row_count; w := n::text; exception when others then w := sqlstate; end;
  execute 'reset role';
  return w;
end $f$;

do $T$
declare a uuid; a_u uuid; x uuid; x_u uuid; r jsonb; w text; k record; n bigint; zgod_przed bigint; t0 timestamptz;
begin
  if to_regprocedure('public.trasy_pytanie()') is null or to_regprocedure('public.trasy_pytanie_odpowiedz(boolean)') is null then
    raise exception 'FAIL 0: brak funkcji pytania (bez wdrożenia: TP_Z_MIGRACJA=1)'; end if;
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name in ('trasy_odpowiedz', 'trasy_odpowiedz_at')) is distinct from 2 then
    raise exception 'FAIL 0: brak kolumn odpowiedzi'; end if;

  -- P1. świeża migracja: nikomu nie włączyła zgody ani nie wpisała odpowiedzi (liczba zgód sprzed migracji przekazana przez runner)
  if current_setting('test.zgod_przed', true) is not null and current_setting('test.zgod_przed', true) <> '' then
    select count(*) into n from public.athletes where trasy_publiczne;
    if n is distinct from current_setting('test.zgod_przed', true)::bigint then raise exception 'FAIL P1a: migracja zmieniła liczbę zgód (% → %)', current_setting('test.zgod_przed', true), n; end if;
    if (select count(*) from public.athletes where trasy_odpowiedz is not null or trasy_odpowiedz_at is not null) is distinct from 0 then raise exception 'FAIL P1b: świeża migracja wpisała komuś odpowiedź'; end if;
  end if;

  -- P2. uprawnienia
  if has_function_privilege('anon', 'public.trasy_pytanie()', 'EXECUTE') or has_function_privilege('anon', 'public.trasy_pytanie_odpowiedz(boolean)', 'EXECUTE') then raise exception 'FAIL P2a: anon wykona funkcję'; end if;
  if has_function_privilege('public', 'public.trasy_pytanie_odpowiedz(boolean)', 'EXECUTE') then raise exception 'FAIL P2b: funkcja otwarta dla wszystkich'; end if;
  if has_column_privilege('anon', 'public.athletes', 'trasy_odpowiedz', 'SELECT') then raise exception 'FAIL P2c: anon czyta odpowiedź'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'public_athletes' and column_name like 'trasy_odpowiedz%') then raise exception 'FAIL P2d: odpowiedź w widoku publicznym'; end if;
  if has_function_privilege('authenticated', 'public.athletes_trasy_odpowiedz()', 'EXECUTE') then raise exception 'FAIL P2e: funkcję wyzwalacza może wołać klient'; end if;
  perform set_config('request.jwt.claims', '', true);
  if public.trasy_pytanie() is not null or public.trasy_pytanie_odpowiedz(true) is not null then raise exception 'FAIL P2f: bez zalogowania funkcja coś oddała'; end if;

  -- konta
  select d.id, d.user_id into a, a_u from public.athletes d
   where d.user_id is not null and exists (select 1 from public.intervals_credentials c where c.athlete_id = d.id and (c.access_token is not null or c.api_key is not null))
     and (select count(*) from public.athletes q where q.user_id = d.user_id) = 1
   order by d.created_at limit 1;
  if a is null then raise exception 'FAIL 0: brak konta z połączeniem z intervals'; end if;
  select q.id, q.user_id into x, x_u from public.athletes q where q.user_id is not null and q.id <> a and q.user_id <> a_u and (select count(*) from public.athletes z where z.user_id = q.user_id) = 1 order by q.created_at limit 1;
  if x is null then raise exception 'FAIL 0: brak drugiego konta'; end if;
  update public.athletes set trasy_publiczne = false where id in (a, x);
  update public.athletes set is_public = true, intervals_token_dead_at = null, trasy_odpowiedz = null, trasy_odpowiedz_at = null where id in (a, x);
  select trasy_publiczne::text || '/' || coalesce(trasy_odpowiedz, '-') into w from public.athletes where id = x;

  -- P3. pytamy: publiczny, zegarek, bez zgody, bez odpowiedzi
  r := pg_temp.pyt(a_u);
  if r is distinct from '{"pytac": true, "powod": "bez_odpowiedzi", "ponownie_od": null}'::jsonb then raise exception 'FAIL P3: %', r; end if;

  -- P4. przyczyny milczenia, każda osobno
  update public.athletes set is_public = false where id = a;
  r := pg_temp.pyt(a_u); if (r->>'pytac')::boolean is distinct from false or r->>'powod' is distinct from 'profil_prywatny' then raise exception 'FAIL P4a: profil prywatny: %', r; end if;
  update public.athletes set is_public = true, intervals_token_dead_at = now() where id = a;
  r := pg_temp.pyt(a_u); if (r->>'pytac')::boolean is distinct from false or r->>'powod' is distinct from 'bez_zegarka' then raise exception 'FAIL P4b: wygasłe połączenie: %', r; end if;
  update public.athletes set intervals_token_dead_at = null where id = a;
  create temp table _cred on commit drop as select * from public.intervals_credentials where athlete_id = a;
  delete from public.intervals_credentials where athlete_id = a;
  r := pg_temp.pyt(a_u); if (r->>'pytac')::boolean is distinct from false or r->>'powod' is distinct from 'bez_zegarka' then raise exception 'FAIL P4c: bez połączenia: %', r; end if;
  -- podłączenie zegarka później: pytanie pojawia się od tej chwili
  insert into public.intervals_credentials select * from _cred;
  r := pg_temp.pyt(a_u); if (r->>'pytac')::boolean is distinct from true then raise exception 'FAIL P4d: po podłączeniu zegarka pytania nie ma: %', r; end if;

  -- P5. „nie teraz”: 30 dni ciszy, potem znowu
  t0 := now();
  r := pg_temp.odp(a_u, false);
  if r is distinct from '{"ok": true, "pytac": false, "trasy_publiczne": false}'::jsonb then raise exception 'FAIL P5a: %', r; end if;
  select trasy_publiczne, trasy_odpowiedz, trasy_odpowiedz_at into k from public.athletes where id = a;
  if k.trasy_publiczne is distinct from false or k.trasy_odpowiedz is distinct from 'nie_teraz' or k.trasy_odpowiedz_at is distinct from t0 then raise exception 'FAIL P5b: zapis „nie teraz”: %', k; end if;
  r := pg_temp.pyt(a_u);
  if (r->>'pytac')::boolean is distinct from false or r->>'powod' is distinct from 'nie_teraz' or (r->>'ponownie_od')::timestamptz is distinct from t0 + interval '30 days' then raise exception 'FAIL P5c: %', r; end if;
  update public.athletes set trasy_odpowiedz_at = now() - interval '29 days 23 hours' where id = a;
  if (pg_temp.pyt(a_u)->>'pytac')::boolean is distinct from false then raise exception 'FAIL P5d: pytanie wróciło przed upływem 30 dni'; end if;
  update public.athletes set trasy_odpowiedz_at = now() - interval '30 days 1 minute' where id = a;
  r := pg_temp.pyt(a_u); if (r->>'pytac')::boolean is distinct from true or r->>'powod' is distinct from 'po_30_dniach' then raise exception 'FAIL P5e: po 30 dniach: %', r; end if;

  -- P6. „tak”: zgoda włączona, odpowiedź z datą, pytania nie ma; cudze konto nietknięte
  r := pg_temp.odp(a_u, true);
  if r is distinct from '{"ok": true, "pytac": false, "trasy_publiczne": true}'::jsonb then raise exception 'FAIL P6a: %', r; end if;
  select trasy_publiczne, trasy_odpowiedz, trasy_odpowiedz_at into k from public.athletes where id = a;
  if k.trasy_publiczne is distinct from true or k.trasy_odpowiedz is distinct from 'tak' or k.trasy_odpowiedz_at is distinct from now() then raise exception 'FAIL P6b: zapis „tak”: %', k; end if;
  r := pg_temp.pyt(a_u); if (r->>'pytac')::boolean is distinct from false or r->>'powod' is distinct from 'zgoda_jest' then raise exception 'FAIL P6c: %', r; end if;
  if (select trasy_publiczne::text || '/' || coalesce(trasy_odpowiedz, '-') from public.athletes where id = x) is distinct from w then raise exception 'FAIL P6d: odpowiedź A zmieniła konto X'; end if;
  -- „nie teraz” przy włączonej zgodzie niczego nie odbiera
  r := pg_temp.odp(a_u, false);
  if (r->>'trasy_publiczne')::boolean is distinct from true or (select trasy_odpowiedz from public.athletes where id = a) is distinct from 'tak' then raise exception 'FAIL P6e: „nie teraz” odebrało zgodę'; end if;
  if pg_temp.odp(a_u, null) is distinct from '{"blad": "argument"}'::jsonb then raise exception 'FAIL P6f: pusty argument'; end if;

  -- P7. przełącznik w profilu jest odpowiedzią: wyłączenie = 'profil' (nie pytamy już), włączenie = 'tak'
  if pg_temp.profil(a_u, a, false) is distinct from '1' then raise exception 'FAIL P7a: właściciel nie wyłączył zgody w profilu'; end if;
  select trasy_publiczne, trasy_odpowiedz into k from public.athletes where id = a;
  if k.trasy_publiczne is distinct from false or k.trasy_odpowiedz is distinct from 'profil' then raise exception 'FAIL P7b: %', k; end if;
  update public.athletes set trasy_odpowiedz_at = now() - interval '400 days' where id = a;
  r := pg_temp.pyt(a_u); if (r->>'pytac')::boolean is distinct from false or r->>'powod' is distinct from 'odpowiedziano' then raise exception 'FAIL P7c: po wyłączeniu w profilu pytanie wraca: %', r; end if;
  if pg_temp.profil(x_u, x, true) is distinct from '1' then raise exception 'FAIL P7d: X nie włączył zgody w profilu'; end if;
  select trasy_publiczne, trasy_odpowiedz, trasy_odpowiedz_at into k from public.athletes where id = x;
  if k.trasy_publiczne is distinct from true or k.trasy_odpowiedz is distinct from 'tak' or k.trasy_odpowiedz_at is null then raise exception 'FAIL P7e: włączenie w profilu bez odpowiedzi: %', k; end if;
  -- zmiana innego pola profilu nie rusza odpowiedzi
  update public.athletes set trasy_odpowiedz = 'nie_teraz', trasy_odpowiedz_at = now() - interval '3 days' where id = a;
  update public.athletes set city = city where id = a;
  if (select trasy_odpowiedz from public.athletes where id = a) is distinct from 'nie_teraz' then raise exception 'FAIL P7f: zwykła zmiana profilu nadpisała odpowiedź'; end if;

  -- P8. wartości spoza listy odrzucone
  begin update public.athletes set trasy_odpowiedz = 'moze' where id = a; raise exception 'FAIL P8: przyjęto nieznaną odpowiedź';
  exception when check_violation then null; end;

  raise exception 'TESTY PYTANIA O TRASY ZIELONE: 31 asercji';
end $T$;
