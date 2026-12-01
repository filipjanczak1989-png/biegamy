-- 20261238_WYCOFANIE_trasy_zgoda.sql — usunięcie kolumny athletes.trasy_publiczne (zgoda na pokazywanie kształtu tras).
-- Zgody zapisane przez zawodników PRZEPADAJĄ (komunikat podaje, ile ich było). Profil nie psuje się po wycofaniu: przełącznik czyta kolumnę
-- osobnym zapytaniem i przy błędzie po prostu się nie pokazuje. Najpierw wycofać funkcje, które czytają kolumnę (T4b, T4c), jeśli są wdrożone:
-- wycofanie przerywa się wyjątkiem, gdy od kolumny coś zależy (bez „cascade”).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261238_WYCOFANIE_trasy_zgoda.sql"

begin;

create temp table if not exists _trasy_zgoda_wycofanie (komunikat text) on commit drop;
truncate _trasy_zgoda_wycofanie;
do $$
declare n bigint;
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_publiczne') then
    insert into _trasy_zgoda_wycofanie values ('trasy_publiczne nie było: nic do zrobienia'); return;
  end if;
  execute 'select count(*) from public.athletes where trasy_publiczne' into n;
  insert into _trasy_zgoda_wycofanie values ('trasy_publiczne usunięta (zgód włączonych było: ' || n || ')');
end $$;

alter table public.athletes drop column if exists trasy_publiczne;

notify pgrst, 'reload schema';

select komunikat from _trasy_zgoda_wycofanie;
commit;
