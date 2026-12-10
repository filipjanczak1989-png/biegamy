-- Test 20261268 usuwanie konta, pozostalosci (runner: tools/usuwanie-reszta-test.sh): jedna transakcja, zawsze wycofana.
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
declare a uuid; b uuid; def text; w text; slug text; n_f int; n_u int; n_d int; n_bf int; n_bu int; n_bd int;
begin
  select u.id into a from auth.users u where not exists (select 1 from public.coaches c where c.id = u.id) order by u.created_at limit 1;
  select u.id into b from auth.users u where not exists (select 1 from public.coaches c where c.id = u.id) and u.id <> a order by u.created_at limit 1;
  select s.slug into slug from public.akcje s order by s.slug limit 1;
  perform pg_temp.zakladam(a is not null and b is not null and a <> b and slug is not null, 'R0 są dwa konta niebędące trenerami i akcja');
  def := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  perform pg_temp.zakladam((length(def) - length(replace(def, 'DELETE FROM public.akcja_filmy_obejrzane WHERE user_id = v_uid;', ''))) / length('DELETE FROM public.akcja_filmy_obejrzane WHERE user_id = v_uid;') = 1, 'R1 funkcja kasuje akcja_filmy_obejrzane po user_id (raz)');
  perform pg_temp.zakladam((length(def) - length(replace(def, 'DELETE FROM public.akcja_ukryte          WHERE user_id = v_uid;', ''))) / length('DELETE FROM public.akcja_ukryte          WHERE user_id = v_uid;') = 1, 'R2 funkcja kasuje akcja_ukryte po user_id (raz)');
  perform pg_temp.zakladam((length(def) - length(replace(def, 'DELETE FROM public.dzis_nowe_konta       WHERE user_id = v_uid;', ''))) / length('DELETE FROM public.dzis_nowe_konta       WHERE user_id = v_uid;') = 1, 'R3 funkcja kasuje dzis_nowe_konta po user_id (raz)');
  perform pg_temp.zakladam(position('DELETE FROM public.przepisy_ulubione' in def) > 0 and position('DELETE FROM public.recipe_favorites' in def) > 0 and position('DELETE FROM public.nutrition_meals' in def) > 0, 'R4 dotychczasowe DELETE-y (także z 20261267) na miejscu');
  perform pg_temp.zakladam((select p.prosecdef and p.proconfig = array['search_path=pg_catalog, public'] and p.proowner::regrole::text = 'postgres' and p.proacl::text = '{postgres=X/postgres,authenticated=X/postgres}' from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure), 'R5 security definer, search_path, właściciel i uprawnienia bez zmian');
  insert into public.akcja_filmy_obejrzane (user_id, akcja_slug, film) values (a, slug, 'test-film-a'), (a, slug, 'test-film-a2'), (b, slug, 'test-film-b') on conflict do nothing;
  insert into public.akcja_ukryte (user_id, akcja_slug) values (a, slug), (b, slug) on conflict do nothing;
  insert into public.dzis_nowe_konta (user_id, kto) values (a, 'test'), (b, 'test') on conflict do nothing;
  select count(*) into n_f from public.akcja_filmy_obejrzane where user_id = a;
  select count(*) into n_u from public.akcja_ukryte where user_id = a;
  select count(*) into n_d from public.dzis_nowe_konta where user_id = a;
  perform pg_temp.zakladam(n_f >= 1 and n_u >= 1 and n_d >= 1, 'R6 przed wywołaniem konto A ma wiersze we wszystkich trzech tabelach');
  select count(*) into n_bf from public.akcja_filmy_obejrzane where user_id = b;
  select count(*) into n_bu from public.akcja_ukryte where user_id = b;
  select count(*) into n_bd from public.dzis_nowe_konta where user_id = b;
  w := pg_temp.polecenie(a, 'select public.delete_my_account()');
  perform pg_temp.zakladam(w is not distinct from 'ok', 'R7 delete_my_account przeszło, było: ' || w);
  perform pg_temp.zakladam((select count(*) from public.akcja_filmy_obejrzane where user_id = a) = 0, 'R8 akcja_filmy_obejrzane konta A: 0');
  perform pg_temp.zakladam((select count(*) from public.akcja_ukryte where user_id = a) = 0, 'R9 akcja_ukryte konta A: 0');
  perform pg_temp.zakladam((select count(*) from public.dzis_nowe_konta where user_id = a) = 0, 'R10 dzis_nowe_konta konta A: 0');
  perform pg_temp.zakladam((select count(*) from public.akcja_filmy_obejrzane where user_id = b) = n_bf and (select count(*) from public.akcja_ukryte where user_id = b) = n_bu and (select count(*) from public.dzis_nowe_konta where user_id = b) = n_bd, 'R11 wiersze innego konta nietknięte');
  raise exception 'TESTY USUWANIE RESZTA ZIELONE: % asercji', current_setting('test.n');
end $t$;
