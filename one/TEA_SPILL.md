# Tea Spill • APP-005 i CP-04

Kod importów przed korektą zegara World c2aea49901beb9ff90e83eb123d23e3cca0cddb9. Porównaj z 301655cd8c4ecf19809978f213d690bf614d8504. Wyniki odbioru niżej odnoszą się wyłącznie do danych syntetycznych.

## Odtworzenie na Windows

Użyj osobnego klonu i wersji Node 24.12.0. Po wyborze SHA przygotuj przypięte zależności zgodnie z ODBIOR.md. Z katalogu głównego uruchamiaj po jednym poleceniu. Pełny zestaw w osobnej kopii na gałęzi integracyjnej uruchamia też node one/regresja.mjs. W klonie audytowym na odłączonym HEAD użyj bezpośrednio tych kroków.

```powershell
git switch --detach d9e2d3dafc85f336e82ba7c937fa277f592e64f5
git status -sb
node one/przygotuj.mjs
node one/odbior-restart.mjs
node --test --test-concurrency=1 one/rejestr-fit.test.mjs one/lapy.test.mjs one/karty.test.mjs one/pomiar-biegu.test.mjs one/korekta-importu.test.mjs one/plan-importu.test.mjs one/cykl.test.mjs one/stanowiska.test.mjs one/wizyty.test.mjs one/glos.test.mjs
node --test --test-concurrency=2 'tests/*.test.js' 'one/*.test.mjs' one/world/test.mjs one/next/test.mjs
node one/mutacje-ix.mjs
$env:BM_CHROMIUM='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA='1'
$env:BM_ZRZUT='bez-zapisu'
node one/proba.mjs --biegi --fit
node one/proba.mjs --biegi --fit --gpx
node one/proba.mjs --world
node one/proba.mjs --meta
git status -sb
```

W pustej kopii testowej po kontrolach wygeneruj próbki w katalogu głównym. Polecenie odmawia nadpisania pliku.

```powershell
node --input-type=module -e "import {probaFit,probaGpx} from './one/syntetyczny-fit.mjs';import {writeFileSync} from 'node:fs';for(const [n,b] of [['cp04-syntetyczny.fit',probaFit()],['krotszy.fit',probaFit({czasy:[205,206,207,208,210]})],['drugi.fit',probaFit({dni:15,czasy:[205,206,207,208,210]})],['poprawiony.fit',probaFit({dni:15,czasy:[205,206,207,208,211]})],['proba.gpx',probaGpx()]])writeFileSync(n,b,{flag:'wx'})"
```

## Próba ręczna

1. Uruchom one/START-BIEGAMY.cmd. Na kontach syntetycznych demo jako trener i b2 jako zawodnik w osobnych profilach skorzystaj z procedury [REAL_WORKOUT](REAL_WORKOUT.md). Dla 3 marca 2026 zaplanuj 3 km rozgrzewki, 6 × 1000 m w zakresie 3:25–3:30/km, po 120 s truchtu między powtórzeniami i 2 km schłodzenia.
2. W odcinkach zawodnika wybierz krotszy.fit. Przy pięciu powtórzeniach sprawdź ostrzeżenie i dostępne ręczne przypisania. Bez zapisu zmień plik na cp04-syntetyczny.fit. Zatwierdź 13 okrążeń. Powinno być 8/8 etapów, 5/6 w tempie, suma odcinków 11 km, pięć przerw po 120 s. Seria 1248 s / 6 km daje 208 s/km. Razem z truchtem 12 km i 3398 s stopera. Czas ruchu nieznany.
3. W historii wybierz „Moje wpisy FIT i GPX”. Wycofaj przypisanie, sprawdź brak udostępnienia i przypisz ponownie. Oceń bieg, świadomie udostępnij pomiary, odpowiedz jako trener i otwórz powiadomienie jako zawodnik. Po ponownym zalogowaniu sprawdź historię. Odwołanie udostępnienia blokuje przyszły dostęp. Nie usuwa treści wcześniej poznanej.
4. Dla planu z 17 marca wybierz drugi.fit, z 18 marca. Sprawdź datę, ręcznie pozostaw pierwsze powtórzenie i pierwszą przerwę bez pomiaru. Zapisz. Wczytaj ten sam plik. Numery muszą pozostać. Następnie wybierz poprawiony.fit, przenieś poprzednie przypisania, sprawdź kolejność i potwierdź korektę. Porównaj pierwszy raport, ocenę i odpowiedź. [Historia](widoki/tea-historia.jpg) i [dwa wpisy](widoki/tea-dwa.jpg).
5. W osobnej próbie na wolnej wersji wybierz proba.gpx. Bez ręcznego przypisania zapis jest blokowany. Wskaż pierwsze powtórzenie. Oczekuj [szacunku 1000,75 m](widoki/tea-gpx.jpg), 210 s między punktami, bez tempa i tętna. Zrzut z próby przed doprecyzowaniem dwóch tekstów.

## Tożsamość i granice

- Dziennik sportowy w dziennik.mjs rozpoznaje organizację, właściciela, dostawcę i id dostawcy. Stare komendy bez id dotyczą wyłącznie wpisu proba. Rekonstrukcja w platforma.mjs nadal używa dwóch kontrolowanych źródeł. Nie przekształca testowych międzyczasów w kilometry, odznaki ani wyniki zbiórek.
- W plikach bez zewnętrznego id CP-04 utrzymuje jeden wpis na niezmienną wersję planu zawodnika u trenera. Id wpisu jest skrótem krotki formatu i tego zakresu. Nie zależy od czasu ani dystansu. Format to pochodzenie pliku. Zewnętrzny identyfikator pozostaje pusty. Skrót pliku służy wykrywaniu powtórzeń, nie poświadcza pochodzenia. Kolizja sekundy startu z inną wersją planu wymaga wyjaśnienia. Korekta startu wymaga identyfikatora oraz nowego pliku. Jedna wersja nie przyjmie drugiego niezależnego pliku jako odrębnej aktywności.
- Partie i pomiary korzystają z jednej transakcji SQLite. Korekta lub wycofanie dopisuje wersję i cofa udostępnienie. Właściciel zachowuje poprzednie partie. Trener ma dostęp jedynie do aktualnie udostępnionej partii. Ponowienie tej samej wersji jest idempotentne. Stara karta przy zmianie dostaje konflikt. Nie zachowujemy źródłowych bajtów, współrzędnych ani odrzuconych plików. Brak automatycznego łączenia dwóch źródeł, importu bez planu i pełnej obsługi kont dostawców.
- GPX 1.1 UTF-8, jeden ślad, do 40 segmentów i 40 000 punktów łącznie, do 4 MiB. Każdy punkt wymaga rosnącego czasu ze strefą, początek segmentu z dokładnością do pełnej sekundy. Dystans to suma łuków wielkich kół (haversine, promień 6 371 000 m) wewnątrz segmentu zaokrąglona do cm. Bez łączenia przerw, wysokości i filtrowania dryfu GPS. GPX nie wyznacza granic interwałów. Brak czasu stopera, mocy i kadencji pozostaje jawny. Po sieci lokalnej wysyłane są tylko znormalizowane segmenty, skrót i przypisania z metadanymi. Nie zweryfikowano eksportu z zegarka.

## Pierwszy odbiór przed poprawką zegara

Na c2aea49901beb9ff90e83eb123d23e3cca0cddb9 Windows, Node 24.12.0, nowy lokalny klon z kontrolowanym przeniesieniem zależności. 24 składniki zgodne. Trzy procesy SQLite OK. 5173/0/1 w 503,12 s, pominięta migracja gry poza commitem. Osobno 74/74. Chrome FIT, GPX i cykl przeszły. Chrome --world zakończył się błędem asercji dystansu i punktów na 0 m. Odtworzenie i korekta w PERFORMANCE_REPORT.md. Wcześniejsza próba FIT ujawniła utratę ręcznego przypisania przy ponownym wyborze tego samego pliku (2 zamiast 4). Po poprawce 91757fcd test sprawdza poprzedni wybór. Wczesny test kontraktu GPX kończył się 400 przed obsługą formatu.

Wyniki końcowego SHA d9e2d3dafc85f336e82ba7c937fa277f592e64f5 są w TEST_RESULTS.md, odczyty z nieudanych prób w PERFORMANCE_REPORT.md. Dodatkowe polecenia to node one/odbior-zrodel.mjs, node one/odbior-studia.mjs, node one/proba.mjs --cykl i node one/proba.mjs --wizyta --kolejka. Macierz 179 i osobne 15 innowacji bez zmiany statusów. APK 0.10-local pozostaje bez tych zmian.
