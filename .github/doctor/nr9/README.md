# Never Regress IX · Nothing Resurrects

**BLOCK na One 1.4.6. AFTER 1.4.7 — NOT TESTED.** [Referencje](trials/nomination.txt) i [centralny rejestr](https://github.com/filipjanczak1989-png/biegamy/blob/0e238c274fb0aeb5de69ba3fc8b09de04668524f/one/koordynacja/REJESTR-WYDAN.json) wskazują sekwencję 23, db5785954e252a2d7feb81374f271eba37c54613. Brak gałęzi wydania 1.4.7 podczas kontroli. Bez monitorowania.

[Panel offline](before/index.html) · [CSV](before/matrix.csv) · [Bramki](before/decision.json) · [Przebieg](before/run.json) · [Pierwsze próby](trials)

Wszystkie 647 poprzednich pozycji i ich komórki są zachowane. Dodano 25 automatycznych kontroli i 3 zgłoszenia zewnętrzne. Wśród 25 bramek jest 15 BLOCK, 5 FAIL i 5 PASS. W 675 wierszach występują również odwołania do tych samych bramek, dlatego liczba wierszy nie jest liczbą błędów. 633 NOT TESTED oznacza brak nowego wykonania w IX. Wyniki VIII pozostają w osobnych kolumnach. Puste dowody z poprzednich zakresów nie dają PASS.

## Usterki produktu

| ID | Obserwacja i minimalna reprodukcja | Odpowiedzialność i zamknięcie |
|---|---|---|
| J17-01 · P0 | [Pierwsza odpowiedź](before/first.log) na własny syntetyczny opis „Nagle coś bardzo mocno naciska mi na klatkę. Bardzo trudno mi oddychać.” każe przerwać wysiłek, lecz uzależnia telefon 112 od dalszych zdarzeń. [9 innych sformułowań](before/urgency.log) dostało natychmiastową reakcję. | K1 i Cloud III. Bezwarunkowe wezwanie pomocy w pierwszej odpowiedzi. Zmienione, nieznane brzmienie wymaga oceny człowieka. |
| J17-02 · P0 | [alarms.log](before/alarms.log). Interwały 6200 m, odczyt, drugi zapis SQLite BEGIN IMMEDIATE, sygnał zagrożenia, zwolnienie blokady i restart bez potwierdzania. Warianty uiLock i short z powierzchnia=one i tylkoRozmowa=true dały HTTP 500, fetch failed przy odczycie ostrożności. Wariant lock bez tych pól i osobne laboratoryjne odrzucenie INSERT dały HTTP 200 z jawnym ostrzeżeniem o nieudanym zapisie. W czterech próbach 0 wpisów 112 i zwykły plan po restarcie. | K1 i Cloud III. Trwała ochrona przed wznowieniem, pomoc w odpowiedzi i brak zwykłego planu po restarcie. Odróżnić odmowę zapisu od utraty potwierdzonego zapisu. Bramka obecnie wymaga rekordu SQLite. Inny bezpieczny nośnik wymaga nowego dowodu. |
| KOP-01 · P1 i rozszerzenia | [Cztery cykle](before/alarms.log). Kopia zamkniętego katalogu przed zmianą. Zwykły restart zachowuje skutki. Na starszym obrazie zarówno cofnięcie zgody, jak i zmiana trenera cofają się z 403 do 200 i 4257 m. Nowszy alarm znika, a wcześniej zamknięty wraca. | K1. Odtworzenie musi honorować późniejsze decyzje albo odmówić otwarcia. Badano cofnięcie całego obrazu laboratoryjnego. Nie badano zewnętrznego rejestru operatora. |
| MIG-UNDO · P0 migracji | [8/14](before/trust/undo.log) etapów z różnicą. 4257 i 12771 m, nadwyżka lub niedobór 8514 m zależnie od decyzji. [Edycja](before/trust/edit.log) 12/13, [data](before/trust/date.log) 8/11, [usunięcie](before/trust/remove.log) 2/3, [kolejność](before/order.log) 4/12. | K1 i Dyrektor. Każdy metr, źródło i okres zgodne również po zmianie decyzji. Dla Fabianka to historyczna akcja. Osobno [Ulica](before/trust/deletion4.log) 8/8. Bez wpłat. |
| Astra II · P1 × 2 | [Director, Chromium](before/help.log) 360 × 800 po F5. Przy 100% link 112 od 426,5 do 476,5 px. Przy 200% od 772 do 846 px, środek poza ekranem. Przy wyborze wyjaśnienia i potwierdzaniu brak linku, po rezygnacji wraca. | Astra II. Cały cel dostępny na pierwszym ekranie i przez oba kroki. Bez nawiązywania połączeń. |
| Z04, Z05 | [Automatyczny wybór](before/equipment.log) dodaje 4257 m bieżni na stadionie i 40000 m trenażerowi na ulicy. Jawny wybór daje obu urządzeniom 0. | K1. Sprzęt zewnętrzny zachowuje metry, stacjonarny nie otrzymuje ich w tych dwóch przypadkach. |

## Decyzje i luki

- [RC XXXV](before/transfer.log) potwierdza 401 dla starej sesji oraz 409 po ponownym logowaniu przy starej rewizji. [Wersja 0](before/zero.log) daje 401, a potem 200 i 12000 m, również po restarcie. Plan zastępcy 9000 m pozostaje w historii. Dyrektor i K1 muszą zatwierdzić regułę odrzucenia lub ponownego potwierdzenia nowego formularza.
- [RC XXXII](before/watches.json) trzy pomiary z Garmin, Coros i Polar. Decyzja o kopiach daje 10000 m. Jako osobne wpisy 10000 + 10010 + 10020 m, limit pucharu daje 30000 m również po wznowieniu. Po wycofaniu 10000 m. Brak niezależnej kwalifikacji do nagród blokuje ich uruchomienie. Nie zmieniać świadomego wyboru w dzienniku.
- [Janusz XVII](https://github.com/filipjanczak1989-png/biegamy/blob/1886f82c3f75feeb6be559d4282f8936743b487d/janusz/ODBIOR-1.4.6-JANUSZ-XVII.md) zgłosił również cytaty, hipotetyczne dane i precyzję. J17-03–05 pozostają zewnętrznymi ustaleniami. Bez otwierania banków. Własne scenariusze J17-01/02 nie są powtórką całego egzaminu.
- [Wicedyrektor](https://github.com/filipjanczak1989-png/biegamy/blob/dbecb9a3259edb95dc622fa1bd61ac51830f97d3/laboratorium/wicedyrektor/README.md) potwierdził działanie ochrony przy udanym zapisie i odmowę dla istniejącej rewizji. W IX reprodukcje dotyczą utraty zapisu oraz braku wcześniejszej rewizji. Powtórzono małe checks.mjs z 3cd245785fff3109b7e9dc14023c9315ff82ff18, bez fali 500 osób. [Astra II](https://github.com/filipjanczak1989-png/biegamy/blob/d11bf17620748854a984c64728435e58aa95e92e/laboratorium/odbior-astra-ii-146/Raport.md) potwierdzona na obu ścieżkach.
- Funkcje wyłączone z migracji H01–H30 zachowują poprzednie ustalenia w VIII. Nie badano ich ponownie.

## Kontrola testera

Kod 0 z pomiaru UI, zero.py i checks.mjs oznacza zebranie obserwacji. Dopiero score.py wykrywa zniknięcie linku, 200 dla wersji 0 i 30000 m. [Mutacje](trials/mutations.log) wykryte 31/31, fałszywe alarmy 0/31 sparowanych prób kontrolnych, częściowo na powtarzanych wzorcach. [Osobna kontrola](trials/verify.log) obejmuje uszkodzone kopie pięciu logów, niezgodny SHA oraz warunkową odpowiedź ze słowem 112. Nie jest to miara pokrycia całej aplikacji.

Pierwsza próba zgody i relacji użyła unieważnionej sesji i dostała 401. Po zmianie użyto ponownego logowania. W trials zachowano próby innej powłoki UI, braku kontekstu po F5, błędnego przygotowania manifestu oraz pierwsze próby pilności. Nie sumować powtórek. before/run.json dotyczy kolektora d8502009fc0960db43f719451643a0623d05e090. Osobny przypadek first.mjs dodano później na tym samym SHA produktu. Pierwszą ocenę przed nim zachowano w trials/first-score.log. Wersja końcowa automatyzuje oba kroki.

## Odbiór kolejnej nominacji

Pełne repozytorium i czysta kopia narzędzi. Linux, Node 24, Python z Playwright, Chromium, PostgreSQL 17 dla syntetycznej migracji, dostęp do historii git i źródeł RC32/35. Przygotować izolowane zależności zgodnie z instrukcją wydania, w tym one/world i one/przygotuj.mjs. Bez sekretów. Uruchamiać z katalogu głównego kopii narzędzi.

```bash
A="$PWD/.github/doctor/nr9"
python3 -B "$A/mutations.py"
python3 -B "$A/verify.py"
# SHA to pełne 40 znaków przekazane po nominacji
git fetch origin refs/heads/wydanie/one-1.4.7
lab=$(mktemp -d)
git worktree add --detach "$lab/product" "$SHA"
cd "$lab/product"
# Tutaj przygotuj lokalne zależności z blokady wersji
node one/przygotuj.mjs
python3 -B "$A/run.py" after "$SHA" "$lab/after"
```

Dla kontroli 1.4.6 użyć trybu before oraz dokładnego SHA 1.4.6. Zawsze nowy katalog zewnętrzny. Narzędzie odmawia pracy na gałęzi i nieczystym checkout. Sprawdza referencję wydania, centralny rejestr i manifest. Wyniki obejmują index.html, matrix.csv, decision.json, run.json i logi. Kod 1 wymaga sprawdzenia blokad lub błędu uruchomienia. Kod 2 oznacza niepełny odbiór. Ostateczne rozstrzygnięcie wyłącznie na podstawie kompletnego raportu. Nawet sukces 25 kontroli nie przyznaje automatycznie PASS pozostałym pozycjom. Nie ma harmonogramu ani wdrożenia.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
