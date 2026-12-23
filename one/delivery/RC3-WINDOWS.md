# RC3 na Windows • odbiór lokalny

Windows 10 19045, Node 24.12.0, Chrome uruchamiany przez CDP, Europe/Warsaw. Konta, dane i pliki testowe są syntetyczne. Kod źródłowy bez zmian na main i w Convergence.

- Oryginał Klaudiusza 30755e3e196acd20b1cb3954a8e95dbf554c2ff0, katalog rc3-oryginal.
- Rozszerzenie One 2792ae535ddd858514b2d6165668df8f2da09552, gałąź codex/rc3-wybor-biegu, katalog rc3-2792ae53. Zawiera commit 4569efde3eaa6803376f95f9d24074b0d3a6414b. Wcześniejszy commit nie jest wersją udostępnioną.
- Centrum II od 9a0e6e71487c76d392aad7fdd1496d22e4c28e7c. SHA zmiany panelu podaje git log -1 -- one/delivery/rc2.mjs. Skrót i starsze wpisy zachowane. Nowe pozycje mają osobne katalogi, bazy i profile Chrome. Brak podłączenia zegarka. Weryfikacja SHA i czystości przed startem.

## Próba właściciela

1. Otwórz ponownie BiegaMy Centrum II. Wybierz „Uruchom RC3 z wyborem biegu” przy 2792ae53. Przycisk oryginalnego RC3 otwiera 30755e3e bez tej zmiany.
2. Jako trener wybierz „Zawodnik 01”, następnie „Kalendarz treningowy”. Dwukrotnie użyj „Zaplanuj pojedynczy dzień” dla tej samej przeszłej daty. Wpisz po 5 km, opisy „Rano” i „Wieczór”. Sprawdź i zatwierdź oba treningi.
3. Przełącz kontekst na „BiegaMy Studio / Zawodnik”. W „Dodaj bieg ręcznie” zapisz 5 km w 25 minut o 10:00 i 16:00 tego dnia.
4. W Historii przewiń do „Zapisane biegi a plan”. Dla każdego wpisu wybierz osobną jednostkę i kliknij „Zapisz przypisanie”. Można też odłączyć wynik przez „Bez przypisania”. Przy zamianie dwóch zajętych jednostek najpierw je odłącz. Plan i dystans w dzienniku pozostają bez zmian.
5. Otwórz ponownie tę samą wersję. Trener w „Analiza serii” widzi wynik z godziną i decyzją bez kontrolek zapisu. Sprawdź poprzedni wpis również po zmianie planu.

## Rozliczenie zmian w One na 30755e3e

Przyjęte do laboratorium w poniższym zakresie. Brak kwalifikacji produkcyjnej.

| Obszar | Dowód i granice |
|---|---|
| plan-importu, widok, widok-fit, styl | Test powiązania z zegarkiem i starą aplikacją. RA3-WIN-01 w Chrome, powtórny GPX i restart dają jeden bieg bez planu. W widoku tygodnia zachowany opis. Brak pełnego odbioru wizualnego wszystkich odnośników. |
| bramka-fit, serwer, panel, widok, widok-fit, ten-sam-bieg | Test HTTP odmowy 409 ujawnia tylko własną kolizję. Osobne biegi rano i wieczorem, rozstrzygnięcie i korekta. Nie zakwalifikowano całego przejścia i licznika w PostgreSQL. |
| terminy i terminy.test | Kopia tygodnia, minuty, odwołanie, historia i granice dnia wolnego. Chrome obejmuje dwa tygodnie, ręczny bieg, siłę i rower. |
| lapy, pomiar-biegu, historia-serii, odczucia, serwer | Testy oddzielnych zgód One i trenera, dodania tętna do tego samego pliku, cofnięcia, zachowania biegu po usunięciu ocen. Bez zegarka fizycznego. |
| klub, jadlo, panel, widok, widok-fit, widok-pomiaru | Test braku zgody, rozdzielenia trzech kategorii i czyszczenia żywienia. Przyjęcie warunkowe. Nie wykonano kompletnej próby generatora, posiłków i formularzy po przejściu ze starej bazy. |
| heritage/wspolny | Zmiana podpisu migawki „Stan z” pozostaje po stronie Cloud. Test aktywnej akcji wymaga PostgreSQL. |
| mutacje-ix | Wynik poniżej. |

## Wyniki

- 30755e3e, odbior-windows.py, część Node 41/41. Skrypt zwrócił błąd przy proba-fit.py, Python 3.14 nie ma playwright. Bez instalacji. Chrome przez CDP osobno, gpxWeek i weekUi po 1/1. Szerszy zestaw rc3.txt 95 zaliczonych, 0 błędów, 34 pominięte przez brak PostgreSQL. Zestawów nie sumować.
- 2792ae53, last.txt 46 zaliczonych, 0 błędów, 2 pominięte przez brak PostgreSQL. Obydwa testy wyboru przeszły. uiFinal w Chrome 390 px od planowania przez dwie ręczne aktywności, odwrotne przypisania, restart i widok trenera. demoRC na odrębnej kopii kodu pod kontem demo Centrum. Centrum 4/4 przed ostatnią zmianą przypięcia, po niej launchFinal 2/2 i panelFinal 1/1. Kontrola roli, błędnego Origin, sesji i rewizji, uruchomienia obu SHA oraz powrotu do okna.
- Wykryte w trakcie prac: przed.txt brak możliwości wyboru, wybor2.txt ponowne udostępnienie przypisania po wznowieniu zgody na plan. Oba przypadki objęte testem na 2792ae53. Próba ui2 błędnie szukała u trenera „Historia”. Prawidłowa nawigacja przez „Analiza serii” potwierdzona w uiFinal.
- Dodatkowy wybór dotyczy aktywnych biegów dystansowych bieżącego trenera z tego samego polskiego dnia i okresu współpracy. Nie zastępuje decyzji FIT, nie rozstrzyga kolizji importu i nie zalicza jednostek czasowych na podstawie kilometrów. Przy dniu mieszanym z planem opartym na czasie obowiązuje wyłączenie z kalendarzBiegow. Dla zapisu bez godziny nie podaje się fikcyjnej godziny. Edycja wersji unieważnia stare połączenie w bieżącym raporcie. Własna historia pozostaje.

## Ponowienie

Z centrum-ii w PowerShell. Dzienniki i zrzuty znajdują się w sąsiednim odbior-30755e3e. Własne próby CDP zapisują pliki pod tymi samymi nazwami, zachowaj dowody przed ponowieniem. Próby mutacyjne uruchamiaj wyłącznie w oddzielnej kopii roboczej. Nie uruchamiaj ich w wersji dostępnej z panelu.

~~~powershell
$env:TZ='Europe/Warsaw'
$env:BM_CHROMIUM="$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
node --test --test-concurrency=1 --test-name-pattern='^(rc3|wybor) ' one/delivery/rc2.test.mjs
node ../odbior-30755e3e/panelFinal.mjs
Set-Location ../rc3-2792ae53
git rev-parse HEAD
git status --porcelain
node --test --test-concurrency=1 one/wybor-biegu.test.mjs one/plan-importu.test.mjs one/rc3-plan-tygodnia.test.mjs one/bramka-fit.test.mjs one/rc3-dziennik.test.mjs one/rc3-tydzien.test.mjs one/ra3-tydzien.test.mjs one/convergence-zdrowie.test.mjs
node ../odbior-30755e3e/uiFinal.mjs
Set-Location ../rc3-oryginal
git rev-parse HEAD
node --test --test-concurrency=1 one/rc3-*.test.mjs one/ra3-tydzien.test.mjs one/tydzien.test.mjs one/plan-importu.test.mjs one/terminy.test.mjs one/ten-sam-bieg.test.mjs one/convergence-zdrowie.test.mjs one/convergence-usuwanie.test.mjs one/convergence-regulamin.test.mjs one/genesis-trwalosc.test.mjs one/migracja-licznik.test.mjs
~~~

## Mutacje

W toku na odrębnej kopii 30755e3e. W km.txt są już niewykryte mutacje. Nie zaliczać bramki.
