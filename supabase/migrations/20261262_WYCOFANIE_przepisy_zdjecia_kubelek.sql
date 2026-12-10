-- 20261262_WYCOFANIE_przepisy_zdjecia_kubelek.sql — cofa 20261262: znikają cztery polityki i pusty kubełek przepisy-zdjecia.
-- Gdy w kubełku są pliki, wycofanie się zatrzymuje (nic nie kasuję bez decyzji Filipa): najpierw usuń pliki Storage API albo z panelu.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-przepisy-zdjecia/supabase/migrations/20261262_WYCOFANIE_przepisy_zdjecia_kubelek.sql" ; echo "kod: $?"

begin;

do $$
begin
  if exists (select 1 from storage.objects o where o.bucket_id = 'przepisy-zdjecia') then
    raise exception 'wycofanie 20261262: w kubełku przepisy-zdjecia są pliki; usuń je najpierw (nic nie zmienione)';
  end if;
end $$;

drop policy if exists przepisy_zdjecia_odczyt on storage.objects;
drop policy if exists przepisy_zdjecia_dodaj on storage.objects;
drop policy if exists przepisy_zdjecia_zmien on storage.objects;
drop policy if exists przepisy_zdjecia_usun on storage.objects;

select set_config('storage.allow_delete_query', 'true', true);
delete from storage.buckets where id = 'przepisy-zdjecia';
select set_config('storage.allow_delete_query', 'false', true);

do $$
begin
  if exists (select 1 from storage.buckets where id = 'przepisy-zdjecia')
     or exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname like 'przepisy\_zdjecia\_%') then
    raise exception 'wycofanie 20261262: nowy obiekt został';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
