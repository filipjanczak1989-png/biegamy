-- Test 20261264 (runner: tools/storage-zajetosc-test.sh): jedna transakcja, zawsze wycofana.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.wartosc(p_rola text, p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  if p_rola = 'service_role' then
    perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  elsif p_rola = 'authenticated' then
    perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  end if;
  execute 'set local role ' || p_rola;
  begin execute p_sql into w; w := coalesce(w, 'NULL');
  exception when others then w := 'ERR ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;
do $t$
declare w text; razem bigint; zdb bigint;
begin
  perform pg_temp.zakladam(to_regprocedure('public.storage_zajetosc()') is not null, 'S1 funkcja istnieje');
  w := pg_temp.wartosc('service_role', 'select public.storage_zajetosc()::text');
  perform pg_temp.zakladam(w not like 'ERR%' and w <> 'NULL', 'S2 service_role może wołać: ' || left(w, 60));
  perform pg_temp.zakladam(pg_temp.wartosc('anon', 'select public.storage_zajetosc()::text') = 'ERR 42501', 'S3 anon bez EXECUTE');
  perform pg_temp.zakladam(pg_temp.wartosc('authenticated', 'select public.storage_zajetosc()::text') = 'ERR 42501', 'S4 authenticated bez EXECUTE');
  perform pg_temp.zakladam((select p.prosecdef and p.proconfig = array['search_path=""'] from pg_proc p where p.oid = 'public.storage_zajetosc()'::regprocedure), 'S5 security definer z pustym search_path');
  razem := (public.storage_zajetosc() ->> 'bajty')::bigint;
  select coalesce(sum((metadata ->> 'size')::bigint), 0) into zdb from storage.objects;
  perform pg_temp.zakladam(razem = zdb, 'S6 suma zgodna z storage.objects: ' || razem || ' vs ' || zdb);
  perform pg_temp.zakladam((select count(*) from jsonb_array_elements(public.storage_zajetosc() -> 'kubelki')) = (select count(distinct bucket_id) from storage.objects), 'S7 rozbicie ma tyle kubełków co baza');
  perform pg_temp.zakladam((public.storage_zajetosc() ->> 'plikow')::bigint = (select count(*) from storage.objects), 'S8 liczba plików zgodna');
  raise exception 'TESTY STORAGE ZIELONE: % asercji', current_setting('test.n');
end $t$;
