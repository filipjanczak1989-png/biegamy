-- WYCOFANIE 20261266: odmawia, gdy któryś przepis ma zdjęcie albo w kubełku są pliki (najpierw je usuń przez Storage API).
begin;

do $$
declare n int; m int;
begin
  select count(*) into n from public.recipes r where r.zdjecie_sciezka is not null;
  if n > 0 then
    raise exception 'wycofanie 20261266: % przepisów ma zdjecie_sciezka; nic nie zmienione', n;
  end if;
  select count(*) into m from storage.objects o where o.bucket_id = 'przepisy-zdjecia-pub';
  if m > 0 then
    raise exception 'wycofanie 20261266: w kubełku przepisy-zdjecia-pub jest % plików; nic nie zmienione', m;
  end if;
end $$;

alter table public.recipes drop constraint if exists recipes_zdjecie_sciezka_ck;
alter table public.recipes drop column if exists zdjecie_sciezka;

select set_config('storage.allow_delete_query', 'true', true);
delete from storage.buckets where id = 'przepisy-zdjecia-pub';
select set_config('storage.allow_delete_query', 'false', true);

do $$
begin
  if exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'recipes' and c.column_name = 'zdjecie_sciezka')
     or exists (select 1 from storage.buckets where id = 'przepisy-zdjecia-pub') then
    raise exception 'wycofanie 20261266: nowy obiekt został';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
