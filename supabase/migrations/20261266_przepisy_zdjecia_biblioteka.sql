-- 20261266_przepisy_zdjecia_biblioteka.sql: zaplecze zdjęć przepisów z biblioteki (paczka 580, blizna 580).
--
-- 1) public.recipes.zdjecie_sciezka text null: ścieżka obiektu w kubełku (nie pełny URL), np. biblioteka/<uuid>.jpg; null = brak zdjęcia (front pokazuje grafikę grupy).
--    CHECK pilnuje kształtu ścieżki. Uprawnienia tabeli bez zmian: recipes czyta tylko authenticated, anon nic nie ma, zapis tylko service_role (generate-recipe, narzędzie).
-- 2) Kubełek przepisy-zdjecia-pub (NOWY, publiczny odczyt po adresie, bez polityk zapisu: zapisuje wyłącznie service_role z EF i narzędzia):
--    limit 100 KB (cel pojedynczego pliku 45 KB), typy image/jpeg i image/webp.
--    Dlaczego nie istniejący przepisy-zdjecia (20261262): jest PRYWATNY (odczyt tylko z podpisem/sesją, bez cache CDN), dopuszcza wyłącznie image/jpeg
--    z limitem 1 MB, a polityka zapisu wymaga nazwy płaskiej ^[a-z0-9][a-z0-9_-]{0,80}\.jpg$ (bez podfolderu) i moderatora; to kubełek zdjęć wgrywanych ręcznie przez moderatorów.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-zdjecia-przepisow/supabase/migrations/20261266_przepisy_zdjecia_biblioteka.sql"
begin;

do $$
declare b record;
begin
  if to_regclass('public.recipes') is null or to_regclass('storage.buckets') is null then
    raise exception '20261266: brak public.recipes albo storage; nic nie zmienione';
  end if;
  select * into b from storage.buckets where id = 'przepisy-zdjecia-pub';
  if found and (b.public is distinct from true or b.file_size_limit is distinct from 102400 or b.allowed_mime_types is distinct from array['image/jpeg','image/webp']) then
    raise exception '20261266: kubełek przepisy-zdjecia-pub już istnieje z innymi ustawieniami; nic nie zmienione';
  end if;
end $$;

alter table public.recipes add column if not exists zdjecie_sciezka text;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.recipes'::regclass and conname = 'recipes_zdjecie_sciezka_ck') then
    alter table public.recipes add constraint recipes_zdjecie_sciezka_ck
      check (zdjecie_sciezka is null or zdjecie_sciezka ~ '^biblioteka/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|webp)$');
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('przepisy-zdjecia-pub', 'przepisy-zdjecia-pub', true, 102400, array['image/jpeg','image/webp'])
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'recipes' and c.column_name = 'zdjecie_sciezka' and c.data_type = 'text' and c.is_nullable = 'YES') then
    raise exception '20261266: kolumna recipes.zdjecie_sciezka text null nie powstała';
  end if;
  if not exists (select 1 from storage.buckets b where b.id = 'przepisy-zdjecia-pub' and b.public is true and b.file_size_limit = 102400 and b.allowed_mime_types = array['image/jpeg','image/webp']) then
    raise exception '20261266: kubełek przepisy-zdjecia-pub bez wymaganych ustawień';
  end if;
  if exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%przepisy-zdjecia-pub%') then
    raise exception '20261266: kubełek przepisy-zdjecia-pub nie ma mieć polityk (zapis tylko service_role)';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
