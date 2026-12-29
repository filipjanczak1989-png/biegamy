# U-01 — dodatkowe odkrycia (poza zakresem, nic nie zmieniałem)

Wszystkie dotyczą bazy `40ea848b`. Reprodukcje podają dokładny plik i dane.

| Nr | Miejsce | Opis i reprodukcja | Waga |
|---|---|---|---|
| D-01 | `forma.mjs` `profil`, `nauka-okresow.mjs` `okresy` | Tempo spokojne łączy czas ruchu biegów z pomiarem i czas całkowity biegów bez pomiaru, bez oznaczenia. Reprodukcja: biegi 55:00/50:00, 55:00/50:00 i 55:00/brak, po 10 km → 5:10/km; nie jest to ani tempo w ruchu (5:00), ani całkowite (5:30). Dotyczyło `null` już przed U-01. Bezpieczna propozycja: dopisać do wyniku liczbę biegów policzonych z czasu całkowitego (np. `bezPomiaruRuchu`) i pokazać ją w ekranie oraz u Wiesława. Wymaga zmiany kształtu danych i tekstów — decyzja integratora. | średnia |
| D-02 | `one/lapy.mjs:298` `podsumujFit` | Plik FIT z okrążeniami o zerowym stoperze daje `ruch: 0` i tak trafia do dziennika. Reprodukcja: dwa okrążenia `[start, 1650000, 0, 500000, …]` → `{metry:10000, czas:3300, ruch:0}`. Po U-01 obliczenia traktują to jak brak pomiaru; czystsze byłoby zapisanie `null` na wejściu. | średnia |
| D-03 | `one/dziennik.mjs:31`, `bramka-fit.mjs:177`, `rozszerzony-trening.mjs:24` | Zapis i korekta przyjmują `ruch: 0`. Reprodukcja: `zapiszReczny` z `ruch:0` → 200, w `treningi` wraca `0`. Propozycja: zamieniać zero na `null` przy zapisie albo odrzucać. Istniejących danych to nie zmienia, dlatego poprawka U-01 jest w obliczeniach. | średnia |
| D-04 | `one/panel.mjs:1511`, `1539`, `1643` | Ekran pokazuje „0:00 ruchu” dla zera, a „brak czasu ruchu” tylko dla `null`. Interfejsu nie ruszałem. | niska |
| D-05 | `one/convergence/centrum.mjs:868` | `zegar(w.ruch ?? w.czas)` — ten sam wzorzec co U-01. Z Intervals zero nie przyjdzie (zamieniane na brak), więc dziś nieosiągalne. | niska |
| D-06 | `one/migracja/wczytaj.mjs:198`, `one/migracja/biegi.mjs:57` | Porównanie migracji używa `ruch ?? czas`. Wpis One z `ruch: 0` porównywałby się z dawnym jako 0 s. Migracji nie ruszałem. | do oceny |
| D-07 | `one/rodzaje.mjs` `tempoBiegu` | Dla czasu ruchu większego od całkowitego bierze czas ruchu. Zapis odrzuca taki pomiar, więc nieosiągalne przez serwer. Linia jest przypięta w `mutacje-wspolne.mjs`, dlatego jej nie zmieniałem; nowe `sekundyTreningu` ten przypadek odrzuca. | niska |
| D-08 | `one/plan-zawodnika.mjs` `zestaw` → Wiesław, okres | Na bazie bez RC8-01: czas biegów okresu sumuje też biegi bez dystansu, a Wiesław dzieli go przez sumę metrów (`czeslaw/okresy.mjs:154`). Bieg bez dystansu zawyża tempo okresu. RC8-01 (`tempoOkresu`) to usuwa. Sprawdzone w kodzie, nie na serwerze. | średnia, znika po integracji RC8-01 |
| D-09 | `nauka-okresow.mjs` `okresy` | `bieg.czas` obejmuje biegi bez dystansu, `bieg.metry` nie. Eksport CSV trendów pokazuje obie kolumny obok siebie; kto je podzieli, dostanie zawyżone tempo. | niska |
| D-10 | świat testowy | `zapiszReczny` ze źródłem `ocr` → 400 (skaner wyłączony), ścieżka heritage → 400. Ogranicza testy źródeł po HTTP. | testowalność |
| D-11 | `one/convergence-beta23.test.mjs` | Zawiesza się w tym środowisku na bazie i na poprawce (jak w RC8-01). | do wyjaśnienia |
