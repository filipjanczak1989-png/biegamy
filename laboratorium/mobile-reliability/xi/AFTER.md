# Jednorazowy odbiór nominacji

## Klaudiusz I

1. Ustal pełny SHA z nominacji i sprawdź zgodność z referencją wydania oraz REJESTR-WYDAN.json. Użyj świeżej kopii laboratorium. Nie stosuj łatki 03 do ocenianego SHA. Przed integracją wyłącznie w kopii kontrolnej użyto 802c4da9. Propozycja wording.patch dotyczy tylko tekstu po 03. Sprawdź ją poleceniem git apply --check --unidiff-zero w kopii po 03. Reguła wyboru pozostaje własnością Cloud II.
2. Uruchom w Linux, Node 24.12.0, Python 3, Playwright dla Node i Python, Chromium /usr/bin/chromium, git. Z repozytorium z historią źródeł i bez danych użytkownika wykonaj poniższe polecenia. Skrypt nie łączy się z usługami produkcyjnymi. Wymaga lokalnych obiektów Git.
```bash
cd laboratorium/mobile-reliability
trial=$(mktemp -d ./xi-run-XXXXXX)
cp xi/*.sh xi/*.mjs xi/*.py "$trial/"
cd "$trial"
bash after.sh "$SHA" "$REF"
```
3. Sprawdź wszystkie logi. Kod 1 wymaga sprawdzenia przyczyny. Niekompletny zestaw jest niezaliczony. W fit.log zachowano historyczne asercje blokujące F16/F20. Dziś decyzję o imporcie sprawdzaj w FIT.csv oraz osobno w impact.log i fair.log. Raportowanie oczekuje jednego wpisu, braku automatycznego rekordu i oznaczenia „do wyjaśnienia” dla niewyjaśnionych sprzeczności. Brak rekordu sam nie dowodzi poprawnej klasyfikacji. Przed GO potwierdź stan w API oraz na ekranie, przeliczenie po drugim pomiarze i oddzielne decyzje osoby oraz organizatora.
4. Blokuj wydanie przy utracie potwierdzonego biegu, powrocie wycofanego, błędnym koncie, fałszywym sukcesie, nieuzgodnionym rekordzie lub wysyłce po nierozstrzygniętym alarmie. Przy powtórzeniu 409 odczytaj dziennik i listę oczekujących przed pokazaniem wyniku. Nie przeliczaj automatycznie zdalnej zmiany 5 → 19 km na własne dane.
5. Oddzielnie przejdź [protokół sprzętowy](LOCAL.md). W dwóch prywatnych profilach PWA przed zmianą wersji sprawdź szkic i nieukończoną operację. Nie aktywuj aktualizacji podczas pracy. Po synchronizacji wykonaj poprzednia → kandydat → poprzednia. Porównaj dziennik, możliwość odczytu kopii, zgodę i izolację kont. XI nie powtarza pełnej aktualizacji na gałęzi roboczej.

## Cloud III i Astra II

Sprawdź versions.mjs w oficjalnej dostawie, git rev-parse HEAD i zgodność zasobów. Bez zgodnej pary wydania zgłaszaj jedynie próbę laboratoryjną. Wartość v w voice.sh wskazuje sprawdzoną głowę Cloud III, a wartość a ostatnie dostępne Alive VII. Dla nominacji podaj nowe zweryfikowane SHA i katalog widoku w kopii testera. Wykonaj osobno test uruchomienia oryginalnego build.mjs i server.mjs na atrapach, zgodnie z ../x. Nie przepinaj wydania w celu odbioru.

Dla odtworzenia XI użyj świeżej kopii xi obok poprzednich katalogów, z pustym logs. Dla głosu przygotuj osobne d, różne od d testów One.
```bash
export d=$(mktemp -d)
bash voice.sh
cp late.mjs "$d/wieslaw-lab/one-button/"
node "$d/wieslaw-lab/one-button/late.mjs" >logs/late.jsonl
bash browser.sh
bash history.sh
bash memory.sh
python3 verify.py --voice
```
Ostatnia komenda wymaga także logów One w tym samym katalogu. Zbadaj wszystkie niezerowe salda. Przy braku informacji o dostarczeniu nie zwalniaj automatycznie rezerwy i nie ponawiaj pytania. Do zamknięcia potrzebne są trwałe ID operacji i potwierdzony wynik lub odmowa sprzed wysłania, jednorazowe rozliczenie i kontrola salda po restarcie. Zakres XI nie obejmuje grzebania w bazie prywatnej ani połączeń z dostawcą.

Sprawdź, czy niedoręczona tura jest odseparowana przed następnym pytaniem, również przy zamykaniu sesji i przywracaniu po awarii. Przed fizycznym GO wymagane zero starego tekstu, odczytu i samoczynnego otwarcia mikrofonu przy zatrzymanym zegarze monotonicznym, niezależnie od zdarzenia freeze. Przy granicy 90 s porównuj rzeczywisty czas od ostatniego impulsu. Sterownik używa ścisłego warunku większego niż 90000 ms.

ASTRA CLOUD III
