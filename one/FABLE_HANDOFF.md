# Odbiór niezależny • BiegaMy One

[Zero Ghosts • 900aaa12](ZERO_GHOSTS.md) • B5, B6, B7, B13 i ochrona uśpionych profili B10. Następny krok to włączenie decyzji Genesis przez gospodarza i powtórzenie B10/C13 z galerią oraz aktualnym rejestrem usunięć. Starsze wyniki poniżej.

Kod One be3aa5d4, Convergence 07570dd2. Użyj [bieżącej bramki](ONE_FINAL_GATE.md) i [odbioru Intervals.icu](INTERVALS_RC2.md) przed starszymi instrukcjami.


[Android 0.11-local • procedura odbioru i wynik statyczny](ANDROID_RC_11.md). Kod 8365ede9. Otwarta próba na Samsungu i osobne podłączenie po wskazaniu RC1.


APP-005 • [FIT Approval Gate](FIT_APPROVAL.md) • aecfd19b4903791e6ebd63c31889fd326d17b320

Wybierz ten SHA dla dziennika. Test połączenia z 518171ea wykonano tylko w TEMP. Instrukcja i ograniczenia w kontrakcie.


## Dziennik • 27025352e2deaca9ddb41bed6adccdb2f54ca938

[Odbiór korekt i Fable Fix](FABLE_FIX.md) • wybierz ten SHA dla dziennika. Stosuj osobny klon poza katalogiem roboczym. Testy skanują również pliki spoza Git. PR #10 pozostaje osobną bramką.

## Fable Fix • 2d3b5e695c73b8b3f67ea52863b6333bbfcf0876

[Ponowny odbiór Fable](FABLE_FIX.md) • kod, dane dwóch prób World i komplet poleceń. Przed scaleniem #9 konieczna osobna ochrona Pages z #10 i powtórzenie kontroli rzeczywistego artefaktu na połączonym kandydacie. Macierz 179 i rejestr 15 bez zmian statusu.

## Najnowszy kod i pełna regresja • b219bbf83e28ec875d963a1289c6971f0ff9d657

Do sprawdzenia poprawki dziennika w [procedurze](TEA_SPILL.md) podstaw powyższy SHA i --test-concurrency=1. Porównaj z d9e2d3da. Uruchom node --test one/korekta-importu.test.mjs oraz node one/proba.mjs --biegi --fit. Zrzut tea-porownanie.jpg przedstawia 5 km z importu i 4 km po korekcie. W przypadku ponownego oznaczenia zegarka jako osobny sprawdź zachowanie wcześniejszego wycofania. Wyniki poszczególnych SHA są w TEST_RESULTS.md. Wcześniejsza kopia 7abe161f pozostaje bez zmian.

## Tea Spill • kod d9e2d3dafc85f336e82ba7c937fa277f592e64f5

Procedura Windows, próbki i ograniczenia są w [TEA_SPILL.md](TEA_SPILL.md). Użyj osobnego klonu. Porównaj git diff 301655cd d9e2d3dafc85f336e82ba7c937fa277f592e64f5 -- one. Sprawdź równolegle dwa okna z tym samym formularzem, odmowę po zmianie zgody oraz różnice drugiego pliku po ponownym wyborze. Próbę awarii odtwarza rejestr-fit.test.mjs wyłącznie w nowej bazie tymczasowej. Zgłoszenie powinno zawierać SHA, ryzyko, kolejne kroki, oczekiwaną i rzeczywistą odpowiedź, test, proponowaną zmianę i wynik ponowienia.

## Poprzedni odbiór CP-04 i dziennika po korekcie

Wcześniejszy zamrożony kod i pełna bramka 20fec08893715b7343738e743dc9f98570690154. Użyj osobnego klonu, bez pracy w katalogu deweloperskim ani w zachowanej kopii właściciela. W procedurze Windows poniżej wybierz ten SHA zamiast wcześniejszego zamrożenia. Sprawdź git rev-parse HEAD i git status -sb przed i po. Na oddzielonym HEAD po przygotowaniu zależności wykonaj

```powershell
node one/przygotuj.mjs
node one/odbior-restart.mjs
node --test --test-concurrency=2 'tests/*.test.js' 'one/*.test.mjs' one/world/test.mjs one/next/test.mjs
node one/odbior-zrodel.mjs
$env:BM_CHROMIUM='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA='1'
$env:BM_ZRZUT='bez-zapisu'
node one/proba.mjs --biegi --fit
node one/proba.mjs --world
node one/proba.mjs --meta
```

Nie uruchamiaj testów równolegle. Przed --meta zostaw do 310 s na przejście. Ręcznie sprawdź [korektę](widoki/cp04-dziennik.jpg) w historii importu i [przypisania FIT](REAL_WORKOUT.md). To odrębne operacje. W pierwszej testujesz zmianę dystansu telefonu z 5 na 4 km i tempo 6:15/km. W drugiej sprawdzasz międzyczasy, dostęp i odpowiedź, bez zmiany kilometrów. Brak trwałego klucza łączącego obie próbki. Starsze wersje i dowody zachowano poniżej.

## Poprzedni punkt kontrolny

Christmas Legacy • kod odbiorowy 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba w gałęzi codex/biegamy-one-integration, draft PR 9. Porównaj [raport](WEEKEND_REPORT.md), [macierz](MACIERZ.md), [zgodność](FEATURE_PARITY.md), [ryzyka](SECURITY_AUDIT.md), [interfejs](UX_AUDIT.md) i [pomiary](PERFORMANCE_REPORT.md). W [wynikach](TEST_RESULTS.md) odróżniaj SHA od wersji APK. Zobacz [blokady](BLOCKERS.md) i [kolejkę](NEXT_TASKS.md).

Poniższe polecenia sprawdzają zamrożony kod. Wyniki kolejnych SHA są rozdzielone w TEST_RESULTS.md. Porównanie z bc345e36 jest w TEST_RESULTS.md. Na starszym 2b31f415b4083822b80dcc42cd131b59c2000c68 test zgodności macierzy wykrywał brak odsyłacza. W drugim katalogu można analogicznie porównać wersję początkową f357aeca. Nie korzystaj z danych wcześniejszej instalacji.

## Christmas Legacy • porównaj z a2922be3556f77bf35318d7b9a43807f165388a0

Pracuj w osobnym katalogu na wskazanym SHA. Odtwarzaj [FIT i obieg oceny](REAL_WORKOUT.md) na syntetycznej próbce. Porównaj stan trenera przed [zgodą](widoki/cp04-zgoda.jpg) i po niej, popraw przypisanie, sprawdź wersję historyczną. Użyj wzorca z planu. Sprawdź brak ocen z oryginału w nowej jednostce. Przejrzyj [granice Androida](ANDROID_BUILD.md). Nie wprowadzaj rzeczywistych danych. Nie używaj starej aplikacji do odczytu bazy z nowymi zdarzeniami.

W nowym katalogu uruchom node one/start.mjs. Właściciel na koncie demo rozwija [cykl](widoki/studio-cykl.jpg). Wybierz przyszłą niedzielę, 4 tygodnie i pomiń trzeci termin. Sprawdź [rezerwację](widoki/studio-cykl-klient.jpg) po zmianie roli. Odwołaj ostatni pusty termin. Po restarcie i ponownym logowaniu zajęty termin powinien być widoczny, odwołany niedostępny dla klienta. Limit i godzina pochodzą z jednego z dwóch wzorów. Zmiana prowadzącego, przeniesienie zajętego terminu i ponowne otwarcie odwołanego terminu nie wchodzą w tę próbę. W ewidencji problemu podaj ID, ryzyko, SHA, kroki, oczekiwany i faktyczny stan, test, naprawę i ponowny odbiór.

## Trust Chain • APP-015

W --biegi po zapisaniu odpowiedzi przełącz się na zawodnika i otwórz Wiadomości. Porównaj [listę](widoki/trust-lista.jpg), [odczyt](widoki/trust-odczyt.jpg) i [pomiar](widoki/trust-bieg.jpg). Sprawdź wersję 43, pomiar 2, 1000 m w 207 s i zmianę licznika 1 → 0. Przejdź do starszej strony rozmowy. Zdarzenie zawiera klucz odpowiedzi, wersję planu, datę, numer i czas odczytu. Tekst pobiera się po sprawdzeniu uprawnień. Historia zawodnika pozostaje odrębna od aktualnych powiadomień.

W dwóch sesjach tego samego zawodnika otwórz skrzynkę. Sprawdź ponowienie odczytu, utratę sieci i cofnięcie zgody podczas otwierania. Obserwuj widoczną skrzynkę przez co najmniej 5 s. Zaloguj się ponownie po restarcie i potwierdź zachowanie odczytu. Po odnowieniu zgody stary identyfikator powiadomienia nie powinien działać. Zobacz karty.test.mjs, pomiar-biegu.test.mjs i odbior-restart.mjs. Brak wiadomości push, poczty i prób na prawdziwych kontach.

Nocny przebieg od a0ae2efb. W --telefon porównaj trzy liczby po zmianie produktu. Etykieta ma 320 kcal, przepis przed zatwierdzeniem nadal 300, a wcześniej spożyta porcja 150. W --biegi sprawdź odpowiedź trenera po ponownym wejściu do historii. Porównaj pomiar 211 s z korektą 207 s zawodnika i historią widoczną dla trenera. W --wizyta --kolejka sprawdź pozycję i przejście na wolne miejsce bez obciążenia karnetu przed wejściem. W --podcast sprawdź Stop podczas oczekiwania na zgodę. W --pokaz spróbuj pominąć segment w pauzie i wrócić z pełnego ekranu. Do fizycznego odbioru pozostają głos, OBS i Samsung.

## Próba różnicowa po odbiorze

Po zakończeniu odbioru w osobnej kopii przejdź do 0ed58e5f2b3a353b7caa7712359c5f91d81adf23 i wykonaj node --test one/zywienie.test.mjs oraz node one/proba.mjs --telefon w środowisku Chrome jak poniżej, bez podmiany plików z APK. Wersja ta sprawdza dodatkowo cofnięcie zegara na niedzielę, zmianę celu na 70 g i powrót do 80 g w poniedziałek. APK 0.10 i zamrożona kopia nie zawierają tej poprawki.

## Iron Engine • zakres weryfikacji

[Rejestr wykonania](EXECUTION_LEDGER.md) wiąże kolejkę z macierzą. Bazą porównania jest 7b4ea946c5d36f9a74ccc415c59e8e3fb6b8c0af. Zmiany sprawdzaj na danych syntetycznych. Nie przenoś wcześniejszych baz. Historia wyników, w tym pełna regresja 63d8c6cdab616af516731a6008242450a623d61f, jest w TEST_RESULTS.md. W pierwszej kolejności sprawdź ponowienie zapisu celów odcinków, konflikt na drugiej pozycji kopii i odwrócone daty eksportu. W drugiej karcie spróbuj wycofać zgodę podczas emisji oraz zająć już używane stanowisko. Po ponownym otwarciu bazy porównaj historię i saldo. Osobno wykonaj node one/pomiar-migawki.mjs i node one/proba.mjs --telefon. Zasoby WebView to osobna ścieżka lokalna. Instrukcja fizycznego odbioru jest w TELEFON.md.

[Zakres 25 prób](FEATURE_PARITY.md). Aktualny wariant testowy 0.10-local pochodzi z 2b31f415b4083822b80dcc42cd131b59c2000c68. Starszy APK 0.9 pochodzi z 59a42ab1dc677853ea913cdeba3920d7c3bdd430. Porównaj interfejs WWW i APK osobno.

## Odtworzenie na Windows

Użyj pustego katalogu, Node 24.12.0, Git, npm, strefy Europe/Warsaw i Chrome. Zarezerwuj osobny profil i używaj tylko kont testowych. Nie uruchamiaj Chrome podczas aktywnego łańcucha wdrożeniowego. Polecenia PowerShell wykonuj osobno. Po błędzie sprawdź wynik przed dalszym krokiem. Zarezerwuj osobną kopię na uruchamianie interfejsu.

```powershell
git clone --single-branch --branch codex/biegamy-one-integration https://github.com/filipjanczak1989-png/biegamy.git one-odbior
Set-Location one-odbior
git switch --detach 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba
git rev-parse HEAD
$env:npm_config_cache = Join-Path $env:TEMP ('one-' + [IO.Path]::GetRandomFileName())
node one/instaluj.mjs
node one/odbior-restart.mjs
node one/odbior-studia.mjs
git status --porcelain
node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs" one/world/test.mjs one/next/test.mjs
git status --porcelain
node --test --test-concurrency=1 "one/*.test.mjs"
node --test one/world/test.mjs
node --test one/next/test.mjs
node one/mutacje.mjs
node one/mutacje-akcji.mjs
node one/mutacje-ix.mjs
$env:BM_CHROMIUM = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA = '1'
node one/proba.mjs
node one/proba.mjs --biegi
node one/proba.mjs --biegi --fit
node one/proba.mjs --cykl
node one/proba.mjs --wizyta --kolejka
node one/proba.mjs --pokaz
node one/proba.mjs --wizyta --glos
node one/proba.mjs --podcast
node one/proba.mjs --meta
```

Próba Chrome z BM_PROBA_LOKALNA=1 zapisuje zrzuty w profilu tymczasowym. Aby zachować konkretny widok, ustaw BM_ZRZUT na nazwę bez rozszerzenia, np. x-wizyta. Użyj kopii roboczej do przeglądarki. Nie commituj powtórzonych zdjęć. Próba --cykl używa osobnej SQLite w TEMP, pozostałe próby Studio korzystają z pamięci. Osobna próba odbior-restart.mjs uruchamia trzy kolejne procesy serwera z tymi samymi lokalnymi bazami. Powtórzenie zdjęć dnia na d1a86da9 wymaga osobnego klonu i uruchomienia proba.mjs, które wtedy zapisywało trzy rozmiary dnia. Aby odtworzyć wynik pełnej regresji po Androidzie, w osobnej kopii użyj fe880029975386dbece0ded8375d58fac9ada473. W tej wcześniejszej wersji próbę restartu pomiń przy zajętym 8191.

## Kontrola ręczna

Na osobnej czystej gałęzi integracyjnej wykonaj [instrukcję Windows](ODBIOR.md). Na Linuxie uruchom [serwer z terminala](INSTALACJA.md). Porównaj dwa konta po cofnięciu zgody, przejściu między rolami i restarcie. W drugim oknie pozostaw otwartą skrzynkę. Sprawdź odmowę staremu identyfikatorowi sesji. Zmień tydzień do szkicu, porównaj stan u zawodnika przed i po decyzji. Obserwuj zgodność celu na obu ekranach. Sprawdź, czy gra nie zasila wyników wydarzeń. Nie używaj rzeczywistych danych.

[ANDROID_BUILD.md](ANDROID_BUILD.md) wymaga już przygotowanego SDK i JDK 17. Źródła zachowanego APK 0.4 to 8c59f7f001f638dc5296fb81624d139525d8766f. Użyj tego commitu w osobnej kopii także do porównania rozpakowanych assets przez BM_ZASOBY_APK. Nowszy panel zawiera zmiany dla Studio. Źródła APK 0.3 to fe880029. Weryfikacja historycznych binariów wymaga zachowanych lokalnych kopii. Świeży klon nie zawiera lokalnego certyfikatu debug ani sum binariów. Nie instaluj innego podpisu w miejsce istniejącej próby. Próbę urządzenia opisuje [TELEFON.md](TELEFON.md). Bez emulatora i dodatkowych składników SDK.

## Próby różnicowe Alpha IX

1. Wejdź jako demo, wybierz właściciela, pierwszego klienta i Mobilność. Zarezerwuj miejsce. Otwórz drugą kartę z kontem recepcja. W pierwszej odwołaj rezerwację, potwierdź zwolnienie miejsca i ponownie je zarezerwuj. Druga karta ze starą rezerwacją ma dostać konflikt przy próbie potwierdzenia. Odśwież obie karty. Sprawdź, czy obie karty pokazują tego samego klienta. Potwierdź wejście w pierwszej i ponów w drugiej bez odświeżenia. Drugie żądanie powinno dostać konflikt. Odśwież. Oczekiwane saldo wynosi 3.
2. Rozpocznij wizytę, przerwij lokalny serwer i uruchom go w tej samej kopii. Zaloguj się ponownie. Zakończ wizytę, wróć do roli zawodnika i otwórz Moje wizyty. Porównaj z kontem b2. Oczekiwane są odpowiednio jeden raport oraz pusta lista z czterema wejściami. Nie używaj baz innych wersji.
3. Zaloguj się na konto zawodnika. Zapisz porcję 150 g przy 200 kcal na 100 g, wybierz dziś w archiwum. Bez innych wpisów oczekuj 300 kcal. Zmień dzień, sprawdź czyszczenie wyników oraz drugie konto. Sprawdź datę przyszłą.
4. Przejdź do World. Przerwij, zmniejsz jakość, wróć do gry i zakończ. Sprawdź pojedynczy wpis w historii gry i brak nowego wkładu w akcję. Próba automatyczna rozszerza to o utratę WebGL.
5. Porównaj [macierz](POROWNANIE_IX.md) z [zakresem dodatkowym](INNOWACJE.md). Osobno sprawdź odrzucenia oraz brak surowych danych odwiedzin innych osób w odpowiedzi mojeWizyty.

Alpha X • uruchom node --test one/odczucia.test.mjs i node one/mutacje-ix.mjs. W historii ukończonej serii sprawdź prywatność domyślną, udostępnienie trenerowi tej serii, cofnięcie i ponowny odczyt po restarcie. Wersja lokalna APK nie udostępnia ocen. Zobacz TELEFON.md i ADB.md.

W Moich wizytach wybierz wolne zajęcia. W drugiej sesji jako recepcja potwierdź wejście. Sprawdź odmowę odwołania przez starą kartę, saldo i wynik po restarcie według ODBIOR.md. Opcjonalny test aktualizacji zasobów w Chrome wymaga rozpakowanych katalogów assets podanych jako BM_POPRZEDNIE_APK (0.4) i BM_ZASOBY_APK (0.5). Bez nich Chrome korzysta z pakietu zbudowanego ze źródeł i nie testuje zmiany wersji.

Historia • porównaj stan serii w historii zawodnika i analizie trenera. Test historia-serii.test.mjs wymusza więcej niż 30 zapisów, zmianę zlecenia, przełom tygodnia, odmowę i restart. Test przeglądarkowy tworzy na potrzeby logowania 31 testowych serii w pamięci, bez importowania wyników do rzeczywistej historii.

Import • node --test one/plan-importu.test.mjs. Zestaw obejmuje kontrakt kalendarza i HTTP. W zwykłej kopii po rozstrzygnięciu duplikatu otwórz Historię. Powinna wskazać brak datowanego kalendarza. W Chrome przez proba.mjs osobne konto b2 z kodem ma testowy plan na 1 stycznia. Plan 10 km przy logu 5 km spełnia dolny próg. Po korekcie na 4999 m test wymaga braku powiązania. Żadna próba nie zapisuje danych w produkcji.

## Alpha XI • dodatkowe kontrole

Polecenia powyżej wykonaj dla właściwego SHA. W Chrome sprawdź osobno node one/proba.mjs --biegi i node one/proba.mjs --world. Nie uruchamiaj prób jednocześnie. Wybierz Studio • trzy role, Analiza serii, Zaplanuj bieg, Sprawdź plan i Zatwierdź bieg. Przełącz na zawodnika i otwórz Mój dzień. Zmiany w planie prowadzą do Historii. Zmień datę jako trener i potwierdź odczyt na starszej karcie zawodnika. Nowa zmiana powinna pozostać. W zwykłej kopii brak kalendarza dotyczy już tylko profilu bez datowanego biegu. Użyj danych syntetycznych.

Po 2637a940 • do późniejszego kodu użyj osobnego klonu i node one/proba.mjs --biegi. Oprócz poprzednich kontroli dochodzą odczyt 7,125 km w ramce kalendarza i przejście przez granicę 30 rewizji w obie strony. Zasoby APK 0.5 porównuj tylko na zamrożonym 2637a940, bo późniejsze źródła panelu różnią się od starego APK.

Dalsze prace • przy sprawdzaniu pakietu 0.6 porównuj zasoby 0.5 jako BM_POPRZEDNIE_APK i 0.6 jako BM_ZASOBY_APK na kodzie 0.6. Bez obu katalogów próbę offline odtworzysz z samych źródeł. Zobacz [budowanie](ANDROID_BUILD.md), [telefon](TELEFON.md) oraz [dziennik](widoki/xi-jedzenie.jpg). Do oceny rozróżnienia braków od wartości zerowych użyj node --test one/zywienie.test.mjs.

Rozszerzenie po a2d298f8 • w historycznej kopii eeb2b3f7 uruchom node one/odbior-restart.mjs (teraz trzy kolejne procesy) i node one/proba.mjs --biegi. Po potwierdzeniu odwołania zawodnik ma widzieć bieg w osobnej sekcji, bez możliwości edycji. Zmień rolę na trenera, wybierz Analizę serii, rozwiń Odwołane biegi i przywróć wpis. W historii sprawdź zachowanie identyfikatora i obu wersji. Nie podłączaj magazynu tej kopii do starszego programu.

Na eeb2b3f7 odtwórz pełną regresję oraz trzy procesy. Do dodatkowego pomiaru kont użyj bieżącego HEAD z plikiem one/proba-terminow.mjs. Polecenie node one/proba-terminow.mjs wykorzystuje tylko dane syntetyczne. Porównaj PERFORMANCE_REPORT.md. Przy instalacji APK korzystaj z ADB.md i TELEFON.md. Pliki APK i ich podpisy pozostają lokalne.

## Próba Alpha XII na poprzednim kodzie fea3f4ad

1. W osobnej kopii uruchom one/START-BIEGAMY.cmd. Wybierz konto syntetyczne, wpisz jego nazwę w konsoli i użyj kodu jednorazowego. Do pracy z trenerem pozostaw dwa okna obok siebie. W Analizie serii otwórz kopiowanie kilku biegów. Zmień plan w drugim oknie. Stary podgląd powinien zostać odrzucony bez częściowej kopii. Po ponownym podglądzie zatwierdź i cofnij kopię.
2. W obu rolach porównaj ten sam bieg z planem. W próbie --biegi zmiana 8 km na 10 km ma odłączyć wykonanie 4 km od planu.
3. W Moich wizytach zarezerwuj termin. W kontekście właściciela potwierdź wejście i rozpocznij trening. Wróć do roli zawodnika. Potwierdź ruch, przerwij i wznów, dokończ dwie serie. Właściciel zamyka wizytę. Zweryfikuj saldo i historię. Odtworzenie SQLite bada osobna próba trzech procesów.
4. Właściciel studia otwiera Podcast Studio i osobne okno. Przetestuj zmianę treści po zatwierdzeniu, emisję zatwierdzonego pytania i cofnięcie zgody próbnej. Nie używaj rzeczywistych danych. Przechwytywanie w programie OBS pozostaje poza próbą.
5. Odbiór APK 0.7 opisują TELEFON.md i ANDROID_BUILD.md. Do porównania bajtów z pakietem użyj osobnego checkoutu f49c0415 i zasobów 0.6 oraz 0.7. Późniejsze zmiany panelu webowego i arkusza stylów nie są w archiwalnym APK. Do testu bieżących źródeł nie ustawiaj BM_ZASOBY_APK ani BM_POPRZEDNIE_APK.

Zweryfikowana regresja fea3f4ad • 5081 zaliczonych, 0 błędów, 1 pominięcie. Zachowano wynik nieudanej pierwszej próby w TEST_RESULTS.md. W macierzy sprawdź APP-009 oraz FLOW-004. Oba są w toku. W INNOWACJE.md sprawdź oddzielnie INN-01 i INN-12.

## Próba po Alpha XII

Na 28dc04c5 skorzystaj z [instrukcji głosu](VOICE_LAB.md) i [porównania wszystkich wymagań](POROWNANIE_XII.md). Właściciel studia ma osobny odsłuch, a do czytania pytań potrzebuje zatwierdzenia. Porównaj zachowanie pustej listy głosów, Stop, wycofania zgody i powrotu do studia. Przeglądarka testowa ma wyciszone wyjście. Symulator słów w próbie podcastu jest oddzielony od próby systemowych głosów w treningu. Nie pobieraj modeli ani nie uruchamiaj transmisji.

Uruchom kopię plikiem one/START-BIEGAMY.cmd. W razie braku Chrome otwórz dokładny adres z terminala. Na kolejny test użyj nowej kopii z osobnym plikiem SQLite. Skontroluj adres po restarcie i logowanie na nowym porcie. Nie współdziel katalogu bazy między procesami.

W Analizie serii wybierz okres, zweryfikuj brak wyniku oraz pobrany raport. W Jedzeniu sprawdź cel makro, zmianę masy składnika i odtworzenie historycznej porcji. Zobacz [telefon](TELEFON.md) i [budowanie](ANDROID_BUILD.md). APK 0.8 pochodzi z a01b83ca. Zachowaj starsze kopie. Czynności sprzętowe pozostają poza automatycznym odbiorem.

## Odcinki • 7b8968db

Po przygotowaniu zależności wykonaj node --test one/terminy.test.mjs oraz node one/mutacje-ix.mjs. W środowisku Chrome opisanym wyżej wykonaj node one/proba.mjs --biegi. Ręcznie otwórz Analizę serii jako trener, wybierz podopiecznego i Zaplanuj bieg. Dodaj interwał 5 razy 400 m, trucht 200 m, tempo 245 s/km. Sprawdź 2800 m, 4:05 min/km i treść po ponownym otwarciu planu. Zweryfikuj, że odwołanie oraz przywrócenie zachowują wszystkie części. [Zrzut](widoki/xiv-odcinki.jpg).

## Przerwanie emisji

Po uruchomieniu node one/proba.mjs --podcast sprawdź stan dziennika po opóźnieniu odpowiedzi. Przy oczekiwaniu dłuższym niż 250 ms pojawia się Stop. Klawisz Escape działa również wcześniej. Enter uruchamia przycisk z fokusem. Pytanie pozostaje w historii, po zwolnieniu odpowiedzi nic nie może się wyświetlić ani uruchomić. W teście kontroler głosu jest symulowany. Przechwycenie przez aplikację OBS i odsłuch wymagają osobnej próby.

## Dodatkowa próba przerwanego odczytu w PowerShell

Uruchom w katalogu klonu na Node 24.12.0. W pamięci procesu testowego dodajemy próbę przed właściwym odczytem w --biegi. Jedno żądanie otworzUwage nie dociera do serwera. Po komunikacie o braku potwierdzenia odświeżenie ma nadal pokazać 1, a ponowienie przechodzi pełną ścieżkę odczytu. Nie symuluje zerwania po zatwierdzeniu przez serwer.

```powershell
$env:BM_CHROMIUM='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA='1'
[Console]::OutputEncoding=$OutputEncoding=[Text.UTF8Encoding]::new($false)
@'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const cel=new URL('./one/proba.mjs',import.meta.url)
const przed="    await klik('Otwórz odpowiedź · wersja 43')"
const dodatek=("    await js(`(()=>{\n      const prawdziwy=window.fetch\n      window.fetch=function(url,opcje){\n        if(url==='/v1'&&JSON.parse(opcje.body).typ==='otworzUwage'){\n          window.fetch=prawdziwy\n          return Promise.reject(new TypeError('offline'))\n        }\n        return prawdziwy.apply(this,arguments)\n      }\n    })()`)\n    await klik('Otwórz odpowiedź · wersja 43')\n    await ekran('Nie potwierdzono odczytu.')\n    await klik('Odśwież widok')\n    await ekran('Nieprzeczytane · 1')\n    console.log('Odmowa transportu • bez potwierdzenia, nadal jedna nieprzeczytana')\n")
registerHooks({load(url,ctx,next){
  const wynik=next(url,ctx)
  if(url!==cel.href)return wynik
  const s=Buffer.from(wynik.source).toString()
  assert.equal(s.split(przed).length,2)
  return {...wynik,source:s.replace(przed,dodatek+przed)}
}})
await import(cel)
'@ |node --input-type=module - --biegi
Write-Output $LASTEXITCODE
```

## Dodatkowa próba CP-04 po zamrożeniu

Kod 44b9f9d492a0229bb2bde6ed23127698ae13404c. Osobny katalog i nowa baza. Porównaj z 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba. Wykonaj ostatnią sekcję [instrukcji](REAL_WORKOUT.md). Zweryfikuj przypadek CP04-HR-02 w lapy.test.mjs. Dla braku tętna w drugim powtórzeniu trzecie nie może dostać różnicy +154. Sprawdź też dwa przejścia z raportu do tego samego pomiaru bez utraty rozpoczętej odpowiedzi. Wyniki celowane i komendy w TEST_RESULTS.md. Nie sumuj ich z wcześniejszą pełną regresją.

Po wykonaniu prób na 20fec08893715b7343738e743dc9f98570690154 w drugiej kopii sprawdź d6ce3e3ccfae936cde653f7fb2e37cecce51a389 przez node --test one/world/test.mjs, node one/proba.mjs --world i node one/proba.mjs --meta z ustawieniami Chrome jak wyżej. Zapisz pierwszy wynik nawet przy niepowodzeniu. Wydzielony przypadek WORLD-706 i różnice pomiarów w PERFORMANCE_REPORT.md.
