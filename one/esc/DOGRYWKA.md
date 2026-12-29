# Every Second Counts, dogrywka: ESC-19, ESC-20, ESC-21

Start: `46e1388fe0380cfede448e31a362e4134e480c8d` (dostawa egzaminu III). Gałąź `claude-cloud/every-second-counts`, historia i checkpointy A–E bez zmian.
Integrator w chwili odbioru: `4414cc951fd98322e2276f18c95d08541be589f4`. Żadnego z trzech przypadków jeszcze nie rozwiązał (nie ma u siebie `kontrakt-wieslawa.mjs`, `podsumujImporty` jest w wersji sprzed egzaminu III), więc nie powstała konkurencyjna implementacja.

## Checkpointy

| Checkpoint | SHA | Zakres |
|---|---|---|
| BEFORE | `584d50421e0b2ae3379bf57d19054910145f4274` | egzamin dogrywki i wzorce w kalkulatorze, bez zmian w produkcie |
| ESC-19 | `cddde709aa6eff5643e1c36aca586f7a10620b93` | `one/dziennik.mjs` |
| ESC-20 | `68b66f83e2b2be0f83ea44fd470e7ff64ec0f6f8` | `one/kontrakt-wieslawa.mjs` |
| ESC-21 | `a56c99d5a024b8a6c596547e90d84af779c50ea7` | `one/rodzaje.mjs`, `one/kontrakt-wieslawa.mjs` |
| raport | ten commit | dokumentacja i zapis wyników |

## Wynik

Egzamin dogrywki (`one/esc/dogrywka.mjs`, oczekiwania z niezależnego kalkulatora na BigInt), ten sam plik na obu stanach:

| Warstwa | Sprawdzeń | BEFORE `46e1388f` | AFTER |
|---|---|---|---|
| ESC-19 dziennik importów | 112 | 92 | 112 |
| ESC-20 kierunek zmiany tempa | 162 | 144 | 162 |
| ESC-21 czas postojów | 78 | 13 | 78 |
| Razem | 352 | 249 | 352 |

Zapisy: `wyniki/dogrywka-before.json`, `wyniki/dogrywka-after.json` (AFTER zapisany na `a56c99d5`). Pierwszy zapis BEFORE (commit `584d5042`) miał 251 zgodnych; po doprecyzowaniu jednego wiersza ESC-21 ten sam egzamin na `46e1388f` daje 249.

Dotychczasowy egzamin: 889 z 889 (`wyniki/after-dogrywka.json`). Symulacja 93 dni: 74 z 74 (`wyniki/symulacja-after-dogrywka.json`). Zapisy z egzaminu III (`after.json`, `symulacja-after.json`) zostają nietknięte.

## ESC-19: dziennik importów

Reprodukcja przez prawdziwy port GPS (`dziennik().otworz().port('gps', …)`): 5000 m w 1500 s i 0 m w 600 s dawały 7:00/km i 8,57 km/h.
Przyczyna: `podsumujImporty` dzieliło czas ruchu wszystkich wpisów przez dystans tylko części z nich.
Poprawka: tempo i prędkość liczą się z czasu ruchu wpisów z dystansem i z ich dystansu. Wynik: 5000 m, 2100 s, 5:00/km, 12 km/h.

- Historia zostaje pełna: `liczba`, `czas` i `ruch` dalej obejmują wszystkie wpisy.
- Wpis bez dystansu i bez pomiaru ruchu nie zabiera już tempa pozostałym. Wpis z dystansem bez pomiaru ruchu dalej zabiera (nie ma czego dzielić).
- Same wpisy bez dystansu: metry 0, czas i ruch policzone, tempo i prędkość `null`.
- Sprawdzone: kilka wpisów bez dystansu, kolejność odwrotna, korekta dystansu do zera i z powrotem, wycofanie i przywrócenie, korekta czasu, ponowne przeliczenie, 20 dzienników losowych.
- Zgodność: tempo w ruchu z `pomiarTempa` i z `tempoOkresu` dla tych samych wpisów jest równe wzorcowi (te funkcje były poprawne, pomijały biegi bez dystansu już wcześniej).
- Ta sama funkcja zasila projekcję dziennika w `platforma.mjs`, więc poprawka działa także tam. Zasady importu, port i zapisane dane bez zmian.

## ESC-20: fałszywa zmiana tempa

Reprodukcja: 333,4 m w 100,02 s wobec 10 000 m w 3000 s (oba 5:00/km) dawało „wolniej”, a w odwrotną stronę „szybciej”. W egzaminie 18 takich wierszy na 162.
Przyczyna: iloczyn krzyżowy sum liczony zmiennoprzecinkowo.
Poprawka: iloczyn w całkowitych setnych sekundy i milimetrach na BigInt. Tempo nie jest zaokrąglane przed porównaniem. BigInt nie wychodzi poza funkcję, dane przechodzą przez JSON bez zmiany.

- 299,6 s/km wobec 300,4 s/km dalej daje „szybciej” (i „wolniej” w drugą stronę), choć oba pokazują 5:00.
- Nowe pole `widoczna` mówi, czy różnicę widać po zaokrągleniu do sekundy. Wzorcowa odpowiedź przy `widoczna:false` brzmi „Praktycznie bez zmiany…”, a nie „Tak” albo „Nie”.
- Sprawdzone: oba kierunki, 50 par równych temp na różnych dystansach, różnica jednej setnej sekundy i jednego milimetra na 300 km, granice (1 m, 10 000 km, 366 dni), 15 półmaratonów wobec jednego krótkiego biegu, 20 par losowych, brak danych.

## ESC-21: nieznany czas postojów

Reprodukcja: bez pomiaru czasu ruchu `postoje` zwracało `{biegow:0, sekundy:0}`, czyli to samo co pełny pomiar bez postojów.
Poprawka: `pomiarTempa().postoje` niesie `stan` oraz `zPomiarem` i `bezPomiaru`. Bez żadnego pomiaru `sekundy` to `null`.

| | Stan | `sekundy` |
|---|---|---|
| A | `bez postojów` | 0 |
| B | `postoje` | suma |
| C | `częściowy pomiar` | suma ze zmierzonych biegów |
| D | `brak pomiaru` | `null` |
| E | `brak biegów` | `null` |

Kontrakt danych Wiesława ma wersję 2. Wzorce zdań dla pięciu stanów i opis pól: `WIESLAW.md`, `wieslaw-wzorce.mjs` (`POSTOJE`). Bez dialogu, głosu i zmian w `czeslaw/`.

## Zmienione oczekiwania wcześniejszych testów

Żaden test nie został osłabiony ani usunięty. Zmiany wynikają wyłącznie z nowego kształtu danych:

| Gdzie | Co | Dlaczego |
|---|---|---|
| egzamin 889, 293 wiersze | oczekiwany obiekt kontraktu ma nowe pola w `postoje` | wiersze porównują cały kontrakt; poza podobiektem `postoje` wszystkie 889 oczekiwań jest identycznych z zapisem `after.json` (sprawdzone automatycznie) |
| `egzamin.test.mjs` | `postoje:{biegow:2,sekundy:600}` → z polami `stan`, `zPomiarem`, `bezPomiaru` | porównanie całego obiektu |
| `wieslaw.test.mjs` | `WERSJA` 1 → 2, pole `widoczna:true` w porównaniu miesięcy, dwa zdania o postojach | wersja kontraktu, nowe pole, nowe wzorce zdań |
| `kalkulator.mjs`, `raport()` | tempo dziennika z wpisów z dystansem | wzorzec powtarzał błąd ESC-19; żadne z 889 oczekiwań się przez to nie zmieniło |

Skutek dla porównania wstecz: stary stan `46e1388f` sprawdzany dzisiejszym kalkulatorem daje 716 z 889, bo nie ma nowych pól. Jego własny zapis 889 z 889 (`after.json`) dotyczy kalkulatora z tamtego commita.

## Nowe testy regresyjne

`one/esc/dogrywka.test.mjs`: 11 testów (ESC-19: 3, ESC-20: 4, ESC-21: 3, kontrola rozmiaru egzaminu: 1). Trzy z nich przepuszczają cały egzamin dogrywki, 352 sprawdzenia.

## Regresja

| Stan | Testów | Zaliczone | Niezaliczone | Pominięte |
|---|---|---|---|---|
| baza `dac560a1` | 2208 | 2021 | 184 | 3 |
| dostawa `46e1388f` (drzewo `f2e41919` + dokumenty) | 2223 | 2036 | 184 | 3 |
| dogrywka `a56c99d5` | 2234 | 2047 | 184 | 3 |

Zbiór nazw niezaliczonych testów jest identyczny z bazą i z dostawą egzaminu III: żadnej nowej, żadnej naprawionej przypadkiem. To stan zastany (świat dziedzictwa odpowiada 400; `convergence-beta23` zawiesza się lokalnie i jest zatrzymywany ręcznie). Nowych testów 11, wszystkie zaliczone.

RC8-01 i U-01: `one/rc8/*.test.mjs`, `one/u01/*.test.mjs` i `wzorce-usterek.test.mjs` zielone. Przypięte wiersze listy celowych usterek nietknięte.

## GitHub Actions

| Commit | testy | bramki | one-izolacja |
|---|---|---|---|
| BEFORE `584d5042` | przerwany przez kolejny push | zielony | przerwany przez kolejny push |
| ESC-19 `cddde709` | przerwany przez kolejny push | zielony | przerwany przez kolejny push |
| ESC-20 `68b66f83` | zielony | zielony | przerwany przez kolejny push |
| ESC-21 `a56c99d5` | zielony | zielony | zielony |
| raport (głowa gałęzi) | wynik w raporcie końcowym | | |

## Zgodność z integratorem

Kopia laboratoryjna na `4414cc951fd98322e2276f18c95d08541be589f4`: różnica `dac560a1..a56c99d5` nakłada się bez konfliktu. Tam: 139 testów dostawy i sąsiednich zielonych (ESC, RC8-01, U-01, `wzorce-usterek`, `integralnosc-sportowa`, `forma-analiza`, `nauka-okresow`, `dziennik`, `czeslaw`, `czeslaw-okresy`, `platforma`), egzamin 889 z 889, dogrywka 352 z 352, `przygotuj.mjs` 42 składniki bez błędów. Pełnej regresji na `4414cc95` nie uruchamiałem.

## Przejęcie wyłącznie nowych zmian

Jeśli dostawa `46e1388f` jest już przejęta:

```bash
git diff 46e1388fe0380cfede448e31a362e4134e480c8d claude-cloud/every-second-counts | git apply --index
```

albo commit po commicie:

```bash
git cherry-pick 584d50421e0b2ae3379bf57d19054910145f4274 cddde709aa6eff5643e1c36aca586f7a10620b93 68b66f83e2b2be0f83ea44fd470e7ff64ec0f6f8 a56c99d5a024b8a6c596547e90d84af779c50ea7
```

i na końcu commit z raportem (głowa gałęzi). Jeśli dostawa nie jest jeszcze przejęta, obowiązuje `INTEGRACJA.md`, a różnicę liczy się od `dac560a1` do głowy gałęzi.

Produkt zmieniają trzy pliki: `one/dziennik.mjs` (ESC-19), `one/kontrakt-wieslawa.mjs` (ESC-20, ESC-21), `one/rodzaje.mjs` (ESC-21, jeden wiersz kontraktu). Każdą poprawkę można przejąć osobno; ESC-21 wymaga wcześniejszego ESC-20 tylko dlatego, że oba dotykają `kontrakt-wieslawa.mjs`.

Wycofanie: `git revert` commitów ESC-21, ESC-20, ESC-19 w tej kolejności. Dane użytkowników nie są zapisywane ani zmieniane, więc nie ma czego odtwarzać.

## Ograniczenia i backlog

- Kontrakt danych Wiesława dalej nie jest podłączony do `czeslaw/` (pliki zamknięte). Zdania o postojach w produkcie pochodzą z warstwy RC8-01 i nie znają jeszcze pola `stan`.
- `roznica` w porównaniu miesięcy to różnica temp zaokrąglonych do sekundy. Dokładny kierunek daje `kierunek`, widoczność `widoczna`.
- `podsumujImporty().ruch` zostaje sumą tylko przy pełnym pomiarze wszystkich wpisów, także tych bez dystansu. Nie zmieniałem, bo to osobne pole o osobnym znaczeniu.
- Port dziennika przyjmuje `ruch: 0` jako poprawny zapis. Obliczenia traktują go jako brak pomiaru (reguła U-01). Zasad importu nie ruszałem.
- Wzorce zdań używają formy męskiej („Biegłeś”, „zatrzymałeś się”), jak w zleceniu. Dobór formy do osoby należy do Wiesława.
- `trwanie()` zaokrągla do sekundy; postój poniżej sekundy opisuje jako „mniej niż sekundę”.
