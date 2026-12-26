# Żywienie: stan i granice

Dziennik, biblioteka, jadłospis i zakupy powstały wcześniej (`jadlo.mjs`, `jadlospis.mjs`, `biblioteka-jedzenia.mjs`, `mikro.mjs`). Ten etap dodał nawodnienie i kopiowanie posiłku na dziś oraz odpowiada na pytanie, co z listy zlecenia naprawdę jest.

| Funkcja | Stan | Dowód |
|---|---|---|
| Dziennik, wcześniejsze dni, zmiana, usunięcie, ulubione, porcje | DZIAŁA | `dziennik-jedzenia.test.mjs`, próba `dziennik` |
| Kopiowanie: posiłku z wcześniejszego dnia na dziś, dnia i tygodnia w jadłospisie | DZIAŁA | próba `narzedzia`, `jadlospis.test.mjs` |
| Własne produkty i przepisy | DZIAŁA | jw. |
| Makroskładniki i cele dnia | DZIAŁA | `zywienie.test.mjs` |
| Jadłospis i lista zakupów | DZIAŁA | `jadlospis.test.mjs` |
| Nawodnienie: ilość i cel dnia | DZIAŁA | `teczka.test.mjs`, próba `narzedzia` |
| Jedzenie na trasie zawodów | DZIAŁA jako punkty w planie startu | `RACE-CENTER.md` |
| Zestawienie tygodnia | CZĘŚCIOWO: kalorie i cele, bez mikroskładników | próba `dziennik` |
| Mikroskładniki | CZĘŚCIOWO: błonnik, cukry, tłuszcze nasycone, sól; witaminy i minerały tylko z etykiety | `mikro.mjs` |
| Posiłek oznaczony jako przed, w trakcie albo po treningu | BRAK | — |
| Wgląd trenera | ZAMKNIĘTE: treść zgody mówi, że trener posiłków nie widzi | odbiór 8 |

## Pochodzenie danych

303 produkty mają nazwę pozycji w bazie USDA FoodData Central. 34 przepisy liczą się ze składników. Polskie odpowiedniki mogą się różnić. Marek i kodów kreskowych nie ma, a brakującej wartości nie zastępuje zero.

## Zgody

Nawodnienie jest daną o żywieniu. Zapis wymaga aktywnej zgody, usunięcie nie. Cofnięcie zgody kasuje je razem z posiłkami. Trener dostaje odmowę. Ekran podaje ilość i cel wpisany przez człowieka, bez zaleceń.
