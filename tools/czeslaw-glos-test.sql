-- Test po skutku 20261278 (kubełek czeslaw-glos). W transakcji z .sh, zawsze wycofanej. Nie czyta żadnych danych osób.
-- Ustawienie test.wycofane = '1' (po wycofaniu) odwraca oczekiwanie: kubełka ma nie być.
do $test$
declare
  n int := 0; b record; k int; po_wycofaniu boolean := coalesce(current_setting('test.wycofane', true), '') = '1';
begin
  select * into b from storage.buckets where id = 'czeslaw-glos';
  if po_wycofaniu then
    if found then raise exception 'FAIL W1: kubełek czeslaw-glos został po wycofaniu'; end if;
    raise exception 'TESTY WYCOFANIA GLOSU CZESLAWA ZIELONE (1)';
  end if;

  -- 1. kubełek jest, prywatny, 1 MB, tylko mp3
  if not found then raise exception 'FAIL 1: brak kubełka czeslaw-glos'; end if;
  if b.public is distinct from false then raise exception 'FAIL 1a: kubełek jest publiczny'; end if;
  if b.file_size_limit is distinct from 1048576 then raise exception 'FAIL 1b: limit pliku %', b.file_size_limit; end if;
  if b.allowed_mime_types is distinct from array['audio/mpeg'] then raise exception 'FAIL 1c: typy plików %', b.allowed_mime_types; end if;
  n := n + 1;

  -- 2. żadna polityka storage.objects nie otwiera tego kubełka (czyta i pisze tylko klucz serwera)
  select count(*) into k from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects'
    and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%czeslaw-glos%';
  if k is distinct from 0 then raise exception 'FAIL 2: polityk dla kubełka czeslaw-glos: %', k; end if;
  n := n + 1;

  -- 3. storage.objects ma włączone RLS (bez polityki = brak dostępu dla anon i authenticated)
  if (select c.relrowsecurity from pg_class c where c.oid = 'storage.objects'::regclass) is distinct from true then
    raise exception 'FAIL 3: storage.objects bez RLS'; end if;
  n := n + 1;

  -- 4. zalogowany użytkownik i anon nie widzą pliku w kubełku; klucz serwera widzi
  perform set_config('storage.allow_delete_query', 'true', true);
  insert into storage.objects (bucket_id, name) values ('czeslaw-glos', 'elevenlabs/proba-616.mp3');
  execute 'set local role authenticated';
  select count(*) into k from storage.objects o where o.bucket_id = 'czeslaw-glos';
  execute 'reset role';
  if k is distinct from 0 then raise exception 'FAIL 4a: authenticated widzi pliki kubełka (%)', k; end if;
  execute 'set local role anon';
  select count(*) into k from storage.objects o where o.bucket_id = 'czeslaw-glos';
  execute 'reset role';
  if k is distinct from 0 then raise exception 'FAIL 4b: anon widzi pliki kubełka (%)', k; end if;
  execute 'set local role service_role';
  select count(*) into k from storage.objects o where o.bucket_id = 'czeslaw-glos' and o.name = 'elevenlabs/proba-616.mp3';
  execute 'reset role';
  if k is distinct from 1 then raise exception 'FAIL 4c: klucz serwera nie widzi pliku próbnego (%)', k; end if;
  n := n + 1;

  raise exception 'TESTY GLOSU CZESLAWA ZIELONE (%)', n;
end $test$;
