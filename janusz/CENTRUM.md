# Pakiet Astry Lokalnej i kontrakt Cloud I

Centrum uruchamia python janusz/centrum.py KATALOG SHA i czyta pierwszy wiersz stdout. Otwiera adres w lokalnej zakładce „🔴 JANUSZ — KONTROLA JAKOŚCI”. Kończy proces przy zamykaniu. Nie kopiować baz, nie wystawiać portu na LAN. Serwer odrzuca obcy Host, POST wymaga zgodnego Origin i tokenu z lokalnego panelu. GET /state zwraca oczekiwane sha, busy oraz runs z identyfikatorem, statusem, czasem, środowiskiem, zadaniami, problemami i hashami. GET /proof/ID/PLIK odczytuje lokalne dowody. POST /start/TRYB dopuszcza jedną serię w instancji panelu. Oddzielny pilot zamykający cały proces po upływie limitu należy do hosta.

Cloud I przygotowuje pełny SHA osobno od kodu QA, syntetyczny profil, klienta, manifest i instrukcje migracji. Przygotowuje wydania A, B i C oraz procedurę cofnięcia. Astra Lokalna rejestruje oba urządzenia i przeprowadza formularz TELEFONY.md. Nie kopiować wcześniejszej decyzji między SHA.

Po runner release archiwizować run.json, qualification.json i pliki dowodowe. Janusz zapisuje REVIEW albo INCOMPLETE oraz otwarte znaleziska. Automaty nie obejmują jeszcze całego produktu. Niezależny inspektor musi zebrać brakujące dowody i sporządzić osobny komplet kwalifikacyjny. Każdy z 17 wierszy rows ma dokładnie jeden scope A–Q, pełne sha, environment, procedure, start i end w sekundach Unix, dodatnie actions, files jako mapę względnej ścieżki na SHA-256, listę open i status. Wykonać python janusz/gate.py KATALOG_DOWODÓW SHA. Tylko PASS daje kod 0. P0 i P1 blokują, P2 i P3 wymagają decyzji warunkowej. Brak pliku daje NOT TESTED, błędny, niepełny lub pusty przebieg INCOMPLETE, starszy niż doba STALE. Wynik BLOCK ma pierwszeństwo przy znanym P0 lub P1. Mechanizm nie uwierzytelnia autora raportu i nie potrafi sam ocenić treści arbitralnego dowodu. Uprawnienia do rejestru należy nadać niezależnemu QA. Decyzja biznesowa pozostaje u Dyrektora.

Propozycja CI bez zmian publikacji i zabezpieczeń. Uruchomienie ręczne workflow_dispatch w izolowanym zaufanym środowisku z contents read, pełnym fetch-depth 0, osobnym checkoutem QA i produktu, Node 24.12.0, Python 3.12, Chromium oraz Caddy. Limit 240 min. Uruchomić instalację, testy kontraktu, release i zachować dowody również po błędzie, retencja 14 dni. Nie używać sekretów produkcyjnych. Opcjonalnie Harmonogram zadań Windows może uruchamiać python.exe z argumentami janusz/runner.py night KATALOG SHA raz w nocy, z katalogiem startowym klonu QA i regułą niewłączania drugiej kopii. Harmonogramu nie włączono.

Koszty orientacyjne przy lokalnym komputerze 80 W i 1 zł/kWh, bez amortyzacji. Express 1–3 min poniżej 0,01 zł, standard 5–20 min do 0,03 zł, full i release 20–120 min do 0,16 zł, noc do 8 h do 0,64 zł, self do 2 min poniżej 0,01 zł. Zależą od rozruchu studia i sprzętu. CI kosztuje liczbę minut razy stawka planu plus magazyn. Brak opłat API. Przez cały pomiar musi działać komputer lub runner CI. Panel jest opcjonalny.

## Mobilny odbiór laboratoryjny

Od wersji 0.4.1 w panelu jest osobny przycisk „Aktualizacja A → B → C”. Tryb delivery wchodzi też do release. Wymaga wolnego portu 8191 i wersji One zawierającej one/alpha/mobile/egzamin.py. Używa mechanizmu projektu w nietrwałej kopii testowej. Janusz porównuje po cztery stany dwóch klientów, identyfikatory kompilacji, liczbę zasobów, różne dystanse i motywy. Sprawdza też dostępność zrzutów i filmu. Nie zastępuje dostawcy aktualizacji.

    git worktree add --detach ../mobilne b36a969c8cfad5575e7a3ad4479cab88bc14fd3d
    cd ../mobilne
    node one/instaluj.mjs
    cd -
    python janusz/runner.py delivery ../mobilne b36a969c8cfad5575e7a3ad4479cab88bc14fd3d

Na Director II i III brak tego adaptera w samym produkcie. release ma wówczas pozostać bez kwalifikacji. Stan DONE odnosi się do wykonania próby, a nie do instalacji na urządzeniu. Prawdziwe A, B i C wymagają SHA dostaw, dziennika migracji i osobnego odbioru z arkuszy.
