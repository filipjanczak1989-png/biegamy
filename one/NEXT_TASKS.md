# Wznowienie

[Zero Ghosts • 900aaa12](ZERO_GHOSTS.md) • B5, B6, B7, B13 i ochrona uśpionych profili B10. Następny krok to włączenie decyzji Genesis przez gospodarza i powtórzenie B10/C13 z galerią oraz aktualnym rejestrem usunięć. Starsze wyniki poniżej.

RC2 • [przejęcie przez Klaudiusza](ONE_FINAL_GATE.md). Włączyć decyzję Genesis we wszystkich hostach i typ rewizji FIT w Heritage, ponowić bramkę wspólną. A5 zapis dystansu i A9 archiwum dawnych planów bez udostępniania. [Odbiór Intervals](INTERVALS_RC2.md). Wydania Android nadal wstrzymane.


**22.12.2026 • P0 otwarte.** [Wynik z telefonu](SAMSUNG_WERYFIKACJA.md) • Google Play VerifyApps REJECT, Android −22. Przyczyna decyzji nieustalona. Nie ponawiać instalacji ani nie obchodzić odmowy. Poniższe procedury i informacje o braku wyniku są historyczne.


[P0 • diagnostyka USB](ANDROID_P0.md). Platform-Tools 37.0.3 już dostępne lokalnie. Oczekujemy raportu z telefonu.


**P0 • wydania wstrzymane.** Instalator Samsunga z Androidem 13 ponownie nie zakończył instalacji 0.11. [Diagnostyka przed następną próbą](ANDROID_P0.md) ma pierwszeństwo przed wcześniejszymi instrukcjami.


[Android 0.11-local • procedura odbioru i wynik statyczny](ANDROID_RC_11.md). Kod 8365ede9. Otwarta próba na Samsungu i osobne podłączenie po wskazaniu RC1.


APP-005 • [FIT Approval Gate](FIT_APPROVAL.md) • aecfd19b4903791e6ebd63c31889fd326d17b320

Wielo-ID telefonu i port One przeszły odbiór lokalny. Klaudiusz może podłączyć port w Convergence i ponowić odbiór, zwłaszcza korekty czasu, daty i zakresu zgody. Zachować kontrolę rewizji.


## Dziennik • 27025352e2deaca9ddb41bed6adccdb2f54ca938

Polecenia w FABLE_FIX.md. Nazwę i czasy drugiego ID sprawdzono w dzienniku, trwałość dla pary źródeł. Następny krok to odtworzenie wielu ID telefonu w platforma.mjs ze zweryfikowanego adaptera i przypisanie decyzji do konkretnej pary. Nie dodawaj sztucznego trzeciego wpisu do próby. Nie stosuj globalnej decyzji wobec kilku par.

## Fable Fix • 2d3b5e695c73b8b3f67ea52863b6333bbfcf0876

Odczytaj FABLE_FIX.md i EXECUTION_LEDGER.md, sprawdź git status -sb i git log -6 --oneline. P0 odbiór #10 przed #9, bez scalania. P1 kontynuuj test dwóch zewnętrznych identyfikatorów telefonu w platforma.mjs według Tea Spill. WORLD-706 otwarte, przy następnej nieplanowanej pauzie zachowaj wzorzec oraz ślad z canvas.dataset.pomiar. Nie zwiększaj limitu 500 ms.

## Po poprawce porównania • b219bbf83e28ec875d963a1289c6971f0ff9d657

Rozpocznij od git status -sb, git log -4 --oneline, node --test one/korekta-importu.test.mjs one/korekty.test.mjs. Nie powtarzaj poprawki oczekującej pary. Wiele identyfikatorów aktywności jednego zewnętrznego dostawcy nadal wymaga pracy poniżej. WORLD-706 pozostaje otwarte, przy ograniczonym RAM nie uruchamiaj testów równolegle.

## Tea Spill

git status -sb, git log -6 --oneline, node --test --test-concurrency=1 one/rejestr-fit.test.mjs one/korekta-importu.test.mjs one/plan-importu.test.mjs. Kod d9e2d3dafc85f336e82ba7c937fa277f592e64f5. Sprawdź EXECUTION_LEDGER.md i TEA_SPILL.md. Próba 10 wpisów FIT i korekta drugiego po północy są w rejestr-fit.test.mjs. Następny krok P1 to wersjonowana rekonstrukcja wielu zewnętrznych identyfikatorów w platforma.mjs. Zacznij od testu dwóch różnych id telefonu z korektą czasu i nazwy drugiego. Następnie pozwól zatwierdzić powiązanie wpisu dziennika z istniejącą partią pomiarów. Nie wyprowadzaj tożsamości z kilometrażu. Odmów w razie niezgodności właściciela, organizacji lub nieaktualnej decyzji o duplikacie.

## Wcześniejsze wznowienie po korekcie dziennika

Kod i pełna regresja 20fec08893715b7343738e743dc9f98570690154. Na codex/biegamy-one-integration uruchom git status -sb, git log -5 --oneline, node --test one/korekta-importu.test.mjs one/plan-importu.test.mjs one/lapy.test.mjs i node one/odbior-zrodel.mjs. Zajrzyj do EXECUTION_LEDGER.md. Nowe korekty zawierają już dostawcę i id logu. Następny krok P1 to test dwóch wpisów jednego dostawcy po różnych stronach północy. Zastąp ograniczenie do próby w rekonstrukcji platforma.mjs przez wersjonowany odczyt dziennika. Następnie zaproponuj powiązanie z konkretną partią FIT wyłącznie dla zgodnej daty i właściciela, z potwierdzeniem zawodnika. Nie łącz dwóch obecnych próbek z różnych dat. Zmiana decyzji o duplikacie wymaga ponownego sprawdzenia powiązania. Nie modyfikuj zamrożonej kopii ani historycznych odznak.

## CP-04 • wcześniejszy etap

Ostatnia zmiana funkcjonalna 44b9f9d492a0229bb2bde6ed23127698ae13404c. Sprawdź git status -sb i git log -5 --oneline. Polecenia w TEST_RESULTS.md. Wykonaj następny etap APP-005. Raport wskazuje już odpowiednią wersję planu. W plan-importu.mjs sprawdź zachowanie identyfikatora dostawcy i daty po korekcie. Nie przypisuj FIT do logu na podstawie podobnej sumy ani nie zmieniaj reguły wiarygodneWykonanie. Utrzymaj osobno wersję planu historycznego oraz aktualny podgląd rozliczenia. Weryfikuj zgody również po ponownym połączeniu.

## Christmas Legacy • wcześniejsze zamrożenie

W katalogu .one sprawdź git status -sb i git log -5 --oneline. Kod 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba. Przed zmianami odczytaj EXECUTION_LEDGER.md i TEST_RESULTS.md. W PowerShell:

```powershell
node --test --test-concurrency=1 one/lapy.test.mjs one/wzorce.test.mjs one/cykl.test.mjs one/stanowiska.test.mjs one/wizyty.test.mjs
node one/odbior-zrodel.mjs
node one/odbior-studia.mjs
node one/odbior-restart.mjs
```

Odbior-zrodel.mjs sprawdza duplikat, korektę i wycofanie wpisu telefonu bez naruszenia przypisanej partii FIT. Następny krok P1. W raporcie rozdziel historię okrążeń od powiązania dziennika z planem. Zbadaj trwałe powiązanie z identyfikatorem logu i obsługę konfliktu dat. W Studio rozwiń zmianę prowadzącego i obsługę zajętych terminów z kontrolą wersji. Do porównania urządzenia, Android i odbiór głosu potrzebują osobnej kwalifikacji.

## Trust Chain • poprzedni punkt wznowienia

Kod i pełna regresja 494f09a139207057347c09e56860fd03e88a073e. Odtwarzanie w FABLE_HANDOFF.md. W katalogu .one wykonaj git status -sb, git rev-parse HEAD i node --test --test-concurrency=1 one/plan-importu.test.mjs one/karty.test.mjs one/pomiar-biegu.test.mjs. Kolejna praca CP-04 wymaga zachowania granic i identyfikatorów międzyczasów u źródła. Obecny plan-importu.mjs przekazuje metry, dostawcę, dzień i identyfikator. Nie zgaduj etapów z sum. Zweryfikuj brak sieci przy odczycie w dwóch aktywnych kartach. Następnie wyjątki cyklu Studio OS, opóźnienia World i spójność Androida.

## Iron Engine • poprzedni punkt wznowienia

W PowerShell w katalogu repozytorium wykonaj kolejno

```powershell
Set-Location .one
git status -sb
git log -4 --oneline
Get-Content one/EXECUTION_LEDGER.md,one/TEST_RESULTS.md -Tail 10 -Encoding utf8
node --test --test-concurrency=1 one/pomiar-biegu.test.mjs one/karty.test.mjs one/glos.test.mjs
node one/odbior-restart.mjs
```

Ostatni kod 0ed58e5f2b3a353b7caa7712359c5f91d81adf23 po naprawie dat celów. Pełny odbiór bc345e36a7e899db2a300070af8c9ba99eaf8120. Przed kolejnym APK włączyć poprawkę dat i potwierdzić ją na wypakowanych zasobach. Zobacz TEST_RESULTS.md przed uruchomieniem node one/regresja.mjs. Lokalna kontrola wymaga czystej gałęzi i przygotowanych zależności. Klon pomocniczy w TEMP korzysta z lokalnych obiektów Git. Nie jest archiwum. Niezależny odbiór z pustym cache według FABLE_HANDOFF.md. CP-03 odpowiedź trenera związana z konkretną oceną i pomiarem. Do dodania informacja o nowej odpowiedzi bez ujawniania treści, sprawdzenie ponowień i wycofania w dwóch kartach. Następnie CP-04 z granicami odcinków źródłowych oraz osobna próba --meta. Poniżej historyczna kolejka.

Kontynuuj w worktree .one na codex/biegamy-one-integration od aktualnego HEAD. Sprawdź git status, BIEGAMY_MASTER_REQUIREMENTS.md i TEST_RESULTS.md. Uruchom node --test "one/*.test.mjs", następnie node one/mutacje.mjs. Nie przenoś danych produkcyjnych. Otwórz panel według BIEGAMY_ONE_MASTER_PLAN.md.

1. Doprecyzuj wymagania zbiorcze do pojedynczych kontroli. Sprawdź rzeczywiste zależności dynamiczne i aktualność migawek. Dodaj porównanie schematów ograniczone do metadanych.
2. Zamknij ścieżki B, C, D i I na danych testowych. Najpierw odwołanie widocznych danych na otwartych kartach, współbieżność rezerwacji i zmiany członkostwa. Uzupełnij historię, cofanie, role, szablony, grupy, raporty i korekty obecności.
3. Dokończ izolowane testy A, E, F, G, H i J, integrację offline i odbiór dostępności. Sprzęt pozostaje odłączony. World ma odrębną trasę testową. Next wymaga kwalifikacji i próby godzinnej.
4. Przed pilotażem audyt niezależny, prawny, testy migracji, odtworzenia i wycofania w zatwierdzonym środowisku. Nie włączać publikacji.

Stan bieżący. Opcjonalny dziennik syntetyczny działa po restarcie, instrukcja w BIEGAMY_ONE_MASTER_PLAN.md. Kolejne kroki to DATA-004, próba przerwanego treningu J i niezależna weryfikacja uprawnień każdej relacji. Uruchom node --test "one/*.test.mjs" i node one/mutacje.mjs. Nie przenoś danych z demo do produkcji. World 14e4d0e3 i Next 1b1c0a40 pozostają osobno.

Po próbie DATA-004 zacznij od testu J. Rozdziel awarię importu od przerwanej sesji treningu. Przywrócenie ma wymagać ponownej autoryzacji i ręcznego wznowienia bez naliczania czasu przerwy. W dalszej kolejności połącz rewizje wyłącznie z syntetycznym adapterem, sprawdź aktualność porównań po zmianie, uzupełnij kryteria rejestru dla każdego modułu. Przed odbiorem ponów pełną regresję bazy i One.

Po integracji. Zbadaj 5, 25, 100 i 500 przypisań trenera. Zachowaj wybór między rolami i ogranicz wielkość odpowiedzi. Dalej trwały identyfikator zlecenia treningowego, odbiór pełnej serii po restarcie, zgodność starszych API i środowisko syntetyczne całej aplikacji.

Po pulpicie. Sprawdzić test HTTP po pełnym restarcie w środku obu serii, trwałość planu i zmianę przydziału. Dodatkowe grupy, komentarze i kopiowanie między stronami wymagają osobnych kontraktów. Pełna aplikacja nadal wymaga izolowanej warstwy usług. Przejrzeć wiersze JOIN i kontynuować bez publikacji.

Uzupełnienie po 6841d629. Test restartu HTTP i nadawanie numerów przydziałów wykonane. Następne ryzyka to nierozstrzygnięte szkice, odwołane członkostwo po restarcie demo, trwałość historii decyzji i wielodniowego planu, izolowane usługi dla pozostałych modułów.

Kolejna iteracja po 9d42745d. Zamknij ryzyko odtworzenia odebranego członkostwa organizacji w trwałym trybie próbnym. Przygotuj oddzielną mapę usług niezbędnych po logowaniu i adapter testowy bez danych produkcyjnych. Rozdziel kroki próby kalendarza od obliczeń osiągnięć zgodnych z rzeczywistymi regułami. Pełną regresję 9d42745d zapisano w TEST_RESULTS.md.

Odwołanie członkostwa i jawne przywrócenie początkowej roli uwzględniono w nowej migawce. Nadal otwarte są historyczne decyzje, pełna aplikacja z izolowanymi usługami, odtwarzanie wielodniowych planów i synchronizacja bez połączenia. Przed kolejnym etapem sprawdź git status, TEST_RESULTS.md i INTEGRATION_MAP.md.

Po 6f1df246 rozpocząć od kontroli czystego klonu według INTEGRATION_MAP.md, nowych testów całego repo, dalszego wiązania tożsamości trenera z konwersacją i rozwiązania wycofania po zmianie przypisania. Potem przywrócenie powiadomień, porcji i celów z istniejących kontraktów oraz pełne scenariusze Studio. Otwarty zakres w MACIERZ.md.

Wiązanie wątku z parą wykonane po bb241746. Pozostaje dostarczenie powiadomień poza otwartym panelem, po zgodzie na integrację, oraz niezależny odbiór przygotowania świeżego klonu.

Po rundzie III • powtórzyć build po udostępnieniu JDK i zatwierdzonego SDK. Sprawdzić ścieżkę w dwóch prawdziwych kartach z opóźnieniem odpowiedzi i odnowieniem sesji. Zbadać wszystkie dostępne źródła przyznań katalogowych poza logami bez pobierania prywatnej historii. Weryfikować funkcje SQL w izolacji. Biegusia nie włączać.

Próba dwóch kart przy cofnięciu zgody wykonana w Chrome. Pozostaje kontrolowany test opóźnionej odpowiedzi HTTP już po jej wysłaniu przez serwer.

Próba opóźnionego odczytu w karty.test.mjs wykonana. Kolejna kontrola powinna objąć opóźnioną samą odpowiedź sprawdzającą oraz przerwane połączenie w WebView.

Po 406daad9. Powtórzyć na Linux i ChromeOS, sprawdzić utratę procesu w trakcie zapisu medalu, dopiąć ponowną ocenę do każdej korekty i identyfikować źródło ze wszystkich właściwych aktywności. Dodać trwały grafik i raport wizyty, potwierdzanie wersji przed archiwizacją próby oraz profilowanie dłuższej gry. Android wymaga osobnego środowiska.

Przerwanie transakcji odznak sprawdzone. Pozostaje odbiór zaniku zasilania, zmiany daty i podłączenie korekt wszystkich źródeł.

V. Sprawdzić trwałość rozgrywki po utracie odpowiedzi przed powrotem do tygodnia, retencję kluczy i długą sesję GPU. Rozszerzyć korekty poza parę testową oraz raport sezonu poza mobilność. Sprawdzić powrót do wyboru zawodnika po pełnym zamknięciu procesu. Do wykonania trwały grafik, pełna kwalifikacja reguł 144 odznak, testy Androida po uzyskaniu SDK. Kontynuować z git rev-parse HEAD i instrukcją HANDOFF.md.

Android • po odrębnej zgodzie na dodatkowe składniki i sprawdzeniu zasobów wykonać odbiór aplikacji według ANDROID_BUILD.md. Powtórzyć na docelowym urządzeniu dopiero po dopuszczeniu sprzętu.

Nie instalować emulatora ani kolejnych narzędzi SDK. Przeprowadzić odbiór TELEFON.md po udostępnieniu telefonu przez właściciela. Potwierdzić zachowanie po zatrzymaniu procesu i zmianie tygodnia.

Sprawdzić aktualizację 0.1 na 0.2 w tym samym profilu na telefonie, działanie głosu i powrót po zatrzymaniu procesu. W World zapisać powód ewentualnej pauzy bez automatycznego wznawiania.

Próba odbioru dwóch kopii Windows z osobnymi profilami. Pełny World w Chrome i badanie przestojów. Dzień nadal wymaga danych o starcie i przypomnieniach.

Sprawdzić na telefonie 0.3 według TELEFON.md. Zachować dane. Ponowić serię, zmianę tygodnia i odczyt posiłku po aktualizacji.

Próba mobilności z widoku dnia dla zmiany wersji planu, dodanie kalendarza startów z zatwierdzonego źródła, pomiary stabilności World oraz weryfikacja instalatora Samsung.

BIZ-002. Próba fizycznego dotyku i zmiany w obu organizacjach. Rozszerzenie kalendarza poza tydzień wymaga trwale datowanych zleceń i zachowania historii.

Najpierw odtworzyć wynik instalatora na API 33 bez obniżania ochrony. Sprawdzić E2E przy zmianie daty i planu między odczytem a uruchomieniem ćwiczenia. Zmierzyć rozkład czasu klatki World i zapisać powód zatrzymania. Zweryfikować pełny obieg rezerwacji i cofnięcia uprawnień w wielu lokalizacjach. Pozostałe obszary pozostają w BIEGAMY_MASTER_REQUIREMENTS.md.

Zbadać pauzę gry po opóźnieniu klatki i odzyskanie renderera. Rozszerzyć kontrolę aktualizacji na telefonie po otrzymaniu wyniku instalatora.

World. Pomiar na fizycznym Chromebooku oraz test długiego oczekiwania przy utraconym kontekście. Pierwotnego zatrzymania przy 1 m nie przypisano żadnej przyczynie bez śladu z konkretnej sesji.

Studio. Rozszerzyć stały grafik o wersjonowane wystąpienia zajęć oraz anulowanie rezerwacji przed obecnością. Dołączyć kwalifikowane stanowisko do wizyty i przetestować powitanie bez udostępniania cudzych wpisów.

Przed skalowaniem Studio zmierzyć wpływ synchronicznego przepisywania całej migawki na czas odpowiedzi drugiej sesji. Porównanie w POMIAR_STUDIO.md.

Rezygnacja przed wejściem jest obsłużona. Pozostają wystąpienia cykliczne i przypisanie stanowiska. Dla World rejestrować długie serie opóźnień na kwalifikowanym urządzeniu, bez automatycznego wznowienia.

Alpha X • wycofanie oceny potwierdzone w dwóch kartach. Następnie rozszerzyć obsługę historii poza mobilność. Samsung według TELEFON.md.

Samoobsługa studia • kolejne kroki to powtarzalne terminy z datą i strefą oraz kolejka przy pełnej sali. Najpierw test starego dziennika i dwóch konkurujących klientów, bez zmiany salda przed meldunkiem.

Po odbiorze historii mobilności • powiązać rzeczywisty kontrakt importu z pozycjami planu w izolacji. Najpierw porównać istniejące zasady dopasowania, duplikaty oraz korekty. Nie zaliczać gry ani symulacji jako treningu.

Podgląd reguł importu gotowy do dalszych prób kontraktowych. Następny krok to trwały kalendarz z datami i wersją w lokalnym profilu trenera. Nie łączyć automatycznie próbki z 1 stycznia z ruchomym tygodniem. Testy startowe przez node --test one/plan-importu.test.mjs one/korekta-importu.test.mjs.

Wznowienie • sprawdź git status -sb i git log -3 --oneline, następnie node one/przygotuj.mjs i node --test one/plan-importu.test.mjs. Kontynuuj od wersjonowanego kalendarza trenera. Zachowaj wcześniejsze wpisy przy zmianie daty i wznowieniu współpracy. Nie nadpisuj kopii odbiorowej f550a5dd.

Alpha XI • po sprawdzeniu HEAD i git status -sb wykonaj node one/przygotuj.mjs, node --test one/terminy.test.mjs oraz node one/odbior-restart.mjs. Kontynuuj od przeniesienia datowanych korekt do osobnego kalendarza, odwoływania pojedynczego biegu z historią i stronicowania. Następnie zaplanuj wielokrotne próby node one/proba.mjs --world do mety, osobno od ciężkiej regresji. Zachowaj próg pauzy i poprzednie kopie odbiorowe.

Po 43e8c7cf i APK 0.6 • odczyt kalendarza i strony wersji już wdrożone lokalnie. Sprawdź git status -sb i git log -3 --oneline, następnie node one/przygotuj.mjs i node --test one/terminy.test.mjs one/zywienie.test.mjs. Dalej obsłuż odwołanie datowanego biegu bez kasowania historii, konflikt z otwartą kartą i decyzję o przywróceniu. W jedzeniu nadal brakuje przepisów i celów.

Po odwołaniach • w .one sprawdź git status -sb i git log -3 --oneline. Odtwórz node one/instaluj.mjs w świeżej kopii, node one/odbior-restart.mjs, node --test one/terminy.test.mjs oraz node one/proba.mjs --biegi z BM_PROBA_LOKALNA=1. Dalej sprawdź edycję z poziomu tygodnia i grupowe kopiowanie datowanych jednostek z konfliktem wersji. Osobno uzupełnij przepisy i cele żywieniowe. Nie uruchamiaj starszego kodu na rozszerzonej bazie.

Stan odbioru eeb2b3f7 • pełna regresja zakończona. Odczytaj FABLE_HANDOFF.md, PERFORMANCE_REPORT.md i bieżący git status -sb. Wznów od planowania wielodniowego. Test populacji wykonasz przez node one/proba-terminow.mjs. Oddziel próby HTTP od czasów SQLite i sprawdź scenariusz edycji w dwóch kartach.

Alpha XII • w katalogu .one wykonaj git status -sb i git log -3 --oneline. Odczytaj FABLE_HANDOFF.md oraz TEST_RESULTS.md. W osobnej kopii uruchom node one/instaluj.mjs, node one/odbior-restart.mjs oraz node --test "one/*.test.mjs". Dla Chrome ustaw dwie zmienne według przekazania. Powtórz node one/proba.mjs --biegi, następnie --wizyta i --podcast. Najpierw zabezpiecz korektę składnika przepisu bez zmiany energii już spożytych porcji. Dodaj porównanie celu makro z kompletnymi wpisami. W Coach sprawdź zmianę grupy po cofnięciu i ponownym nadaniu zgody. W studiu uzupełnij zegar i kontrolę drugiego ekranu. Nie zastępuj kopii ani APK poprzednich odbiorów.

Punkt do wznowienia • kod fea3f4ad. Wykonaj git status -sb i git log -3 --oneline, porównaj HEAD z FABLE_HANDOFF.md. Zachowaj poprzednie kopie. Sprawdź spójność dowodów poleceniem node --test one/zaleznosci.test.mjs. Po każdej zmianie dokumentów z rejestru ponownie wygeneruj MACIERZ.md i POROWNANIE_IX.md. Nie zaczynaj wiersza komentarza od identyfikatora innowacji.

## Po kodzie 28dc04c5

W katalogu .one wykonaj git status -sb i git log -5 --oneline. Odczytaj FABLE_HANDOFF.md, VOICE_LAB.md, POROWNANIE_XII.md i TEST_RESULTS.md. W osobnej kopii uruchom node one/instaluj.mjs, node one/odbior-restart.mjs i node --test one/glos.test.mjs one/okres.test.mjs one/zywienie.test.mjs one/port.test.mjs. Dla Chrome ustaw zmienne według przekazania. Użyj node one/proba.mjs --wizyta --glos oraz node one/proba.mjs --podcast. Nie instaluj wag, emulatora ani SDK.

Następne niezablokowane kroki to wersjonowany edytor interwałów na istniejącym planie, pełne porównanie treningów i sprawdzenie uprawnień po zmianie grupy. Ponowić próby wycofania w trakcie przygotowywania audio. Potem uzupełnić zegar odcinka i formaty realizatora, planowanie żywienia oraz badanie historycznego przestoju World. Sprzęt, publikację i licencje traktować oddzielnie. Zachowaj wszystkie kopie i APK 0.1 do 0.8.

## Wznowienie po 7b8968db

Sprawdź git status -sb i git log -3 --oneline. Uruchom node --test one/terminy.test.mjs one/okres.test.mjs. Edytor dystansowy już istnieje. Następne kroki to etapy czasowe bez zgadywania dystansu i powiązanie międzyczasów z odpowiednimi etapami. Sprawdź widok planu w obu rolach na małym ekranie. Potem ponów pełną regresję na aktualnym SHA. Zachowaj wcześniejsze kopie.

## Punkt wznowienia po poprawce realizatora

W katalogu integracji wykonaj git status -sb i git log -4 --oneline. Odczytaj TEST_RESULTS.md oraz FABLE_HANDOFF.md. Uruchom node --test one/glos.test.mjs one/odcinek.test.mjs i node one/proba.mjs --podcast w środowisku odbiorowym. Następnie sprawdź zmianę wersji zgody między kartami po uruchomieniu głosu systemowego, utratę sieci i Escape podczas oczekiwania. Sprawdź wspólny zegar odcinka z pauzami. Kontynuuj APP-004. Ostatnia pełna regresja jest na df8b03ae.


P0 Android • ustalić dokładny komunikat Play Protect bez ponowienia instalacji. Po zgodach i odblokowaniu sprawdzić [RC w testach wewnętrznych](PLAY_INTERNAL.md).
