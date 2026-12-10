-- Jedzenie, kubełek przepisy-zdjecia: test migracji 20261262 (runner: tools/przepisy-zdjecia-test.sh), jedna transakcja, zawsze wycofana.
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
  m_ath uuid; m_uid uuid; z_uid uuid; n_ins text; nazwa text; ile_pol integer;
begin
  if not exists (select 1 from storage.buckets where id = 'przepisy-zdjecia') then
    raise exception 'FAIL 0: brak kubełka przepisy-zdjecia (bez wdrożenia: PZDJ_Z_MIGRACJA=1)';
  end if;
  select a.id, a.user_id into m_ath, m_uid from public.athletes a where a.user_id is not null order by a.created_at limit 1;
  insert into public.moderatorzy (athlete_id) values (m_ath) on conflict do nothing;
  select u.id into z_uid from auth.users u where u.id <> m_uid and not exists (select 1 from public.moderatorzy m join public.athletes a on a.id = m.athlete_id where a.user_id = u.id) order by u.created_at limit 1;
  if z_uid is null then raise exception 'FAIL 0: potrzebne konto bez moderacji'; end if;

  /* 1. ustawienia kubełka */
  perform pg_temp.zakladam((select b.public is false from storage.buckets b where b.id = 'przepisy-zdjecia'), 'kubełek prywatny');
  perform pg_temp.zakladam((select b.file_size_limit = 1048576 from storage.buckets b where b.id = 'przepisy-zdjecia'), 'limit 1 MB');
  perform pg_temp.zakladam((select b.allowed_mime_types = array['image/jpeg'] from storage.buckets b where b.id = 'przepisy-zdjecia'), 'tylko image/jpeg');

  /* 2. zapis: moderator tak, zwykły zalogowany i anon nie */
  perform pg_temp.zakladam(pg_temp.wartosc(m_uid, $q$with i as (insert into storage.objects (bucket_id, name) values ('przepisy-zdjecia', 'test-a.jpg') returning 1) select count(*)::text from i$q$) = '1', 'moderator dodaje plik');
  perform pg_temp.zakladam(pg_temp.wartosc(z_uid, $q$with i as (insert into storage.objects (bucket_id, name) values ('przepisy-zdjecia', 'test-z.jpg') returning 1) select count(*)::text from i$q$) like 'ERR%', 'zwykły zalogowany nie dodaje');
  perform pg_temp.zakladam(pg_temp.wartosc(null, $q$with i as (insert into storage.objects (bucket_id, name) values ('przepisy-zdjecia', 'test-n.jpg') returning 1) select count(*)::text from i$q$) like 'ERR%', 'anon nie dodaje');

  /* 3. nazwa pliku: płasko, małe litery, .jpg */
  foreach nazwa in array array['a/b.jpg', '../x.jpg', 'x.png', 'Duze.jpg', '.jpg', 'a.b.jpg', 'x.jpg ', 'x.jpg/y'] loop
    perform pg_temp.zakladam(pg_temp.wartosc(m_uid, format($q$with i as (insert into storage.objects (bucket_id, name) values ('przepisy-zdjecia', %L) returning 1) select count(*)::text from i$q$, nazwa)) like 'ERR%', 'moderator: zła nazwa odrzucona: ' || nazwa);
  end loop;

  /* 4. odczyt: zalogowani tak, anon nie */
  perform pg_temp.zakladam(pg_temp.wartosc(z_uid, $q$select count(*)::text from storage.objects where bucket_id = 'przepisy-zdjecia' and name = 'test-a.jpg'$q$) = '1', 'zwykły zalogowany czyta');
  perform pg_temp.zakladam(pg_temp.wartosc(m_uid, $q$select count(*)::text from storage.objects where bucket_id = 'przepisy-zdjecia' and name = 'test-a.jpg'$q$) = '1', 'moderator czyta');
  perform pg_temp.zakladam(pg_temp.wartosc(null, $q$select count(*)::text from storage.objects where bucket_id = 'przepisy-zdjecia'$q$) in ('0') or pg_temp.wartosc(null, $q$select count(*)::text from storage.objects where bucket_id = 'przepisy-zdjecia'$q$) like 'ERR%', 'anon nie czyta');

  /* 5. zmiana i usuwanie (Storage blokuje DELETE z SQL bez tej flagi; w teście i tak wszystko wycofane) */
  perform set_config('storage.allow_delete_query', 'true', true);
  perform pg_temp.zakladam(pg_temp.wartosc(z_uid, $q$with u as (update storage.objects set name = 'test-x.jpg' where bucket_id = 'przepisy-zdjecia' and name = 'test-a.jpg' returning 1) select count(*)::text from u$q$) in ('0') or false, 'zwykły zalogowany nie zmienia (0 wierszy)');
  perform pg_temp.zakladam(pg_temp.wartosc(z_uid, $q$with d as (delete from storage.objects where bucket_id = 'przepisy-zdjecia' and name = 'test-a.jpg' returning 1) select count(*)::text from d$q$) in ('0') or false, 'zwykły zalogowany nie usuwa (0 wierszy)');
  perform pg_temp.zakladam(pg_temp.wartosc(null, $q$with d as (delete from storage.objects where bucket_id = 'przepisy-zdjecia' returning 1) select count(*)::text from d$q$) in ('0') or pg_temp.wartosc(null, $q$with d as (delete from storage.objects where bucket_id = 'przepisy-zdjecia' returning 1) select count(*)::text from d$q$) like 'ERR%', 'anon nie usuwa');
  perform pg_temp.zakladam((select count(*) from storage.objects where bucket_id = 'przepisy-zdjecia' and name = 'test-a.jpg') = 1, 'plik przetrwał próby obcych');
  perform pg_temp.zakladam(pg_temp.wartosc(m_uid, $q$with u as (update storage.objects set name = 'test-b.jpg' where bucket_id = 'przepisy-zdjecia' and name = 'test-a.jpg' returning 1) select count(*)::text from u$q$) = '1', 'moderator zmienia nazwę na poprawną');
  perform pg_temp.zakladam(pg_temp.wartosc(m_uid, $q$with u as (update storage.objects set name = 'Zla/Nazwa.png' where bucket_id = 'przepisy-zdjecia' and name = 'test-b.jpg' returning 1) select count(*)::text from u$q$) like 'ERR%', 'moderator nie zmieni nazwy na złą');
  perform pg_temp.zakladam(pg_temp.wartosc(m_uid, $q$with u as (update storage.objects set bucket_id = 'biegamy-assets' where bucket_id = 'przepisy-zdjecia' and name = 'test-b.jpg' returning 1) select count(*)::text from u$q$) like 'ERR%', 'moderator nie przeniesie pliku do cudzego kubełka');
  perform pg_temp.zakladam(pg_temp.wartosc(m_uid, $q$with d as (delete from storage.objects where bucket_id = 'przepisy-zdjecia' and name = 'test-b.jpg' returning 1) select count(*)::text from d$q$) = '1', 'moderator usuwa');

  /* 6. utrata roli moderatora zamyka zapis */
  delete from public.moderatorzy where athlete_id = m_ath;
  perform pg_temp.zakladam(pg_temp.wartosc(m_uid, $q$with i as (insert into storage.objects (bucket_id, name) values ('przepisy-zdjecia', 'test-c.jpg') returning 1) select count(*)::text from i$q$) like 'ERR%', 'były moderator nie dodaje');

  /* 7. polityki: cztery, tylko authenticated; cudze kubełki nietknięte */
  select count(*) into ile_pol from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%przepisy-zdjecia%';
  perform pg_temp.zakladam(ile_pol = 4, 'cztery polityki kubełka, jest ' || ile_pol);
  perform pg_temp.zakladam(not exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname like 'przepisy\_zdjecia\_%' and p.roles <> array['authenticated']::name[]), 'polityki tylko dla authenticated');
  perform pg_temp.zakladam((select count(*) from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname = 'wpisy_zdjecia_odczyt_widocznych') <= 1, 'polityka kubełka wpisów nietknięta');
  perform set_config('test.wynik', format('TESTY ZDJEC PRZEPISOW ZIELONE: %s asercji', current_setting('test.n')), true);
end $T$;
select current_setting('test.wynik') as wynik;
