-- Test 20261267 usuwanie konta z ulubionymi (runner: tools/usuwanie-ulubione-test.sh): jedna transakcja, zawsze wycofana.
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
declare a uuid; b uuid; def text; w text; n_a int; n_b int;
begin
  select u.id into a from auth.users u where not exists (select 1 from public.coaches c where c.id = u.id) order by u.created_at limit 1;
  select u.id into b from auth.users u where not exists (select 1 from public.coaches c where c.id = u.id) and u.id <> a order by u.created_at limit 1;
  perform pg_temp.zakladam(a is not null and b is not null and a <> b, 'K0 są dwa konta niebędące trenerami');
  perform pg_temp.zakladam(to_regclass('public.przepisy_ulubione') is not null, 'K1 tabela przepisy_ulubione istnieje');
  def := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  perform pg_temp.zakladam((length(def) - length(replace(def, 'DELETE FROM public.przepisy_ulubione   WHERE user_id = v_uid;', ''))) / length('DELETE FROM public.przepisy_ulubione   WHERE user_id = v_uid;') = 1, 'K2 funkcja ma dokładnie jedną linię DELETE z przepisy_ulubione');
  perform pg_temp.zakladam(position('DELETE FROM public.recipe_favorites' in def) > 0 and position('DELETE FROM public.nutrition_meals' in def) > 0 and position('DELETE FROM public.okienko_v2_konta' in def) > 0, 'K3 dotychczasowe DELETE-y na miejscu');
  perform pg_temp.zakladam((select p.prosecdef and p.proconfig = array['search_path=pg_catalog, public'] and p.proowner::regrole::text = 'postgres' and p.proacl::text = '{postgres=X/postgres,authenticated=X/postgres}' from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure), 'K4 security definer, search_path, właściciel i uprawnienia (tylko authenticated) bez zmian');
  perform pg_temp.zakladam(not has_function_privilege('anon', 'public.delete_my_account()', 'execute'), 'K5 anon nie wykona funkcji');
  insert into public.przepisy_ulubione (user_id, rodzaj, przepis_id) values (a, 'biblioteka', gen_random_uuid()), (a, 'reczny', gen_random_uuid()), (b, 'biblioteka', gen_random_uuid());
  w := pg_temp.liczba(a, 'select count(*)::text from public.przepisy_ulubione');
  perform pg_temp.zakladam(w is not distinct from '2', 'K6 przed wywołaniem konto A ma 2 pozycje, było: ' || w);
  w := pg_temp.polecenie(a, 'select public.delete_my_account()');
  perform pg_temp.zakladam(w is not distinct from 'ok', 'K7 delete_my_account przeszło dla konta z ulubionymi, było: ' || w);
  select count(*) into n_a from public.przepisy_ulubione where user_id = a;
  select count(*) into n_b from public.przepisy_ulubione where user_id = b;
  perform pg_temp.zakladam(n_a = 0, 'K8 po wywołaniu konto A ma 0 pozycji, jest ' || n_a);
  perform pg_temp.zakladam(n_b = 1, 'K9 pozycja innego konta nietknięta, jest ' || n_b);
  perform pg_temp.zakladam(exists (select 1 from auth.users u where u.id = a and u.email like 'deleted+%'), 'K10 konto zanonimizowane jak dotąd (auth.users zostaje, więc sama kaskada FK by nie wystarczyła)');
  raise exception 'TESTY USUWANIE ULUBIONE ZIELONE: % asercji', current_setting('test.n');
end $t$;
