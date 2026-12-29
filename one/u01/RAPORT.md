# U-01 Trust the Pace II — zero w czasie ruchu

Gałąź: `claude-cloud/U-01-zero-moving-time`. Dane wyłącznie syntetyczne.

| | pełny SHA |
|---|---|
| baza (HEAD `codex/claudius-stabilizacja-133` w chwili startu, równy ostatniemu znanemu checkpointowi) | `40ea848bb952a7c587d8d220bdfb18f2ba53d0d2` |
| egzamin + BEFORE (bez zmian produktu) | `f41cc05c6dfcb8474a109d198e6dbd0f4f1839aa` |
| poprawka (tylko produkt) | `10fe13074f7210323c035eb17b6e3fa1eecdc32f` |
| stała regresja + AFTER | `90c170c2820353b52ec5fff692edf3d24c4b4264` |

Stan wyjściowy: w chwili startu na gałęzi integratora nie było commitów nowszych niż checkpoint. W trakcie pracy integrator dodał jeden: `73ab67285f9262301408abe9f9e7cf19b4507737` (panel, brama, mobile) — nie dotyka plików U-01; zgodność oceniona ponownie niżej. RC8-01 **nie jest** zintegrowane (brak `one/czeslaw/tempo.mjs` i `one/rc8/`). U-01 nie był naprawiony — to jest jedyna implementacja.

## Reprodukcja przed poprawką (baza `40ea848b`)

Trzy spokojne biegi po 10 km, każdy 50:00 całkowitego; dwa mają 50:00 w ruchu, trzeci ma w polu czasu ruchu zero. Poprawnie: 9000 s ÷ 30 km = 5:00/km.

| Gdzie | BEFORE | AFTER |
|---|---|---|
| profil: tempo spokojne (`forma.mjs`) | 200 s/km = **3:20** | 300 s/km = 5:00 |
| analiza okresów, tydzień i miesiąc (`nauka-okresow.mjs`) | tempo 3:20, czas biegów 6000 s | 5:00, 9000 s |
| punkty obciążenia tygodnia | 150, jeden trening „bez punktów” | 225, zero bez punktów |
| forma | bieg na liście braków („czas”), wskaźnik w stanie `braki` | bez braków, `policzona` |
| rozkład intensywności (`nauka.mjs`) | bieg wypada: „za mało danych” (7 z 8) | 8 biegów |
| podsumowanie dziennika (`dziennik.mjs`) | tempo w ruchu 200 s/km = 3:20, 18 km/h | brak tempa w ruchu (nie każdy bieg ma pomiar) |
| Wiesław, „Jakie mam tempo spokojne?” | „…tempo spokojne z ostatnich tygodni: 3:20/km (3 biegi)” | „…5:00/km (3 biegi)” |
| trzy biegi z samymi zerami | tempo spokojne **0:00/km**, 0 punktów | 6:00/km, 135 punktów |

To samo po restarcie serwera, w widoku trenera, po korekcie dystansu i po przywróceniu wycofanego biegu.

## Przyczyna źródłowa

Czas treningu do sum był brany wyrażeniem `ruch ?? czas`, a w podsumowaniu dziennika pomiar rozpoznawano przez `ruch !== null`. Operator `??` zastępuje tylko `null` i brak pola. **Zero przechodziło jako zmierzone zero sekund.** Skutki w pięciu miejscach:

| Plik | Miejsce | Skutek |
|---|---|---|
| `one/forma.mjs` | `punkty` | zero sekund → brak punktów → trening „bez czasu”, forma wstrzymana |
| `one/forma.mjs` | `doSerii` | ta sama wartość w serii CTL/ATL/TSB |
| `one/forma.mjs` | `profil.tempoSpokojne` | dystans w mianowniku, czas pominięty → 3:20 |
| `one/nauka-okresow.mjs` | `okresy`: `bieg.czas`, `tempoSpokojne` | to samo w trendach tygodni, miesięcy i lat |
| `one/nauka.mjs` | `rozklad` | bieg znika z rozkładu intensywności |
| `one/dziennik.mjs` | `podsumujImporty` | Σ ruchu bez tego biegu ÷ Σ metrów z tym biegiem |

Tempo pojedynczego biegu (`tempoBiegu` w `rodzaje.mjs`) było poprawne od RCII-03 (`ruch > 0 ? ruch : czas`) — dlatego jeden bieg pokazywał 5:00, a suma 3:20.

Skąd zero w danych: formularz ręczny i korekta opisu przyjmują `0` (walidacja `ruch >= 0`), a plik FIT z okrążeniami o zerowym stoperze daje `ruch = 0` (`podsumujFit`). Zegarek przez Intervals zamienia zero na brak już na wejściu.

## Kontrakt produktu

Kontrakt istniał, tylko nie wszędzie był stosowany:

- `one/rodzaje.mjs`: „Tempo jednego biegu: z czasu w ruchu, gdy zegarek go podał, a inaczej z całego czasu.”
- `one/integralnosc-sportowa.test.mjs:126`: „zero to brak pomiaru, a nie nieskończone tempo”.
- `one/mutacje-wspolne.mjs:208`: mutacja `(w.ruch ?? w.czas)` musi być zabita przez testy.

Bieg z dystansem i czasem całkowitym nie może mieć prawdziwego zera sekund ruchu, więc zero nie niesie informacji o ruchu. Rozróżnienie po poprawce:

| Dane | Znaczenie | Sekundy do sum |
|---|---|---|
| czas ruchu > 0 i ≤ całkowity | pomiar | czas ruchu |
| czas ruchu = całkowity | pomiar, bieg bez postojów | czas ruchu |
| czas ruchu < całkowity | pomiar, bieg z postojami | czas ruchu |
| brak pola, `null` | brak pomiaru | czas całkowity |
| `0`, `-0` | brak pomiaru (zapis bez wartości) | czas całkowity |
| większy od całkowitego, ujemny, NaN, nieskończony, tekst | pomiar nieprawidłowy | czas całkowity |
| brak także czasu całkowitego | brak czasu | trening bez punktów, poza tempem |

Zasady agregacji:

- Tempo spokojne liczy tylko biegi, które mają dystans **i** czas. Bieg bez żadnego czasu nie wchodzi ani licznikiem, ani mianownikiem.
- Podsumowanie dziennika podaje tempo w ruchu tylko wtedy, gdy **każdy** bieg ma pomiar ruchu. Inaczej zwraca brak, tak jak dotąd przy `null`.

Niejednoznaczność, której nie rozstrzygałem: tempo spokojne łączy czas ruchu jednych biegów z czasem całkowitym innych i nie mówi o tym. Tak było też dla `null`. Propozycja dla integratora w `USTERKI.md` (D-01).

## Poprawka

5 plików produktu, 16 linii dodanych, 11 usuniętych:

- `one/rodzaje.mjs` — `zmierzonyRuch(w)`, `sekundyTreningu(w)`: jedna zasada obok `tempoBiegu`.
- `one/forma.mjs` — `punkty`, `doSerii`, `profil.tempoSpokojne`.
- `one/nauka-okresow.mjs` — `okresy`: `bieg.czas`, `tempoSpokojne`.
- `one/nauka.mjs` — `rozklad`.
- `one/dziennik.mjs` — `podsumujImporty`: `ruch > 0` zamiast `ruch !== null` (plik nie ma importów, więc warunek jest na miejscu).

`tempoBiegu` nie jest ruszone. Kształt danych oddawanych ekranom i Wiesławowi się nie zmienia. Żaden istniejący test nie został zmieniony.

## Egzamin

`one/u01/wzorzec.mjs` — niezależny wzorzec: wagi i rachunek przepisane z dokumentów, nic z kodu produktu. 14 przypadków ma dodatkowo wynik policzony ręcznie.

| Warstwa | Przypadków | Co sprawdza |
|---|---|---|
| obliczenia: 12 wartości czasu ruchu × 4 układy | 48 | brak pola, null, 0, −0, równy, z postojami, większy od całkowitego, ujemny, NaN, ∞, tekst; jeden wśród zwykłych, same takie, trzy tygodnie, jeden dzień |
| obliczenia: szczególne | 14 | precyzja przed zaokrągleniem, zerowy i brakujący dystans, brak obu czasów, inne rodzaje i sporty, granice tygodnia i miesiąca |
| obliczenia: źródła w dzienniku | 12 | ręczny, zegarek, FIT, TCX, GPX, OCR, telefon, dawna aplikacja / Strava, dziennik aktywności |
| obliczenia: serie | 7 | rozkład intensywności (8 biegów), forma z 50 dni |
| czytniki źródeł | 8 | FIT z zerowym stoperem, GPX, zegarek z `moving_time` 0 / brak / większy, Strava |
| prawdziwy serwer One | 16 | zapis, postoje, zero = null = brak pola, restart, korekta czasu i dystansu, wycofanie, przywrócenie, duplikat, jeden dzień, dwa konta, trener, walidacja, rozkład, forma, Wiesław |
| **razem** | **105** | 677 sprawdzeń |

Każdy przypadek obliczeń sprawdza: punkty, tempo spokojne profilu, okresy tygodniowe i miesięczne (czas biegów, tempo, obciążenie), braki formy, tempo każdego biegu przed zaokrągleniem, podsumowanie dziennika oraz równość z tym samym zapisem bez pola „ruch”.

| | sprawdzeń | zgodnych | przypadków z niezgodnością |
|---|---|---|---|
| BEFORE (`40ea848b`) | 677 | 344 | 71 ze 105 |
| AFTER | 677 | 677 | 0 |

Zgodne BEFORE to przypadki bez zera i bez nieprawidłowej wartości — istniejące poprawne wyniki zostały takie same. Pełna tabela: `przypadki.csv`; surowe wyniki: `wyniki/before.json`, `wyniki/after.json`.

## Regresja

Stała regresja: `one/u01/zero-ruchu.test.mjs` — 22 testy (6 głównych, 16 scenariuszy serwera), wszystkie zielone.

Moduły pokrewne po poprawce: `forma-analiza` 5/5, `nauka-okresow` 8/8, `nauka` 5/5, `dziennik` 6/6, `korekty` 4/4, `integralnosc-sportowa` 9/9, `sport-rachunek` 2/2, `czeslaw-sport` 14/14, `rc3-czasy` 3/3, `czeslaw-okresy` 4/4. Żaden istniejący test nie wymagał zmiany.

Pełny zestaw `one/**/*.test.mjs`, baza i poprawka uruchomione równolegle w tym samym środowisku:

| | testów | zielonych | czerwonych | pominiętych |
|---|---|---|---|---|
| baza `40ea848b` | 2155 | 1968 | 184 | 3 |
| poprawka `90c170c2` | 2177 | 1990 | 184 | 3 |

Różnica 22 to nowe testy U-01. Zbiory nazw czerwonych testów są identyczne (184 i 184, zero tylko w poprawce, zero tylko w bazie). Czerwone istnieją na nietkniętej bazie w tym środowisku (świat heritage odpowiada 400, `convergence-beta23` się zawiesza i został zatrzymany w obu przebiegach); w CI GitHuba zestaw jest zielony. Przyczyny środowiskowej nie ustalałem.

Bramki lokalnie: `bramka-reguly.js --samokontrola` OK, `bramka-reguly.js` „Zgodne”, `bramka-commit.js` „Nic do zgłoszenia”, `sprawdz-run-types.py` OK, `one/przygotuj.mjs` 42 składniki / 0 błędów.

## Zgodność z RC8-01

RC8-01 nie jest w bazie, więc zgodność sprawdziłem w kopii laboratoryjnej: `40ea848b` + RC8-01 (`26547282`, `161f1f98`) + trzy commity U-01.

| Test | Wynik |
|---|---|
| `one/u01/zero-ruchu.test.mjs` | 22/22 |
| `one/rc8/tempo.test.mjs` (egzamin RC8-01, 115 wierszy) | 26/26 |
| `czeslaw` 14/14, `czeslaw-okresy` 4/4, `czeslaw-egzamin` 7/7, `czeslaw-egzamin2` 1/1, `czeslaw-sport` 14/14 | zielone |
| `forma-analiza` 5/5, `nauka-okresow` 8/8 | zielone |

Reguły są te same: `tempoOkresu` z RC8-01 uznaje pomiar ruchu przy `ruch > 0 && ruch <= czas`, `zmierzonyRuch` z U-01 — tak samo. U-01 nie zmienia odpowiedzi Wiesława o tempie całkowitym i w ruchu; zmienia tylko liczbę w „tempie spokojnym”, gdy w danych jest zero.

Osobno, na najnowszym HEAD integratora `73ab6728` (bez RC8-01): trzy commity U-01 wchodzą bez konfliktu; `zero-ruchu` 22/22, moduły pokrewne i `mutacje-dowod` 2/2 zielone, `przygotuj.mjs` 0 błędów.

## GitHub Actions

| Commit | `testy` | `bramki` | `one-izolacja` |
|---|---|---|---|
| `f41cc05c` egzamin | zielone | zielone | anulowane przez kolejny push |
| `10fe1307` poprawka | nie uruchomione osobno (wypchnięta razem z następnym) | — | — |
| `90c170c2` poprawka + regresja | zielone | zielone | zielone |
| commit dokumentacji | wynik w raporcie końcowym | | |

## Niezweryfikowane (jawnie)

- **OCR na serwerze**: `zapiszReczny` ze źródłem `ocr` zwraca 400 w świecie testowym (skaner wyłączony). Sprawdzone tylko na poziomie obliczeń, jako wpis w dzienniku.
- **FIT, TCX, GPX przez HTTP**: zatwierdzenie pliku wymaga ścieżki heritage, która w tym środowisku odpowiada 400 także na bazie. Sprawdzone czytniki (`podsumujFit`, `podsumujGpx`) i obliczenia na wpisie, nie pełna droga pliku.
- **Zegarek przez HTTP**: sprawdzona normalizacja aktywności (`opisAktywnosci`), nie pełna synchronizacja.
- **Strava**: Intervals pomija aktywności ze Stravy z założenia; w One Strava występuje tylko w migracji dawnej aplikacji, której nie ruszałem.
- **Pełny zestaw testów w kopii laboratoryjnej z RC8-01**: uruchomione tylko testy wymienione wyżej.

## Pomiary (UTC, 2026-12-29)

| | |
|---|---|
| start | 16:46:54 |
| baza ustalona, kod przeczytany, błąd odtworzony | ok. 16:50 |
| egzamin + BEFORE wypchnięte | 16:54:43 |
| poprawka i regresja wypchnięte | ok. 16:57 |
| pełna regresja ×2 skończona | 17:12 |
| HEAD integratora zmieniony, ponowna ocena | 17:15 |
| nieudane próby | 2 w samym egzaminie (drugi świat w jednym teście; oczekiwanie profilu dla niepełnego pierwszego tygodnia); 1 integracyjna: próbowałem usunąć konflikt z RC8-01 przeniesieniem linii w `rodzaje.mjs`; przy przenoszeniu commit po commicie konflikt zostaje, więc niewypchnięty commit porzuciłem |
| interwencje Dyrektora | 0 |
