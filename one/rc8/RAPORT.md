# RC8-01 Trust the Pace — raport BEFORE / AFTER

Gałąź: `claude-cloud/pilot-rc8-01-trust-the-pace`. Baza: `d9f9d0c2`. Poprawka: `161f1f98`. Dane wyłącznie syntetyczne (konta ania / ela / piotr ze świata testowego, wymyślone biegi).

## Objaw

Bieg 10 000 m, czas całkowity 3300 s, czas ruchu 3000 s. Poprawnie: całkowite 5:30/km, w ruchu 5:00/km.

| Pytanie | BEFORE (`d9f9d0c2`) | AFTER (`161f1f98`) |
|---|---|---|
| Jakie było średnie tempo w ruchu w tym tygodniu? | „…średnie tempo 5:30/km z 1 biegu, 10 km.” | „…średnie tempo w ruchu: 5:00/km z 1 biegu, 10 km, 50:00 w ruchu. Z postojami: 5:30/km.” |
| Jakie było tempo całkowite ostatniego biegu? | „Ostatni bieg: 2026-12-22, bieg, 10 km, 55:00, 5:00/km.” | „Bieg z 2026-12-22: tempo całkowite, z postojami: 5:30/km (10 km w 55:00). W ruchu: 5:00/km (50:00).” |
| po korekcie na 9500 m, tempo całkowite | „…9,5 km, 55:00, 5:16/km.” | „…tempo całkowite, z postojami: 5:47/km (9,5 km w 55:00). W ruchu: 5:16/km (50:00).” |
| po korekcie, tempo w ruchu w tygodniu | „…średnie tempo 5:47/km…” | „…średnie tempo w ruchu: 5:16/km… Z postojami: 5:47/km.” |
| po restarcie serwera | te same błędne odpowiedzi | te same poprawne odpowiedzi |
| dziennik | `[10000,3300,3000,"reczny"]` — poprawny | bez zmian |

Dane w dzienniku były poprawne przed i po. Błąd siedział wyłącznie w warstwie odpowiedzi Wiesława.

## Przyczyna (trzy rzeczy naraz)

1. **Okres.** Czytniki `okres` i `zakres` w `one/czeslaw/narzedzia.mjs` przekazywały Wiesławowi tylko `bieg:{ile,metry,czas}` — sam czas całkowity. `one/czeslaw/okresy.mjs` liczył „średnie tempo” jako Σczas/Σmetry i podawał je bez nazwy podstawy, także na pytanie „w ruchu”. Czas ruchu w ogóle nie docierał do rozmowy.
2. **Pojedynczy bieg.** `opisWpisu` (`one/czeslaw/lokalne.mjs`) wypisuje czas całkowity obok tempa policzonego regułą RCII-03 (`tempoBiegu`: czas ruchu, gdy jest), bez etykiety: „10 km, 55:00, 5:00/km”. Pytanie o tempo całkowite dostawało więc tempo w ruchu.
3. **Pytanie.** Żaden fragment silnika nie czytał słów „w ruchu / z postojami / brutto / netto / całkowite”. Obie ścieżki odpowiadały tak samo niezależnie od pytania — stąd wrażenie „zamiany”.

## Poprawka (minimalna)

- `one/rodzaje.mjs`: `tempoOkresu(wpisy)` — sumy do tempa okresu: wszystkie biegi (metry, czas) oraz osobno biegi z pomiarem ruchu (metry, czas, sekundy ruchu). Bieg bez pomiaru, z zerem albo z ruchem > całość nie wchodzi do tempa w ruchu i nie jest po cichu zastępowany czasem całkowitym.
- `one/analiza.mjs`: `raportOkresu` oddaje `tempo` obok `najdluzszy`.
- `one/czeslaw/narzedzia.mjs`: czytniki `okres` / `zakres` przekazują `tempo`.
- `one/czeslaw/tempo.mjs` (nowy): rozpoznanie podstawy pytania, zdania o tempie biegu i okresu, zdania o postojach.
- `one/czeslaw/okresy.mjs`, `wprost.mjs`, `watek.mjs`, `sport.mjs`: użycie powyższego (zawodnik, dopytania w wątku, trener).
- `glos.mjs`, `poczatek.mjs`, `rachunek.mjs`, `wariant.mjs`: tylko zmiana importu `opisWpisu`.
- `one/czeslaw.test.mjs`: dopisany `tempo.mjs` do przypiętej listy modułów (nowy moduł silnika — zmiana wartości oczekiwanej uzasadniona wyłącznie tym).

`lokalne.mjs` nie jest zmieniony — to składnik przypięty skrótem i podawany do Worldu.

## Reguła produktowa odpowiedzi

- Pytanie nazywa podstawę → odpowiedź zaczyna od niej, nazwanej, drugą podaje obok.
- Pytanie niejednoznaczne („jakim tempem biegłam?”) → zostaje istniejąca reguła RCII-03 (tempo w ruchu, gdy jest pomiar), ale odpowiedź **mówi, z czego liczy** i podaje drugą wartość. Dla okresu bez nazwanej podstawy: obie wartości nazwane.
- Brak / zero / błędny czas ruchu → „nie ma pomiaru czasu w ruchu”, podane tempo całkowite, nazwane.
- Okres mieszany (część biegów bez pomiaru) → tempo w ruchu tylko z biegów z pomiarem, z jawną liczbą („z 3 z 5 biegów”); tempo całkowite z wszystkich.
- Rekordy, wyniki oficjalne, prognozy, forma: bez zmian.

## Audyt przepływu danych

| Miejsce | Ocena |
|---|---|
| zapis treningu ręcznego, korekta, wycofanie, przywrócenie (`dziennik.mjs`) | tylko weryfikacja — poprawne |
| import FIT / zegarek (pola czas, ruch) | tylko weryfikacja — dziennik i `raportOkresu` poprawne (R) |
| trwałość po restarcie | tylko weryfikacja — poprawna |
| `raportOkresu` (`analiza.mjs`) | **poprawka** — brak sum czasu ruchu |
| czytniki Wiesława `okres`, `zakres` | **poprawka** |
| odpowiedź o okresie (`okresy.mjs`) | **poprawka** |
| odpowiedź o pojedynczym biegu (`wprost.mjs`, `watek.mjs`) | **poprawka** |
| ścieżka trenera (`sport.mjs`) | **poprawka** — etykieta podstawy |
| rozpoznanie pytania | **poprawka** — nowe |
| `opisWpisu` w przypiętym `lokalne.mjs` | nie ruszone, zgłoszone (USTERKI U-03) |
| `forma.mjs`, `nauka-okresow.mjs` (`ruch??czas`) | nie ruszone, zgłoszone (U-01) |
| izolacja kont, sporty inne niż bieg, granice tygodnia i miesiąca | tylko weryfikacja — poprawne (L, P, Q) |

## Egzamin

`one/rc8/egzamin.mjs` — prawdziwy serwer One po HTTP, 20 przypadków A–T, 48 wariantów pytań, ścieżka trenera; wartości oczekiwane liczone niezależnie w egzaminie (czas/km, bez zaokrągleń pośrednich). Pełna tabela: `przypadki.csv` (115 wierszy), surowe odpowiedzi: `wyniki/before.json`, `wyniki/after.json`.

| | wierszy | zgodne | niezgodne |
|---|---|---|---|
| BEFORE (czysta baza `d9f9d0c2`) | 115 | 10 | 105 |
| AFTER (`161f1f98`) | 115 | 115 | 0 |

10 zgodnych BEFORE to wiersze sprawdzające dziennik, walidację i kilometry, nie odpowiedzi o tempie.

## Regresja

- `one/rc8/tempo.test.mjs`: 26 testów, 26 zielonych (samokontrola sprawdzarki, kontrakt obliczeń, rozpoznanie podstawy, zdania, pełny egzamin na serwerze).
- Cały zestaw `one/**/*.test.mjs` lokalnie: baza 2109 testów / 1917 zielonych / 189 czerwonych; poprawka 2135 / 1943 / 189. Zbiory nazw czerwonych testów identyczne — poprawka nie dodała ani jednego i nie naprawiła żadnego. Czerwone istnieją na nietkniętej bazie w tym środowisku (głównie „→ 400” ze świata heritage); przyczyny nie ustalałem. W CI GitHuba zestaw `testy` jest zielony.
- `convergence-beta23.test.mjs` zawiesza się w tym środowisku na bazie i na poprawce; proces zatrzymany w obu przebiegach.
- Bramki lokalnie: `bramka-reguly.js --samokontrola` OK, `bramka-reguly.js` zgodne, `bramka-commit.js` nic do zgłoszenia, `sprawdz-run-types.py` OK, `one/przygotuj.mjs` 42 składniki / 0 błędów.

## Nieudane próby (jawnie)

1. Zmiana `opisWpisu` w `lokalne.mjs` → zamknięty moduł World (503). Cofnięte, opis rozszerzony w `tempo.mjs`.
2. Normalizacja pytania usuwająca kropki zepsuła daty „od 3.11 do 9.11”. Cofnięte.
3. Nowa reguła przechwyciła „Wczoraj jakie tempo?” i zmieniła przypięte odpowiedzi w `czeslaw-egzamin*`. Rozdzielone: jawna podstawa wcześnie, niejednoznaczne na końcu łańcucha — przypięte odpowiedzi bez zmian.
4. Dopytanie o okres przechwyciło „tempo całkowite ostatniego biegu” zadane po pytaniu o tydzień. Dodany warunek.

Do tego poprawki samego egzaminu (błędne oczekiwanie dla „ostatnich 30 dni”, parsowanie etykiet, przeprojektowany przypadek R) — przed zmianą produktu albo niezależnie od niej.

## Pomiary pilota (UTC, 2026-12-29)

| Pomiar | Wartość |
|---|---|
| start | 15:49:07 |
| przygotowanie środowiska (Node 24, dwie kopie robocze, instalacja) | ok. 1 min |
| poznanie repozytorium do odtworzenia błędu | ok. 2 min (odtworzenie ok. 15:52) |
| punkt kontrolny BEFORE wypchnięty | 15:57:53 |
| AFTER 115/115 | ok. 16:09 (poprawka ok. 11 min) |
| pełna regresja ×2, bramki, commit implementacyjny wypchnięty | 16:22:42 |
| zmienione pliki produktu | 12 (11 zmienionych + 1 nowy) oraz 1 istniejący test |
| dodane testy | 26 (w tym egzamin 115 wierszy) |
| znalezione usterki dodatkowe | 10 (USTERKI.md) |
| nieudane próby | 4 |
| konflikty z integratorem | 1 plik (INTEGRACJA.md) |
| interwencje Dyrektora | 0 |
| koszt / zużycie zasobów | niedostępne w tej sesji — nie podaję |
