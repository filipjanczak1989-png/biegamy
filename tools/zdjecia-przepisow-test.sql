-- Test 20261266 zdjecia przepisow (runner: tools/zdjecia-przepisow-test.sh): jedna transakcja, zawsze wycofana.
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
declare a uuid; rid uuid := gen_random_uuid(); sciezka text; w text;
begin
  select id into a from auth.users order by created_at limit 1;
  perform pg_temp.zakladam(a is not null, 'Z0 jest konto do próby');
  perform pg_temp.zakladam(exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'recipes' and c.column_name = 'zdjecie_sciezka' and c.data_type = 'text' and c.is_nullable = 'YES'), 'Z1 recipes.zdjecie_sciezka text null');
  perform pg_temp.zakladam(exists (select 1 from storage.buckets b where b.id = 'przepisy-zdjecia-pub' and b.public is true and b.file_size_limit = 102400 and b.allowed_mime_types = array['image/jpeg','image/webp']), 'Z2 kubełek publiczny, 100 KB, jpeg i webp');
  perform pg_temp.zakladam(not exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%przepisy-zdjecia-pub%'), 'Z3 kubełek bez polityk (zapis tylko service_role)');
  perform pg_temp.zakladam(exists (select 1 from storage.buckets b where b.id = 'przepisy-zdjecia' and b.public is false and b.allowed_mime_types = array['image/jpeg']), 'Z4 stary kubełek przepisy-zdjecia nietknięty');
  perform pg_temp.zakladam(not has_table_privilege('anon', 'public.recipes', 'select') and not has_column_privilege('anon', 'public.recipes', 'zdjecie_sciezka', 'select'), 'Z5 anon nie czyta recipes ani nowej kolumny');
  perform pg_temp.zakladam(not has_table_privilege('anon', 'public.recipes', 'update') and not has_column_privilege('anon', 'public.recipes', 'zdjecie_sciezka', 'update') and not has_column_privilege('authenticated', 'public.recipes', 'zdjecie_sciezka', 'update') and not has_column_privilege('authenticated', 'public.recipes', 'zdjecie_sciezka', 'insert'), 'Z6 nikt poza service_role nie zapisuje zdjecie_sciezka');
  perform pg_temp.zakladam(has_column_privilege('authenticated', 'public.recipes', 'zdjecie_sciezka', 'select') and has_column_privilege('service_role', 'public.recipes', 'zdjecie_sciezka', 'update'), 'Z7 authenticated czyta, service_role zapisuje');
  insert into public.recipes (id, title, kcal) values (rid, 'TEST zdjecia', 100);
  perform pg_temp.zakladam((select zdjecie_sciezka is null from public.recipes where id = rid), 'Z8 nowy przepis bez zdjęcia: null');
  sciezka := 'biblioteka/' || rid || '.jpg';
  update public.recipes set zdjecie_sciezka = sciezka where id = rid;
  perform pg_temp.zakladam((select zdjecie_sciezka is not distinct from sciezka from public.recipes where id = rid), 'Z9 poprawna ścieżka przyjęta');
  update public.recipes set zdjecie_sciezka = 'biblioteka/' || rid || '.webp' where id = rid;
  perform pg_temp.zakladam((select zdjecie_sciezka like '%.webp' from public.recipes where id = rid), 'Z10 ścieżka webp przyjęta');
  begin update public.recipes set zdjecie_sciezka = 'https://x.pl/a.jpg' where id = rid; w := 'ok'; exception when check_violation then w := 'ERR 23514'; end;
  perform pg_temp.zakladam(w is not distinct from 'ERR 23514', 'Z11 pełny URL odrzucony checkiem');
  begin update public.recipes set zdjecie_sciezka = '../biblioteka/' || rid || '.jpg' where id = rid; w := 'ok'; exception when check_violation then w := 'ERR 23514'; end;
  perform pg_temp.zakladam(w is not distinct from 'ERR 23514', 'Z12 ścieżka z ../ odrzucona');
  begin update public.recipes set zdjecie_sciezka = 'inne/' || rid || '.jpg' where id = rid; w := 'ok'; exception when check_violation then w := 'ERR 23514'; end;
  perform pg_temp.zakladam(w is not distinct from 'ERR 23514', 'Z13 inny podfolder odrzucony');
  begin update public.recipes set zdjecie_sciezka = 'biblioteka/' || rid || '.png' where id = rid; w := 'ok'; exception when check_violation then w := 'ERR 23514'; end;
  perform pg_temp.zakladam(w is not distinct from 'ERR 23514', 'Z14 rozszerzenie png odrzucone');
  w := pg_temp.polecenie(a, 'update public.recipes set zdjecie_sciezka = null');
  perform pg_temp.zakladam(w is not distinct from 'ERR 42501', 'Z15 authenticated nie zmieni zdjecie_sciezka (brak uprawnienia)');
  w := pg_temp.polecenie(null, 'select zdjecie_sciezka from public.recipes limit 1');
  perform pg_temp.zakladam(w is not distinct from 'ERR 42501', 'Z16 anon dostaje 42501 przy odczycie');
  w := pg_temp.liczba(a, 'select count(*)::text from public.recipes where id = ' || quote_literal(rid::text) || ' and zdjecie_sciezka is not null');
  perform pg_temp.zakladam(w is not distinct from '1', 'Z17 authenticated widzi zdjecie_sciezka przepisu');
  raise exception 'TESTY ZDJECIA PRZEPISOW ZIELONE: % asercji', current_setting('test.n');
end $t$;
