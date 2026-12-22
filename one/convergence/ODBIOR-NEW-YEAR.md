# Odbiór końcowy przed Nowym Rokiem

Operacja NEW YEAR, FINAL INTEGRATION GATE. Kod `5a5bc2ea0de7ed5e38bf42a8dbe8fa1bb364a4f9` na gałęzi `codex/biegamy-convergence-lab`. Bramki i zestaw RC1 biegły dokładnie na tym commicie. Commit z raportem zmienia wyłącznie dokumenty i pliki wyników.

Raport pisze autor Genesis i Convergence, więc nie jest to audyt.

## Wynik

- **20 z 20 kroków** z prawdziwym zatwierdzeniem FIT, w organizacji syntetycznej dopuszczonej przez operatora. Zabezpieczenia zostały: w zwykłej nowej organizacji ta sama operacja daje 403 i niczego nie zapisuje.
- **Kandydat do odbioru: tak.** 10 bramek i 6 zestawów mutacji przeszło na czystej kopii.
- **Wydanie Bety: nie.** Otwartych jest 12 blokad (`KANDYDAT-BETA.md`). Niezależny zestaw RC1 Astry Cloud, uruchomiony bez zmian, daje dziś BLOCK.

## Punkty zadania

| Nr | Zadanie | Ocena | Dowód i zastrzeżenia |
|---|---|---|---|
| 1 | Checkpoint z aktualnym One, Genesis i Heritage VII | zaliczony | Mapa pochodzenia w `CONVERGENCE.md`. Program kandydata sprawdza skład w historii gita |
| 2 | Bez nakładania Cloud Lab i Preview | zaliczony | Żaden commit Cloud Lab nie jest w historii. Jej zestaw odbiorowy biegł z osobnej kopii |
| 3 | Prawdziwy port FIT w routerze | zaliczony | `bramka-fit.mjs` identyczny z `8e84fd28`. Port przechodzi przez most Genesis |
| 4 | Ścisły test Heritage z `--wymagaj-zatwierdzenia` | zaliczony | Kod 0, po poprawce projekcji dziennika i samego skryptu, opisanych niżej |
| 5 | Pełny przepływ od pliku do społeczności | zaliczony | HTTP: `convergence-fit.test.mjs` i 20 kroków. Ekrany One w Chromium: `proba-fit.py` |
| 6 | Wiele ID, duplikaty, korekty, wycofania, zgody, restart | **częściowy** | Działa wszystko poza jednym: po odebraniu zgody trenerowi zawodnik nie wycofa ani nie poprawi zatwierdzonego biegu (B7) |
| 7 | Tylko organizacje syntetyczne, kontrakt dla nowych | zaliczony | Lista w One nietknięta. Kontrakt w `GENESIS.md`, sprawdzony na kopii tymczasowej |
| 8 | C1, C2 i niezależna regresja | zaliczony | C1 i C2 3/3, regresja bez błędów. Nowszy test QA01 Astry Cloud przeczy C1 (B2) |
| 9 | Adapter Heritage a korekty czasu i daty | zaliczony | Oryginał **nie jest zgodny**: korekta startu zamykała zawodnikowi cały widok sportowy. Próba kontraktu na tej gałęzi działa i czeka na przyjęcie (C7) |
| 10 | Kandydat bez deklaracji wydania | zaliczony | `kandydat.mjs`, `KANDYDAT-BETA.md` |

## Bramki kandydata

Linux, 2 vCPU, 8 GB RAM, Node 24.12.0, strefa Europe/Warsaw, Chrome bez okna. Surowy wynik: `KANDYDAT.json`, ruch sieciowy prób: `SIEC.json`.

| Bramka | Wynik | Czas |
|---|---|---|
| Pełna regresja | 5382/5384, pominięte 2 | 182 s |
| 20 kroków, organizacja syntetyczna | 20/20 | 1 s |
| 15 kroków, dowolna nowa organizacja | 12 zaliczonych, 2 częściowe, 1 niezaliczony (krok 7: bramka FIT zamknięta celowo) | 1 s |
| C1 i C2 | 3/3 | 1 s |
| Heritage z wymaganym zatwierdzeniem FIT | kod 0, 17 kroków | 2 s |
| Bramka Beta Astry Cloud | 7/7 | 21 s |
| Restart trzech procesów | OK | 2 s |
| Aktualizacja z Convergence III i powrót | OK, widok zawodnika i trenera zostaje. Zamyka się tylko rozmowa z niejednoznacznego okresu zgody | 3 s |
| Docelowy kontrakt FIT w kopii | OK, testy bramki One z łatą 45/45 | 6 s |
| Chromium pod izolacją | 13/13, zero nieoczekiwanych hostów | 240 s |
| Mutacje Genesis | 81 na 81 wykryte | 192 s |
| Mutacje Convergence | 100 na 100 wykryte | 510 s |
| Mutacje Heritage | 25 na 25 wykryte | 18 s |
| Mutacje One | 32 na 32 wykryte | 7 s |
| Mutacje akcji One | 10 na 10 wykryte | 1 s |
| Mutacje IX One | 138 na 138 wykryte | 96 s |

Regresja obejmuje `tests/*.test.js`, `one/*.test.mjs`, World i Next: 5384 testów, 5382 zaliczonych, 0 błędów. Dwa pominięte, te same co w poprzednim odbiorze: jeden wymaga Deno, drugi pliku migracji spoza tego commitu („baza: sam fakt z zegarka, jeden bonus na dzień, tylko tabele gry, nic w rankingu”, „(4) prawdziwy Deno: import _shared/general-serwer.mjs liczy tak samo jak Node”).

W tej samej kopii osobno: wszystkie `one/*.test.mjs` 447/447, Genesis 48/48, Heritage 89/89, Convergence 60/60. To podzbiory regresji, nie dodatkowe testy.

Inne próby, nie sumowane z powyższymi:

| Próba | Gdzie | Wynik |
|---|---|---|
| Genesis samodzielnie | `836a38e` | 48/48 |
| Próba portu lokalnej Astry, powtórzona niezależnie | `8e84fd28` | kod 0 |
| Audyt Genesis i odbiór portów Astry Cloud | ta gałąź | 6/6 i 1/1 |
| Audyt Convergence Astry Cloud, starszy | ta gałąź | 6/7. Ostatni test żąda odmowy, którą jej późniejszy odbiór C1 zastąpił przyciętym profilem |
| PR #10 z prawdziwym rsync | `19646d4` | 5/5 |

## Niezależny zestaw RC1 Astry Cloud

Zestaw `one/qa-rc1` z Cloud Lab `a419c918`, na czystej kopii tego commitu, w trybie kalibracji. RC1 nikt jeszcze nie nominował.

| Próba | Bez zmian | Wariant próbny |
|---|---|---|
| QA01 zgody per zakres | **nie**: po cofnięciu planu żąda odmowy dla wskazanej osoby | tak |
| QA02 społeczność i skrzynka | tak | tak |
| QA03 prawdziwy FIT | **nie**: żąda zatwierdzenia w dowolnej nowej organizacji, odpowiedź 403 | tak |
| QA04 ciągłość archiwów | tak | tak |
| Kopie i akcje | tak | tak |
| Ekrany Chromium | 40 z 41, brakuje ekranu trenera, powód jak w QA01 | 41 z 41 |
| **Razem** | **BLOCK** | komplet |

Wariant istniał tylko w kopii tymczasowej: łata docelowego kontraktu, dopuszczenie organizacji przez operatora i pulpit według C1. Sprawdzał, czy za dwoma miejscami zatrzymania nie kryje się kolejny błąd. Nie kryje się. Nie zastępuje powtórki oryginału.

## Błędy znalezione w tej rundzie

W moim kodzie, naprawione, z testem i mutacją:

1. Zwykłe konto mogło założyć organizację o identyfikatorze z listy bramki FIT i otworzyć sobie zatwierdzanie. Teraz identyfikatory są zastrzeżone, a Genesis pyta drugi raz.
2. Cofnięcie i ponowne udzielenie samej zgody na treningi odsłaniało trenerowi importy sprzed cofnięcia. Teraz każdy zakres ma własny okres.
3. Szkic planu przeżywał cofnięcie i ponowienie zgody na plan. Teraz wygasa razem z nią.
4. Pierwsza poprawka punktu 2 zmieniała format zapisanego znacznika, przez co po aktualizacji baz trener i zawodnik straciliby dotychczasowe rozmowy o biegach. Wykryły to mutacje lokalnej Astry, a nie moja próba aktualizacji, która patrzyła tylko na ekran zawodnika. Znacznik wrócił do postaci One, a próba obejmuje też ekran trenera.
5. Program prób Chromium nie miał limitu czasu, więc zawieszona próba wstrzymałaby odbiór zamiast go oblać.

Na styku modułów, naprawione próbnie na tej gałęzi:

1. Bramka FIT nie zapisuje nazwy, której wymaga adapter Heritage. Po zatwierdzeniu cały widok sportowy zawodnika odpowiadał błędem 400.
2. Korekta startu FIT zamykała ten sam widok.
3. Wkład do celu tygodnia sumował wszystkie tygodnie.
4. Zatwierdzony FIT nie liczył się w pojedynkach: 0 zamiast 12 km.
5. Skrypt odbiorowy Heritage wysyłał korektę bez rewizji sesji, której One już wymaga.
6. Próba `proba.py` wisi na gałęzi Preview od Heritage VII, 3 razy na 3. `beta.mjs` jej nie uruchamia.

Nienaprawione, dla właścicieli modułów: B7, B8, powrót do pierwszego pliku po korekcie startu, ekran odmowy zatwierdzenia. Zadania są w `CONVERGENCE.md`.

## Decyzje dla Filipa

1. Scalenie PR #10 (B12). Bez niego każde scalenie One do main opublikuje pliki laboratorium.
2. Gdzie ma działać serwer zamkniętej Bety: komputer w studiu czy hosting (B4).
3. Czy po przyjęciu kontraktu operator może dopuszczać do zatwierdzania FIT dowolne organizacje (B6).
4. Kto moderuje zdjęcia oraz co i jak długo zostaje po usunięciu konta (B9, B10).
5. Czy zawodnik ma nadal widzieć biegi zlecone przez poprzedniego trenera (A9).
6. Czy pakiety startowe zostają: trener Coach Pro, studio i klub Studio (A8).

## Czego nie sprawdzono

Android, Windows, OBS, kamery, zegarki i pliki FIT z prawdziwych urządzeń. Prawdziwe logowanie i prawdziwe dane. Obciążenie wieloma osobami naraz. Czytnik ekranu i pełna zgodność z WCAG.
