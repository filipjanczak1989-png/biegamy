# Regresja, stabilność i integralność dowodów

**Badany kod** 11ab4418bb6c7429456e1543bd84a3d40f18633d z codex/one-grand-convergence. Wcześniejszy b962df1ec3bf15a0cfc8873740036da8bc59763b. Centrum II a6ece78c67eb36b4a9d0ffdd5b971ec1f671776a. Wszystkie osoby, organizacje, żądania i bazy testowe są laboratoryjne. Bez modyfikacji aplikacji. Testy celowo uszkadzające kod wykonywano na oddzielnych kopiach. Raport autora z 83f7163d w logs/deklaracje traktuję jako deklarację.

## Środowisko i przebieg

Linux, limit 4 vCPU, Node 24.12.0, Europe/Warsaw, Chromium 156.0.8078.79, Playwright, Python 3.12.14, PostgreSQL 16, Caddy 2.10.2, age 1.2.1, rsync 3.5.0. Zobacz logs/official/środowisko-odbioru-kompletne.log. Bazy i przeglądarka lokalnie. Procesy testowe współdzieliły CPU m.in. z mutacjami. Testy historycznych wydań wymagają dostępnych obiektów Git. Izolacja Chromium raportuje także próby połączeń tła samej przeglądarki do domen Google. To inne zdarzenia niż żądania aplikacji. W dwóch nieudanych próbach wpisano „nieoczekiwane brak”.

Odtworzenie po pobraniu pełnej historii, w świeżej kopii z wymienionymi zależnościami i eksportem BM_CHROMIUM na plik Chromium. Każdy pomiar wymaga własnego pustego katalogu logów.

```sh
git switch --detach 11ab4418bb6c7429456e1543bd84a3d40f18633d
export TZ=Europe/Warsaw
node one/instaluj.mjs
node one/convergence/kandydat.mjs --logi ../logi-odbioru
node one/convergence/proby.mjs --world trasa
node one/convergence/proby.mjs
```

Pierwszy start na niezgodnym Caddy 2.11.2 zatrzymał się na przygotowaniu (logs/gate*). Po udostępnieniu odpowiedniej wersji i PostgreSQL w izolacji systemowej pełny przebieg od początku dał **13/14**. Instalacja od zera w drugiej kopii zakończyła się kontrolą 32 składników bez błędów (logs/clean). Podsumowanie w logs/official.txt, każdy składnik ma osobny log w logs/official.

|Sprawdzenie|Własny wynik|
|---|---|
|Kontrola commita i środowisko|Obie zakończone powodzeniem|
|Pełna regresja|6158/6160, zero błędów, 2 pominięcia, 2097,365 s. Autor 6157 i 3 pominięcia. Nie przypisuję różnicy konkretnemu testowi bez surowego porównania.|
|Pomijane|Odmowa izolacji POSIX na Windows oraz bonus za fakt z zegarka w bazie gry wymagający migracji poza commitem.|
|Proces biznesowy|20/20 oraz 15/15 w nowej organizacji. C1 i C2 3/3. Heritage z wymaganym zatwierdzeniem FIT, druga sesja, restart i cofnięcie. Bramka Bety 8/8.|
|Niezawodność|Restart 3 procesów, aktualizacja i powrót z 4 wersji 4/4. FIT wymaga decyzji operatora. HTTPS, kopie, lustro i nadzór 13/13.|
|Chromium pod izolacją|38/40 w 1729 s. GC-11 i GC-12. W kontrpróbie 2/2 (logs/kontra1). Nigdy nie sumuję tych wyników.|
|Migracja dawnego BiegaMy.run|15/15, 17 osób, powrót w tym samym przebiegu. Bez prawdziwych danych.|

### Centrum i Windows

Pierwsze próby napotkały brak zależności Next, brak historycznych obiektów Git, następnie układ katalogów npm dla kodu QR (logs/centrum, centrum2, centrum3). Po przygotowaniu zależności i ścieżek logs/centrum4 daje 9/9. Kontrola wydania zwraca dokładny SHA (centrum-ctrl). Pierwotne rc2.test.mjs oczekiwało wcześniejszych wydań w katalogach obok oraz windowsowej ścieżki Chrome (centrum-rc2). Po podpięciu czystej kopii pod wspolne-11ab4418 i lokalnego Chromium pod Google/Chrome/Application/chrome.exe w testowej ścieżce ProgramFiles, uruchomiono tylko przypadek wspólny przez node --test --test-name-pattern='^wspolne' one/delivery/rc2.test.mjs. Centrum, kod jednorazowy i wybór kontekstu 1/1 w logs/centrum-linux. Nie zaliczam pozostałych wersji. **1123/1205 i 82 pominięcia Windows** pochodzą wyłącznie z deklaracji autora dla innej gałęzi. Nie uruchomiono Windows ani urządzeń Dyrektora.

### Czas, przerwy i powrót

- Trzy osobne przejścia historia (logs/historia-1 do -3), także w bramce. Brak reprodukcji wcześniejszego problemu w tych próbach. czas.mjs 5/5, granice daty, zmiana miesiąca, roku i oba przejścia DST dla żywienia. W podwójnej roli odczyt stabilny, zakres kalendarza ograniczony (GC-08).
- Offline, wyłączony serwer, wylogowanie i odebranie uprawnienia w tle przeszły. Po przesunięciu czasu w egzaminie wygasła autoryzacja. Dwie sesje tygodnia i dwie role w grze sprawdzone osobno. Zestaw 30 organizacji z 1500 osobami i 74 910 wizytami to wielkość danych, nie jednoczesne połączenia. Mediana odczytu kalendarza 43,1 ms, zapisu 181,5 ms, blokada na kopię 1675 ms (logs/organizacje). Nie dowodzi pojemności hostingu.
- logs/zmiana-old sprawdza historyczny powrót do 3e2d6845 z wymaganym potwierdzeniem i odłożeniem nowszych baz. Ten sam skrypt z b962df1e nie przeszedł, bo oczekiwał obowiązkowego pytania o cofnięcie baz także dla wersji odczytującej rezerwację (logs/zmiana-previous). Osobna próba powrot.py zachowuje pierwotny log i weryfikuje powrót bez wymiany baz. Po obniżeniu i kolejnej aktualizacji pozostały 4000 i 5000 m oraz jedna wizyta (logs/zgodny). Stara mapa nie zna heritage_akcja_udzialy. Według one/hosting/POWROT.md przy nieznanej mapie pobieranie danych i usuwanie konta czeka na aktualizację. Nie poświadczam obsługi tych operacji w czasie powrotu.

### Prywatność

Próby dostarczone z kodem, powtórzone w laboratorium, oraz dodatkowe skrypty są rozdzielone. W logs/izolacja jest 45 prób dotyczących m.in. usuwania, archiwów, ról, pamięci i spójności kalendarza. Uzupełniają pełną regresję, nie powiększają jej wyniku.

1. Żywe studio ogranicza wejście do tego komputera. Poza laboratorium brak kont próbnych. Sesje po odebraniu uprawnień i zmianie organizacji sprawdzają także control-center i konta.
2. one/ulica.test.mjs sprawdza zgodę, wyjście i powrót, brak cudzego wkładu, próg trzech, usunięcie z anonimizacją, odrzucanie innej organizacji, bieg oczekujący na rozstrzygnięcie i zamknięcie. suma.mjs dokłada próbę restartu. Wymaga powtórzenia przez osobę spoza autorów.
3. HTTP Czesława odrzuca brak sesji i nieaktualną rewizję. Zmiana roli rozdziela rozmowy. Retencja, usunięcie pamięci i powrót po restarcie sprawdzone testami. Nie twierdzę, że egzamin językowy wyczerpuje kombinacje dostępu.
4. Przypadki bólu bez diagnozy, zapisu i samodzielnej zmiany planu przechodzą. Zakres bólu w Becie jest zamknięty. Ryzyko treści odpowiedzi na zawroty głowy pozostaje osobno (GC-07).
5. Powtórzenie śladu symulatora nie zmieniło sportu ani 15 km uczestników ulicy. Pełny przejazd na sprzęcie i wszystkie typy sesji nie zostały potwierdzone.

Sprawdzono także rozstanie z trenerem z pozostawieniem planu, cofnięcie i ponowne nadanie zgody, kontrolę eksportu i usunięcie z czterech plików, wznowienie czyszczenia, odtworzenie starej kopii z rejestrem usunięć i świadka w drugiej lokalizacji. Brak potwierdzonego wycieku w tych próbach. Brak odbioru zewnętrznej tożsamości i rzeczywistego magazynu kopii.

## Kontrola narzędzi

Oryginalny SHA nie zawiera 4c56c1b17ff17603c09a15b65289457c4bfd9f22 ani 4fa347c138f4355408b402651e92e2267c994b60. W badanym katalogu wspólnym są **252**, po korekcie **254** przypadki. Już z tego powodu 1659 nie jest liczbą z niezmienionego źródła. Nie dodaję wyników różnych wariantów. Wszystkie mutacje wymagają jednorazowych czystych kopii, oddzielnych od egzemplarza odbiorowego.

|Odtworzenie|Przed|Oddzielna kopia po git apply korekta.patch|
|---|---|---|
|node one/mutacje.mjs|Przerwanie w niejednoznacznym wzorcu, logs/przed|32 zgłoszone wykrycia, logs/po|
|node one/mutacje-wspolne.mjs 215-215|PRZEŻYŁA w logs/ram-mut|Wykryta po zmianie wzorca, logs/ram-fixed. To inna, silniejsza mutacja.|
|node one/mutacje-wspolne.mjs 253-254|Brak tych pozycji|Obie oznaczone jako wykryte w logs/dodatkowe.|

Wstępne podejścia do 215 bez PostgreSQL oraz na plikach dyskowych kończyły się problemami przygotowania i czasu (logs/odczucia-*, pg-*). Właściwe porównanie korzysta z osobnego tmpfs dla /tmp i tego samego PostgreSQL 16 przy oryginalnych limitach. Nie zaliczam awarii, pustego przebiegu ani limitu jako wykrycia.

Niezależna kontrola klasyfikacji przez node ../audit/dowod.mjs bez zmiany aplikacji wytwarza sześć przypadków, w tym niespełnioną asercję oraz brak programu w przygotowaniu i pliku pomocniczego. logs/dowod potwierdza GC-03. Zmiany obu wskazanych commitów nie naprawiają tego problemu. W trzeciej kopii ostrozny.patch wymaga dowodu asercji. logs/dowod-po to próba pośrednia, logs/dowod-po2 rozróżnia także pusty plik. Test kontrolny błędnej asercji pozostaje czerwony i jest wykrywany. Nowa reguła świadomie nie uznaje samego wyjątku. Dawny test narzędzia dopuszczał taki dowód i nie przechodzi po zaostrzeniu (logs/dawny-orakel). To eksperyment oceniający wiarygodność, nie propozycja automatycznego odrzucania wszystkich wyjątków. Właściwa kwalifikacja wymagałaby zachowania dla każdej mutacji nazwanego testu, wyniku bazowego, różnicy i pierwotnego komunikatu, wraz z osobną oceną wyjątków.

## Powtórzenia wykonywane osobno

1. W czystej instalacji powtórzono pełny zestaw przeglądarkowy (logs/kontra40). World i Trasa Dyrektora zaliczone. Wynik 38/40. Tym razem historia i przejscie nie uruchomiły lokalnego serwera. Brak ścieżki PostgreSQL w one/supabase-test/postgres.mjs powodował otrzymanie null jeszcze przed otwarciem scenariusza. Awaria przygotowania środowiska. Nie jest to reprodukcja usterki historii.
2. Druga **pełna** bramka z PostgreSQL, od początku w nowym katalogu, na niezmienionym SHA, dała **14/14**. Regresja 6158/6160, te same dwa pominięcia, 1126,234 s. Chromium **40/40** w 1816 s, także historia i przejscie. Dowód logs/retry.txt i logs/retry. To samodzielny wynik, bez uzupełniania pierwszej bramki.
3. Migracja 58 miała w serii wyłącznie limit czasu. Osobno logs/kontra58 wskazuje wykrycie. Skrypt kontra58.py w jednorazowej kopii mut uruchamia konkretny test najpierw bez zmiany, później z tą samą mutacją, na końcu przywraca plik. W logs/asercja58 widać prawidłowy przebieg bazowy i ERR_ASSERTION w migracja-przejscie.test.mjs:192. Po usunięciu warunku pierwszego uruchomienia zapisany tryb to „przygotowana” zamiast „stara”. Dowód kontrpróby jest konkretny. Pierwotna seria pozostaje nierozstrzygnięta w tej pozycji.

## Zakończone serie na 11ab4418

logs/serie i logs/mutacje, start 17:33 czasu lokalnego, koniec 22:36:54. Sterowniki oznaczyły jako wykryte akcje 10, IX 140, kilometry 132, zgody 103, Heritage 25, Genesis 234 i Convergence 570/570. Migracja 158/159 i jeden limit, wspólne 251/252 i przeżyła 215. Każda seria osobno. Na kodzie z poprawkami kontrolnymi logs/po254 raportuje 254/254, osobne strict215 i strict253 weryfikują przyczynę w kluczowych przypadkach. Nie zastępuje to wyniku pierwotnego. Z powodu GC-03 nie certyfikuję, że każde słowo „wykryta” oznacza właściwą porażkę asercji.
