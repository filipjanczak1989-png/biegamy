-- 20261238_trasy_zgoda.sql — zgoda na pokazywanie kształtu tras innym (MAPKI, etap „zgoda”; decyzja 1.12.2026).
--
-- athletes.trasy_publiczne: DOMYŚLNIE FAŁSZ dla wszystkich kont, także istniejących. Dopóki zawodnik sam nie włączy przełącznika w profilu,
--   jego kształt trasy (trasy.ksztalt_pub) nie trafia do nikogo poza nim i jego trenerem. Sama kolumna niczego jeszcze nie pokazuje: czytać ją
--   będą dopiero funkcje tablicy i kafla Społeczności (T4b, T4c), i tylko razem z profilem publicznym.
-- DOSTĘP: odczyt kolumny dla zalogowanych (tabela ma uprawnienia odczytu per kolumna, nowa kolumna nie dostaje ich sama); wiersze dalej
--   ograniczają istniejące polityki (właściciel, jego trener). Zmienia tylko właściciel (polityka athletes_update_own, bez zmian). Anon bez dostępu.
--   Widok public_athletes NIE dostaje tej kolumny.
-- STANY: kolumny nie ma → dodana; jest i ma właściwy kształt → tylko uprawnienie ustawione od nowa. Wyjątek (nic nie zmienione), gdy istniejąca
--   kolumna ma inny typ, dopuszcza brak wartości albo ma inną wartość domyślną (stan częściowy), albo gdy asercje nie przejdą.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/trasy-zgoda-test.sh (przed wdrożeniem z TZ_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261238_trasy_zgoda.sql"
-- Wycofanie: 20261238_WYCOFANIE_trasy_zgoda.sql (usuwa kolumnę; zgody trzeba by zebrać od nowa).

begin;

create temp table if not exists _trasy_zgoda_komunikat (komunikat text) on commit drop;
truncate _trasy_zgoda_komunikat;
insert into _trasy_zgoda_komunikat
select case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_publiczne')
            then 'trasy_publiczne już była: uprawnienie odczytu ustawione od nowa, wartości bez zmian'
            else 'dodano athletes.trasy_publiczne (domyślnie fałsz dla wszystkich kont)' end;

do $$
declare k record;
begin
  select data_type, is_nullable, column_default into k from information_schema.columns
   where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_publiczne';
  if found and (k.data_type is distinct from 'boolean' or k.is_nullable is distinct from 'NO' or k.column_default is distinct from 'false') then
    raise exception 'trasy_zgoda: istniejąca kolumna ma inny kształt (%, null %, domyślnie %): stan częściowy, nic nie zmienione', k.data_type, k.is_nullable, k.column_default;
  end if;
end $$;

alter table public.athletes add column if not exists trasy_publiczne boolean not null default false;
comment on column public.athletes.trasy_publiczne is 'Zgoda zawodnika na pokazywanie kształtu jego tras innym (20261238). Domyślnie fałsz; zmienia tylko właściciel w profilu.';

revoke all (trasy_publiczne) on table public.athletes from public, anon;
grant select (trasy_publiczne) on table public.athletes to authenticated;

-- ── asercje: przy błędzie wyjątek i nic nie zmienione ──
do $$
begin
  if has_column_privilege('anon', 'public.athletes', 'trasy_publiczne', 'SELECT') or has_column_privilege('anon', 'public.athletes', 'trasy_publiczne', 'UPDATE') then
    raise exception 'trasy_zgoda: anon ma dostęp do kolumny'; end if;
  if not has_column_privilege('authenticated', 'public.athletes', 'trasy_publiczne', 'SELECT') then raise exception 'trasy_zgoda: zalogowany nie czyta kolumny'; end if;
  if not has_column_privilege('authenticated', 'public.athletes', 'trasy_publiczne', 'UPDATE') then raise exception 'trasy_zgoda: właściciel nie zmieni zgody'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'public_athletes' and column_name = 'trasy_publiczne') then
    raise exception 'trasy_zgoda: kolumna trafiła do widoku public_athletes'; end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'athletes' and policyname = 'athletes_update_own' and cmd = 'UPDATE') then
    raise exception 'trasy_zgoda: brak polityki athletes_update_own (zgodę mógłby zmienić ktoś inny albo nikt)'; end if;
  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'athletes' and cmd = 'UPDATE') is distinct from 1 then
    raise exception 'trasy_zgoda: inna liczba polityk zmiany niż jedna'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _trasy_zgoda_komunikat;
commit;
