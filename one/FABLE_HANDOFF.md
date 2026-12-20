# Odbiór niezależny • BiegaMy One

Badany kod e14b0f48062f761112b4ec9e340426cadae3c402 w gałęzi codex/biegamy-one-integration, draft PR 9. Porównaj [raport](WEEKEND_REPORT.md), [macierz](MACIERZ.md), [zgodność](FEATURE_PARITY.md), [ryzyka](SECURITY_AUDIT.md), [interfejs](UX_AUDIT.md) i [pomiary](PERFORMANCE_REPORT.md). W [wynikach](TEST_RESULTS.md) odróżniaj SHA od wersji APK. Zobacz [blokady](BLOCKERS.md) i [kolejkę](NEXT_TASKS.md).

## Odtworzenie na Windows

Użyj pustego katalogu, Node 24.12.0, Git, npm, strefy Europe/Warsaw i Chrome. Zarezerwuj osobny profil i używaj tylko kont testowych. Nie uruchamiaj Chrome podczas aktywnego łańcucha wdrożeniowego. Polecenia PowerShell wykonuj osobno. Po błędzie sprawdź wynik przed dalszym krokiem. Zarezerwuj osobną kopię na uruchamianie interfejsu.

```powershell
git clone --single-branch --branch codex/biegamy-one-integration https://github.com/filipjanczak1989-png/biegamy.git one-odbior
Set-Location one-odbior
git switch --detach e14b0f48062f761112b4ec9e340426cadae3c402
$env:npm_config_cache = Join-Path $env:TEMP ('one-' + [IO.Path]::GetRandomFileName())
node one/instaluj.mjs
node one/odbior-restart.mjs
git status --porcelain
node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs" one/world/test.mjs one/next/test.mjs
git status --porcelain
node --test --test-concurrency=2 "one/*.test.mjs"
node --test one/world/test.mjs
node --test one/next/test.mjs
node one/mutacje.mjs
node one/mutacje-akcji.mjs
$env:BM_CHROMIUM = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA = '1'
node one/proba.mjs
```

Próba Chrome zapisuje zrzut planu. Nie commituj go. Powtórzenie zdjęć dnia na d1a86da9 wymaga osobnego klonu i uruchomienia proba.mjs, które wtedy zapisywało trzy rozmiary dnia. Aby odtworzyć wynik pełnej regresji po Androidzie, w osobnej kopii użyj fe880029975386dbece0ded8375d58fac9ada473. W tej wcześniejszej wersji próbę restartu pomiń przy zajętym 8191.

## Kontrola ręczna

Na osobnej czystej gałęzi integracyjnej wykonaj [instrukcję Windows](ODBIOR.md). Na Linuxie uruchom [serwer z terminala](INSTALACJA.md). Porównaj dwa konta po cofnięciu zgody, przejściu między rolami i restarcie. W drugim oknie pozostaw otwartą skrzynkę. Sprawdź odmowę staremu identyfikatorowi sesji. Zmień tydzień do szkicu, porównaj stan u zawodnika przed i po decyzji. Obserwuj zgodność celu na obu ekranach. Sprawdź, czy gra nie zasila wyników wydarzeń. Nie używaj rzeczywistych danych.

[ANDROID_BUILD.md](ANDROID_BUILD.md) wymaga już przygotowanego SDK i JDK 17. Źródła APK 0.3 to fe880029. Weryfikacja historycznych binariów wymaga zachowanych lokalnych kopii. Świeży klon nie zawiera lokalnego certyfikatu debug ani sum binariów. Nie instaluj innego podpisu w miejsce istniejącej próby. Próbę urządzenia opisuje [TELEFON.md](TELEFON.md). Bez emulatora i dodatkowych składników SDK.
