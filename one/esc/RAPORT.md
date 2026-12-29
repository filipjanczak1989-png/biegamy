# Every Second Counts: raport BEFORE / AFTER

Baza BEFORE: `dac560a1ecacdf8275722233669d60b7b740d7ed`, najnowszy checkpoint integratora (zawiera już RC8-01 i U-01). Praca zaczęła się na kopii laboratoryjnej `5cd9718a58bc8db74175c006514a051483fe8a46` (checkpoint `73ab6728` + RC8-01 + U-01), bo wtedy integrator ich jeszcze nie miał. Dostawa: gałąź `claude-cloud/every-second-counts`.
Dane wyłącznie syntetyczne. Bez prawdziwych kont, bez produkcyjnego Intervals, bez płatnych wywołań.

## Egzamin obliczeń (`ETAP=before|after node one/esc/raport.mjs`)

Każdy wiersz porównuje wynik produktu z niezależnym kalkulatorem (`kalkulator.mjs`: arytmetyka całkowita BigInt w milimetrach i setnych sekundy, bez importów z produktu).

| Warstwa | Przypadków | Sprawdzeń | BEFORE zgodnych | AFTER zgodnych |
|---|---|---|---|---|
| U-03 walidacja | 40 | 360 | 215 | 360 |
| U-02 tempo mieszane | 11 | 75 | 58 | 75 |
| Precyzja | 33 | 54 | 31 | 54 |
| Własności (40 zbiorów losowych, ziarno stałe) | 40 | 400 | 200 | 400 |
| Razem | 124 | 889 | 504 | 889 |

Z 385 niezgodności BEFORE 277 to brak funkcji albo pola, którego baza jeszcze nie miała (kontrakt tempa, lista odrzuconych pól), a 108 to zła liczba. Na kopii laboratoryjnej `5cd9718a` wynik BEFORE to 502 (dwa wiersze mniej, bo wersja `tempoOkresu` integratora odrzuca już tekstowy czas ruchu).
Pierwszy zapis BEFORE (checkpoint A, baza `5cd9718a`) miał 892 wiersze i 502 zgodne. Trzy wiersze „pusty zbiór” były błędem egzaminu (produkt nie zwraca okresu bez wpisów) i wypadły; BEFORE przeliczono ponownie tym samym egzaminem co AFTER.

Do tego 74 sprawdzenia symulacji i 6 testów kontraktu Wiesława. Łącznie ponad 150 różnych przypadków matematycznych: 124 nazwane w egzaminie, 74 w symulacji, 16 w testach wprost.

## Najważniejsze liczby przed i po

| Przypadek | BEFORE | AFTER |
|---|---|---|
| U-02: trzy biegi 10 km, 55:00, dwa z ruchem 50:00 | jedno tempo 5:10/km bez opisu | całkowite 5:30, w ruchu 5:00 z 20 km, zastępcze 5:10 „mieszana”, kompletność 2 z 3 i 20 z 30 km; stare pole dalej 5:10 |
| Sekundy jako tekst w sumie okresu | czas „251703300” | 25 170 s, bieg policzony jako odrzucony (`czas`) |
| Dystans jako tekst | miesiąc „7500010000” m, tempo spokojne 0:00/km | 75 000 m, tempo 5:05/km z 6 biegów, odrzucenie `dystans` |
| Dystans NaN albo Infinity | miesiąc NaN albo Infinity | miesiąc bez zmian, bieg liczony jako bez dystansu |
| Czas `true`, 9e15 s | 1 s albo 9e15 s w sumach i punktach | odrzucone |
| Czas ruchu większy od całkowitego | w zestawieniu dziennika tempo z błędnego ruchu | brak pomiaru, odrzucenie `ruch` |
| Trening z dwóch części 5 km (25:00, ruch 24:10) | wykonanie: ruch 24:10 na 10 km, tempo 2:25/km | ruch 48:20, tempo 4:50/km |
| 0,1 s + 0,2 s | nie dotyczy | 0,3 s (sumy w setnych) |

## Macierz testów

| Obszar | Gdzie | Co sprawdza |
|---|---|---|
| U-03 | `egzamin.mjs` warstwa „U-03 walidacja”, 40 odmian × 9 miar | miesiąc, tempo spokojne, obciążenie, zestawienie okresu, podsumowanie dziennika, kontrakt, brak NaN/Infinity/tekstu, sekundy treningu, odrzucone pola. 7 odmian osiągalnych aplikacją, 33 tylko wywołaniem bezpośrednim (kolumna `osiagalne` w CSV) |
| U-02 | warstwa „U-02 tempo mieszane”, 11 układów | trzy tempa, kompletność, stare pola bez zmiany |
| Precyzja | warstwa „Precyzja”, 33 przypadki | 400 m, 7,5 km, 7315 m, 21 097,5 m, 42 195 m, 5 km w 19:45, setne, poniżej minuty, ponad godzinę, postoje, odcinki, interwały z przerwami, bieżnia, stadion, zawody, bez GPS, bez dystansu, eksport, rekordy |
| Własności | warstwa „Własności”, 40 zbiorów × 10 | kolejność, podział na odcinki, ponowne przeliczenie, zepsuty pomiar, brak ≠ pomiar, korekta, usunięcie |
| Symulacja | `symulacja.test.mjs`, 74 sprawdzenia | dziennik, analiza, profil, trendy, raporty, dane i odpowiedzi Wiesława, restart, rozdzielność kont, widok trenera |
| Wiesław | `wieslaw.test.mjs`, 6 testów | kontrakt wobec kalkulatora, osiem wzorcowych odpowiedzi, zachowanie bez danych |
| Narzędzie Astry I | uruchomienie laboratoryjne | 780 okresów z 60 losowych historii: liczba biegów, metry, setne i tempo zgodne między `sport8.mjs`, One i kalkulatorem (780 z 780) |

## Symulacja 93 dni (12.10.2026 do 12.01.2027, zegar 13.01.2027)

Konta świata testowego: „Filip” = `ania`, „Kasia” = `ela`. Prawdziwy serwer One przez HTTP, SQLite, sterowany zegar.

| | Filip | Kasia |
|---|---|---|
| Biegi zapisane | 78 | 64 |
| Aktywności poza biegiem (rower, siła, spacer, joga, pływanie) | 14 | 29 |
| Korekty dystansu / czasu | 3 / 3 | 4 / 1 |
| Wycofania / wycofania z przywróceniem | 5 / 2 | 2 / 4 |
| Ponowny zapis rozpoznany jako powtórzenie | 6 | 1 |
| Restarty serwera | 1 w trakcie, 1 na końcu | 1 w trakcie, 1 na końcu |
| Aktywne biegi na końcu | 73 | 62 |
| Kilometry | 702,877 | 359,077 |
| Tempo całkowite / w ruchu / zastępcze | 4:40 / 4:27 / 4:33 | 6:24 / 6:16 / 6:15 |
| Biegi z pomiarem ruchu | 46 z 73 | 38 z 62 |

Historia obejmuje dni wolne, pięć dni przerwy, dwa treningi w dniu, zmianę miesiąca i roku, bieg o 00:30 w noc zmiany czasu na zimowy, bieg 23:59 ostatniego dnia miesiąca i dwa biegi wokół północy sylwestrowej.
Wynik: 74 z 74 sprawdzeń zgodnych. Na bazie `dac560a1` 18 z 74; każdy z 56 niezgodnych wierszy zawiera pole kontraktu, którego baza nie ma. Liczby, które baza już miała (dziennik, sumy, obciążenie, przydział dnia), były na poprawnych danych zgodne.
Istniejące mechanizmy produktu: korekta, wycofanie, przywrócenie i rozpoznanie powtórzenia. Nie powstał drugi system migracji ani duplikatów.

## Regresja

`node --no-warnings --test 'one/**/*.test.mjs'`, lokalnie. `convergence-beta23.test.mjs` nie kończy się w tym środowisku (U-01 D-11) i jest zatrzymywany ręcznie w obu przebiegach.

| Para | Baza | Dostawa | Różnica w niezaliczonych |
|---|---|---|---|
| start | `5cd9718a`: 2203 testy, 2015 zaliczonych, 185 nie, 3 pominięte | `31e21f29`: 2218, 2030, 185, 3 | brak: te same 185 nazw |
| najnowszy checkpoint | `dac560a1`: 2208, 2021, 184, 3 | `dac560a1` + A, B, C, D (drzewo scalenia `2669b938`): 2223, 2035, 185, 3 | jedna nowa: `wzorce-usterek.test.mjs` |
| po poprawce | `dac560a1`: 2208, 2021, 184, 3 | `f2e41919`: 2223, 2036, 184, 3 | brak: te same 184 nazwy |

Niezaliczone na bazie to stan zastany (świat dziedzictwa odpowiada 400, D-10; `convergence-beta23` zatrzymany ręcznie). Nowe testy: 15, wszystkie zaliczone.

Regresja wykryta i naprawiona: `dac560a1` dodał do listy celowych usterek wzorzec na wierszu sum `wRuchu` w `tempoOkresu` (`convergence/mutacje.mjs:629`). Checkpoint B przepisał ten wiersz, więc wzorzec przestał trafiać. Commit `f2e419192381cd28fa83eec301f043e3ced1d23e` przywraca wiersz w postaci znanej liście, z walidacją w środku; mutant dalej jest łapany przez `rc8/tempo.test.mjs` (3 testy czerwone po wstrzyknięciu). GitHub Actions tego nie pokazał, bo `wzorce-usterek.test.mjs` nie biegnie w workflow `testy`.

Zgodność z kolejnym checkpointem integratora `67ac501016b0b6adc14a75a888d15707eaa6a471` (kandydat 1.4.0, wypchnięty w trakcie tej pracy): różnica dostawy nakłada się bez konfliktu, 106 testów dostawy i sąsiednich zielonych, `przygotuj.mjs` bez błędów. Pełnej regresji na tym checkpoincie nie uruchamiałem.

## GitHub Actions

| Commit | testy | bramki | one-izolacja |
|---|---|---|---|
| A `767733c9` | przerwany przez następny push | zielony | przerwany przez następny push |
| B `e946a0e9` | zielony | zielony | przerwany przez następny push |
| C `fc31bfe0` | zielony | zielony | zielony |
| D `31e21f29` | zielony | zielony | zielony |
| scalenie `2669b938` | zielony | zielony | zielony |
| poprawka `f2e41919` | zielony | zielony | zielony |

Lokalnie: `bramka-reguly --samokontrola`, `bramka-reguly` („Zgodne.”), `bramka-commit` („Nic do zgłoszenia.”), `sprawdz-run-types.py`, `one/przygotuj.mjs` („Sprawdzono składniki 42 Błędy 0”).

## Nieudane próby

- Pierwsza wersja egzaminu oczekiwała okresu dla pustego zbioru. Poprawione w egzaminie, opisane wyżej.
- Kontrakt w profilu sprawił, że mój test U-01 („zły czas ruchu to to samo co brak pola”) zobaczył różnicę w nowym liczniku `odrzucone`. Test pomija teraz tylko ten licznik; każda liczba sportowa dalej musi być równa.
- Symulacja: pierwsze uruchomienie odrzuciło identyfikator aktywności (musi być szesnastkowy), drugie padło na sesji unieważnionej restartem serwera. Oba błędy były po stronie symulacji.
- Scalenie `dac560a1` do tej gałęzi zgłosiło sześć konfliktów, bo gałąź niosła własne kopie RC8-01 i U-01. Treść rozstrzygnęła kopia laboratoryjna (`dac560a1` + A, B, C, D, jeden konflikt).
