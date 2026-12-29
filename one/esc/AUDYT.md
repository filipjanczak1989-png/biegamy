# Every Second Counts: audyt matematyki sportowej (checkpoint A)

Stan badany: `5cd9718a58bc8db74175c006514a051483fe8a46`, czyli checkpoint integratora `73ab67285f9262301408abe9f9e7cf19b4507737`
z przeniesionymi dostawami RC8-01 (`73f1c129db283379492907ba86925818f7fae373`) i U-01 (`00e4fe6330afc044131e8b1e607a939a97072b6b`).
Żadna z nich nie jest jeszcze w gałęzi integratora. Ten checkpoint nie zmienia produktu: dodaje kalkulator, egzamin i wynik BEFORE.

## Mapa przepływu danych

```
zapis treningu                         przechowanie                 obliczenia                              odbiorcy
-------------------------------------  ---------------------------  --------------------------------------  ------------------------------
wpis ręczny (zapiszReczny)        ─┐
plik FIT/GPX (lapy.mjs)            ├─► dziennik.mjs: walidacja ───► rodzaje.mjs                             dziennik (treningi, raport)
Intervals (convergence/intervals)  │   metry, czas, ruch całkowite    tempoBiegu, tempoOkresu,              profil i analiza (analiza.mjs)
skan (skan/*)                      │   ruch ≤ czas, ruch 0 = wolno    zmierzonyRuch, sekundyTreningu        trendy (nauka-okresow.mjs)
migracja (migracja/*)             ─┘   korekta, wycofanie, duplikat ► forma.mjs: punkty, forma, tygodnie,   raport okresu (analiza.mjs)
                                       (ten-sam-bieg.mjs)             profil, tempo spokojne                eksport CSV (eksport.mjs)
aktywność poza biegiem ──────────────► dziennik-aktywnosci.mjs      ► nauka-okresow.mjs: okresy             plan i wykonanie (wykonanie.mjs)
                                                                    ► nauka.mjs: rozkład, progi             Wiesław: czeslaw/narzedzia.mjs
                                                                    ► plan-zawodnika.mjs: zestaw okresu       (okres, zakres, forma, trendy)
                                                                    ► rekordy.mjs: rekordy z czasu całk.     i czeslaw/tempo.mjs (RC8-01)
```

Jedna reguła czasu obowiązuje od U-01: czas ruchu jest pomiarem, gdy jest liczbą większą od zera i nie większą od czasu całkowitego.
W każdym innym razie do sum idzie czas całkowity. Rekordy i wyniki zawodów zawsze liczą się z czasu całkowitego.

## Wykryte rozbieżności

P oznacza wagę (P1 zły wynik widoczny dla osoby, P2 zły wynik tylko przy zepsutych danych, P3 niespójność opisu).
„Osiągalne” mówi, czy stan da się wywołać samą aplikacją, czy tylko bezpośrednim wywołaniem funkcji.

| Nr | Miejsce | Rozbieżność | P | Osiągalne | Właściciel |
|---|---|---|---|---|---|
| E-01 | `forma.mjs` profil, `nauka-okresow.mjs` okresy | Tempo spokojne jest mieszane (ruch tam, gdzie zmierzony, reszta z czasu całkowitego) i nie mówi o tym. U-02: 5:10/km zamiast 5:30 albo 5:00. | P1 | aplikacja | Klaudiusz Cloud |
| E-02 | `wykonanie.mjs:39` | Trening złożony z części sumuje dystans i czas, a czas ruchu bierze z jednej części. Dwie części 5 km (25:00, ruch 24:10) dają tempo 2:25/km zamiast 4:50/km w wykonaniu planu (`analiza.mjs:118`). | P1 | aplikacja | Klaudiusz Cloud |
| E-03 | `rodzaje.mjs` tempoOkresu, `dziennik.mjs` podsumujImporty | Sumy bez sprawdzenia typu. Sekundy albo metry zapisane jako tekst sklejają się: 25 170 s + „3300” daje „251703300”. | P2 | bezpośrednie | Klaudiusz Cloud |
| E-04 | `forma.mjs` tygodnie i profil, `nauka-okresow.mjs` okresy | Dystans NaN, Infinity, ujemny albo tekstowy wchodzi do sumy miesiąca i tygodnia. Jeden rekord psuje miesiąc (NaN, Infinity, tempo 0:00). | P2 | bezpośrednie | Klaudiusz Cloud |
| E-05 | `rodzaje.mjs` sekundyTreningu | Czas całkowity nie jest sprawdzany: `true` liczy się jako 1 s, 9e15 s wchodzi do sum, tekst „3300” daje punkty. | P2 | bezpośrednie | Klaudiusz Cloud |
| E-06 | `rodzaje.mjs` zmierzonyRuch i tempoOkresu | Dwie różne reguły ważności czasu ruchu: tempoOkresu przyjmuje tekst („3000” > 0), zmierzonyRuch nie. | P2 | bezpośrednie | Klaudiusz Cloud |
| E-07 | `rodzaje.mjs` tempoBiegu | Nie sprawdza ruch ≤ czas ani dystansu > 0 (U-01 D-07). Linia jest przypięta listą mutacji integratora. | P2 | bezpośrednie | Klaudiusz I (decyzja) |
| E-08 | brak | Odrzucenia nie są nigdzie liczone. Odbiorca nie wie, że rekord wypadł z obliczeń. | P2 | bezpośrednie | Klaudiusz Cloud |
| E-09 | `nauka-okresow.mjs:32`, `plan-zawodnika.mjs:129`, `zawody.mjs:158`, `czeslaw/okresy.mjs:173` | Czas okresu obejmuje biegi bez dystansu, kilometry nie (U-01 D-09). Dzielenie tych dwóch liczb zawyża tempo. Pole `bezDystansu` to zaznacza, ale nie wszędzie. | P3 | aplikacja | Klaudiusz I (decyzja) |
| E-10 | `forma.mjs:59` i `:71`, `plan-zawodnika.mjs:129` | Dwie definicje biegu bez dystansu: `metry==null` i `!(metry>0)`. Różnią się dla dystansu 0. | P3 | bezpośrednie | Klaudiusz I |
| E-11 | `forma.mjs` punkty | Punkty zaokrąglane na trening, potem sumowane. Błąd do 0,5 punktu na trening, w miesiącu 30 treningów do 15 punktów. To kontrakt wspólny z `reguly-treningow.mjs`. | P3 | aplikacja | Klaudiusz I (decyzja) |
| E-12 | `czeslaw/trening.mjs:46`, `czeslaw/sport.mjs:261`, `interwaly.mjs:66` | Średnia arytmetyczna temp zamiast sumy czasów przez sumę dystansów. Linia w `czeslaw/trening.mjs` jest przypięta listą mutacji i opisana jako celowa. | P3 | aplikacja | Klaudiusz I |
| E-13 | `czeslaw/rachunek.mjs:63` i `czeslaw/lokalne.mjs:16` | Ten sam bieg dostaje w jednej odpowiedzi tempo z czasu całkowitego, w drugiej z czasu ruchu. | P3 | aplikacja | Klaudiusz I (pliki zamknięte) |
| E-14 | `interwaly.mjs:67` i `:49` | Tempo całej serii z czasu całkowitego odcinków, tempo powtórzenia z czasu ruchu. | P3 | aplikacja | Klaudiusz I |
| E-15 | `pierwsze.mjs:622` | Podpis „czas w ruchu” przy sumie czasu całkowitego. | P3 | aplikacja | Klaudiusz I (plik zamknięty) |
| E-16 | `widok-nauki.mjs:7`, `czeslaw/rachunek.mjs:158` | Może pokazać „1 godz. 60 min” dla 7170 do 7199 s. | P3 | aplikacja | Astra II, Klaudiusz I |
| E-17 | `wykonanie.mjs:86` | Czas ruchu równy całkowitemu (bieg bez postojów) nie jest przekazywany dalej, więc wygląda jak brak pomiaru. | P3 | aplikacja | Klaudiusz I (decyzja) |
| E-18 | `eksport.mjs:20` | Kolumna „Tempo” w CSV jest mieszana i nie mówi o podstawie. | P3 | aplikacja | Klaudiusz I (decyzja) |

Formatowanie tempa: nie znaleziono miejsca, które pokazałoby „4:60”. Formatery zaokrąglają przed podziałem na minuty i sekundy albo dostają liczby całkowite.
Mieszania kilometrów biegu, marszu i roweru w statystykach biegowych nie znaleziono (wyjątek zamierzony: przebieg butów).

## Jedenaście odkryć U-01 (`one/u01/USTERKI.md`)

| Nr | Stan na bazie | Co dalej |
|---|---|---|
| D-01 | jest | U-02 tej dostawy (E-01) |
| D-02 | jest: FIT z zerowym stoperem daje ruch 0 | obliczenia traktują 0 jako brak pomiaru; import należy do Astry III |
| D-03 | jest: zapis i korekta przyjmują ruch 0 | jak wyżej; walidacja zapisu należy do Klaudiusza I |
| D-04 | jest: panel pokazuje „0:00 ruchu” | interfejs, Klaudiusz I |
| D-05 | jest: `convergence/centrum.mjs:868` `ruch??czas` | Centrum, Klaudiusz I |
| D-06 | jest: `migracja/wczytaj.mjs:198`, `migracja/biegi.mjs:57` | migracja, Klaudiusz I |
| D-07 | jest | E-07 |
| D-08 | naprawione przez RC8-01 dla tempa | czas obok kilometrów zostaje (E-09) |
| D-09 | jest | E-09 |
| D-10 | środowisko testowe (OCR i dziedzictwo dają 400) | bez zmian |
| D-11 | `convergence-beta23.test.mjs` zawiesza się lokalnie | bez zmian |

## Reprodukcja BEFORE

`ETAP=before node one/esc/raport.mjs` na bazie: 892 sprawdzenia, 502 zgodne.

| Warstwa | Sprawdzeń | Zgodnych | Przypadków | Przypadków z niezgodnością |
|---|---|---|---|---|
| U-03 walidacja | 360 | 213 | 40 | 40 |
| U-02 tempo mieszane | 78 | 58 | 11 | 11 |
| Precyzja | 54 | 31 | 33 | 22 |
| Własności (40 zbiorów losowych, ziarno stałe) | 400 | 200 | 40 | 40 |

Część niezgodności to brak funkcji, której baza jeszcze nie ma (kontrakt tempa, lista odrzuconych pól). Wiersze z wynikiem `!brak funkcji` są w `przypadki-before.csv` oddzielone od wierszy ze złą liczbą.
