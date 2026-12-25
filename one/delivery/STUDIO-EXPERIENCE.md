# Studio w Centrum II na Windows

**Od 25.12.2026 przycisk „Otwórz BiegaMy One” uruchamia żywe studio z wydania `11ab4418bb6c7429456e1543bd84a3d40f18633d`, folder `../wspolne-11ab4418`.** To cały produkt w jednym oknie: trener, zawodnik, Czesław, Studio OS, Jezioro Świetlik i Miasto Dobra, z ludźmi, którzy mają dziesięć tygodni historii. Nie ma kodu ani hasła: okno zaczyna się od pytania „Kim dziś jesteś?”, a skróty z sekcji „Zacznij z Czesławem” wchodzą same na konto Filipa. Trasa na pierwszy raz stoi na panelu.

Postawienie wydania, raz, w folderze Centrum i przy zamkniętym BiegaMy One. Po błędzie zatrzymaj się, a istniejącej kopii nie zastępuj:

~~~powershell
git fetch origin
if (Test-Path ../wspolne-11ab4418) { throw 'Kopia już istnieje' }
git worktree add --detach ../wspolne-11ab4418 11ab4418bb6c7429456e1543bd84a3d40f18633d
Set-Location ../wspolne-11ab4418
if ((git config --get core.sparseCheckout) -eq 'true') { git sparse-checkout add one }
node one/instaluj.mjs                  # Sprawdzono składniki 32 Błędy 0
node one/zywe/start.mjs --przygotuj    # buduje studio i jego historię
git status --porcelain                 # ma być pusto
Set-Location ../centrum-ii
~~~

Bez `--przygotuj` zbuduje je przycisk, dlatego limit startu wynosi 10 minut. Każde następne otwarcie dogania dni, w których studio było wyłączone. Gdy port 8191 jest wolny, działa też próbny zegarek Filipa z dzisiejszym biegiem. Dane leżą w `one/zywe-lokalne` w folderze wydania, więc następne wydanie nie dotknie tego studia. Opis: `one/zywe/ZYWE-STUDIO.md`, co przejść na Windows: `one/convergence/PAKIET-WINDOWS.md`. W poleceniach poniżej użyj tego SHA i folderu. Wyniki prób na końcu dotyczą wcześniejszego `56d0ecc9` i na nowym wydaniu trzeba je powtórzyć.

Użyj dotychczasowego skrótu BiegaMy Centrum II. Jeśli poprzedni panel jest otwarty, zamknij okno i otwórz skrót ponownie po zakończeniu poprzedniej sesji. Wydanie laboratoryjne One ma SHA 56d0ecc995a8d22c4798af25c575d54e959e11d0. Przycisk wspólnego wydania pochodzi z c2a11b4366aa19adcafd3b9e74dcb581859107eb. Nie jest to nominacja do Bety.

Wybierz start ogólny albo jedno wejście w sekcji „Zacznij z Czesławem”. Gdy One działa, wróć do jego okna i zmieniaj kontekst w One. Panel nie przełącza aktywnego użytkownika. Po zamknięciu okna odczekaj na zakończenie serwera i aktualizację stanu panelu (do minuty). Nie usuwaj blokady ani bazy. Po błędzie wykonaj diagnostykę.

- Właściciel ma pokaz dla gościa, stanowiska i podcast. Pokaz można prowadzić tekstowo. W podcaście użyj fikcyjnego scenariusza i wyjścia „Otwórz okno OBS”. W OBS przechwytuj tylko okno publiczne. Odbiór fizycznego dźwięku, synchronizacji i OBS pozostaje otwarty.
- Zawodnik ma Next i Smart Mirror. W lustrze wybierz „Uruchom bez kamery”, „Ustaw serię” lub „Spokojny oddech”. Pracuj ręcznie. Next używa własnych przykładów. Zapis wizyty jest osobnym przepływem One w „Moje wizyty”.
- Diagnostyka pokazuje możliwości API przeglądarki. Próba sygnału podaje syntetyczne wartości po normalizacji. Nie testuje dekoderów pakietów BLE, Kinect SDK, sterowania World ani tabletu. Nie uruchamia sprzętu. World 2.0 pozostaje osobnym wydaniem z klawiaturą.
- Robot to izolowany model stanów bez transportu i sterownika. Żądanie gestu musi pochodzić od operatora przy potwierdzonym połączeniu i wolnej strefie. Stop, awaria lub nieznana akcja blokują model do osobnego resetu. W przyszłości uprawnienia musi potwierdzić usługa, a zatrzymanie i ograniczenia ruchu niezależny sterownik bezpieczeństwa. Model nie jest taką ochroną.

## Odtworzenie

Windows, Node 24.12.0, Git, lokalny Chrome. W katalogu istniejącego Centrum po uzyskaniu commita wspólnego wydania wykonaj tylko dla nowej kopii poniższe polecenia. Po błędzie zatrzymaj procedurę. Przy istniejącej kopii sprawdź jej SHA i czystość, nie zastępuj plików.

~~~powershell
if (Test-Path ../wspolne-56d0ecc9) { throw 'Kopia już istnieje' }
git worktree add --detach ../wspolne-56d0ecc9 56d0ecc995a8d22c4798af25c575d54e959e11d0
Set-Location ../wspolne-56d0ecc9
if ((git config --get core.sparseCheckout) -eq 'true') { git sparse-checkout add one }
node one/instaluj.mjs
git status --porcelain
Set-Location ../centrum-ii
~~~

Na tym komputerze użyto lokalnej zależności World z identycznym package-lock i node one/przygotuj.mjs. Sprawdzone 28 składników. Bez nowych narzędzi. Zamknij wspólną aplikację przed próbami. Uruchamiaj po kolei.

~~~powershell
$env:BM_STUDIO='1'
node --test --test-isolation=none --test-name-pattern='^wspolne ' one/delivery/rc2.test.mjs
node --test --test-isolation=none --test-concurrency=1 one/delivery/studio.test.mjs
node --test --test-isolation=none --test-timeout=18000 one/delivery/sprzet.test.mjs one/delivery/start-centrum.test.mjs one/delivery/centrum.test.mjs
Set-Location ../wspolne-56d0ecc9
node --test --test-isolation=none --test-timeout=20000 one/glos.test.mjs one/pokaz.test.mjs one/stanowiska.test.mjs
~~~

## Próby 25 grudnia

Pierwsze 422 wynikało z niepełnego sparse checkout. Test zmiany roli wyprzedzał gotowość nawigacji. Po poprawkach wspólny start 1/1 z trzema rolami. Pierwsze przejścia między scenariuszami kolidowały z zamykaniem SQLite. Po oczekiwaniu na zakończenie procesu 6/6 wraz z czterema wejściami. Późniejszy test gotowości Next przeszedł, a Enter do lustra przekroczył limit. Po wybraniu konkretnego przycisku w ramce ponowna próba lustra 1/1. Kontrole panelu i sprzętu 12/12, osobno moduły One 22/22. Chrome na panelu z wstrzykniętym uchwytem startu sprawdził kliknięcie, ukrycie skrótów i sześć wyników diagnostyki. Zrzuty w studio-odbior. Nie sumować różnych przebiegów. Nie uruchamiano pełnych mutacji ani sprzętu.
