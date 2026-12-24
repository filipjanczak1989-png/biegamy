-- KONTROLA (Privacy Shield, faza II, pkt 1): czy na produkcji nadal obowiązuje polityka athletes_read_public.
-- TYLKO ODCZYT KATALOGU BAZY. Nie dotyka żadnego wiersza tabeli athletes ani innych danych osób: czyta wyłącznie pg_policies
-- (nazwy i treść reguł dostępu) oraz uprawnienia kolumn. Całość to jedno polecenie SELECT: niczego nie zapisuje i nie zmienia.
-- Ostatnia kolumna: ta sama migracja 20261114 zdejmowała też politykę read_comments (każdy zalogowany czytał wszystkie komentarze przy treningach).
-- Uruchamia wyłącznie Dyrektor. Instrukcja i odczyt wyniku: docs/prywatnosc/kontrola-athletes-read-public.md.
select
  case
    when exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'athletes' and p.policyname = 'athletes_read_public')
      then 'UWAGA: polityka athletes_read_public OBOWIAZUJE'
    when exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'athletes' and p.cmd in ('SELECT', 'ALL')
                   and coalesce(p.qual, '') ~* 'is_public')
      then 'UWAGA: inna polityka odczytu athletes powoluje sie na is_public'
    else 'OK: brak polityki athletes_read_public i brak odczytu athletes po is_public'
  end as wynik,
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = 'athletes' and p.cmd in ('SELECT', 'ALL')) as polityk_odczytu,
  (select string_agg(p.policyname, ', ' order by p.policyname) from pg_policies p
    where p.schemaname = 'public' and p.tablename = 'athletes' and p.cmd in ('SELECT', 'ALL')) as nazwy_polityk_odczytu,
  (select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'athletes') as rls_wlaczone,
  has_table_privilege('anon', 'public.athletes', 'select') as anon_czyta_tabele,
  has_column_privilege('authenticated', 'public.athletes', 'email', 'select') as zalogowany_ma_kolumne_email,
  has_column_privilege('authenticated', 'public.athletes', 'phone', 'select') as zalogowany_ma_kolumne_phone,
  has_column_privilege('authenticated', 'public.athletes', 'date_of_birth', 'select') as zalogowany_ma_kolumne_date_of_birth,
  exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'log_comments' and p.policyname = 'read_comments') as stara_polityka_komentarzy_obowiazuje;
