-- Jedzenie, przepisy ręczne: test migracji 20261261 (runner: tools/przepisy-reczne-test.sh), jedna transakcja, zawsze wycofana.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  if p_uid is null then
    perform set_config('request.jwt.claims', '', true);
    execute 'set local role anon';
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
  exception when others then w := 'ERR ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;

do $T$
declare
  m_ath uuid; m_uid uuid; z_uid uuid; w text; idp uuid; idr uuid; nazwa text;
begin
  if to_regclass('public.przepisy_reczne') is null then raise exception 'FAIL 0: brak tabeli przepisy_reczne (bez wdrożenia: JPRZ_Z_MIGRACJA=1)'; end if;
  /* moderator: pierwszy zawodnik z konta; w teście wpisuję go na listę (wycofane razem z transakcją) */
  select a.id, a.user_id into m_ath, m_uid from public.athletes a where a.user_id is not null order by a.created_at limit 1;
  insert into public.moderatorzy (athlete_id) values (m_ath) on conflict do nothing;
  select u.id into z_uid from auth.users u where u.id <> m_uid and not exists (select 1 from public.moderatorzy m join public.athletes a on a.id = m.athlete_id where a.user_id = u.id) order by u.created_at limit 1;
  if z_uid is null then raise exception 'FAIL 0: potrzebne konto bez moderacji'; end if;

  insert into public.przepisy_reczne (tytul, skladniki, kroki, pory, opublikowany) values ('test opublikowany', array['a'], array['b'], array['po_treningu'], true) returning id into idp;
  insert into public.przepisy_reczne (tytul) values ('test szkic') returning id into idr;

  perform pg_temp.zakladam(pg_temp.wartosc(z_uid, format('select count(*)::text from public.przepisy_reczne where id = %L', idp)) = '1', 'zalogowany czyta opublikowany');
  perform pg_temp.zakladam(pg_temp.wartosc(z_uid, format('select count(*)::text from public.przepisy_reczne where id = %L', idr)) = '0', 'zalogowany nie czyta szkicu');
  perform pg_temp.zakladam(pg_temp.wartosc(m_uid, format('select count(*)::text from public.przepisy_reczne where id in (%L, %L)', idp, idr)) = '2', 'moderator czyta szkic i opublikowany');
  w := pg_temp.wartosc(null, 'select count(*)::text from public.przepisy_reczne');
  perform pg_temp.zakladam(w like 'ERR%', 'anon nie czyta (brak uprawnień), było: ' || w);
  w := pg_temp.wartosc(null, 'select public.przepisy_czy_moderator()::text');
  perform pg_temp.zakladam(w like 'ERR%', 'anon nie woła funkcji moderatora, było: ' || w);

  w := pg_temp.wartosc(z_uid, $q$insert into public.przepisy_reczne (tytul) values ('obcy') returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR%', 'zwykły zawodnik nie dodaje, było: ' || w);
  w := pg_temp.wartosc(z_uid, format('with u as (update public.przepisy_reczne set tytul = %L where id = %L returning 1) select count(*)::text from u', 'zmiana', idp));
  perform pg_temp.zakladam(w = '0', 'zwykły zawodnik nie zmienia, było: ' || w);
  w := pg_temp.wartosc(z_uid, format('with d as (delete from public.przepisy_reczne where id = %L returning 1) select count(*)::text from d', idp));
  perform pg_temp.zakladam(w = '0', 'zwykły zawodnik nie usuwa, było: ' || w);
  perform pg_temp.zakladam((select count(*) from public.przepisy_reczne where id = idp and tytul = 'test opublikowany') = 1, 'przepis po próbach zwykłego zawodnika bez zmian');

  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, skladniki, kroki, pory) values ('moderatora', array['x'], array['y'], array['na_co_dzien']) returning 'ok'$q$);
  perform pg_temp.zakladam(w = 'ok', 'moderator dodaje, było: ' || w);
  perform pg_temp.zakladam((select autor_id from public.przepisy_reczne where tytul = 'moderatora') = m_ath, 'autor ustawia się z konta piszącego');
  w := pg_temp.wartosc(m_uid, format('with u as (update public.przepisy_reczne set tytul = %L where id = %L returning 1) select count(*)::text from u', 'zmiana', idp));
  perform pg_temp.zakladam(w = '1', 'moderator zmienia, było: ' || w);
  w := pg_temp.wartosc(m_uid, format('with u as (update public.przepisy_reczne set autor_id = null where tytul = %L returning 1) select count(*)::text from u', 'moderatora'));
  perform pg_temp.zakladam((select autor_id from public.przepisy_reczne where tytul = 'moderatora') is not distinct from m_ath and w = '1', 'autora nie da się przepisać, było: ' || w);
  w := pg_temp.wartosc(m_uid, format('with d as (delete from public.przepisy_reczne where id = %L returning 1) select count(*)::text from d', idr));
  perform pg_temp.zakladam(w = '1', 'moderator usuwa, było: ' || w);

  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, opublikowany) values ('pusty', true) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', 'opublikować bez składników i kroków nie można, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, pory) values ('zła pora', array['kiedykolwiek']) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', 'nieznana pora odrzucona, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, porcje) values ('porcje', 0) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', 'porcje poniżej 1 odrzucone, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul) values ('') returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', 'pusty tytuł odrzucony, było: ' || w);
  /* limity i wzorzec ścieżki zdjęcia (zgodny z kubełkiem przepisy-zdjecia) */
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, zdjecie_sciezka) values ('foto', 'zupa-dyniowa_1.jpg') returning 'ok'$q$);
  perform pg_temp.zakladam(w = 'ok', 'poprawna ścieżka zdjęcia przyjęta, było: ' || w);
  foreach nazwa in array array['a/b.jpg', '../x.jpg', 'Zupa.jpg', 'x.png', '.jpg', 'a.b.jpg', ''] loop
    w := pg_temp.wartosc(m_uid, format($q$insert into public.przepisy_reczne (tytul, zdjecie_sciezka) values ('foto', %L) returning 'ok'$q$, nazwa));
    perform pg_temp.zakladam(w like 'ERR 23514%', 'zła ścieżka zdjęcia odrzucona: [' || nazwa || '], było: ' || w);
  end loop;
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, skladniki) values ('60', array_fill('a'::text, array[60])) returning 'ok'$q$);
  perform pg_temp.zakladam(w = 'ok', '60 składników przyjęte, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, skladniki) values ('61', array_fill('a'::text, array[61])) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', '61 składników odrzucone, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, skladniki) values ('400', array[repeat('a', 400)]) returning 'ok'$q$);
  perform pg_temp.zakladam(w = 'ok', 'składnik 400 znaków przyjęty, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, skladniki) values ('401', array[repeat('a', 401)]) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', 'składnik 401 znaków odrzucony, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, skladniki) values ('pusty skladnik', array['a', '']) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', 'pusty składnik odrzucony, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, skladniki) values ('null skladnik', array['a', null]) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', 'null w składnikach odrzucony, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, kroki) values ('40', array_fill('a'::text, array[40])) returning 'ok'$q$);
  perform pg_temp.zakladam(w = 'ok', '40 kroków przyjęte, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, kroki) values ('41', array_fill('a'::text, array[41])) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', '41 kroków odrzucone, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, kroki) values ('1000', array[repeat('a', 1000)]) returning 'ok'$q$);
  perform pg_temp.zakladam(w = 'ok', 'krok 1000 znaków przyjęty, było: ' || w);
  w := pg_temp.wartosc(m_uid, $q$insert into public.przepisy_reczne (tytul, kroki) values ('1001', array[repeat('a', 1001)]) returning 'ok'$q$);
  perform pg_temp.zakladam(w like 'ERR 23514%', 'krok 1001 znaków odrzucony, było: ' || w);
  perform pg_temp.zakladam(has_function_privilege('anon', 'public.przepisy_lista_ok(text[],integer,integer)', 'execute') is false, 'anon bez EXECUTE na przepisy_lista_ok');
  perform pg_temp.zakladam(has_table_privilege('anon', 'public.przepisy_reczne', 'select') is false, 'anon bez SELECT');
  perform pg_temp.zakladam(has_function_privilege('anon', 'public.przepisy_czy_moderator()', 'execute') is false, 'anon bez EXECUTE na funkcji moderatora');
  perform pg_temp.zakladam(not exists (select 1 from information_schema.columns where table_name = 'przepisy_reczne' and (column_name ilike '%kcal%' or column_name ilike '%bial%' or column_name ilike '%makro%' or column_name ilike '%_g')), 'bez pól kalorii i makro');
  perform set_config('test.wynik', format('TESTY PRZEPISOW ZIELONE: %s asercji', current_setting('test.n')), true);
end $T$;
select current_setting('test.wynik') as wynik;
