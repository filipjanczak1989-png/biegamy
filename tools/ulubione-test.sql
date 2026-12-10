-- Test 20261265 przepisy_ulubione (runner: tools/ulubione-test.sh): jedna transakcja, zawsze wycofana.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- wynik polecenia jako tekst: 'ok' albo 'ERR <sqlstate>'; p_uid null = anon
create or replace function pg_temp.polecenie(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  if p_uid is null then execute 'set local role anon';
  else
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
  end if;
  begin execute p_sql; w := 'ok'; exception when others then w := 'ERR ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;
create or replace function pg_temp.liczba(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  if p_uid is null then execute 'set local role anon';
  else
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
  end if;
  begin execute p_sql into w; w := coalesce(w, 'NULL'); exception when others then w := 'ERR ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;
do $t$
declare a uuid; b uuid; p1 uuid := gen_random_uuid(); p2 uuid := gen_random_uuid(); w text; n_pol int;
begin
  select id into a from auth.users order by created_at limit 1;
  select id into b from auth.users order by created_at offset 1 limit 1;
  perform pg_temp.zakladam(a is not null and b is not null and a <> b, 'U0 są dwa konta do próby');
  perform pg_temp.zakladam(to_regclass('public.przepisy_ulubione') is not null, 'U1 tabela istnieje');
  perform pg_temp.zakladam((select relrowsecurity from pg_class where oid = 'public.przepisy_ulubione'::regclass), 'U2 RLS włączone');
  perform pg_temp.zakladam(not has_table_privilege('anon', 'public.przepisy_ulubione', 'select')
    and not has_table_privilege('anon', 'public.przepisy_ulubione', 'insert')
    and not has_table_privilege('anon', 'public.przepisy_ulubione', 'update')
    and not has_table_privilege('anon', 'public.przepisy_ulubione', 'delete'), 'U3 anon bez żadnych uprawnień');
  perform pg_temp.zakladam(has_table_privilege('authenticated', 'public.przepisy_ulubione', 'select')
    and has_table_privilege('authenticated', 'public.przepisy_ulubione', 'insert')
    and has_table_privilege('authenticated', 'public.przepisy_ulubione', 'delete')
    and not has_table_privilege('authenticated', 'public.przepisy_ulubione', 'update')
    and not has_table_privilege('authenticated', 'public.przepisy_ulubione', 'truncate'), 'U4 authenticated: select, insert, delete; bez update i truncate');
  perform pg_temp.zakladam(pg_temp.liczba(null, 'select count(*)::text from public.przepisy_ulubione') = 'ERR 42501', 'U5 anon nie czyta');
  perform pg_temp.zakladam(pg_temp.polecenie(null, format('insert into public.przepisy_ulubione (user_id, rodzaj, przepis_id) values (%L, %L, %L)', a, 'biblioteka', p1)) = 'ERR 42501', 'U6 anon nie dodaje');
  perform pg_temp.zakladam((select confdeltype from pg_constraint where conrelid = 'public.przepisy_ulubione'::regclass and contype = 'f' and confrelid = 'auth.users'::regclass) = 'c', 'U7 FK do auth.users z kaskadą');
  select count(*) into n_pol from pg_policy where polrelid = 'public.przepisy_ulubione'::regclass;
  perform pg_temp.zakladam(n_pol = 3 and not exists (select 1 from pg_policy where polrelid = 'public.przepisy_ulubione'::regclass and polroles <> array[(select oid from pg_roles where rolname = 'authenticated')]), 'U8 trzy polityki, tylko dla authenticated');
  -- dodawanie: user_id domyślnie z konta
  perform pg_temp.zakladam(pg_temp.polecenie(a, format('insert into public.przepisy_ulubione (rodzaj, przepis_id) values (%L, %L)', 'biblioteka', p1)) = 'ok', 'U9 konto A dodaje własny (user_id domyślny)');
  perform pg_temp.zakladam((select user_id from public.przepisy_ulubione where przepis_id = p1) = a and (select created_at from public.przepisy_ulubione where przepis_id = p1) is not null, 'U10 user_id = A, created_at ustawione');
  perform pg_temp.zakladam(pg_temp.polecenie(a, format('insert into public.przepisy_ulubione (user_id, rodzaj, przepis_id) values (%L, %L, %L)', b, 'biblioteka', p2)) = 'ERR 42501', 'U11 A nie dodaje na konto B');
  perform pg_temp.zakladam(pg_temp.polecenie(a, format('insert into public.przepisy_ulubione (rodzaj, przepis_id) values (%L, %L)', 'biblioteka', p1)) = 'ERR 23505', 'U12 duplikat (user, rodzaj, id) odrzucony');
  perform pg_temp.zakladam(pg_temp.polecenie(a, format('insert into public.przepisy_ulubione (rodzaj, przepis_id) values (%L, %L)', 'reczny', p1)) = 'ok', 'U13 ten sam id w innym rodzaju wchodzi');
  perform pg_temp.zakladam(pg_temp.polecenie(a, format('insert into public.przepisy_ulubione (rodzaj, przepis_id) values (%L, %L)', 'inny', p2)) = 'ERR 23514', 'U14 zły rodzaj odrzucony');
  perform pg_temp.zakladam(pg_temp.polecenie(a, 'insert into public.przepisy_ulubione (rodzaj, przepis_id) values (''reczny'', null)') = 'ERR 23502', 'U15 przepis_id wymagany');
  perform pg_temp.zakladam(pg_temp.polecenie(b, format('insert into public.przepisy_ulubione (rodzaj, przepis_id) values (%L, %L)', 'biblioteka', p1)) = 'ok', 'U16 konto B może zapamiętać ten sam przepis (unikalność jest per konto)');
  -- widoczność
  perform pg_temp.zakladam(pg_temp.liczba(a, 'select count(*)::text from public.przepisy_ulubione') = '2', 'U17 A widzi swoje 2');
  perform pg_temp.zakladam(pg_temp.liczba(b, 'select count(*)::text from public.przepisy_ulubione') = '1', 'U18 B widzi tylko swoje 1');
  perform pg_temp.zakladam(pg_temp.liczba(b, format('select count(*)::text from public.przepisy_ulubione where user_id = %L', a)) = '0', 'U19 B nie widzi pozycji A');
  -- zmiana i usuwanie
  perform pg_temp.zakladam(pg_temp.polecenie(a, format('update public.przepisy_ulubione set rodzaj = %L where przepis_id = %L', 'reczny', p1)) = 'ERR 42501', 'U20 UPDATE niedozwolony');
  perform pg_temp.zakladam(pg_temp.liczba(b, format('with d as (delete from public.przepisy_ulubione where user_id = %L returning 1) select count(*)::text from d', a)) = '0', 'U21 B nie usunie pozycji A (0 wierszy)');
  perform pg_temp.zakladam((select count(*) from public.przepisy_ulubione where user_id = a) = 2, 'U22 pozycje A nietknięte');
  perform pg_temp.zakladam(pg_temp.liczba(a, format('with d as (delete from public.przepisy_ulubione where przepis_id = %L and rodzaj = %L returning 1) select count(*)::text from d', p1, 'reczny')) = '1', 'U23 A usuwa własną pozycję');
  perform pg_temp.zakladam((select count(*) from public.przepisy_ulubione where user_id = a) = 1 and (select count(*) from public.przepisy_ulubione where user_id = b) = 1, 'U24 stan końcowy A=1, B=1');
  perform pg_temp.zakladam((select count(*) from pg_policy p where p.polrelid = 'public.przepisy_ulubione'::regclass and coalesce(pg_get_expr(p.polqual, p.polrelid), '') || coalesce(pg_get_expr(p.polwithcheck, p.polrelid), '') like '%auth.uid()%' and coalesce(pg_get_expr(p.polqual, p.polrelid), '') || coalesce(pg_get_expr(p.polwithcheck, p.polrelid), '') like '%user_id%') = 3, 'U25 każda z 3 polityk wiąże user_id z auth.uid()');
  raise exception 'TESTY ULUBIONE ZIELONE: % asercji', current_setting('test.n');
end $t$;
