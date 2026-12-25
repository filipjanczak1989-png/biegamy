# Odbiór modułów zawodnika i trenera

Wszystko na danych zmyślonych, na lokalnym serwerze i w Chromium. Bez telefonu, zegarka, prawdziwych kont i usług.

## Wyniki

Kod: `b1f37378b5ef0c309c6c091f0b352542df21d0ad`. Późniejsze zmiany dotyczą wyłącznie dokumentów.

| Odbiór | Wynik |
|---|---|
| Pełne testy | 1337: 1336 zielonych, 0 czerwonych, 1 pominięty (dotyczy tylko Windows) |
| Próby Chromium z kontrolą ruchu | 45 prób: 44 przeszły w pełnym przebiegu, `world-wyprawa` nie |
| Celowe usterki w nowych modułach | 27 z 27 wykrytych (kod `f0e56c72`, te moduły później się nie zmieniły) |

**`world-wyprawa`** zatrzymuje się na komunikacie „Obraz zwolnił. Wznów, gdy będziesz gotowy”. Gra sama robi przerwę, gdy obraz liczy się za wolno, a tu liczy go procesor bez karty graficznej. W pełnym przebiegu, obok dwóch innych prób, nie przeszła. Uruchomiona osobno na tym samym kodzie przeszła. Uruchomiona osobno na samej gałęzi Klaudiusza I (`401a3867`) nie przeszła. Pliki World są w obu gałęziach takie same, więc nie jest to skutek zmian w modułach zawodnika i trenera. Próba pozostaje niestabilna i wymaga decyzji jej właściciela.

## Nowe próby

| Próba | Co sprawdza |
|---|---|
| `trening.test.mjs`, `nauka.test.mjs` | Struktura treningu, czytanie słów, wskaźniki na ręcznie policzonych przykładach |
| `operacje-planu.test.mjs` | Zmiana wielu treningów, cofnięcie, dwie karty naraz, złe żądania, kalendarz okresu |
| `teczka.test.mjs` | Sprzęt, start, siła, łączenie wpisów, cisza, układ dnia, zgody i izolacja |
| `narzedzia-sportowca.test.mjs` | CSV, okresy, interwały z przerwą na czas, filtry panelu na 62 osobach |
| `prawdziwy-miesiac.test.mjs` | Trzydzieści dni klubu |
| Chromium `trening`, `narzedzia` | Cały obieg na 360 px (zawodnik) i 1280 px (trener), kontrola ruchu na zewnątrz |
| `mutacje-narzedzi.mjs` | 27 celowych usterek w nowych modułach. Uruchamiać w osobnej kopii |
| `convergence/pomiar-zespolu.mjs` | Panel trenera od 10 do 500 osób, wyniki w `COACH-PRO.md` |

## Miesiąc klubu

Trzech trenerów, stu zawodników, cztery poziomy, 30 dni z przesuwanym zegarem przez HTTP: 2170 zleconych treningów, 1563 wykonane, 324 pominięte, 59 poprawek, 20 startów, 11 przerw, zmiana trenera, wycofanie zgód, odejścia z klubu i 35 prób dostępu zakończonych odmową. Próba prowadzi własny zeszyt i porównuje go z planem, dziennikiem, kalendarzem, raportem, panelem trenera i odczytami Wiesława.

To symulacja, a nie miesiąc pracy serwera. Nie obejmuje importu z plików (zamknięty decyzją operatora), studia i wielu godzin działania pod obciążeniem.

Znalazła dwa błędy, oba naprawione: długi kalendarz po zmianie trenera gubił dawny plan zawodnika, a interwały z przerwą liczoną czasem nie łączyły się z biegiem.

## Niestabilna próba `historia`: przyczyna

Dane próby liczyły „60 i 61 dni temu” jako wielokrotność 24 godzin. 25.10.2026 doba ma 25 godzin. Gdy próba startowała między 0:00 a 1:00, oba biegi wypadały tego samego dnia, a przy trzech zapisach One słusznie nie podpowiada, który zostawić. Błąd był w danych próby, a produkt działał prawidłowo. Próba ma dziś kotwicę w dniach kalendarzowych i rusza w czterech stałych chwilach, także w nocy po zmianie czasu. Szczegóły: `convergence/PRZEKAZANIE-FINAL.md`.

## Usterki własne, wykryte tym odbiorem

- Data „2026-12-15” zamiast „15 grudnia” przy tempie progowym. Znalazła ją próba `trasa`.
- Zmieniona nazwa przycisku przy TCX, której nie znały próby `fit` i `atleta-gpx`.

- Checkpoint `7a0260b0` złamał kontrolę budowy silnika Wiesława (`czeslaw.test.mjs`) i został wypchnięty bez pełnego przebiegu. Naprawione w `f0e56c72`, opis w `CZESLAW-SPORT-CONTRACT.md`.

## Dla Klaudiusza I

0. `universe-podstawy.test.mjs` przechodzi tylko uruchomiony z głównego katalogu repozytorium. Wszystkie pozostałe działają także z `one/`.
1. Gałąź `codex/athlete-coach-ultimate` zawiera już `codex/one-nastepne` w stanie `401a3867`, ze wspólnym kalendarzem trenera i konsultacjami. Konflikty w `panel.mjs`, `klub.mjs`, `serwer.mjs` i `convergence/proby.mjs` rozwiązałem sumą obu stron.
2. `codex/studio-os-intelligent-gym` (`e40e3e79`) łączył się bez konfliktów tekstowych przed `401a3867`. Prób na tym złożeniu nie było.
3. Projekt Astry II (`bf211008`): dwa konflikty, rozwiązanie w kontrakcie, rozdział 4.10. Próby `narzedzia` i `trening` na wspólnym drzewie przeszły, zanim doszło złożenie `401a3867`. Pełnego odbioru z tym projektem nie było.
4. Nowa tabela to `teczka_osoby`. Powstaje sama i jest w mapie danych, usuwaniu konta i kopii danych. Migracji na istniejących danych nie ma.
5. Nowe polecenia: `teczka`, `zapiszTeczke`, `podgladZmian`, `zmienWiele`, `cofnijZmiany`, `kalendarzOkresu`. Są w rejestrach izolacji i uprawnień.
6. Nowe ekrany widać tylko w ustawieniu Bety. Bez niego One wygląda jak dotąd.

## Czego nie sprawdzono

Prawdziwego telefonu, czytnika ekranu, Windows, drukarki, wieloletnich dzienników, wielu trenerów pracujących naraz pod obciążeniem.

# Professional 4.0

## Co sprawdza regresja

- Pełny zestaw `node --test` i wszystkie próby Chromium z listy `convergence/proby.mjs` (50 pozycji, w tym nowe `przebieg` i `sezon`).
- Niezależne rachunki: `nauka-okresow.test.mjs`, `przebieg.test.mjs`, `laboratorium-sportu.test.mjs`. Wzorce policzono na kartce albo drugą, prostą drogą.
- Pliki FIT, aktywność i trening, odczytuje oficjalny `garmin-fit-sdk`.
- Dwa równoczesne zapisy tego samego planu: jeden wchodzi, drugi dostaje konflikt. Rok i zmiana czasu: `pro4.test.mjs`.

## Wydajność na komputerze prób

Mediana z pięciu pytań, cały serwer przez HTTP. `node convergence/pomiar-zespolu.mjs 500`.

| Osób | Zespół | Poranny przegląd | Kalendarz zespołu, 4 tygodnie | Podsumowanie grupy |
| --- | --- | --- | --- | --- |
| 10 | 14 ms | 13 ms | 27 ms | 22 ms |
| 50 | 48 ms | 43 ms | 41 ms | 81 ms |
| 100 | 81 ms | 87 ms | 39 ms | 158 ms |
| 250 | 203 ms | 264 ms | 47 ms | 411 ms |
| 500 | 416 ms | 415 ms | 51 ms | 808 ms |

Kalendarz pokazuje 25 osób na stronie, więc jego czas prawie nie rośnie. Podsumowanie grupy liczy wszystkich i przy 500 osobach trwa niecałą sekundę.

## Co wykrył pierwszy pełny odbiór (`13d3e55f`)

1422 testy, 4 czerwone. Trzy odczyty sprawdzały treść pytania przed rolą, więc właściciel dostawał 400 zamiast odmowy. Danych nie widział. Rejestr izolacji przypisywał nowym odczytom dowód, którego próby nie dawały. Do prób doszły dane, które go dają, a limit odczytów bez dowodu został bez zmian. Czwarty test pilnował liczby prób.

## Celowe usterki

Szesnaście zmian psujących nowy kod, po jednej naraz, na osobnej kopii. Pierwszy przebieg: dziesięć złapanych, sześć przeszło (wzrost i tydzień lżejszy w sezonie, zamiana bloków z nadmiarowym numerem, czasy World u trenera, dni przed nami w „połowie planu”, źle dobrany wzorzec w FIT). Kod był poprawny, brakowało testów. Po ich dopisaniu wszystkie są wykrywane.

## Co wykrył drugi pełny odbiór (`59f9d19d`)

1423 testy: 1421 zielonych, 1 pominięty (Windows), 1 czerwony. Kalendarz zespołu oddawał trenerowi nazwę jego własnej grupy także wtedy, gdy w grupie był tylko dawny zawodnik. Planu, treningów ani danych o zdrowiu tam nie było. Teraz taka nazwa znika, tak jak w panelu zespołu. Z 50 prób 49 było zielonych, czerwone `przejscie` szukało tekstu z dokładną wielkością liter.

## Trzeci pełny odbiór (`eb9cb852`)

1424 testy: 1423 zielone, 1 pominięty (Windows), 0 czerwonych. Wszystkie 50 prób zielonych. GitHub: `bramki`, `testy` i `one-izolacja` zielone.


## Czwarty pełny odbiór: złożenie z II (`653b2a97`)

1483 testy: 1475 zielonych, 1 pominięty (Windows), 7 czerwonych. Z 53 prób 48 zielonych, cztery czerwone, a `silownia` uruchomiona osobno na czystej II jest zielona. Wszystkie czerwone testy i trzy próby pochodzą z II, przyczyny opisuje `PRZEKAZANIE-ATHLETE-COACH.md`. Czwarta próba, `trasa`, wykryła surową datę w pustym dniu posiłków. Po poprawce jest zielona. Pełnego odbioru po tej jednej linii nie powtarzano.
