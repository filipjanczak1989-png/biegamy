-- WYCOFANIE 20261283_wellness_porzadki.sql: NIC nie przywraca, bo nie ma z czego. Migracja zerowała wartości i usuwała puste wiersze bez kopii
-- (dane o zdrowiu, celem było ich usunięcie). Struktura tabeli i funkcji się nie zmieniła, więc w bazie nie ma czego cofać.
-- Ponowne zbieranie wagi, oceny snu, VO2max i SpO2 to zmiana w supabase/functions/intervals-sync (627a), nie migracja; dane wróciłyby tylko
-- z kolejnych synchronizacji (intervals oddaje wellness z ostatnich 7 dni).
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-627b/supabase/migrations/20261283_WYCOFANIE_wellness_porzadki.sql"
select 'WYCOFANIE 20261283: nic do wycofania w bazie; usuniętych wartości wellness nie da się przywrócić' as wynik;
