-- 20261249_athletes_okladka_scena.sql — wybrana przez zawodnika scena okładki profilu (Profil B; paczka A tweetera i okładki, decyzja Filipa 4.12.2026).
--
-- athletes.okladka_scena text: nazwa sceny z katalogu js/sceny-katalog.js (np. 'lato-jezioro'). NULL = automat z dzisiejszej daty (jak dotąd), więc nikomu
--   niczego nie zmienia. Format pilnuje CHECK: ^(zima|wiosna|lato|jesien)-[a-z0-9-]+$, najwyżej 40 znaków; czy scena istnieje w katalogu, sprawdza front
--   (nieznana nazwa wraca do automatu), a test tests/blizna-502 pilnuje, żeby każda nazwa z katalogu mieściła się w CHECK.
-- DOSTĘP: odczyt kolumny dla zalogowanych (tabela ma uprawnienia odczytu per kolumna, nowa kolumna nie dostaje ich sama); zmienia tylko właściciel
--   (polityka athletes_update_own, bez zmian; zalogowany ma UPDATE na wszystkich kolumnach). Anon bez dostępu do kolumny w tabeli.
-- WIDOK public_athletes (cudzy profil czyta go z frontu): dostaje okladka_scena NA KOŃCU jako 18. kolumnę (CREATE OR REPLACE VIEW nie zmienia kolejności i
--   zachowuje uprawnienia: zalogowany czyta cały widok, anon nadal tylko 9 starych kolumn po imieniu). Przed zmianą widoku sprawdzany jest jego obecny kształt:
--   dokładnie 17 kolumn z 20261112 i właściciel/opcje bez zmian; inny kształt = wyjątek, nic nie zmienione.
-- WYZWALACZE na athletes (odczytane z bazy 4.12): coach_id_zamek i f6_klucz_tylko_rpc działają tylko przy zmianie swoich kolumn, trasy_mapa_kasuj i trasy_odpowiedz
--   tylko przy zmianie trasy_publiczne/is_public; żaden nie dotyka okladka_scena. Asercja na końcu pilnuje, że to się nie zmieniło.
-- STANY: kolumny nie ma → dodana; jest i ma właściwy kształt (text, dopuszcza NULL, bez wartości domyślnej) → tylko uprawnienia i widok ustawione od nowa.
--   Wyjątek (nic nie zmienione), gdy istniejąca kolumna ma inny kształt albo gdy asercje nie przejdą.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/okladka-scena-test.sh (przed wdrożeniem z OS_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna, krok WORKTREE = MAIN przed migracją):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-okladka/supabase/migrations/20261249_athletes_okladka_scena.sql" ; echo "kod: $?"
-- Wycofanie jednym poleceniem:
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-okladka/supabase/migrations/20261249_WYCOFANIE_athletes_okladka_scena.sql" ; echo "kod: $?"

begin;

create temp table if not exists _okladka_scena_komunikat (komunikat text) on commit drop;
truncate _okladka_scena_komunikat;
insert into _okladka_scena_komunikat
select case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'okladka_scena')
            then 'okladka_scena już była: uprawnienia, ograniczenie i widok ustawione od nowa, wartości bez zmian'
            else 'dodano athletes.okladka_scena (domyślnie NULL = automat z daty) i dopisano ją do widoku public_athletes' end;

do $$
declare k record; kol text;
begin
  select data_type, is_nullable, column_default into k from information_schema.columns
   where table_schema = 'public' and table_name = 'athletes' and column_name = 'okladka_scena';
  if found and (k.data_type is distinct from 'text' or k.is_nullable is distinct from 'YES' or k.column_default is not null) then
    raise exception 'okladka_scena: istniejąca kolumna ma inny kształt (%, null %, domyślnie %): stan częściowy, nic nie zmienione', k.data_type, k.is_nullable, k.column_default;
  end if;
  select string_agg(a.attname, ',' order by a.attnum) into kol from pg_attribute a
   where a.attrelid = to_regclass('public.public_athletes') and a.attnum > 0 and not a.attisdropped and a.attname <> 'okladka_scena';
  if kol is distinct from 'id,full_name,avatar_url,goal,race_goals,pb_marathon,pb_half,pb_10k,pb_5k,target_date,pb_marathon_year,pb_half_year,pb_10k_year,pb_5k_year,created_at,city,hr_public' then
    raise exception 'okladka_scena: widok public_athletes ma inny kształt niż po 20261112 (%): najpierw odczyt stanu bazy, nic nie zmienione', coalesce(kol, 'brak widoku');
  end if;
end $$;

alter table public.athletes add column if not exists okladka_scena text;
comment on column public.athletes.okladka_scena is 'Scena okładki profilu wybrana przez zawodnika (20261249): nazwa z katalogu scen, np. lato-jezioro. NULL = automat z dzisiejszej daty.';

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.athletes'::regclass and conname = 'athletes_okladka_scena_format') then
    alter table public.athletes add constraint athletes_okladka_scena_format
      check (okladka_scena is null or (char_length(okladka_scena) <= 40 and okladka_scena ~ '^(zima|wiosna|lato|jesien)-[a-z0-9-]+$'));
  end if;
end $$;

revoke all (okladka_scena) on table public.athletes from public, anon;
grant select (okladka_scena) on table public.athletes to authenticated;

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
         okladka_scena
    from public.athletes
   where is_public = true;

-- ── asercje: przy błędzie wyjątek i nic nie zmienione ──
do $$
declare t text;
begin
  if has_column_privilege('anon', 'public.athletes', 'okladka_scena', 'SELECT') or has_column_privilege('anon', 'public.athletes', 'okladka_scena', 'UPDATE') then
    raise exception 'okladka_scena: anon ma dostęp do kolumny w tabeli'; end if;
  if not has_column_privilege('authenticated', 'public.athletes', 'okladka_scena', 'SELECT') then raise exception 'okladka_scena: zalogowany nie czyta kolumny'; end if;
  if not has_column_privilege('authenticated', 'public.athletes', 'okladka_scena', 'UPDATE') then raise exception 'okladka_scena: właściciel nie zmieni sceny'; end if;
  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'athletes' and cmd = 'UPDATE') is distinct from 1
     or not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'athletes' and policyname = 'athletes_update_own' and cmd = 'UPDATE') then
    raise exception 'okladka_scena: polityki zmiany athletes inne niż jedna athletes_update_own'; end if;
  if (select count(*) from pg_trigger g where g.tgrelid = 'public.athletes'::regclass and not g.tgisinternal and (g.tgtype & 16) <> 0 and g.tgattr::text = '') <> 0 then
    raise exception 'okladka_scena: na athletes jest wyzwalacz UPDATE bez listy kolumn, który mógłby blokować zmianę sceny'; end if;
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'public_athletes') <> 18 then raise exception 'okladka_scena: widok nie ma 18 kolumn'; end if;
  if has_table_privilege('anon', 'public.public_athletes', 'SELECT') then raise exception 'okladka_scena: anon ma SELECT na całym widoku'; end if;
  foreach t in array array['id','full_name','avatar_url','goal','race_goals','pb_marathon','pb_half','pb_10k','pb_5k'] loop
    if not has_column_privilege('anon', 'public.public_athletes', t, 'SELECT') then raise exception 'okladka_scena: anon stracił kolumnę widoku %', t; end if;
  end loop;
  if has_column_privilege('anon', 'public.public_athletes', 'okladka_scena', 'SELECT') then raise exception 'okladka_scena: anon widzi scenę w widoku'; end if;
  if not has_table_privilege('authenticated', 'public.public_athletes', 'SELECT') then raise exception 'okladka_scena: zalogowany bez SELECT na widoku'; end if;
  if (select c.reloptions::text from pg_class c where c.oid = 'public.public_athletes'::regclass) is distinct from '{security_invoker=off}' then raise exception 'okladka_scena: widok stracił security_invoker=off'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _okladka_scena_komunikat;
commit;
