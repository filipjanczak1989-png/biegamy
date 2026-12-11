-- 20261270_przepisy_zdjecia_proby_reset.sql (paczka 591, blizna 591): limit pliku zdjęcia przepisu w kolejce 60 -> 75 KB (stała LIMIT_BAJTOW w EF, kubełek ma 100 KB).
-- Przepisy, które wyczerpały 3 próby przez ten limit (np. Pizza: 65331 B i 61689 B ponad 61440 B), dostają świeże próby: zdjecie_proby = 0, zdjecie_proba_at i zdjecie_blad = null.
-- Dotyka WYŁĄCZNIE przepisów bez zdjęcia z 3 wyczerpanymi próbami; zdjęcia, przepisy w trakcie prób (0-2) i licznik dzienny bez zmian.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-zdjecia-591/supabase/migrations/20261270_przepisy_zdjecia_proby_reset.sql"
begin;

do $$
begin
  if not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'recipes' and c.column_name = 'zdjecie_proby') then
    raise exception '20261270: brak recipes.zdjecie_proby (najpierw 20261269); nic nie zmienione';
  end if;
end $$;

update public.recipes
   set zdjecie_proby = 0, zdjecie_proba_at = null, zdjecie_blad = null
 where zdjecie_sciezka is null and zdjecie_proby >= 3;

do $$
begin
  if exists (select 1 from public.recipes r where r.zdjecie_sciezka is null and r.zdjecie_proby >= 3) then
    raise exception '20261270: zostały przepisy bez zdjęcia z wyczerpanymi próbami';
  end if;
end $$;

commit;
