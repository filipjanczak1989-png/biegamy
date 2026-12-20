# BiegaMy One • raport weekendowy Alpha

Początek porównania 479ce502d71915b5fdf4fff5b2878b5a22402460. Końcowy kod e14b0f48062f761112b4ec9e340426cadae3c402. Zmiany dokumentacji po tej rewizji mają osobny commit w draft PR 9. [Procedura odbioru](FABLE_HANDOFF.md).

## Zmiany widoczne w produkcie

| Ścieżka | Wcześniej | Teraz | Granica |
|---|---|---|---|
| Wejście | Niejednoznaczne zatwierdzenie | Konto z listy, ważność kodu, Enter, przycisk i niezależność od wielkości liter | Konta próbne |
| Telefon | Plan i prosta seria | Dzień, historia wcześniejszych tygodni, posiłki z porcjami, postać i dwa schematy ruchu | Chrome oraz analiza APK, brak potwierdzenia na urządzeniu |
| Odbiór | Wspólny port utrudniał test restartu | Gotowa oddzielna kopia, START-BIEGAMY.cmd, lokalne uwagi i galeria. Restart na dynamicznych portach | Instalacja zależności przed pierwszym startem. Bez testu rzeczywistego dwukliku i zapisu formularza na dysku |
| [Dzień](widoki/dzien-nowy.jpg) | [Krótka lista](widoki/dzien.jpg) bez tygodnia | Zatwierdzony tydzień, cel, energia, wyzwanie, przejście do wiadomości i Czesława | Bez pełnej historii startów |
| [Plan](widoki/plan-mobilny.jpg) | Zamiana formularzem | Dwa wskazania albo przeciągnięcie do szkicu, anulowanie, odrzucenie | Tydzień, bez pełnej periodyzacji |

## Rejestr i dowody

Na 179 pozycjach liczba demonstratorów spadła z 82 do 79, pozycji w toku wzrosła z 38 do 41. Bez zmian pozostają 15 przetestowanych integracyjnie w opisanym zakresie, 30 nierozpoczętych, 5 wymagających zgody i 9 wymagających sprzętu. APP-001, APP-008 i BIZ-002 zmieniły status z demonstratora na pracę w toku. Zaktualizowano dowody ONE-006, ONE-007, APP-001, APP-008, BIZ-002, QA-005 i QA-020. Przejście do prac wdrożeniowych nie oznacza zamknięcia wymagania. Nie przyznano nowego statusu integracyjnego na podstawie samego zrzutu. [Wszystkie pozycje](MACIERZ.md).

Na 479ce502 wystąpił błąd czasu testu 537. Na fe880029 w świeżym klonie pełna regresja dała 5031 zaliczonych, 0 błędów i 1 pominięty z powodu migracji poza commitem. Na d1a86da9 wykryto 32 mutacje platformy i 10 mutacji akcji. Na kodzie trenera 112/112 testów łącznych One, Next i World. Ostatni pełny scenariusz Chrome zakończył się kodem 0. [Wyniki i nieudane próby](TEST_RESULTS.md).

## Odbiór właściciela

Uruchom one/START-BIEGAMY.cmd w wybranej kopii według [ODBIOR.md](ODBIOR.md). Wersje 0.1-local, 0.2-local i 0.3-local są lokalnie w one/android/.cache/wersje. Użyj one/PAKIETY-APK.cmd na komputerze budowania. APK 0.3 pochodzi z wcześniejszego etapu fe880029. Zmiany webowego dnia i trenera nie wchodzą do tego pliku. Zawieszenie wcześniejszego instalatora na Samsungu wymaga potwierdzenia na urządzeniu. [Próba Androida](TELEFON.md).

Nie wykonano testów docelowej kamery, robota, GPS ani BLE. Nie uzyskano zgody na integrację danych rzeczywistych, płatności czy publikację. Brak decyzji o wydaniu Beta.

Świeży klon e14b0f48062f761112b4ec9e340426cadae3c402. Instalacja z nowym cache npm, 23/23 składników, próba restartu dwóch procesów. Pełna regresja 5032 zaliczone, 0 błędów, 1 pominięty (migracja poza commitem), 103 zestawy, 460,60 s. Osobno One 103/103, World 8/8, Next 1/1. Wykryte mutacje 32/32 i 10/10. Po testach czyste drzewo Git.
