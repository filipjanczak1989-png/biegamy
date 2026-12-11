-- WYCOFANIE 20261270: nic do cofnięcia w schemacie. Zerowanie prób jest jednorazową zmianą danych (kolejka zdjęć sama policzy próby od nowa, maks. 3, limit dzienny 40);
-- poprzednia liczba prób i komunikat zdjecie_blad nie są odtwarzane (nie mają znaczenia). Powrót do limitu 60 KB = cofnięcie zmiany LIMIT_BAJTOW w EF (revert commitu paczki 591).
begin;
select 'wycofanie 20261270: bez zmian w bazie' as komunikat;
commit;
