-- WYCOFANIE 20261284_intervals_klucze_api_kasacja.sql: NIC nie przywraca. Kluczy API nie ma z czego odtworzyć (kopii nie robimy, to sekrety osób),
-- a od 31.12.2026 warunki intervals.icu i tak zabraniają łączenia się nimi. Konta rozłączone migracją łączą się ponownie przez OAuth w profilu
-- (sekcja Połączenia); treningi, wellness i kopia szczegółów zostały. Struktura tabel się nie zmieniła, więc w bazie nie ma czego cofać.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-627b/supabase/migrations/20261284_WYCOFANIE_intervals_klucze_api_kasacja.sql"
select 'WYCOFANIE 20261284: nic do wycofania w bazie; usuniętych kluczy API nie da się przywrócić, ponowne połączenie tylko przez OAuth' as wynik;
