-- WYCOFANIE 20261269: zdejmuje cron, funkcje kolejki, licznik i kolumny prób. Zdjęcia (zdjecie_sciezka, kubełek) zostają.
begin;

select cron.unschedule(jobid) from cron.job where jobname = 'zdjecia-przepisow-kolejka';
drop function if exists public.zdjecia_kolejka_zajmij();
drop function if exists public.zdjecia_kolejka_jest_praca();
drop table if exists public.przepisy_zdjecia_licznik;
alter table public.recipes drop constraint if exists recipes_zdjecie_blad_ck;
alter table public.recipes drop constraint if exists recipes_zdjecie_proby_ck;
alter table public.recipes drop column if exists zdjecie_blad;
alter table public.recipes drop column if exists zdjecie_proba_at;
alter table public.recipes drop column if exists zdjecie_proby;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'zdjecia-przepisow-kolejka')
     or to_regclass('public.przepisy_zdjecia_licznik') is not null
     or to_regprocedure('public.zdjecia_kolejka_zajmij()') is not null
     or to_regprocedure('public.zdjecia_kolejka_jest_praca()') is not null
     or exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'recipes' and c.column_name in ('zdjecie_proby', 'zdjecie_proba_at', 'zdjecie_blad')) then
    raise exception 'wycofanie 20261269: nowy obiekt został';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
