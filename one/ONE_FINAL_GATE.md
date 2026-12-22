# NEW YEAR • przekazanie One do RC2

Kod One `be3aa5d4b52ae5e65a53332ff887431c48b22a78`, baza lokalna `cab43758`, część B5/B6 `171eee0607af2453336301e4ba7c7ebae5baf244`. Odczyt Convergence `07570dd2449af953639c83d5b114b058ad5a172e` z kodem `5a5bc2ea`. Próba wspólna działa na nakładce tymczasowej. Nie jest commitem wspólnej aplikacji.

## Wyniki na be3aa5d4

Windows, Node 24.12.0, izolowane porty loopback i fikcyjne konta.

| Kontrola | Wynik |
|---|---|
| node one/regresja.mjs | osobna kopia lokalna z obiektami Git współdzielonymi do odczytu. 27 składników, 0 błędów. SQLite przez trzy procesy. 5203 testy, 5202 zaliczone, 0 błędów, 1 pominięty w tests/blizna-172-bonus-trening.test.js (migracja bonusu gry poza commitem) |
| node one/odbior-portu-fit.mjs | 10/10 w wybranym zakresie, dwa wyłączone historyczne opisy blokad omówione poniżej. Osobno Heritage 1–17 z obowiązkowym zatwierdzeniem FIT, dwoma procesami i utratą sesji |
| node one/mutacje-ix.mjs | 140/140 wykrytych, w tym brak ponownej autoryzacji przed COMMIT |
| Chrome --biegi --fit | zaliczono na samodzielnym One. Otwieranie własnego edytora, korekta i wycofanie w dotychczasowym widoku, ocena, odpowiedź, dwie karty. Bez trwałych zrzutów. Zmiana trenera sprawdzona przez HTTP i SQLite, bez pełnego przejścia przez wspólny panel Genesis w Chrome |
| [Intervals.icu](INTERVALS_RC2.md) | 139/139 testów lokalnych, 0 pominięć. Kontrola różnic wobec 8e84fd28 bez zmian. Bez dostawcy i bez rzeczywistych kont |
| Dodatkowy test A5/A9 | 1/1 osobno w kopii odbiorowej be3aa5d4. Po restarcie w SQLite dwa plany nr 1, inne daty i trenerzy. Aktualny kalendarz pokazuje tylko drugi. Zawodniczka odczytuje 13 okrążeń pierwszego, nowy trener widzi puste pomiary. Próba zmiany metrów przez Heritage daje 400 bez zmiany celu. Scenariusz dołączono po pełnej regresji, bez zmian aplikacji |
| Play --sprawdz | kod 2, brak Platform 36. Nie budowano i nie podpisywano AAB |

Wyników nie sumować. Pełna regresja dotyczy One, nie całego Convergence. Nie zmieniano statusów 179 wymagań ani 15 innowacji.

## Kontrakt do przeniesienia

* B5. platforma.mjs przyjęta z Convergence, w tym przyjmij, okresy udostępnienia, uśpione profile i wyniki pojedynków. Serwer przyjmuje bazę Heritage i tożsamość w pozycjach 7 i 8. Wymaga adapterów Heritage dopiero po przekazaniu bazy. Osobna instancja One nie włącza zdjęć ani tras Heritage i zachowuje dotychczasową CSP. Zachować zmiany Astry Cloud w heritage/one.mjs, most.mjs i odbior.mjs. Nie przenosić lokalnego startu laboratoryjnego do hosta Genesis.
* B6. W każdym miejscu tworzenia usług Genesis użyć poniższego połączenia. Bez niego nawet stare organizacje otrzymują odmowę. Kontekst pochodzi z sesji. Zapis oraz powtórzenie wymagają dosłownego synchronicznego true. Drugi odczyt wewnątrz BEGIN IMMEDIATE po potwierdzeniu chroni również rozstrzygnięcie kolizji. Błąd, Promise, 1 i obiekt nie są zgodą. Genesis utrzymuje autoryzację i historię operatora. Nie dodawać domyślnych dopuszczeń do migracji. Wyłącznie tryb syntetyczny. Samodzielna demonstracja One używa jawnego laboratoriumFit powiązanego z fikcyjnymi rolami z dane.mjs. Nie wolno podłączać go do wspólnego hosta.

```js
import {decyzjaImportu} from '../genesis/most-fit.mjs'
const uslugi=klub(join(dir,'klub.sqlite'),{dopuszczona:k=>decyzjaImportu(g,k).ok})
```

* B7. Zawodnik w Historii wybiera „Moje wpisy FIT i GPX”, potem „Popraw lub wycofaj własny FIT”. Id i wersja planu dają dostęp wyłącznie do własnego wcześniej zatwierdzonego FIT. Usługa szuka pierwotnego trenera w dzienniku po organizacji, zawodniku i ID. Nie przyjmuje trenera z żądania. Korekta partii i zatwierdzenie zmiany w dzienniku pozostają osobnymi krokami. Do zatwierdzenia nadal potrzeba otwartej bramki organizacji. Wycofanie działa także po jej zamknięciu. Zmiana odbiorcy nie przenosi wcześniejszych rewizji do nowej relacji. Powrót do poprzedniego pliku wymaga właściwego ID, numeru pomiaru i spójnych danych pliku. Odwołanie udostępnienia nie usuwa już poznanej treści.
* B8. Przy odebraniu rewizji w heritage/one.mjs użyć poniższej zmiany zamiast stałego Spokojny. Wersja planu jest serwerowym źródłem typu. Pole typ w rewizji dalej znaczy operację dziennika. typPlanu zachowuje oryginalną nazwę, typTreningu daje nazwę dla reguł. Spokojny bieg → Spokojny, Długi bieg → Długi, Bieg ciągły → Tempo. Interwały i Progresja pozostają bez zmian. Rytmy, podbiegi, fartlek i trening mieszany nie mają prostego odpowiednika w RUN_TYPES. Zachowano ich nazwy, bez nowej reguły odznak. Sprawdzić docelowe mapowanie i udział tych typów w objętości przed RC2. Dawne zapisy bez pola zachowują dotychczasową interpretację w próbie, bez zmieniania podpisanych prefiksów. Historyczna reklasyfikacja wymaga oddzielnej decyzji.

```diff
-          metry:z.metry,sekundy:z.czas??w.czas,typ:'Spokojny',utc:z.utc??w.utc,zrodlo:w.zrodlo}))
+          metry:z.metry,sekundy:z.czas??w.czas,typ:z.typTreningu??'Spokojny',utc:z.utc??w.utc,zrodlo:w.zrodlo}))
```

Nie akceptować RC2 przed przeniesieniem obu zmian i powtórzeniem na rzeczywistym połączeniu. W katalogu tymczasowym skrypt odbioru przestawia też zamknięcie serwera przed kasowanie własnej bazy próby. Bez tej kolejności t.after na Windows zwróciło EPERM, a cały pierwszy przebieg przekroczył 180 sekund. Pierwsze uruchomienie na drzewie roboczym nie znalazło jeszcze nieśledzonego pliku scenariusza. Skrypt wymaga teraz czystego drzewa.

## Próby niezależne

W czystej kopii gałęzi One z Node 24.12.0, lokalnymi zależnościami według FABLE_HANDOFF.md i obiektem Git Convergence. Polecenia wykonuj pojedynczo. Pełny przebieg regresja.mjs oczekuje gałęzi integracyjnej. Oddzielny klon ma wskazywać kod odbiorowy. Nie cofaj rozwoju w aktywnym drzewie.

```powershell
git rev-parse HEAD
git status -sb
git cat-file -t 07570dd2449af953639c83d5b114b058ad5a172e
node --test --test-concurrency=1 one/bramka-fit.test.mjs one/rejestr-fit.test.mjs one/platforma.test.mjs one/serwer.test.mjs one/terminy.test.mjs
node one/odbior-portu-fit.mjs
node one/mutacje-ix.mjs
node one/regresja.mjs
$env:BM_CHROMIUM='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA='1'
$env:BM_ZRZUT='bez-zapisu'
node one/proba.mjs --biegi --fit
```

W odbior-portu-fit.mjs dwie charakterystyki historycznych blokad z convergence-fit.test.mjs świadomie wyłączono przez test-skip-pattern. Wymagały obecności listy w źródle, odmowy nowej organizacji mimo zgody operatora oraz niemożności wycofania własnego biegu. Nie zaliczać ich jako PASS. Zastępuje je osobny scenariusz-rc2.mjs, który wymaga odmowy przed decyzją, zakazu samodopuszczenia, zgody operatora, podwójnego ponowienia, dwóch interwałów, odznaki interwałowej, korekty do 24 005 m po odebraniu zgody, zmiany trenera, restartu, odmowy poprzedniemu trenerowi, pustego raportu nowego, podwójnego wycofania przy zamkniętej bramce i 12 000 m po kolejnym restarcie. Klaudiusz powinien niezależnie zastąpić testy blokad na swojej gałęzi i uruchomić całą bramkę wspólną, także migracje, C1/C2 i zestaw Cloud. Odbiór One i odbiór wspólnego kandydata są oddzielne.

## Cel i historia planu

A5. Profil syntetyczny One ustala 30 000 m. Porównanie, ekran dnia i sport Heritage czerpią cel z One. port-heritage.mjs odrzuca metry w poleceniu cele kodem 400. Zmiana dystansu wymaga w One komendy właściciela profilu, historii od tygodnia warszawskiego, CAS, klucza powtórzenia i odświeżenia sygnałów Heritage. Obecna migawka planu nie utrwala zmian celu. Nie zapisywać metrów w drugim magazynie ani nie zmieniać wartości wstecz.

A9. Dawne jednostki pozostają w plan_biegow pod kluczem organizacja, zawodnik, trener, wersja. Po zmianie trenera standardowy kalendarz pokazuje bieżącą relację. Zawodnik może otworzyć oryginalne odcinki przyjętego FIT. Pełna lista dawnych zleceń bez FIT nie ma osobnego widoku. Do decyzji pozostaje przenoszenie przyszłych jednostek, bez automatycznego udostępnienia archiwum.

## Wydania

[Google Play](PLAY_INTERNAL.md) pozostaje wstrzymane. Dopiero wspólny zamrożony RC2, zgoda właściciela, rozpoznanie odmowy Play Protect i wymagane środowisko pozwalają wrócić do wydania. Nie używać bieżącego generatora RC1 do oznaczania pakietu jako wspólnego RC2. Nie potwierdzono telefonu, zegarka, OBS ani głosu.

## Odbiór bez dotykania gałęzi rozwojowych

Lokalny plik One-RC2-audyt.bundle to przyrost od `8e84fd28e119d6c8f9566411a6a4a5f3f33dbaa5`. Odbiorca potrzebuje kopii repozytorium zawierającej bazę One, obiekt Convergence oraz przypięty Next. Poniższe czynności dotyczą tylko nowego klonu audytora. Nie uruchamiaj ich w aktywnym katalogu. Zmienna $pakiet wskazuje pełną ścieżkę pliku. Zależności i wersja Node zgodnie z FABLE_HANDOFF.md. Zmiana nazwy nowej gałęzi w osobnym klonie jest konieczna dla regresja.mjs.

```powershell
git bundle verify $pakiet
if($LASTEXITCODE){throw 'Brak wymaganej bazy'}
git fetch --no-tags $pakiet refs/heads/codex/biegamy-one-integration:refs/remotes/odbior/one
if($LASTEXITCODE){throw 'Nie udało się odczytać pakietu'}
git show odbior/one:one/ONE_FINAL_GATE.md
git switch --create codex/biegamy-one-integration be3aa5d4b52ae5e65a53332ff887431c48b22a78
if($LASTEXITCODE){throw 'Użyj nowego klonu bez istniejącej gałęzi lokalnej One'}
```

Dla samego dodatkowego scenariusza A5/A9 uruchom odbior-portu-fit.mjs na końcowym commicie dokumentacji i testów z pakietu. Zamrożony kod produktu i pełna bramka pozostają na be3aa5d4. Archiwum nie zawiera zależności ignorowanych, baz lokalnych, kluczy ani plików APK.
