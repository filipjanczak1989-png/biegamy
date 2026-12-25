# Wymagania integracyjne dla właściciela Heritage: Miasto Dobra, usuwanie kont, mapa danych

Od: Privacy & Security. Stan na 24.12.2026, gałąź `codex/one-privacy-security`.

Nie budujemy drugiego mechanizmu Miasta Dobra ani drugiego licznika. Wszystko niżej to warunki, które musi spełnić jeden, Twój mechanizm, żeby usunięcie konta, kopie zapasowe i eksport danych działały poprawnie. To, co w tej gałęzi dotknęło Twoich plików (`heritage/akcje.mjs`, `heritage/most.mjs`), jest propozycją do przejęcia albo zastąpienia. Jeżeli zrobisz to inaczej, próby wymienione przy każdym punkcie mówią, co ma pozostać prawdą.

## 1. Usunięcie konta nie zmniejsza wyniku akcji (decyzja Dyrektora, F2)

- Prawidłowo naliczone kilometry osoby, która usuwa konto, zostają w wyniku akcji jako anonimowa suma na akcję. Bez numeru konta, bez daty pojedynczego treningu, bez niczego, po czym da się wskazać człowieka.
- W tej gałęzi robią to tabele `heritage_akcja_odeszli` (suma na akcję) i `heritage_akcja_pokwitowania` (żeby to samo usunięcie nie policzyło się dwa razy) oraz funkcje `odczytOdchodzacego` i `zachowajPrzyUsunieciu`.
- Suma musi przeżyć: ponowne usunięcie tego samego konta, restart serwera, korektę treningu przed usunięciem, duplikat treningu, oczyszczenie kopii i odtworzenie kopii sprzed usunięcia.
- Próby: `privacy-odbior.test.mjs`, odbiór 6a do 6g.

## 2. Jedno wejście przed usunięciem: `przedUsunieciem`

Każda droga, która kasuje dane osoby, musi najpierw zawołać Heritage. Dróg jest pięć i wszystkie przyjmują ten sam hak:

| Droga | Gdzie |
|---|---|
| usunięcie konta na żądanie | `daneOsobowe(g,{…,przedUsunieciem})` |
| czyszczenie kopii zapasowych | `oczyscKopie` w `hosting/kopie.mjs` |
| odtworzenie kopii | `odtworz` |
| zwolnienie miejsca | `zwolnij` |
| dokończenie usunięć przy starcie | `przedStartem` |

Jeżeli dodasz własną drogę usuwania albo zmienisz podpis haka, pominięcie którejkolwiek z nich wraca do F2: licznik spadnie po odtworzeniu kopii.

## 3. Organizator widzi sumę, nie ludzi

`akcjeOsoby` i raport akcji nie mogą pokazać, ile osób odeszło, kiedy ani ile wniosła każda z nich. Dopuszczalna jest jedna liczba na akcję. Przy akcji z jednym uczestnikiem suma wskazuje człowieka: to pytanie jest u prawnika (`DO-KONSULTACJI-PRAWNEJ.md`, rozdział 4) i do tego czasu zostaje jak jest.

## 4. `heritage_rewizje` do mapy danych, zanim port aktywności trafi na serwer

`heritage/aktywnosci.mjs` tworzy tabelę `heritage_rewizje(org,konto,zakres,wersja,liczba,skrot)`. Ma numer konta, a nie ma jej w `convergence/mapa-danych.mjs`. Dziś serwer One tego portu nie uruchamia, więc próba kompletności mapy jej nie widzi. Po podłączeniu:

- wpis w `MAPA.heritage` z `usun:'konto=:k'`,
- decyzja, czy trafia do kopii danych osoby (to licznik techniczny, proponuję: nie, z uzasadnieniem w mapie),
- bez tego usunięcie konta zatrzyma się na nieznanej tabeli albo zostawi numer konta w pliku.

## 5. Każda nowa tabela i każde nowe polecenie Heritage

- Nowa tabela: wpis w mapie danych w tym samym commicie. Pilnuje tego `convergence-usuwanie.test.mjs`.
- Nowe polecenie: wpis w `convergence/izolacja-rejestr.json`. Pilnuje tego `izolacja-polecen.test.mjs` (w pełnym zestawie) i workflow `one-izolacja` na GitHubie. Drugi wpis, z rolami, w `convergence/uprawnienia-rejestr.json`: `uprawnienia-polecen.test.mjs` podaje, co zmierzył. Jeżeli polecenie zwraca dane osoby, podłóż je w `privacy-odbior-pelny.test.mjs` i wpisz polecenie do `zeZnacznikiem`.
- Dziś w rejestrze jest 109 odczytów bez podłożonych danych, w tym polecenia Heritage. Liczba może tylko maleć.

## 6. Czego nie ruszałem

Społeczność, zdjęcia Heritage, moderacja, profile, odznaki. Przegląd izolacji je obejmuje (pełny odbiór 1 i 5), zmian w nich nie ma.
