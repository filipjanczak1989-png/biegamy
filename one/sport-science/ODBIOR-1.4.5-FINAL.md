> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Odbiór sportowy 1.4.5: Every Second Counts

Badany numer: `9ed3b0cbcf952614b4c6026b0c611b89d56666ab` (`origin/wydanie/one-1.4.5`), odłączona kopia, bez zmian. Dane syntetyczne. Autor: Klaudiusz Cloud II. Nie poprawiałem kodu produktu.

Dla porównania te same próby na 1.4.4, `e770292384c13fb8a69a72b2d4702ec649bf8480`.

## Wynik

| Zakres | 1.4.4 | 1.4.5 | Ocena |
|---|---|---|---|
| Macierz liczb w rozmowie, 88 przypadków z poprzedniej dostawy | 22 z 88 | 88 z 88 | PASS |
| Macierz po rozszerzeniu o sekundy i tempo rekordu, 105 przypadków | 22 z 105 | 95 z 105 | 3 błędne liczby, 7 pytań bez odpowiedzi |
| Przerwy w staniu i powtórzenia, 17 biegów × 3 zapisy | 32 z 51 | 41 z 51 | główny przypadek PASS; 1 regresja, 2 błędne liczby |
| Niepełna realizacja treningu, 10 sprawdzeń | 5 z 10 | 5 z 10 | jednostka PASS; tydzień i przypomnienie FAIL |

Zaliczenia nie przyznaję. Poniżej ustalenia z krokami; decyzja o wydaniu należy do integratora i Dyrektora.

## Ustalenia

| Nr | Priorytet | Co jest | Co powinno być | Od kiedy |
|---|---|---|---|---|
| ESC-01 | P1, błędna liczba | „10 km w 1 godzinę i 30 sekund to jakie tempo?” → „1:00:00 na 10 km to 6:00/km” | 1:00:30 i 6:03/km. Godzina z sekundami bez minut gubi sekundy | 1.4.4; wzorzec czasu w `sport-science/jednostki.mjs` (mój) wymaga minut, więc pytanie wraca do `czasZ` w `rachunek.mjs` |
| ESC-02 | P1, błędna liczba | „10 km w 46 minut 40 to jakie tempo?” → „46:00 na 10 km to 4:36/km” | 4:40/km albo pytanie, czy 40 to sekundy | 1.4.4 |
| ESC-03 | P1, błędna liczba | Przypomnienie o treningu: „W tym tygodniu wykonane 18 km z 24 km planu” przy 15 km przebiegniętych | „wykonane 15 km”. `czeslaw/proaktywny.mjs` sumuje metry zaplanowane jednostek oznaczonych jako wykonane, a nie metry z `wykonano` | 1.4.4 |
| ESC-04 | P2, błędna liczba | Okrążenia ręczne, 5 × 3 min po 5:45/km, rozgrzewka 6:15/km, przerwy w staniu: 7 powtórzeń, średnio 343 s i 941 m | 5 powtórzeń po 180 s. Gdy bieg różni się od rozgrzewki o mniej niż 18%, `podzial` wraca do starej reguły i liczy rozgrzewkę ze schłodzeniem. Dotyczy wolniejszych biegaczy | 1.4.4, poprawka 1.4.5 tego nie obejmuje |
| ESC-05 | P2, regresja | Okrążenia ręczne, 5 × 1000 m, stoper zatrzymywany na przerwy: brak podziału | 5 powtórzeń po 240 s, jak w 1.4.4. Nowa reguła „szybkie okrążenia jedno po drugim to nie powtórzenia” nie widzi przerwy, której zegarek nie zapisał | 1.4.5 |
| ESC-06 | P2 | Przerwa z dwóch okrążeń (45 s stania i 45 s marszu): Wiesław dostaje przerwę 45 s | 90 s. `zloz` zapisuje jako przerwę tylko ostatnie okrążenie między powtórzeniami | 1.4.4 |
| ESC-07 | P2 | Podsumowanie tygodnia: „Z planu zrobione 2 z 2”, „wykonane 2”, bez słowa, że jedna jednostka ma 5 z 8 km | obie miary: 2 z 2 jednostek i 15 z 18 km (83,3%). Kontrakt: `KONTRAKT-REALIZACJA.md` | 1.4.4 |
| ESC-08 | P3 | „Ile procent planu wykonałem w tym tygodniu?” → cel tygodnia 30 km, bez procentu. „Czy realizuję plan?” → „Tego nie wiem” | odpowiedź z rozliczenia planu | 1.4.4 |
| ESC-09 | P3 | „zrobione 63%” dla 5 z 8 km | 62,5%. One liczy 62,5, zdanie zaokrągla do całości | 1.4.4 |
| ESC-10 | P3, bez liczby | Bez odpowiedzi albo odpowiedź o ostatnim biegu: „100 m w 12 sekund”, „10 km w godzinę”, liczebniki słowami, „a w 45 minut?”, „ile metrów w 3 minuty 30 sekund po 4:00/km”, tempo rekordu | liczba z pytania albo z rekordu. Kalkulator liczy każde z nich; brakuje wejścia z rozmowy | 1.4.4 |
| ESC-11 | P3, bez liczby | Bez LAP: brak podziału, gdy nie ma rozgrzewki albo gdy tempo powtórzeń jest blisko rozgrzewki | podział po postojach. Błędnej liczby nie ma | 1.4.4 |

Bieg ciągły z trzema postojami i okrążeniem wciśniętym przy każdym postoju jest dzielony na 4 „powtórzenia” po 2,5 km. Bez planu nie da się go odróżnić od 4 × 2,5 km z przerwą w staniu, więc nie liczę tego jako usterki.

## 1. Macierz liczb w rozmowie

Polecenie: `KOPIA=<kopia> WYNIK=<plik> node --test one/sport-science/odbior/przebieg-rc17.mjs`.

| Grupa | Zakres | 1.4.4 | 1.4.5 |
|---|---|---|---|
| A | tempo z dystansu i czasu | 6 z 8 | 8 z 8 |
| B | czas odcinka w milach | 0 z 6 | 6 z 6 |
| C | przeliczenia jednostek | 0 z 13 | 13 z 13 |
| D | okrążenia i bieżnia | 2 z 8 | 8 z 8 |
| E | nieprawidłowe sekundy | 1 z 5 | 5 z 5 |
| F | pytanie o liczbę bez ostatniego treningu | 0 z 6 | 6 z 6 |
| G | dokładność dystansu | 1 z 6 | 6 z 6 |
| H | jednostki spoza zakresu | 1 z 4 | 4 z 4 |
| J | czas słowami (Janusz X) | 5 z 19 | 19 z 19 |
| K | sekundy i czas słowami, nowe | 0 z 15 | 7 z 15 |
| S | odcinek w wątku | 4 z 4 | 4 z 4 |
| T | konto z dziennikiem i rekordem | 2 z 11 | 9 z 11 |

Grupa K i dwa przypadki w T są nowe w tym odbiorze. Wcześniejszych 88 oczekiwań nie zmieniałem.

Przypadki, które nie przeszły na 1.4.5:

| Grupa | Pytanie | Odpowiedź |
|---|---|---|
| K | 10 km w 1 godzinę i 30 sekund to jakie tempo? | 1:00:00 na 10 km to 6:00/km, czyli 10 km/h. |
| K | 10 km w 1 godzinę i 5 sekund to jakie tempo? | 1:00:00 na 10 km to 6:00/km, czyli 10 km/h. |
| K | 10 km w 46 minut 40 to jakie tempo? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. |
| K | 100 m w 12 sekund to jakie tempo? | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokojne w ostatnich tygodniach… |
| K | 10 km w godzinę to jakie tempo? | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokojne w ostatnich tygodniach… |
| K | ile metrów przebiegnę w 3 minuty 30 sekund po 4:00/km? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. |
| K | 10 km w 46 minut i 40 sekund to jakie tempo? → a w 45 minut? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. |
| K | 10 kilometrów w czterdzieści sześć minut i czterdzieści sekund to jakie tempo? | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokojne w ostatnich tygodniach… |
| T | jakie tempo ma mój rekord na 10 km? | Fakty: Ostatni bieg: 2026-12-22, bez oznaczonego rodzaju, 8 km, tempo 5:38/km. Uwaga: Żeby podać tempo spokojne, potrze… |
| T | Jakie mam rekordy życiowe? → jakie to tempo? | Fakty: Ostatni bieg: 2026-12-22, bez oznaczonego rodzaju, 8 km, tempo 5:38/km. Uwaga: Żeby podać tempo spokojne, potrze… |

Czas słowami z sekundami działa w formach: „46 minut i 40 sekund”, „46 min 40 s”, „24 minuty 5 sekund”, „3 godziny 29 minut 59 sekund”, „1 minutę 30 sekund”, „46 minut i 4 sekundy”. „59 minut 60 sekund” i „46 minut i 75 sekund” kończą się pytaniem.

## 2. Przerwy w staniu i powtórzenia

Polecenie: `KOPIA=<kopia> node one/sport-science/odbior/postoje-145.mjs`. Bieg powstaje w generatorze wydania i jest czytany przez `przebieg.mjs` oraz `interwaly.mjs: podzial`. Tolerancja: z LAP 1 s i 1,5%, bez LAP 5 s i 3%. Generator nie symuluje pływania GPS w staniu.

Poprawka z 1.4.5 działa w przypadku, którego dotyczyła: 2 do 10 powtórzeń, przerwa 30 do 180 s w staniu, z LAP, bez LAP i z jednym LAP. Porównanie z planem (`planIWykonanie`) jest zgodne we wszystkich tych biegach.

| Bieg | Zapis | Oczekiwane | 1.4.4 | 1.4.5 | Ocena 1.4.5 |
|---|---|---|---|---|---|
| 5 × 1000 m po 4:00/km, przerwa 90 s w staniu | z LAP | 5 × 240 s, 1000 m, przerwa 90 s | 7 powt., śr. 386 s i 1220 m, przerwa 90 s (okrążenia) | 5 powt., śr. 240 s i 1000 m, przerwa 90 s (okrążenia) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 90 s w staniu | bez LAP | 5 × 240 s, 1000 m, przerwa 90 s | 5 powt., śr. 239 s i 996 m, przerwa 91 s (tempo) | 5 powt., śr. 239 s i 996 m, przerwa 91 s (tempo) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 90 s w staniu | jeden LAP na całość | 5 × 240 s, 1000 m, przerwa 90 s | 5 powt., śr. 239 s i 996 m, przerwa 91 s (tempo) | 5 powt., śr. 239 s i 996 m, przerwa 91 s (tempo) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 30 s w staniu | z LAP | 5 × 240 s, 1000 m, przerwa 30 s | 7 powt., śr. 386 s i 1220 m, przerwa 30 s (okrążenia) | 5 powt., śr. 240 s i 1000 m, przerwa 30 s (okrążenia) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 30 s w staniu | bez LAP | 5 × 240 s, 1000 m, przerwa 30 s | 5 powt., śr. 239 s i 996 m, przerwa 31 s (tempo) | 5 powt., śr. 239 s i 996 m, przerwa 31 s (tempo) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 30 s w staniu | jeden LAP na całość | 5 × 240 s, 1000 m, przerwa 30 s | 5 powt., śr. 239 s i 996 m, przerwa 31 s (tempo) | 5 powt., śr. 239 s i 996 m, przerwa 31 s (tempo) | PASS |
| 6 × 1000 m po 4:00/km, przerwa 180 s w staniu | z LAP | 6 × 240 s, 1000 m, przerwa 180 s | 8 powt., śr. 368 s i 1192 m, przerwa 180 s (okrążenia) | 6 powt., śr. 240 s i 1000 m, przerwa 180 s (okrążenia) | PASS |
| 6 × 1000 m po 4:00/km, przerwa 180 s w staniu | bez LAP | 6 × 240 s, 1000 m, przerwa 180 s | 6 powt., śr. 239 s i 996 m, przerwa 181 s (tempo) | 6 powt., śr. 239 s i 996 m, przerwa 181 s (tempo) | PASS |
| 6 × 1000 m po 4:00/km, przerwa 180 s w staniu | jeden LAP na całość | 6 × 240 s, 1000 m, przerwa 180 s | 6 powt., śr. 239 s i 996 m, przerwa 181 s (tempo) | 6 powt., śr. 239 s i 996 m, przerwa 181 s (tempo) | PASS |
| 3 × 1000 m po 4:00/km, przerwa 60 s w staniu | z LAP | 3 × 240 s, 1000 m, przerwa 60 s | 5 powt., śr. 444 s i 1308 m, przerwa 60 s (okrążenia) | 3 powt., śr. 240 s i 1000 m, przerwa 60 s (okrążenia) | PASS |
| 3 × 1000 m po 4:00/km, przerwa 60 s w staniu | bez LAP | 3 × 240 s, 1000 m, przerwa 60 s | 3 powt., śr. 239 s i 997 m, przerwa 61 s (tempo) | 3 powt., śr. 239 s i 997 m, przerwa 61 s (tempo) | PASS |
| 3 × 1000 m po 4:00/km, przerwa 60 s w staniu | jeden LAP na całość | 3 × 240 s, 1000 m, przerwa 60 s | 3 powt., śr. 239 s i 997 m, przerwa 61 s (tempo) | 3 powt., śr. 239 s i 997 m, przerwa 61 s (tempo) | PASS |
| 2 × 2000 m po 4:30/km, przerwa 120 s w staniu | z LAP | 2 × 540 s, 2000 m, przerwa 120 s | 4 powt., śr. 645 s i 1885 m, przerwa 120 s (okrążenia) | 2 powt., śr. 540 s i 2000 m, przerwa 120 s (okrążenia) | PASS |
| 2 × 2000 m po 4:30/km, przerwa 120 s w staniu | bez LAP | 2 × 540 s, 2000 m, przerwa 120 s | 2 powt., śr. 540 s i 1997 m, przerwa 121 s (tempo) | 2 powt., śr. 540 s i 1997 m, przerwa 121 s (tempo) | PASS |
| 2 × 2000 m po 4:30/km, przerwa 120 s w staniu | jeden LAP na całość | 2 × 540 s, 2000 m, przerwa 120 s | 2 powt., śr. 540 s i 1997 m, przerwa 121 s (tempo) | 2 powt., śr. 540 s i 1997 m, przerwa 121 s (tempo) | PASS |
| 10 × 400 m po 4:00/km, przerwa 60 s w staniu | z LAP | 10 × 96 s, 400 m, przerwa 60 s | 12 powt., śr. 205 s i 628 m, przerwa 60 s (okrążenia) | 10 powt., śr. 96 s i 400 m, przerwa 60 s (okrążenia) | PASS |
| 10 × 400 m po 4:00/km, przerwa 60 s w staniu | bez LAP | 10 × 96 s, 400 m, przerwa 60 s | 10 powt., śr. 95 s i 396 m, przerwa 61 s (tempo) | 10 powt., śr. 95 s i 396 m, przerwa 61 s (tempo) | PASS |
| 10 × 400 m po 4:00/km, przerwa 60 s w staniu | jeden LAP na całość | 10 × 96 s, 400 m, przerwa 60 s | 10 powt., śr. 95 s i 396 m, przerwa 61 s (tempo) | 10 powt., śr. 95 s i 396 m, przerwa 61 s (tempo) | PASS |
| 8 × 200 m po 3:20/km, przerwa 60 s w staniu | z LAP | 8 × 40 s, 200 m, przerwa 60 s | 8 powt., śr. 40 s i 200 m, przerwa 60 s (okrążenia) | 8 powt., śr. 40 s i 200 m, przerwa 60 s (okrążenia) | PASS |
| 8 × 200 m po 3:20/km, przerwa 60 s w staniu | bez LAP | 8 × 40 s, 200 m, przerwa 60 s | 8 powt., śr. 39 s i 196 m, przerwa 61 s (tempo) | 8 powt., śr. 39 s i 196 m, przerwa 61 s (tempo) | PASS |
| 8 × 200 m po 3:20/km, przerwa 60 s w staniu | jeden LAP na całość | 8 × 40 s, 200 m, przerwa 60 s | 8 powt., śr. 39 s i 196 m, przerwa 61 s (tempo) | 8 powt., śr. 39 s i 196 m, przerwa 61 s (tempo) | PASS |
| 4 × 2000 m po 4:30/km, przerwa 120 s w staniu | z LAP | 4 × 540 s, 2000 m, przerwa 120 s | 6 powt., śr. 610 s i 1923 m, przerwa 120 s (okrążenia) | 4 powt., śr. 540 s i 1999 m, przerwa 120 s (okrążenia) | PASS |
| 4 × 2000 m po 4:30/km, przerwa 120 s w staniu | bez LAP | 4 × 540 s, 2000 m, przerwa 120 s | 4 powt., śr. 539 s i 1996 m, przerwa 121 s (tempo) | 4 powt., śr. 539 s i 1996 m, przerwa 121 s (tempo) | PASS |
| 4 × 2000 m po 4:30/km, przerwa 120 s w staniu | jeden LAP na całość | 4 × 540 s, 2000 m, przerwa 120 s | 4 powt., śr. 539 s i 1996 m, przerwa 121 s (tempo) | 4 powt., śr. 539 s i 1996 m, przerwa 121 s (tempo) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 45 s w staniu i 45 s marszu | z LAP | 5 × 240 s, 1000 m, przerwa 90 s | 7 powt., śr. 386 s i 1220 m, przerwa 45 s (okrążenia) | 5 powt., śr. 240 s i 1000 m, przerwa 45 s (okrążenia) | FAIL |
| 5 × 1000 m po 4:00/km, przerwa 45 s w staniu i 45 s marszu | bez LAP | 5 × 240 s, 1000 m, przerwa 90 s | 5 powt., śr. 239 s i 994 m, przerwa 92 s (tempo) | 5 powt., śr. 239 s i 994 m, przerwa 92 s (tempo) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 45 s w staniu i 45 s marszu | jeden LAP na całość | 5 × 240 s, 1000 m, przerwa 90 s | 5 powt., śr. 239 s i 994 m, przerwa 92 s (tempo) | 5 powt., śr. 239 s i 994 m, przerwa 92 s (tempo) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 90 s z zatrzymanym stoperem | z LAP | 5 × 240 s, 1000 m, przerwa 90 s | 5 powt., śr. 240 s i 1000 m, przerwa None s (okrążenia) | brak podziału | FAIL |
| 5 × 1000 m po 4:00/km, przerwa 90 s z zatrzymanym stoperem | bez LAP | 5 × 240 s, 1000 m, przerwa 90 s | brak podziału | brak podziału | FAIL |
| 5 × 1000 m po 4:00/km, przerwa 90 s z zatrzymanym stoperem | jeden LAP na całość | 5 × 240 s, 1000 m, przerwa 90 s | brak podziału | brak podziału | FAIL |
| 5 × 1000 m po 4:00/km, przerwa 90 s w staniu, bez rozgrzewki i schłodzenia | z LAP | 5 × 240 s, 1000 m, przerwa 90 s | 5 powt., śr. 240 s i 1000 m, przerwa 90 s (okrążenia) | 5 powt., śr. 240 s i 1000 m, przerwa 90 s (okrążenia) | PASS |
| 5 × 1000 m po 4:00/km, przerwa 90 s w staniu, bez rozgrzewki i schłodzenia | bez LAP | 5 × 240 s, 1000 m, przerwa 90 s | brak podziału | brak podziału | FAIL |
| 5 × 1000 m po 4:00/km, przerwa 90 s w staniu, bez rozgrzewki i schłodzenia | jeden LAP na całość | 5 × 240 s, 1000 m, przerwa 90 s | brak podziału | brak podziału | FAIL |
| 5 × 1000 m coraz szybciej (od 4:10/km, co powtórzenie 2%), przerwa 90 s w staniu | z LAP | 5 × 240 s, 998 m, przerwa 90 s | 7 powt., śr. 386 s i 1219 m, przerwa 90 s (okrążenia) | 5 powt., śr. 240 s i 998 m, przerwa 90 s (okrążenia) | PASS |
| 5 × 1000 m coraz szybciej (od 4:10/km, co powtórzenie 2%), przerwa 90 s w staniu | bez LAP | 5 × 240 s, 998 m, przerwa 90 s | 5 powt., śr. 239 s i 995 m, przerwa 91 s (tempo) | 5 powt., śr. 239 s i 995 m, przerwa 91 s (tempo) | PASS |
| 5 × 1000 m coraz szybciej (od 4:10/km, co powtórzenie 2%), przerwa 90 s w staniu | jeden LAP na całość | 5 × 240 s, 998 m, przerwa 90 s | 5 powt., śr. 239 s i 995 m, przerwa 91 s (tempo) | 5 powt., śr. 239 s i 995 m, przerwa 91 s (tempo) | PASS |
| 5 × 3 min po 5:30/km przy rozgrzewce 7:00/km, przerwa 90 s w staniu | z LAP | 5 × 180 s, 545 m, przerwa 90 s | 7 powt., śr. 343 s i 895 m, przerwa 90 s (okrążenia) | 5 powt., śr. 180 s i 546 m, przerwa 90 s (okrążenia) | PASS |
| 5 × 3 min po 5:30/km przy rozgrzewce 7:00/km, przerwa 90 s w staniu | bez LAP | 5 × 180 s, 545 m, przerwa 90 s | 5 powt., śr. 179 s i 543 m, przerwa 91 s (tempo) | 5 powt., śr. 179 s i 543 m, przerwa 91 s (tempo) | PASS |
| 5 × 3 min po 5:30/km przy rozgrzewce 7:00/km, przerwa 90 s w staniu | jeden LAP na całość | 5 × 180 s, 545 m, przerwa 90 s | 5 powt., śr. 179 s i 543 m, przerwa 91 s (tempo) | 5 powt., śr. 179 s i 543 m, przerwa 91 s (tempo) | PASS |
| 5 × 3 min po 5:45/km przy rozgrzewce 6:15/km (różnica 9%), przerwa 90 s w staniu | z LAP | 5 × 180 s, 522 m, przerwa 90 s | 7 powt., śr. 343 s i 941 m, przerwa 90 s (okrążenia) | 7 powt., śr. 343 s i 941 m, przerwa 90 s (okrążenia) | FAIL |
| 5 × 3 min po 5:45/km przy rozgrzewce 6:15/km (różnica 9%), przerwa 90 s w staniu | bez LAP | 5 × 180 s, 522 m, przerwa 90 s | brak podziału | brak podziału | FAIL |
| 5 × 3 min po 5:45/km przy rozgrzewce 6:15/km (różnica 9%), przerwa 90 s w staniu | jeden LAP na całość | 5 × 180 s, 522 m, przerwa 90 s | brak podziału | brak podziału | FAIL |
| 6 × 1000 m po 4:00/km, przerwa 120 s w truchcie 7:00/km (kontrola) | z LAP | 6 × 240 s, 1000 m, przerwa 120 s | 6 powt., śr. 240 s i 1000 m, przerwa 120 s (okrążenia) | 6 powt., śr. 240 s i 1000 m, przerwa 120 s (okrążenia) | PASS |
| 6 × 1000 m po 4:00/km, przerwa 120 s w truchcie 7:00/km (kontrola) | bez LAP | 6 × 240 s, 1000 m, przerwa 120 s | 6 powt., śr. 241 s i 1000 m, przerwa 119 s (tempo) | 6 powt., śr. 241 s i 1000 m, przerwa 119 s (tempo) | PASS |
| 6 × 1000 m po 4:00/km, przerwa 120 s w truchcie 7:00/km (kontrola) | jeden LAP na całość | 6 × 240 s, 1000 m, przerwa 120 s | 6 powt., śr. 241 s i 1000 m, przerwa 119 s (tempo) | 6 powt., śr. 241 s i 1000 m, przerwa 119 s (tempo) | PASS |
| bieg ciągły 10 km po 5:30/km z trzema postojami po 45 s (kontrola: to nie interwały) | z LAP | brak podziału | 4 powt., śr. 825 s i 2500 m, przerwa 45 s (okrążenia) | 4 powt., śr. 825 s i 2500 m, przerwa 45 s (okrążenia) | FAIL |
| bieg ciągły 10 km po 5:30/km z trzema postojami po 45 s (kontrola: to nie interwały) | bez LAP | brak podziału | brak podziału | brak podziału | PASS |
| bieg ciągły 10 km po 5:30/km z trzema postojami po 45 s (kontrola: to nie interwały) | jeden LAP na całość | brak podziału | brak podziału | brak podziału | PASS |
| bieg ciągły 40 min po 5:30/km z jednym postojem 120 s (kontrola: to nie interwały) | z LAP | brak podziału | brak podziału | brak podziału | PASS |
| bieg ciągły 40 min po 5:30/km z jednym postojem 120 s (kontrola: to nie interwały) | bez LAP | brak podziału | brak podziału | brak podziału | PASS |
| bieg ciągły 40 min po 5:30/km z jednym postojem 120 s (kontrola: to nie interwały) | jeden LAP na całość | brak podziału | brak podziału | brak podziału | PASS |

## 3. Niepełna realizacja treningu

Polecenie: `KOPIA=<kopia> node --test one/sport-science/odbior/realizacja-145.mjs`. Plan: 8 km (zrobione 5 km), 10 km (zrobione 10 km), 6 km (dziś, przed biegiem).

| Sprawdzenie | 1.4.5 | Ocena |
|---|---|---|
| One: jednostka 8 km po biegu 5 km | wykonany, 62.5% | PASS |
| Science of Running na danych One: tydzień | jednostki 2 z 2 (100%), w tym z niepełnym dystansem 1, dystans 15000 z 18000 m (83.3%) | PASS |
| Wiesław: Czy wykonałem plan w poniedziałek? | Fakty: Nie do końca. Spokojny bieg z 2026-12-21: 5 km, 28:20, 5:40/km. Plan: 8 km, zrobione 63%, o 3 km mniej. Rekomendacja: Następny w planie: dziś Spokojny bieg 6 km. | PASS |
| Wiesław: Czy zrobiłem poniedziałkowy trening? | W poniedziałek z planu: Spokojny bieg 8 km, zrobione częściowo, 5 km. | PASS |
| Wiesław: Czy wykonałem plan we wtorek? | Fakty: Tak. Spokojny bieg z 2026-12-22: 10 km, 55:00, 5:30/km. Plan: 10 km, czyli zrobione zgodnie z nim. Rekomendacja: Następny w planie: dziś Spokojny bieg 6 km. | PASS |
| Wiesław: Jak wygląda realizacja planu w tym tygodniu? | Fakty: Plan w tym tygodniu (2026-12-21 do 2026-12-23): 3 jednostki, wykonane 2, niewykonane 0. Przed Tobą do niedzieli: 1 jednostka. Poza planem i z planem łącznie: 2 biegi, 15 km. | FAIL |
| Wiesław: Podsumuj ten tydzień | Fakty: W tym tygodniu: 2 biegi, 15 km z 30 km celu. Z planu zrobione 2 z 2. Przed Tobą: dziś Spokojny bieg 6 km. Razem wyjdzie 21 km, do celu zabraknie 9 km. | FAIL |
| Wiesław: Ile procent planu wykonałem w tym tygodniu? | W tygodniu od 2026-12-21 masz 2 biegi, razem 15 km. Twój cel tygodnia to 30 km. | FAIL |
| Wiesław: Czy realizuję plan? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | FAIL |
| Przypomnienie o treningu: suma tygodnia | W tym tygodniu wykonane 18 km z 24 km planu. | FAIL |

One rozlicza jednostkę dobrze: stan `wykonany` i 62,5% dystansu. Zdanie o jednym dniu też rozróżnia („zrobione częściowo, 5 km”). Rozróżnienie ginie w podsumowaniu tygodnia i w przypomnieniu.

## Czego nie zrobiłem

- Nie powtarzałem RC XVIII, testów importu FIT ani egzaminów zdrowotnych.
- Nie uruchamiałem pełnej regresji One, przeglądarki ani telefonu.
- Przypomnienie o treningu sprawdziłem przez `wykryj` z danymi w postaci z `narzedzia.mjs`, a nie na ekranie.
- Próby przerw używają syntetycznych przebiegów. Prawdziwych plików z zegarków nie badałem.
