-- 20261262_przepisy_zdjecia_kubelek.sql — Jedzenie: kubełek zdjęć przepisów pisanych ręcznie (tabela przepisy_reczne, migracja 20261261).
--
-- 1. Kubełek przepisy-zdjecia: prywatny, limit 1 MB na plik, tylko image/jpeg (jak zdjęcia wpisów). Ścieżka w przepisy_reczne.zdjecie_sciezka
--    to nazwa pliku względem kubełka; front czyta przez podpisane adresy.
-- 2. Cztery polityki na storage.objects, tylko dla authenticated:
--    - odczyt: każdy zalogowany (anon nic),
--    - dodawanie, zmiana, usuwanie: wyłącznie moderator (przepisy_czy_moderator(), tabela moderatorzy).
--    Nazwa pliku musi pasować do ^[a-z0-9][a-z0-9_-]{0,80}\.jpg$ (płasko, bez katalogów i bez ../).
-- Limit rozmiaru i typ pilnuje Storage API (kubełek); baza tego nie sprawdza, więc test sprawdza ustawienia kubełka.
-- ⚠️ Wymaga 20261261 (przepisy_czy_moderator). Szkice przepisów mogą mieć zdjęcie czytelne dla każdego zalogowanego, kto zna nazwę pliku.
-- Test po skutku (wycofana transakcja): tools/przepisy-zdjecia-test.sh (przed wdrożeniem z PZDJ_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-przepisy-zdjecia/supabase/migrations/20261262_przepisy_zdjecia_kubelek.sql" ; echo "kod: $?"
-- Wycofanie: 20261262_WYCOFANIE_przepisy_zdjecia_kubelek.sql (odmawia, gdy w kubełku są pliki).

begin;

do $$
declare b record;
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null or to_regprocedure('public.przepisy_czy_moderator()') is null then
    raise exception '20261262: brak storage albo funkcji przepisy_czy_moderator (migracja 20261261); nic nie zmienione';
  end if;
  select * into b from storage.buckets where id = 'przepisy-zdjecia';
  if found and (b.public is distinct from false or b.file_size_limit is distinct from 1048576 or b.allowed_mime_types is distinct from array['image/jpeg']) then
    raise exception '20261262: kubełek przepisy-zdjecia już istnieje z innymi ustawieniami; nic nie zmienione';
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('przepisy-zdjecia', 'przepisy-zdjecia', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists przepisy_zdjecia_odczyt on storage.objects;
create policy przepisy_zdjecia_odczyt on storage.objects for select to authenticated
  using (bucket_id = 'przepisy-zdjecia');

drop policy if exists przepisy_zdjecia_dodaj on storage.objects;
create policy przepisy_zdjecia_dodaj on storage.objects for insert to authenticated
  with check (bucket_id = 'przepisy-zdjecia' and public.przepisy_czy_moderator() and name ~ '^[a-z0-9][a-z0-9_-]{0,80}\.jpg$');

drop policy if exists przepisy_zdjecia_zmien on storage.objects;
create policy przepisy_zdjecia_zmien on storage.objects for update to authenticated
  using (bucket_id = 'przepisy-zdjecia' and public.przepisy_czy_moderator())
  with check (bucket_id = 'przepisy-zdjecia' and public.przepisy_czy_moderator() and name ~ '^[a-z0-9][a-z0-9_-]{0,80}\.jpg$');

drop policy if exists przepisy_zdjecia_usun on storage.objects;
create policy przepisy_zdjecia_usun on storage.objects for delete to authenticated
  using (bucket_id = 'przepisy-zdjecia' and public.przepisy_czy_moderator());

do $$
begin
  if not exists (select 1 from storage.buckets b where b.id = 'przepisy-zdjecia' and b.public is false and b.file_size_limit = 1048576 and b.allowed_mime_types = array['image/jpeg']) then
    raise exception '20261262: kubełek przepisy-zdjecia bez wymaganych ustawień';
  end if;
  if (select count(*) from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%przepisy-zdjecia%') <> 4
     or exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%przepisy-zdjecia%' and p.roles <> array['authenticated']::name[]) then
    raise exception '20261262: polityki kubełka przepisy-zdjecia inne niż cztery dla authenticated';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
