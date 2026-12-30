# Every Second Counts: nierozwiązane problemy i decyzje dla Klaudiusza I

Numery E-xx odsyłają do `AUDYT.md`.

## Naprawione w tej dostawie

| Nr | Co | Gdzie |
|---|---|---|
| E-01 | Tempo spokojne ma obok kontrakt: tempo całkowite, w ruchu, zastępcze z podstawą, kompletność (U-02). Stare pole bez zmiany. | `rodzaje.mjs` pomiarTempa, `forma.mjs`, `nauka-okresow.mjs`, `analiza.mjs` |
| E-02 | Trening złożony z części: czas ruchu jest sumą części albo go nie ma. | `wykonanie.mjs` |
| E-03, E-04, E-05, E-06 | Jedna walidacja pomiaru. Tekst, NaN, Infinity, wartości ujemne i ponad granicę nie wchodzą do sum (U-03). | `rodzaje.mjs`, `forma.mjs`, `nauka-okresow.mjs`, `dziennik.mjs` |
| E-08 | Odrzucenia są liczone i nazwane. | `rodzaje.mjs` wadyPomiaru, `pomiarTempa().odrzucone` |

## Decyzje dla Klaudiusza I

1. **Które tempo jest „tempem spokojnym” we wskazaniach treningowych i prognozach.** Dziś jest mieszane (5:10 w przykładzie U-02). Nie zmieniłem jego znaczenia. Kontrakt podaje wszystkie trzy, więc zmiana to wybór jednego pola.
2. **Podłączenie `kontrakt-wieslawa.mjs` do Wiesława.** Czytniki w `czeslaw/narzedzia.mjs` przepuszczają tylko wybrane pola, a katalog jest zamknięty. Dane i testy są gotowe.
3. **E-07 `tempoBiegu`.** Linia jest przypięta listą mutacji (`mutacje-wspolne.mjs:207-208`). Dodałem obok `tempoZPomiaru`, które sprawdza pomiar i zwraca `null` bez dystansu albo czasu. Zamiana wywołań wymaga zmiany listy mutacji.
4. **Granice pomiaru.** `GRANICE_POMIARU`: dystans do 10 000 km, czas do 366 dni. Wartości przyjąłem sam, żeby odciąć liczby typu 9e15. Zapis w One ma własne, ciaśniejsze granice.
5. **E-02 zmienia liczbę widoczną dla osoby.** Tempo wykonania treningu złożonego z części było błędne (2:25/km zamiast 4:50/km w przykładzie). Teraz jest poprawne, ale to widoczna zmiana wyniku.
6. **E-09 czas okresu obejmuje biegi bez dystansu, kilometry nie.** Nie zmieniałem: to znaczenie istniejącego wskaźnika (`bieg.czas` w trendach). Kontrakt tempa liczy tylko biegi z dystansem i czasem i podaje `pominiete`.
7. **E-11 punkty zaokrąglane na trening.** Wspólny kontrakt z `reguly-treningow.mjs` i starą aplikacją. Zmiana ruszyłaby formę.
8. **E-12, E-13, E-14 średnia temp i różne podstawy tempa u Wiesława oraz w interwałach.** `czeslaw/` zamknięty, linia w `czeslaw/trening.mjs` przypięta mutacją i opisana jako celowa.
9. **E-17 `wykonanie.mjs:86` nie przekazuje czasu ruchu równego całkowitemu.** Bieg bez postojów wygląda dalej jak bieg bez pomiaru.
10. **E-10, E-15, E-16, E-18** oraz D-02 do D-06 z U-01 (zapis przyjmuje ruch 0, panel „0:00 ruchu”, Centrum i migracja `ruch??czas`): interfejs, import, migracja i Centrum są poza moim zakresem.

## Usterki poza zakresem, z minimalną reprodukcją

| Co | Reprodukcja | Właściciel |
|---|---|---|
| E-16 „1 godz. 60 min” | `widok-nauki.mjs:7` dla 7170 do 7199 s | Astra II |
| E-15 podpis „czas w ruchu” przy czasie całkowitym | `pierwsze.mjs:622-626` | Klaudiusz I |
| E-13 dwie podstawy tempa tego samego biegu | pytanie o tempo ostatniego biegu (`czeslaw/lokalne.mjs:16`) wobec rachunku (`czeslaw/rachunek.mjs:63`) dla biegu 10 km, 55:00, ruch 50:00 | Klaudiusz I |
| D-10 OCR i dziedzictwo zwracają 400 w świecie testowym | `one/beta-dziennik.test.mjs` na czystej bazie | Klaudiusz I |
| D-11 `convergence-beta23.test.mjs` nie kończy się lokalnie | pełny przebieg `node --test 'one/**/*.test.mjs'` | Klaudiusz I |

## Ograniczenia tej dostawy

- Symulacja używa dwóch źródeł, które działają w świecie testowym: wpis ręczny i dziennik aktywności. FIT, GPX, Intervals i skan są sprawdzone na poziomie funkcji w egzaminie U-01 (Z01 do Z08), nie przez serwer (D-10).
- Bieg bez dystansu nie da się zapisać ręcznie (serwer odpowiada 400), więc w symulacji go nie ma. Jest w egzaminie obliczeń.
- Przypadki „bezpośrednie” z U-03 nie są osiągalne aplikacją: zapis przyjmuje tylko liczby całkowite z zakresu. Walidacja w obliczeniach jest drugą linią obrony na wypadek danych z migracji albo importu.
- Rekordy, medale, World i wyniki oficjalne: bez zmian.

## Rozstrzygnięcia integratora (29.12.2026, po nominacji 1.4.0)

| Nr | Decyzja | Gdzie |
|---|---|---|
| 1, E-01 | Tempo spokojne nie miesza podstaw: od trzech zmierzonych biegów czas w ruchu tylko z nich, w przeciwnym razie czas całkowity ze wszystkich. Podstawa jest nazwana na ekranie i u Wiesława. Seria okresów ma jedną podstawę. | `rodzaje.mjs` tempoSpokojnych, podstawaSpokojnych; `nauka-okresow.mjs` |
| 2 | Kontrakt postojów podłączony do Wiesława. | `czeslaw/narzedzia.mjs`, `czeslaw/tempo.mjs` |
| 3, E-07, D-07 | `tempoBiegu` używa tej samej walidacji pomiaru co reszta. Lista mutacji zmieniona razem z linią. | `rodzaje.mjs`, `mutacje-wspolne.mjs` |
| 4 | Granice pomiaru przyjęte. | `rodzaje.mjs` |
| 5, E-02 | Przyjęte. Zmiana widoczna, opisana w historii wydania. | `wykonanie.mjs` |
| 6, E-09, D-09 | Znaczenie bez zmian. CSV trendów ma kolumnę „Biegi bez dystansu” i uczciwy nagłówek czasu. | `widok-trendow.mjs` |
| 7, E-11 | Bez zmian: wspólny kontrakt punktów. | |
| 8, E-12, E-13 | Porównania biegów mają jedną podstawę i łączny czas przez łączny dystans, a przeliczenia tempa i km/h podają podstawę. | `rodzaje.mjs` porownywalneTempo, `nauka-biegu.mjs`, `czeslaw/trening.mjs`, `czeslaw/rachunek.mjs` |
| 9, E-17 | Wykonanie przekazuje czas ruchu także wtedy, gdy równa się całkowitemu. | `wykonanie.mjs` |
| E-10 | Jedna definicja: bieg bez dystansu to bieg bez dodatniego dystansu. | `forma.mjs`, `plan-zawodnika.mjs` |
| E-15, E-16, E-18 | Podpis „czas treningów”, „2 h 0 min” zamiast „1 h 60 min”, kolumna „Tempo liczone z” w CSV. | `pierwsze.mjs`, `widok-nauki.mjs`, `eksport.mjs` |
| D-02, D-04 | Zerowy stoper w pliku FIT to brak pomiaru. Ekran nie pokazuje „0:00 ruchu”. | `lapy.mjs`, `panel.mjs` |
| D-03 | Bez zmian: zapis nadal przyjmuje zero, a obliczenia czytają je jako brak pomiaru. Zmiana zapisu dotknęłaby powtórzonych poleceń z telefonu. | |
| E-14 | Naprawione po 1.4.1: tempo serii liczy się z czasu w ruchu, tak jak powtórzenia. | `interwaly.mjs` |
| D-05, D-06 | Otwarte, dziś nieosiągalne: `ruch??czas` w Centrum i w porównaniu migracji. | |
