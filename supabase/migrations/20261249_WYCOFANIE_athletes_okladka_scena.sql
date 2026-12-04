-- 20261249_WYCOFANIE_athletes_okladka_scena.sql — usunięcie athletes.okladka_scena BEZ ruszania uprawnień widoku public_athletes.
-- Wybrane sceny PRZEPADAJĄ (komunikat podaje, ile ich było); okładki wracają do automatu z daty.
-- ŚWIADOMY KOMPROMIS: widok zostaje z 18 kolumnami, a okladka_scena w nim jest martwa: „null::text as okladka_scena”, zawsze NULL. Dzięki temu widok traci
--   zależność od kolumny w tabeli (można ją usunąć), a CREATE OR REPLACE VIEW zachowuje uprawnienia: zalogowany SELECT na całości, anon tylko 9 starych kolumn
--   po imieniu. To wycofanie nie zmienia żadnych uprawnień. Front czyta NULL jak „brak wyboru” i rysuje scenę z daty.
--   Wyczyszczenie widoku do 17 kolumn (DROP + CREATE + ponowne nadanie uprawnień) to osobny, późniejszy krok, świadomie poza tym wycofaniem.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-okladka/supabase/migrations/20261249_WYCOFANIE_athletes_okladka_scena.sql" ; echo "kod: $?"

begin;

create temp table if not exists _okladka_scena_wycofanie (komunikat text) on commit drop;
truncate _okladka_scena_wycofanie;
do $$
declare n bigint;
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'okladka_scena') then
    insert into _okladka_scena_wycofanie values ('okladka_scena nie było: nic do zrobienia'); return;
  end if;
  execute 'select count(*) from public.athletes where okladka_scena is not null' into n;
  insert into _okladka_scena_wycofanie values ('okladka_scena usunięta (wybranych scen było: ' || n || '); widok public_athletes zostaje z 18 kolumnami, okladka_scena zawsze NULL');
end $$;

create or replace view public.public_athletes
with (security_invoker = off) as
  select id,
         full_name,
         avatar_url,
         goal,
         race_goals,
         pb_marathon,
         pb_half,
         pb_10k,
         pb_5k,
         target_date,
         pb_marathon_year,
         pb_half_year,
         pb_10k_year,
         pb_5k_year,
         created_at,
         city,
         hr_public,
         null::text as okladka_scena
    from public.athletes
   where is_public = true;

alter table public.athletes drop constraint if exists athletes_okladka_scena_format;
alter table public.athletes drop column if exists okladka_scena;

do $$
declare t text;
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'okladka_scena') then raise exception 'wycofanie okladka_scena: kolumna została'; end if;
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'public_athletes') <> 18 then raise exception 'wycofanie okladka_scena: widok nie ma 18 kolumn'; end if;
  if has_table_privilege('anon', 'public.public_athletes', 'SELECT') then raise exception 'wycofanie okladka_scena: anon ma SELECT na całym widoku'; end if;
  foreach t in array array['id','full_name','avatar_url','goal','race_goals','pb_marathon','pb_half','pb_10k','pb_5k'] loop
    if not has_column_privilege('anon', 'public.public_athletes', t, 'SELECT') then raise exception 'wycofanie okladka_scena: anon stracił kolumnę %', t; end if;
  end loop;
  if has_column_privilege('anon', 'public.public_athletes', 'okladka_scena', 'SELECT') or has_column_privilege('anon', 'public.public_athletes', 'hr_public', 'SELECT') then raise exception 'wycofanie okladka_scena: anon widzi nową kolumnę widoku'; end if;
  if not has_table_privilege('authenticated', 'public.public_athletes', 'SELECT') then raise exception 'wycofanie okladka_scena: zalogowany bez SELECT na widoku'; end if;
  if (select c.reloptions::text from pg_class c where c.oid = 'public.public_athletes'::regclass) is distinct from '{security_invoker=off}' then raise exception 'wycofanie okladka_scena: widok stracił security_invoker=off'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _okladka_scena_wycofanie;
commit;
