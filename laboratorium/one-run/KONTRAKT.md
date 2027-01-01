# ONE FILE — EVERYTHING READY · przekazanie Klaudiuszowi

Baza map Astry I `4f58b290a26442de7219cd6bd6bd94e1bbd46e5a`. Commit implementacji `d8436c1d7d9e388e1b46adb370a74dfab0d1f441`. Patch sprawdzony przez git apply --check w osobnym czystym drzewie tej bazy. Nominacja 1.4.7 pozostaje osobno. Na widocznej gałęzi koordynacyjnej 4c26fbf6 znalazłam nominację, bez osobnej nowej dostawy ONE FILE. Poniżej proponowany styk zgodny z aktualnymi operacjami. Wymaga potwierdzenia po integracji równoległych prac.

## Podział odpowiedzialności

1. W widoku zawodnika w becie `pierwsze.mjs` przekazuje File z formularza lub upuszczenia do historii. `widok-treningow.mjs` montuje `jeden(root,{zapis,szczegoly,signal,tryb})` i udostępnia jego open(file). W przypadku własnego koordynatora należy zachować jednego właściciela pliku i przekazać wejście raz. Nie montować obok drugiego importera. Osobne przypisanie okrążeń do planu i starszy archiwalny importer zachowują swoje zadania. Trener nadal ma analizę bez zapisu za zawodnika.
2. Właścicielem odczytu jest karta. Jeden FileReader → Uint8Array → czytajPrzebieg → przebieg → przygotuj. Te same bajty trafiają do podglądu zapisu i analizy rozszerzonej. Współdzielimy odczyt, parser dziennika nadal niezależnie weryfikuje bajty. Zmiana pliku anuluje niedokończony odczyt. Widok usuwa zasoby przy odłączeniu. Zamknięcie podglądu nie cofa już wysłanej operacji zapisu.
3. `szczegoly(box,wejscie)` przekazuje dane do widokPrzebiegu. Wybór kolejnych plików lub prywatnego JSON Native Run jest jawny w Innych źródłach. Odtwarzacz, geometria, odcinki, pozycja i miary pochodzą z modułów One i Astry I. Poprawka w mapa.mjs dotyczy skali widoku po obrocie i etykiet. Bez zmian przeliczania wyników.
4. `zapis(box,{file,bytes},gotowe,anuluj)` jest dostępny po prawoImportu.zapis. przygotujZapis korzysta z porownaj i zapiszGpx, w tym z istniejącej wersji, potwierdzeń, wyboru źródła, odmowy i powtórek. Bez nadania praw klientem. Analiza do 25 MiB. Zapis pojedynczego biegu do 4 MiB według istniejącego importera. Karta nie przekazuje śladu ani pliku na serwer. Brak trwałego zapisu GPS. Podgląd nie daje obietnicy późniejszego Replay z konta.
5. Przy braku próbek możliwy jest jeszcze zapis samych okrążeń. Obecny parser sygnalizuje to treścią „Ten plik nie ma przebiegu treningu.”. Prośba do Architekta o stabilny kod zamiast zależności od brzmienia zdania. Przy braku pakietu analizy historia pozostaje dostępna. Do dystrybucji offline uwzględnić jeden.mjs, jeden.css i importowane moduły map w manifeście docelowej kompilacji.

## Przyjęcie do kopii integracyjnej

Na czystej bazie Astry I zastosować **albo** git cherry-pick d8436c1d7d9e388e1b46adb370a74dfab0d1f441 **albo** git am z pliku Jeden-trening.patch. W równoległej wersji sprawdzić w szczególności wejścia w pierwsze.mjs i widok-treningow.mjs, obsługę pliku w widok-fit.mjs oraz zasoby serwera. Nie zastępować własnej wersji zapisu lub kontraktu backendu w ciemno.

Uruchomić proba-rc3.py, proba-drogi.py, proba-fit.py i proba-przebiegu.py w one/convergence oraz chromium.py z katalogu one/mapy. Próby laboratoryjne obejmowały także 27 testów Node w one/mapy z SILNIK ustawionym na bezwzględną ścieżkę silnik-v1.mjs, dla podroz.test.mjs, polaczenia.test.mjs oraz ../fit-wiarygodnosc.test.mjs. Sprawdzić całe wydanie i uprawnienia po rozwiązaniu konfliktów.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & USER EXPERIENCE
