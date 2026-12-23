# Wyniki w izolacji

[Zero Ghosts • 900aaa12](ZERO_GHOSTS.md) • B5, B6, B7, B13 i ochrona uśpionych profili B10. Następny krok to włączenie decyzji Genesis przez gospodarza i powtórzenie B10/C13 z galerią oraz aktualnym rejestrem usunięć. Starsze wyniki poniżej.

[Wyniki One be3aa5d4 i odtworzenie](ONE_FINAL_GATE.md). 5202 zaliczone, 0 błędów, 1 pominięcie. 140 wykrytych mutacji. Wspólna kopia i test A5/A9 raportowane oddzielnie.


APP-005 • [FIT Approval Gate](FIT_APPROVAL.md) • aecfd19b4903791e6ebd63c31889fd326d17b320

Windows, Node 24.12.0. Pełny przebieg 5186 zaliczonych, 0 błędów, 1 pominięcie (migracja gry). Mutacje 32/32 i 138/138. Chrome FIT, SQLite i Heritage z wymaganym zatwierdzeniem przeszły. Wcześniejsze błędy w kontrakcie.


Na 08ee2340 uruchomiono istniejące testy z nazwami zawierającymi odznak, jedzenie, miasto, 627, akcja, 608 lub czeslaw. 639/639, 0 pominiętych, 51,65 s. W logu wystąpił błąd pobrania pogody. Dostawca nie został zweryfikowany. Testy indeksu i niezmienności 2/2. Po błędzie składni generatora poprawiono odczyt tabeli uprawnień i ponowiono próbę. Nie wykonywano operacji na bazie.

## Lokalne One • pierwsza iteracja

Node 24.12.0. Polecenia z katalogu repozytorium.

- `node --test "one/*.test.mjs"` dało 14/14. Obejmuje indeks, rejestr wymagań, model, wycofanie i prawdziwe zapytania do lokalnego HTTP. Dwa równoczesne żądania szkicu dały jeden sukces i jeden konflikt. Sprawdzono odmowę po zmianie kontekstu i cofnięciu zgody.
- `node one/mutacje.mjs` wykrył 16/16 mutacji modelu przez błędy asercji.
- `node one/proba.mjs` z BM_CHROMIUM wskazującym lokalną przeglądarkę. Po sprawdzeniu zasobów i braku aktywnego łańcucha Chromium przeszedł wybór konta, szkic i zatwierdzenie, zmianę roli, rezerwację, potwierdzenie, symulowane parowanie oraz przejście do operatora. Po korekcie układu ponowiono próbę. [Trener](widoki/trener.jpg), [podgląd](widoki/zmiana.jpg), [telefon](widoki/telefon.jpg), [studio](widoki/studio.jpg), [operator](widoki/operator.jpg), [konta](widoki/konta.jpg).
- Próba migracji w pamięci na 10 syntetycznych rekordach. Sprawdza zachowanie treści, liczności, relacji i identyfikatorów oraz odtworzenie poprzedniej wersji. Brak migracji SQL.

### Pomiar algorytmu

`node one/obciazenie.mjs` wykonuje po 1000 sekwencyjnych cykli otwarcia, odczytu własnej karty i zamknięcia w tej samej kolejności. Liczba dodatkowych profili nie odpowiada liczbie równoczesnych sesji. To pomiar lokalny po utworzeniu modelu, bez HTTP i bazy. Sterta to jeden odczyt, nie szczyt ani dowód braku wycieku.

| Profile | Łącznie przed i po w ms | p95 przed i po w ms | CPU po w ms | Sterta po w MiB |
|---|---|---|---|---|
| 100 | 80,77 / 71,08 | 0,127 / 0,096 | 110 | 7,01 |
| 1000 | 110,16 / 63,22 | 0,154 / 0,079 | 63 | 8,86 |
| 10000 | 718,77 / 74,16 | 1,518 / 0,088 | 108 | 13,81 |

Pełne obciążenie wieloorganizacyjne z historią, synchronizacją, usługami i ruchem sieciowym nie zostało sprawdzone.

## Druga iteracja One

21/21 testów Node, 16/16 wykrytych mutacji modelu. Ponowny test w Chromium potwierdził zmianę roli i usunięcie zawodnika z widoku trenera po cofnięciu zgody w innej sesji HTTP. Odświeżono sześć zrzutów. Test pozytywny dotyczy syntetycznej tożsamości i lokalnej karty.

Dziennik ma 6 prób. Wzorzec 5000 m w 1500 sekund ruchu przy 1670 sekundach całkowitych daje 300 s/km i 12 km/h. Sprawdzone braki, niewłaściwe wartości, różne źródła, dwie lokalne godziny 02:10 przy zmianie czasu, przełom roku i odrębne przestrzenie nazw. Próba wykryła wspólny odczyt kolejki konfliktów dla gry i urządzenia. Po korekcie ten sam identyfikator spornego importu nie blokuje gry. To osobny kontrakt, bez połączenia z produkcją. Testy nie potwierdzają wszystkich możliwych duplikatów.

## Trzecia iteracja One

Pierwsze uruchomienie 11/23 z powodu przesłonięcia nazwy funkcji dziennika przez rejestr działań. Po rozdzieleniu nazw 23/23, mutacje 16/16. Chromium z dwiema sesjami, zmianami kontekstu i decyzją o duplikacie przeszedł cały przebieg. [Porównanie](widoki/import.jpg) pokazuje 5 km oraz 4,99 km, różnica startu 20 s. Przed decyzją 5 km. Po decyzji o duplikacie 5 km. Odrębne potwierdzenie dwóch wysiłków w Node daje 9,99 km. Ponowienie decyzji zwraca konflikt.

## Regresja 52b0e501

Polecenie `node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs"` wykonało 4944 testy. Zaliczone 4943, błędy 0, anulowane 0, pominięty 1 test migracji dotyczący bonusu z zegarka. Czas 410,88 s. Łączna liczba zawiera 23 testy One. Gałęzie Next i World są sprawdzane oddzielnie. Ten wynik nie obejmuje prób sprzętowych ani wdrożenia.

## Decyzje po restarcie

28/28 w one/*.test.mjs. Utrata procesu przed COMMIT, obca baza, niespójny dziennik, równoległe uchwyty, trzy starty HTTP i izolacja kont. Chromium przez one/proba.mjs przeszło cofnięcie i ponowną decyzję w pamięci. SQLite sprawdzono przez HTTP, bez przeglądarki. Pierwszy przebieg mutacji zatrzymał się na dodatkowym polu. Po dodaniu regresji i rozdzieleniu dwóch podobnych warunków wykryto 19/19 przez node one/mutacje.mjs. Pełny wynik wyżej dotyczy wcześniejszego commitu.

## Historia po zmianie dystansu

31/31 testów One, 25/25 mutacji. Test własnościowy to 500 deterministycznych operacji na 32 wpisach i kontrola sum po każdej zmianie. Przykład referencyjny po korekcie to 6250 m w 1500 sekund ruchu, 4 min/km i 15 km/h. Sprawdzone również stary numer rewizji, wycofanie przed ponowieniem, rozdział organizacji, brak wejścia gry i błąd daty przed naszą erą. Chromium ponownie przeszło one/proba.mjs. Kontrola widoków importu, operatora i szkicu. Sam edytor korekt nie jest podłączony. Bramka 306ec7bd ostrzegła o tabeli SQL. Dotyczy lokalnej SQLite bez migracji i połączenia z Supabase.

## Wspólne wejście

Punkt wyjścia 197741fb, pełna regresja przed zmianą 4952 testy, 4951 zaliczonych, 0 błędów, 1 pominięty, 456,32 s. Po integracji One 36/36 i 29/29 mutacji. Wstrzyknięte wyjścia osobnego procesu przed dopisaniem kroku, między dopisaniem a zatwierdzeniem oraz po zatwierdzeniu przed odpowiedzią. Zmiana konta, ponowienie i odmowa po cofnięciu zgody.

Chromium one/proba.mjs wykonało 12 ujęć, zmianę planu, ręczny krok mobilności, odczyt przez trenera, powrót z World i kontrolę braku ładowania 3D przed wyborem. Pierwsza próba nie widziała ruchu odrębnej ramki w sesji debugowania. Dodano obserwację żądań po stronie serwera i obsługę osobnego celu Chromium. Druga trafiła na brak elementu main przed załadowaniem strony, uzupełniono oczekiwanie. Porównaj widoki/tydzien-przed.jpg z widoki/tydzien.jpg. Bez rzeczywistego sprzętu i pełnego logowania. Nie obejmuje pełnej regresji po zmianach.

## Pulpit i pełna seria

Próba Node na 100 wywołaniach w każdej konfiguracji. Rozmiar odpowiedzi JSON sprzed utworzenia szkicu. Czasy p95 w ms dla wywołań po zmianie. Kod pomiaru w pulpit.test.mjs. Bez sieci, bazy i kosztu renderowania. Dodatkowe profile są wyłącznie w zbiorze pomiarowym. Nie zmieniano limitów komercyjnych.

Osoby | Całość B | Strona B | Całość ms | Strona ms
---|---|---|---|---
5 | 1507 | 802 | 0,185 | 0,167
25 | 6963 | 1142 | 0,597 | 0,097
100 | 27440 | 1143 | 1,918 | 0,176
500 | 137440 | 1144 | 9,479 | 0,183

Chromium na Windows, 15 ujęć. Test strony drugiej, przełączenia roli i powrotu do zawodnika 18, wyszukania 500, odrzucenia zamiany dni. Osobno dwie serie Body, wznowienie po krokach 1 i 8, podsumowanie i raport 16/16. Testuje kliknięcia i stany techniczne, bez oceny ruchu. Widoki zespol-telefon-przed i zespol-telefon w katalogu widoki. Na urządzeniach fizycznych nie sprawdzano.

Po dodaniu pulpitu i kontroli statusów 41/41 w one/*.test.mjs, 29/29 w one/mutacje.mjs. Powtórzenie regresji wszystkich ścieżek aplikacji po integracji pozostaje osobną próbą.

Po 6841d629 dodano restart serwera przez HTTP, ponowienie autoryzacji próbnej, odmowę po restarcie, sprawdzenie poprzedniego formatu, utratę zapisu i ponowne zlecenie treningu. 45/45 One, 29/29 mutacji. Test wersji 1 bazuje na tymczasowym minimalnym schemacie syntetycznym.

## Regresja 9d42745d i oryginalne wejście

Pełne polecenie Node jak dla 52b0e501. 4966 testów w 103 zestawach, zaliczonych 4965, błędów 0, anulowanych 0, pominięty 1. Czas 2175,54 s. Filtr konsoli zachował liczby, bez szczegółu pominięcia. Nie przypisujemy go na podstawie wcześniejszej próby. Ostrzeżenia bramki SQL dotyczą wyłącznie kodu i testu SQLite.

Późniejsze rozszerzenie skryptu przeglądarkowego. Pierwsze uruchomienie zatrzymało się na niewidocznej zakładce rejestracji, ponieważ nowa przeglądarka widzi najpierw powitanie. Po dodaniu kliknięcia Zaczynamy i asercji widoczności przeszło 15 ujęć One oraz próba oryginalnego wejścia. Bez zapisu ekranu z oryginalnymi danymi przykładowymi. Wykonano przejście do rejestracji i powrót do logowania. Nie tworzono konta. Nie potwierdzono operacji serwerowych ani pracy po zalogowaniu.

Po 55670e05 test odmowy członkostwa przy trzech uruchomieniach i izolacja drugiej organizacji. W pierwszej próbie błąd EPERM przy sprzątaniu katalogu testu przed zamknięciem SQLite. Po poprawce 46/46 testów One, 29/29 mutacji. Chromium przeszło ponownie przez cały skrypt, w tym odmowę logowania demo po cofnięciu członkostwa, przywrócenie i kontrolę braku zgody. Pełna regresja 9d42745d poprzedza rozszerzenie testu przeglądarkowego i trwałych odmów.

Maraton II, po dodaniu jednorazowego wejścia 48/48 testów. Dwa równoczesne żądania z tym samym kodem dały 200 i 401. Kontrola upływu czasu, ponownego użycia, niewłaściwego konta i wylogowania.

Maraton II. 51/51 testów One. Chromium wykonało 20 ujęć oraz oryginalne wejście. Przeszło przejście przez dzień, zapis posiłku, wiadomość, 144 definicje odznak, zasady akcji, ręczną mobilność, publikację w grupie oraz wcześniejsze moduły. Test obecności obrazków w Chromium jest próbką. Kontrola widoków nie jest odbiorem całego produktu.

Pełny przebieg d6124732 na Windows. node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs". Łącznie 4972, przeszło 4971, błędów 0, pominięto 1 (migracja poza commitem), czas 408,25 s. Próby akcji doszły później.

Po aafbb4b8. Testy One 56/56 przed dodaniem wycofania publikacji. Po zmianie 4/4 klub.test.mjs, 29/29 wykrytych mutacji istniejącego zestawu. Chrome na Windows przeszedł 22 ujęcia i oryginalny formularz bez wysyłki. Sprawdzono publikację, wycofanie i ponowny odczyt. Widoki medale (390 × 844), tablet (820 × 1100), grupa i miasto obejrzane. To emulacja wymiarów.

2ae769fd • 57/57 One. Po przypięciu źródeł World pierwszy przebieg 7/8 (brak adaptera serwera). Po naprawie 8/8. npm ci offline z pamięci lokalnej, 23/23 składniki zgodne. Kolejny przebieg Chrome z lokalnymi plikami przeszedł 22 widoki i oryginalny formularz. Nie testowano pobierania w świeżym klonie.

6f1df246 • 65/65 One i World. Próba obciazenie.mjs na Windows po 1000 sekwencyjnych cykli otwarcia, odczytu własnego profilu i zamknięcia w pamięci. Przy 100, 1000 i 10 000 dodatkowych kontach p95 odpowiednio 0,106, 0,076 i 0,093 ms. Sterta na końcu 5,57, 10,26 i 24,22 MiB. Bez HTTP, SQLite i współbieżności. Dodatkowe mutacje akcji 10/10 po doprecyzowaniu asercji dla zamknięcia (wcześniej wyjątek bez ERR_ASSERTION). Polecenie node one/mutacje-akcji.mjs.

Pełna regresja bb241746 na Windows bez zmian w trakcie. node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs" one/world/test.mjs. 4987 testów w 103 zestawach, 4986 przeszło, 0 błędów, 1 pominięty, 530,60 s. Kolejna iteracja skrzynki ma osobne próby. Przed połączeniem zapytań przeszło 6/6 klub.test.mjs i Chrome z 23 ujęciami. Sprawdzono rozmowę w dwóch rolach, odczyt i powrót.

Po połączeniu zapytań o odczyt. One i World 69/69, błędów 0, pominiętych 0. Ponowny Chrome na Windows 23 ujęcia i oryginalny formularz bez wysyłki, kod wyjścia 0. W tym przebiegu nie powtarzano pełnego zestawu bazowego z bb241746.

Runda III, Windows, Node 24.12.0. SHA ec86c5b7738acdc1a6ecd96aa92d57b8e68725d1 bez zmian przed i po. node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs" one/world/test.mjs. 4990 testów, 4989 przeszło, 0 błędów, 1 pominięty (migracja poza commitem), 463,84 s. Płytki klon z GitHuba, PR 7 1b1c0a40, npm ci, 23/23 składniki. Pierwsze 67/69, oba testy spisu wymagały obiektu 08ee2340. Po pobraniu tego obiektu 69/69. Bez katalogów autora, bez zmian testów. Nowy test karty.test.mjs ujawnił starą rewizję 0 zamiast 1. Po naprawie karty i serwer 2/2.

Pierwszy łączny przebieg po zmianie protokołu 69/70. Klient próby restartu wysyłał przywrócenie bez wersji i otrzymał 409. Test zachowuje kontrolę sukcesu po restarcie i dodatkowo wymaga odmowy bez rewizji oraz utrzymania stanu cofnięcia.

a92c66af • 70/70 One i World. Odznaki • 72/72 po dodaniu próby, Chrome na Windows 24 ujęcia. Pierwsze przyznanie po rozpatrzeniu pary dało cztery, po cofnięciu i ponownym rozpatrzeniu zero nowych. Wymiary telefonu emulowane.

3954b0e5 • Chrome 24 ujęcia z filtrem dokładnie czterech lokalnych odznak. Android • android-lab wykrył projekt. node one/android/build.mjs zwróciło 2 przed kompilacją. Brak JDK 17 i SDK 35. Porównano sumę wrappera wewnątrz lokalnego archiwum Gradle z opublikowaną sumą 8.11.1. Test konfiguracji i blokady publikacji 2/2. Bez emulatora i urządzenia.

8d6e4458 • One i World 74/74. Próba administratora przed poprawką ujawniła dostęp do listy klientów. Po ograniczeniu odpowiedzi testy platformy 13/13, z rezerwacją właściciela, odmową obsługi klienta i parowaniem symulatora przez administratora.

e7b7af3c • admin i One z World 75/75. Po dodaniu celów testy celów i odznak 4/4. Chrome na Windows zwrócił kod 0, 25 ujęć panelu oraz oryginalny formularz bez wysyłania. Obejrzano filtr zdobyczy, widok administratora i Miasto Dobra. Otwartą kartę trenera sprawdzono w Chrome z drugą sesją HTTP. Dwie sesje zawodnika sprawdzono osobno na HTTP.

ec008bf4 • 77/77 One i World przed dodatkowym testem uprawnień. Kolejna próba Chrome 25 ujęć, dwie karty tego samego profilu i pierwotny formularz. Karta trenera ze skrzynką ukryta po przełączeniu. Zawodnik cofnął zgodę w drugiej karcie. Powrót nie pokazał rozmowy ani zawodnika na liście. Mutacje akcji 10/10. Pierwszy przebieg mutacji platformy przerwany na niejednoznacznym celu poOsobie.get(o.id). Rozdzielono miejsca zmiany dla własnego profilu i odbiorcy rozmowy, dodano dwa testy mutacyjne dostępu. Ponowny wynik 32/32, zachowano asercję pojedynczego wystąpienia.

12c1635b • 78/78. Dodatkowy test odpowiedzi otrzymanej po wycofaniu zgody najpierw oblał (brak odrzucenia). Próba HTTP z kontrolowanym opóźnieniem odczytu JSON używa rzeczywistej funkcji panelu i lokalnej usługi.

IV • Kanał oczekującego POST z kontrolą wersji i wygasania. 4/4 kanał i karty, Chrome 25 ujęć oraz dwie karty. Pojedyncza lokalna próba 16,7 ms od żądania cofnięcia do odbioru sygnału przez oba klienty HTTP. Nie mierzy odmalowania widoku. Pozostaje zapasowa kontrola co 2 s. Cofnięcie nie usuwa już poznanej informacji. Build Android zgłosił brak JDK 17 i SDK 35 z Build Tools 35.0.0, kod 2.

IV • Wspólny przepływ mobilności. Po ukończeniu 16/16 zawodnik zapisuje serię w Historii i sprawdza próbne odznaki. Trener widzi wykonanie z bieżącego przypisania i dodaje jedną z gotowych uwag. Test dwóch równoczesnych zapisów, odznaki, obcego trenera i cofnięcia zgody przeszedł. Chrome na Windows 27 ujęć, w tym komentarz i jego odczyt przy szerokości 390 px. Powiązanie wpisu z trenerem przy zapisie dodatkowo ograniczone po próbie Chrome.

IV. Studio. 15/15 testów platformy. Wizyta po check-in ma jeden start i koniec, raport obejmuje czas na serwerze. Grafik znika po restarcie, ekran uprzedza o tym ograniczeniu.

Po audycie. b953f7e1 w płytkiej kopii bez cache zwrócił 503 dla Next, trasy i Three. Samo npm ci naprawiło tylko bibliotekę. Po przygotowaniu Next trzy odpowiedzi 200. Własne ścieżki, przypięty Git i Node, instrukcja w INSTALACJA.md. Osobno Next 1/1 i World 8/8. Odbiór Chrome w czystym klonie pozostaje wymagany.

Audyt MEDIUM. los-medalu.test.mjs 4/4. Spis 144 pozycji, 16 kategorii, korekta 5000 na 4999 m i powrót, usunięcie, restart, konflikt, podwójne żądanie, cofnięcie zgody oraz powrót członka. Polityka statusów jest kontraktem. Brak automatycznej obsługi wszystkich zdarzeń oryginalnej aplikacji.

Społeczność. 7/7 testów klubu. Reakcja innej osoby z tej samej grupy, gotowa wiadomość, ponowienie po restarcie i odrzucenie po wycofaniu wpisu. Zdarzenia pozostają w próbnej bazie, bez wolnego tekstu.

Runda IV. Klub i akcje 14/14. Chrome potwierdził 650 kcal z dwóch wpisów, skład jednej porcji, reakcję i gotową wiadomość z drugiego konta HTTP, wycofanie oraz odrzucenie World i archiwum techniczne. Obejrzano obrazy porcja, wsparcie i archiwum. Bez danych historycznych, naliczeń i wpłat.

Android. 3/3 kontrole statyczne i negatywne hosta. node one/android/build.mjs kod 2. Brakuje Java i javac 17 oraz platforms/android-35 i build-tools/35.0.0. Bez APK, weryfikacji kompilacji i testów emulatora.

## Odbiór po audycie • kod 406daad9947536e98e70d9e9ec4bf2934225df11

Pełna regresja z czystego drzewa na Windows, Node 24.12.0. SHA i czysty stan sprawdzone przed i po. Polecenie z katalogu repozytorium

    node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs" one/world/test.mjs one/next/test.mjs

5014 testów, 103 zestawy, 5013 zaliczonych, 0 błędów, 0 anulowanych, 1 pominięty, 0 todo. Czas 451182,7454 ms. Pominięta kontrola bonusu z zegarka ma oznaczenie „migracja poza commitem”. Bez zmian w bramce i bez uruchamiania migracji. Ostrzeżenie Git dotyczyło braku dostępu do globalnego pliku ignore. SQLite eksperymentalne.

W niezależnej płytkiej kopii tego SHA One 84/84, World 8/8, integracja Next 1/1. Druga próba restartu objęła rzeczywiste procesy i jednorazowe kody, zobacz [odpowiedź](AUDIT_RESPONSE.md). Wcześniejsze wyniki łączne One z World nie są samodzielnymi wynikami gry. Skrypty mutacje.mjs oraz mutacje-akcji.mjs na e98172d7 wykryły 32/32 i 10/10 zmian. W 406daad9 zmieniono host Android i dokumentację, bez zmian mutowanych funkcji. Mutacje nie obejmują całego repozytorium.

Odbiór Chrome na czystej instalacji 406daad9. Rozszerzony test World zebrał 10 punktów, sprawdził pauzę, wznowienie, zapis i wykluczenie z akcji. Załączony obraz world-bieg. Kontrola rejestru i macierzy 2/2.

Osobna próba po pierwszym odbiorze na a9641219. Pobrano przenośny Node 22.14.0 z nodejs.org, zweryfikowano SHA-256 i podpis Windows. W pamięci SQLite po wycofaniu transakcji zapis i duplikat zwróciły odpowiednio 1 i 0 zmian. Niezależnie od bramki instalacji uruchomiono na obu wersjach pliki one/*.test.mjs z wyjątkiem srodowisko.test.mjs (zawiera kontrolę wersji), one/world/test.mjs i one/next/test.mjs, TAP z równoległością 2. Node 22.14.0 zaliczył 91/91 w 49,02 s, Node 24.12.0 zaliczył 91/91 w 12,02 s. Pojedyncze przebiegi bez kontroli obciążenia nie dowodzą przewagi wydajności. Nie odtworzono awarii SQLite w tym zestawie. Na Node 22.14.0 przygotuj.mjs odmówił startu zgodnie z deklaracją, kod 1. Brak pełnego odbioru na 22. Odbiór i wsparcie pozostają przypięte do 24.12.0.

Uzupełnienie po odbiorze. przerwanie-medali.test.mjs kończy proces po każdym z pięciu zapisów przed zatwierdzeniem. Po każdej próbie PRAGMA integrity_check zwraca ok i brak wierszy. Następnie dwa procesy zapisują tę samą ocenę. Jeden raportuje dwie nowe pozycje, drugi zero. Ponowny proces po restarcie nie przyznaje nic. To dowód dla izolowanej bazy SQLite, bez testu zaniku zasilania.

V. Błąd na de9cd14d odtworzony w coach.test.mjs. Po restarcie źródło kopiowanego szkicu było undefined. Po poprawce 29/29 w coach, platforma, postep i kanal. Zapis planu, historii, szkicu i wycofania zgody źródła w jednej migawce. Starszym migawkom nie dopisujemy fikcyjnej historii.

V. Coach 5/5, macierz 2/2. Chrome przeszedł raport i odrzucenie odtworzonego szkicu, skopiowanie z 01 do 500 oraz World. Odczyt chwilowy 57 FPS, widoczna ramka, bez sygnału utraty WebGL lub odłączenia podczas tej próby. Przegląd galerii 36 plików obejmuje także historyczne obrazy. Dziennik decyzji obejmuje dane zapisane od rozszerzenia migawki.

V. Korekta, odznaki i macierz 8/8. Chrome potwierdził 4 km, 6:15 /km, wkład 13% przy celu 30 km, wycofanie, przywrócenie i odczyt przez trenera. World chwilowo 60 FPS, bez utraty WebGL. Mutacje 32/32 i 10/10. Próbki importowe są odrębne od bieżącego tygodnia, gry i akcji. Po zmianie rozstrzygnięcia pary rozpoczęta ocena jest uzgadniana przy odczycie, także po restarcie.

V • Chrome załadował 16-elementowy pakiet bez połączenia z API, odzyskał 1/16 po przeładowaniu. Próba obejmuje plan i ręczną mobilność. Testy kart i Androida 7/7 po naprawie zakresu zmiennej wyboru trybu. Build zatrzymany przy SDK 35. Trzecia próba World w Chrome 26 m, 10 punktów, odczyt 60 FPS, bez utraty WebGL.

V • Dwa testy World przed zmianą 0/2, po zmianie 2/2. Razem z platformą 17/17. Dwa procesy serwera, równoległy zapis, konflikt i izolacja po restarcie OK. Chrome otworzył historię i sprawdził wykluczenie z akcji. Chwilowe 43 FPS w czwartej próbie, bez sygnału awarii. Mutacje 32/32 i 10/10. Brak dowodu przyczyny wcześniejszego odłączenia CDP.

V • a5f6b68414182d4030b98466974562678dfc011d, pełny przebieg 565,01 s. Z 5025 testów 5023 zaliczone, jeden pominięty i jeden błąd testu 420 po odbiorze restartu. Ignorowane bazy SQLite trafiły pod one. Po poprawce dwa niezależne odbiory w tym samym katalogu, cztery procesy, sumy trzech poprzednich baz bez zmian. Test 420 bez zmian. Pełny odbiór wymaga osobnego czystego klonu, także cache npm poza repozytorium. Zwykły start nadal używa dotychczasowych plików. Wynik powtórki na końcowym SHA w PR 9.

Android • źródła 0f2ab10e73508713db63a63e4104d9501fb17dc1, Windows, JDK 17, Command-line Tools 24.0, Platform 35 r2, Build Tools 35.0.0. Debug 35 zadań w 8 min 54 s. Początkowa powtórka offline zatrzymała się na odmowie zapisu R.jar. Ponowienie poza piaskownicą z --offline --rerun-tasks zakończyło 35 zadań w 1 min 20 s. Oba pliki 4 056 149 B, identyczna lokalna suma SHA-256 przy tym samym lokalnym certyfikacie debug. SprawdzApk.java potwierdził podpis v2, wyrównanie ZIP, uprawnienia, aktywność startową, DEX i 16/16 zasobów. Odrzucił rozbieżność jednego bajtu w kopii index.html. Nie uruchomiono Androida.

Odbiór APK z 0f2ab10e bez nowej kompilacji. Porównanie kopii z obu kompilacji bajt po bajcie i z lokalnym plikiem SHA-256 zgodne. Odcisk certyfikatu z apksigner zgodny z raportem wariantu debug Gradle. Skan 31 wpisów obu kopii nie znalazł sprawdzanych formatów sekretów i adresów produkcji. Test kontrolny wykrył 10 syntetycznych wzorców i przepuścił adres zasobów. Chrome bez serwera dla pakietu obsłużył 1/16, anulowanie transakcji IndexedDB, ponowienie, wznowienie po 8/16 i podsumowanie po przeładowaniu przy 16/16. Telefon i WebView pozostają do sprawdzenia według TELEFON.md. Bez emulatora.

Próba Chrome • plan klubowy zachowuje informację o warunkowym dostępie trenera. Pakiet lokalny ze zmienionych źródeł pokazuje wyłącznie zapis na urządzeniu, także po przeładowaniu. Ponownie zaliczono anulowaną transakcję i obie serie. Zachowanego APK z 0f2ab10e nie przebudowano.

Alpha VII/VIII. Chrome w trybie --telefon sprawdził logowanie, zmianę tygodnia, historię, cofnięcie transakcji i posiłki. APK 0.2-local zbudowany offline, podpis debug zgodny z 0.1-local. Ograniczenia i próby opisano w TELEFON.md. Pełna regresja 479ce502 miała 5023 zaliczone, 1 pominięty i 1 błąd czasu testu 537. Osobno 537 zaliczył 6/6. W próbie całego interfejsu World zatrzymał się na 1 m, wymaga ponownego badania.

Odbiór Alpha. Na 14184f1e testy One, Next i World razem 108/108 przed dołożeniem centrum. Chrome przeszedł do galerii i z powrotem. Rejestr i galeria 3/3 z testem macierzy. Instrukcja w ODBIOR.md.

Samsung API 33. 10/10 testów hosta, mobilnych, macierzy i odbioru. Build offline 0.3, dziewięć DEX z trzech wersji, jeden certyfikat, kontrola zasobów. Brak wyniku instalacji 0.3 na telefonie. Szczegóły w ANDROID_BUILD.md.

fe880029975386dbece0ded8375d58fac9ada473. Świeży klon, nowy cache, instalacja dwukrotna. 23/23 składników, HTTP 200 dla World, Three i Next. One 102/102, World 8/8, Next 1/1. Zajęty port 8191 zatrzymał próbę restartu. Pełną regresję uruchomiono osobno w tym samym czystym klonie. 5031 zaliczonych, 0 błędów, 1 pominięty, 836,20 s. Po zmianie portu w teście zadziałały dwa uruchomienia. Dwa lokalne przebiegi Chrome dla nowego dnia, World 26 m, 10 pkt, odczyty 60 i 46 FPS. Drugi przebieg potwierdził 650 kcal i przejście do wiadomości.

d1a86da9. 112/112 łącznie, mutacje 32/32 i 10/10. Następna iteracja Coach Pro. Pierwszy test Enter nie wyświetlił komunikatu wyboru dnia. Po uzupełnieniu znaku Enter w zdarzeniu i zachowaniu fokusu w pierwszym wyborze próba trenera przeszła, następnie przekroczono czas etapu offline. Pełne powtórzenie bez zwiększenia limitu zakończyło się kodem 0. Zbadano przywrócenie planu po odrzuceniu, dwie karty i serię offline.

Świeży klon e14b0f48062f761112b4ec9e340426cadae3c402. Instalacja z nowym cache npm, 23/23 składników, próba restartu dwóch procesów. Pełna regresja 5032 zaliczone, 0 błędów, 1 pominięty (migracja poza commitem), 103 zestawy, 460,60 s. Osobno One 103/103, World 8/8, Next 1/1. Wykryte mutacje 32/32 i 10/10. Po testach czyste drzewo Git.

Alpha IX. Testy klubu, mobilne i hosta 19/19. Chrome przeszedł archiwum w widoku dziennika i na rzeczywistych plikach assets APK, zmianę tygodnia, strefy, 650 kcal i 9 g białka z jednej etykiety, wznowienie i ukończenie. Fizyczna instalacja niezweryfikowana. Kompilacja offline 246 s, statyczna weryfikacja czterech wersji, wspólny podpis, 12 DEX, 40 wpisów w ZIP wersji 0.4.

World. Przed poprawką czasu mety 9/10, po poprawce 10/10. Przerwa 501 ms po 1,25 m zatrzymuje grę. Chrome przeszedł pełny scenariusz Medium, 26 m, 10 pkt, chwilowy odczyt 52 FPS, wymuszone opóźnienie 683 ms, widoczny przycisk Low, WEBGL_lose_context i odtworzenie, ręczne wznowienie, jeden wynik. Pierwszej próby po utracie narzędzia nie zaliczono.

85d251fda2c8be70825d29b19f97a1d9dd74d29c. Nowy klon GitHub, pusty cache, 23/23, dwa procesy, czysty Git przed i po. Node 24.12.0, dwa równoległe pliki, 5039 prób w 103 zestawach, 5038 zaliczonych, 0 błędów, 1 pominięta (migracja poza commitem), 447,17 s. Ten przebieg poprzedza zapis wizyt.

Studio. Początkowo 0/2 w wizyty.test.mjs. Po naprawie 123/123 łącznie z World i Next. Powtórzenie odbior-restart.mjs na dwóch procesach OK, równoległe wejście 200 i 409. Nowe mutacje 14/14 po dodaniu próby zerowej i nadmiernej masy z poprawną energią. Wcześniej przeżyło usunięcie walidacji masy. W Chrome dwa przebiegi z wizytą. Drugi sprawdza też puste konto drugiej osoby. Test restartu i przeglądarka są osobnymi próbami.

## Kod 355c8e34d9f0ce69e332842ee631f0fe9e681190

Świeży klon jednej gałęzi z GitHuba, nowy katalog cache npm, Node 24.12.0, Windows. 23/23 składników, dwa procesy odbioru z ponownym logowaniem i zakończeniem wizyty po restarcie. Pełny przebieg z równoległością 2 na nieruchomym SHA, 5044 próby w 103 zestawach. Zaliczone 5043, błędy 0, anulowane 0, pominięta 1 (migracja poza commitem), 537,81 s. Osobne przebiegi One 112/112, World 10/10 i Next 1/1. Wykryte mutacje 32/32, 10/10 i 14/14. Drzewo czyste po kontroli. Osobnych przebiegów nie dodajemy do liczby regresji.

Chrome uruchomiono na lokalnym kodzie przed zatwierdzeniem, poza klonem regresji. Przy drugim przebiegu z wizytami odczyt World 30 FPS, wymuszone opóźnienie 666 ms, wynik 26 m i 10 pkt. Nie jest to pomiar ciągły. Bez sprzętu i produkcji. Instrukcja w [przekazaniu](FABLE_HANDOFF.md).

Rezygnacja. Nowy test przed zmianą 4/5, po niej 5/5. Wraz z platformą 20/20. Restart serwera i równoległa rezygnacja z wejściem dały jeden sukces i jeden konflikt. One, World i Next łącznie 124/124, mutacje IX 16/16. Chrome przeszedł najpierw obsługę rezygnacji, kolejna próba po korekcie tekstów zatrzymała się na 17 m. Po optymalizacji interfejsu World przebieg do końca z kodem 0, w tym rezygnacja i ponowna rezerwacja.

## Odbiór kodu 2cb6d01e6cbd8ade6153b0effeed0c63cc0f05bf

Świeży klon GitHub, pusty cache npm, instalacja i 23/23, dwa procesy z powtórkami i wyścigiem odwołania z wejściem. Node 24.12.0, Windows. Drzewo czyste po pełnej regresji. 5045 prób w 103 zestawach, 5044 zaliczone, 0 błędów, 0 anulowanych, 1 pominięta (migracja poza commitem), 418,38 s. Osobno One 113/113, World 10/10, Next 1/1.

Pierwszy skrypt mutacji potem przerwał pracę. Warunek nieobecności występuje teraz przy potwierdzaniu wejścia oraz przy odwołaniu. Kontrola unikalności znalazła dwa miejsca. Poprawka 62976a2916479016ca74c022be3737f3ff12c751 wskazuje otoczenie warunku w skrypcie. Kod produktu i asercje bez zmian. Lokalna powtórka zakończona wykryciem 32/32, 10/10 oraz 16/16. Dwie operacje mają osobne mutacje. Instrukcja w FABLE_HANDOFF.md.

Porównanie rejestru przez git show dla 6153e820 i 2cb6d01e. Po 179 identyfikatorów, brak przesunięć kategorii, pierwotne statusy zgodne z zamrożonym plikiem JSON. Ponowne sprawdzenie lokalnych sum SHA-256 wersji 0.1 do 0.4 dało cztery zgodne wyniki.

Alpha X • odczucia.test.mjs 3/3, mobilny, android i historia-serii 10/10. Chrome na zasobach APK 0.4 i 0.5 odczytał historię po zmianie tygodnia i zachował korektę oceny. World 26 m, próbka 41 FPS, bez utraty WebGL. Po tej próbie dodano unieważnienie widoku trenera sprawdzone w teście usługi. Pierwsze uruchomienie mutacji przerwał błędny selektor porównania wersji. Po jego poprawieniu mutacje-ix.mjs wykrył 21/21.

One wraz z World i Next 127/127. Dodatkowa próba dwóch kart zakończyła się błędem Brak Chromium po przerwaniu połączenia z narzędziem. Ponowienie na nowym profilu potwierdziło cofnięcie udostępnienia bez utraty możliwości komentowania serii, osobno cofnięcie zgody podczas rozmowy. World 26 m, 10 punktów, pojedynczy odczyt 48 FPS. Brak dowodu rozwiązania wcześniejszego przestoju.

## Alpha X • 28fc2249bb3063209a42ebf96f28a419edf1bb18

Świeży płytki klon, nowy katalog cache, Node 24.12.0. Instalacja 23 składniki, 0 błędów. Test dwóch procesów przeszedł. Pełny przebieg z TEST_RESULTS i FABLE_HANDOFF obejmował tests/*.test.js, one/*.test.mjs, one/world/test.mjs oraz one/next/test.mjs. 5048 testów, 103 zestawy, 5047 zaliczonych, 0 błędów, 1 pominięty (migracja poza commitem), 415524,7924 ms. SHA bez zmian, git status czysty. Wynik poprzedza poprawkę okresów zgody i rezerwacje własne.

Następna iteracja. Pierwsza asercja HTTP oczekiwała 403 po unieważnieniu sesji, otrzymała 401. Po zmianie wystąpił błąd składni asercji. Po korekcie osobno potwierdzono 401, 403 i 409. Test ponownej zgody początkowo otrzymał wcześniejszą notatkę. Po naprawie 11/11 dla historii, ocen i wizyt oraz odbiór HTTP po restarcie bez błędów.

Alpha X po korekcie dostępu i dodaniu rezerwacji klienta. One 118/118, World 10/10, Next 1/1 osobno. Mutacje 24/24 w mutacje-ix, 32/32 w mutacje i 10/10 w mutacje-akcji. Chrome z oboma katalogami zasobów APK przeszedł cały scenariusz, w tym rezerwację 17:00 i anulowanie przy niezmienionym saldzie 4, dwie karty z wycofaniem dostępu, odczyt po zmianie tygodnia i oryginalny ekran rejestracji. World 26 m, 10 punktów, odczyt 42 FPS bez utraty WebGL. Sprzętu i instalacji nie sprawdzano.

Historia • test granicy tygodnia początkowo zakładał dostęp trenera do wpisu archiwalnego, choć szczegóły pozostają tylko u zawodnika. Test wymaga teraz pustej listy trenera oraz zachowanego archiwum zawodnika. Odtworzono też brak statusu zapisu po ponad 30 wpisach. Sprawdzenie zlecenia niezależnie od strony przywróciło zgodny wynik po ponownym otwarciu obu baz.

## Alpha X • e8e65f2ab59986a0eb5e51c8d520c359003c006d

Świeży klon z osobnym pustym cache npm. Sprawdzone składniki 23/23, dwa procesy serwera z tymi samymi bazami przeszły. Pełny przebieg z FABLE_HANDOFF.md na 103 zestawach trwał 425059,3006 ms. Łącznie 5050, zaliczone 5049, 0 błędów, 1 pominięty test migracji spoza commitu. Niezmieniony SHA, czysty katalog. Obejmuje samoobsługę klienta i okres zgody, poprzedza stronicowanie historii.

Chrome • weryfikacja bilansu obu ról, odczyt 31 syntetycznych wpisów przez chronione konto, Enter na starszych wpisach, fokus na nagłówku i powrót do 30 najnowszych. Powtórzenie z --telefon po poprawce łamania daty zakończone bez błędów. Obie próby z zasobami APK 0.4 i 0.5 oraz zachowanym IndexedDB. Brak rzeczywistego telefonu.

Po dodaniu stron historii i bilansu wykonania. One 120/120, World 10/10, Next 1/1. Mutacje 27/27 w mutacje-ix, 32/32 w mutacje oraz 10/10 w mutacje-akcji. To wyniki selektywne. Pełny przebieg na e8e65f2a nie obejmował tej zmiany.

Import • 4/4 testy reguły i HTTP, w tym odwołanie zgody, limit czasu, korekta i odmowa odczytu. Pierwszy test Chrome nie rozpoznał komunikatu wskutek text-transform: uppercase. Zrzut potwierdził wersaliki, zmieniono asercję na dokładny tekst wyświetlany użytkownikowi. Ponowienie przeszło etap braku kalendarza oraz odczytu testowego planu. Kontrola przygotowania 24/24.

Po integracji podglądu importu • One 124/124, World 10/10, Next 1/1. Wykryte mutacje 31/31, 32/32 i 10/10. Odbiór po restarcie i ponowiona pełna ścieżka Chrome zakończone kodem 0. W World odczyt 42 FPS, 26 m, 10 punktów, bez utraty WebGL w tej próbie. Pełna regresja repozytorium pozostaje przypisana do e8e65f2a.

## Alpha X • pełna regresja f550a5dd6077fa7701c3e4a0996a4a996851d1a8

Świeży klon gałęzi integracyjnej z osobnym cache npm, instalacja 24/24. Próba dwóch procesów z kodami jednorazowymi i odrzuceniem starej sesji przeszła. Pełny przebieg z FABLE_HANDOFF.md obejmował 103 zestawy, 5056 testów, 5055 zaliczonych, 0 błędów, 0 anulowanych i 1 pominięcie (migracja poza commitem, bonus z zegarka). 378057,566 ms. Kod wyjścia 0, końcowy SHA zgodny i czysty katalog. Odrębne próby grup i Chrome powyżej wykonano lokalnie. Brak odbioru fizycznego.

## Alpha XI • kalendarz 1edf50c14d93bea601ac1f84423b7d728415705a

Świeży klon gałęzi z pustym cache npm, instalacja 24/24. Próba dwóch procesów z kodami i nową wersją planu przeszła. Pełny przebieg z FABLE_HANDOFF.md w 427930,4155 ms. 103 zestawy, 5063 testy, 5062 zaliczone, bez błędów i anulowań. Jedno pominięcie dotyczące migracji spoza commitu, bonus z zegarka. Kod wyjścia 0, końcowy SHA zgodny i czysty katalog.

Przebiegi robocze przed zamrożeniem kalendarza • test importu najpierw 409 bez importowania próbki, po dołączeniu importu i właściwej wersji przeszedł. Pierwsze pełne próby Chrome niezaliczone na 19 i 0 m w World. W wyodrębnionej próbie biegów wyścig przy zmianie roli, skorygowano oczekiwanie na właściwy ekran. Ponowienie Chrome z --biegi przeszło, w tym korekta biegu 8 na 10 km przy próbce 4 km, kopia za tydzień, zmiana roli, wpis na dziś i kontrola wiersza dnia. Test przeglądarkowy odbył się w profilu tymczasowym na syntetycznej bazie, osobno od restartu.

Po zmianie kolejki World i powiadomień • kod 0 w Chrome dla pełnej próby, --world i --biegi. Pełna próba obejmuje awarię WebGL przez rozszerzenie testowe, dwie karty, odwołanie zgody, Studio, 500 profili, odczyt 31 wpisów, przerwany zapis offline i przejście zasobów APK 0.4 do 0.5 przy tym samym IndexedDB. Osobny scenariusz --biegi sprawdza oznaczenie wersji oraz ponowne otwarcie dnia. Potwierdzono również odczyt w dwóch procesach przez odbior-restart.mjs.

Osobno One 133/133, World 11/11, Next 1/1. Wykryte mutacje 39/39, 32/32 i 10/10. Zakres obejmuje odrzucanie kolizji wersji, korekty tygodnia, odczyt zmiany i nieblokujące sprawdzanie znacznika GPU.

Pełna regresja kodu odbiorowego 2637a940e5c22705621211224fe9adae2a4e796f w świeżym klonie. Pusty cache npm, 24/24 składniki i ponowienie restartu. W 438340,9695 ms wykonano 103 zestawy, 5066 testów, 5065 zaliczonych, 0 błędów, 0 anulowanych i jedno pominięcie dotyczące migracji poza commitem. Końcowy SHA zgodny i git status czysty. Nie obejmuje późniejszych prac.

Osobny kalendarz i stronicowanie po 2637a940 • One 135/135, World 11/11, Next 1/1. Mutacje 41/41, 32/32 i 10/10. Przeszedł test dwóch procesów i wyodrębniony przebieg Chrome --biegi.

APK 0.6 • pierwsza kompilacja zakończona odmową zapisu R.jar. Ponowienie offline po odrębnej autoryzacji zakończone sukcesem. SprawdzApk.java, API 33, 25 zasobów, 3 pliki DEX, 41 przeskanowanych wpisów. Podpis zgodny z wersjami 0.1 do 0.5. Chrome z zasobami wypakowanymi z APK 0.5 i 0.6, kod 0. Zachowano historię, ocenę i posiłki we wspólnym IndexedDB. Raport po zmianie tygodnia pokazuje 650 kcal w jednym dniu z wpisami. World 26 m, 10 pkt, odczyt HUD 30 FPS, wymuszona pauza po 666 ms i odzyskanie kontekstu. Brak potwierdzenia aktualizacji na telefonie.

Alpha XI • 137/137 One, 11/11 World, 1/1 Next. Pierwszy przebieg mutacji zatrzymał się na dwóch miejscach pasujących do wzorca dziennego makro. Rozdzielono dzień i tydzień, sprawdzono brak danych bez porcji. Ponowienie wykryło 45/45, 32/32 i 10/10. Chrome na zasobach APK 0.5 i 0.6 przeszedł pełną próbę, w tym odtworzenie i zmianę tygodnia. World 26 m, 10 pkt, 30 FPS, największa luka 699 ms. Instalacja na telefonie nadal niepotwierdzona.

World • node one/proba.mjs --meta zakończone kodem 0. Wynik i ograniczenia w PERFORMANCE_REPORT.md. Zrzut widoki/xi-meta.jpg. Próg pauzy bez zmian. Limit testu 310 s dotyczy tylko tej dłuższej ścieżki.

Po a2d298f8 • test starszego formatu początkowo zwrócił 503, bo próbna baza nie miała application_id ani user_version. Odtworzono nagłówek i tabelę zdarzeń wcześniejszego formatu bez osłabiania kontroli. node --test one/terminy.test.mjs 14/14, node one/odbior-restart.mjs kod 0 w trzech procesach na tych samych próbnych bazach. Sprawdzono anulowanie po korekcie, ponowienie po restarcie, odmowę zawodnikowi, przywrócenie 10 001 m i cztery wersje.

Pełna regresja a2d298f83dbc93a299e0d120d779d4fe39b4e74b przed odwoływaniem biegów. Świeży klon jednej gałęzi, pusty cache npm, 24 składniki, osobna próba dwóch procesów. 103 zestawy, 5070 testów, 5069 zaliczonych, 0 porażek, 1 pominięty (migracja poza commitem), 464888,0836 ms, wyjście 0, czyste drzewo. Późniejsze odwołania w osobnym przebiegu Chrome --biegi, kod 0.

Kod odwołań • po pełnym przebiegu a2d298f8 ponownie uruchomiono zestawy One 141/141, World 11/11, Next 1/1 i mutacje 48/48, 32/32, 10/10. Chrome 390 × 844 i 1366 × 940 przeszedł --biegi łącznie z 36 wersjami planu. Zrzut widoki/xi-odwolanie.jpg.

Regresja kodu eeb2b3f7578cc38e397c871ab470af018f25a154 • świeży klon gałęzi z GitHuba, pusty cache npm, 24 składniki, trzy procesy odbioru po restarcie i czyste drzewo. 5074 testy, 103 zestawy, 5073 zaliczone, 0 porażek, 1 pominięty (migracja poza commitem), 0 anulowanych, 418903,6914 ms. Wyjście 0. Po regresji oddzielne narzędzie proba-terminow.mjs przeszło wszystkie cztery liczebności. Git ostrzegł o CREATE TABLE w syntetycznym teście poprzedniej wersji SQLite. Nie jest to migracja publicznego schematu.

Alpha XII • node --test one/terminy.test.mjs 18/18 w tym restart, odmowa i konflikt przy drugim odbiorcy. Pierwszy test Chrome po przełączeniu aktywnej karty stracił formularz zgodnie z polityką prywatności. Ponowienie node one/proba.mjs --biegi w dwóch jednocześnie widocznych oknach przeszło konflikt wersji 36 i 37, ponowny podgląd, zapis do wersji 39 i cofnięcie do 41. Zrzut widoki/xii-kopia.jpg.

Alpha XII • node one/mutacje-ix.mjs wykrył 51/51 mutacji w tym brak kontroli wersji odbiorcy, cofnięcia i duplikatu.

Alpha XII • 12/12 w zestawach zywienie, android i mobilny. Po ujednoliceniu obliczeń 8/8 w żywieniu i ścieżce mobilnej. Chrome --telefon przeszedł na źródłach i na rzeczywistych zasobach APK 0.6 i 0.7 z tą samą bazą IndexedDB. Nowy produkt, przepis 50 g, wpis 150 kcal, 800 kcal w tygodniu po wcześniejszych 650 kcal, cel 2100 kcal i przepis po odświeżeniu. Zrzut widoki/xii-przepis.jpg. Brak próby fizycznej.

APP-005 • node --test one/plan-importu.test.mjs 5/5, node one/odbior-restart.mjs i Chrome --biegi kod 0. Odmowa po wycofaniu zgody, 5000 m na 10 km, 4999 m bez powiązania, 11 km i wycofanie. W interfejsie 4 z 8 km i utrata dopasowania po zmianie planu na 10 km. Zrzut widoki/xii-raport.jpg.

Studio • początkowo test restartu używał sesji przed jej utworzeniem. Po poprawce trzy procesy OK. Sprawdzono duplikat, lukę, odmowę recepcji, wznowienie po pierwszym potwierdzeniu, odrzucenie po końcu i 16 potwierdzeń po drugim restarcie. Chrome --wizyta początkowo przełączał rolę przed zakończeniem odczytu. Po oczekiwaniu na 16/16 kod 0. Zrzuty widoki/xii-wizyta.jpg i widoki/xii-trening.jpg przedstawiają szybkie kliknięcia syntetyczne. Wizyty i klub 17/17.

Podcast Studio • 2/2 odcinek.test.mjs, w tym odmowa, wersje i ponowne otwarcie SQLite. Chrome --podcast wykazał najpierw ucięcie tekstu i fragmenty rekwizytów pomimo obecności tekstu w DOM. Po dopasowaniu obu warstw SVG i siatki ponowiony test granic napisu w dwóch oknach i wizualna kontrola [podglądu](widoki/xii-podcast.jpg) oraz [wyjścia](widoki/xii-obs.jpg). Bez testu OBS i mikrofonu.

Alpha XII • --wizyta po dostosowaniu asercji do widocznych wielkich liter i po kontroli fokusu przeszła 390 × 844, 1080 × 1920 i 2160 × 3840. Po rozszerzeniu weryfikacji sesji i rewizji powtórzono --wizyta oraz --podcast, kod 0. --meta przeszedł na źródłach w trakcie prac przed ostatnią zmianą kontroli sesji. Szczegóły w PERFORMANCE_REPORT.md. Zrzut mety był tymczasowy.

a59996df • świeży klon, trzy procesy OK. Regresja 5080 zaliczonych, 1 błąd, 1 pominięty, 444498 ms. Dwie dodatkowe adnotacje zaczynające się identyfikatorem naruszyły kontrakt 15 pozycji INNOWACJE.md. Po zmianie formatu bez zmian testu zaleznosci.test.mjs 2/2. Skorygowano przypisanie dowodu z NEXT-001 na NEXT-017. Podgląd odbiorców przed cofnięciem po sprawdzeniu relacji, terminy.test.mjs 18/18 i Chrome --biegi kod 0, [zrzut](widoki/xii-cofanie.jpg).

## Alpha XII • fea3f4ad8788fd3f065ce0896c3d2ca8c3e16203

Nowy klon GitHub, pusty cache npm, Node 24.12.0, sprawdzono 24 składniki. Trzy procesy odbioru z ponownym otwarciem danych zakończyły się kodem 0. Polecenie node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs" one/world/test.mjs one/next/test.mjs dało 5082 testy w 103 zestawach. Zaliczone 5081, błędy 0, anulowane 0, pominięte 1 (migracja poza commitem), 438247,7293 ms. Drzewo klonu po teście czyste.

Oddzielne uruchomienia na tych źródłach w katalogu pracy dały One 149/149, World 11/11, Next 1/1. Mutacje w kolejności mutacje-ix.mjs, mutacje.mjs, mutacje-akcji.mjs wykryte 51/51, 32/32 i 10/10. Nie dodawać ich do pełnej regresji. Chrome proba.mjs kod 0. Sprawdzono m.in. odmowę udostępnienia w dwóch oknach, kontrolowaną przerwę World, zapis gry, odzyskanie 8/16, ponowienie i historię offline w dwóch strefach. Szczegółowe próby --podcast, --wizyta, --meta oraz --biegi wykonano etapowo na opisanych wyżej zmianach. Testy źródeł mobilnych w Chrome nie są odbiorem Androida. Odrębne próby archiwalnych APK opisano w ANDROID_BUILD.md.

Alpha XIII • glos.test.mjs oraz odcinek.test.mjs 6/6. Chrome --podcast z symulacją komunikatów systemu, odmową głosu, pauzą, wznowieniem i Stop oraz --wizyta --glos w dwóch rozmiarach pionowych, kod 0. Z wyciszonym wyjściem dwa lokalne głosy systemowe zgłosiły start po 1074 i 198,2 ms, koniec po 6856,6 i 5887,4 ms oraz po osiem granic słów. Pojedyncze próbki. Bez odsłuchu fizycznego, aplikacji OBS i modeli Piper. Nie zmierzono CPU i RAM syntezy na sprzęcie docelowym.

Alpha XVI • 13/13 Android, mobilny i żywienie. Chrome --telefon kod 0 na źródłach i osobno na 26 wypakowanych zasobach APK po przejściu 0.7 do 0.8 z tą samą IndexedDB. Po zmianie 50 na 100 g przepis ma 300 kcal, a historyczna porcja 150 kcal. Tydzień nadal 800 kcal, do porównania makro wszedł jeden dzień. [Widok](widoki/xvi-makro.jpg). Bez próby urządzenia.

Porty • port.test.mjs sprawdza dwie równoczesne instancje na pętli lokalnej oraz odrzucenie żądań i sesji drugiej instancji. odbior-restart.mjs sprawdził trzy procesy z tą samą testową bazą. Próba ręcznego uruchomienia pliku CMD na komputerze odbiorcy pozostaje otwarta.

Coach • okres.test.mjs i plan-importu.test.mjs 7/7. Pierwsze przechwytywanie eksportu w teście przez fetch adresu blob nie powiodło się. Bez zmian CSP Chrome pobrał rzeczywisty JSON do katalogu próby. --biegi zakończony kodem 0, porównano wszystkie pola i nazwę, 4000/8000 m, korekta planu na 10 km usunęła dopasowanie. Ponowiono konflikt i cofnięcie grupowe.

## Kod 28dc04c51d3d851b9f26ff03f6744608a07d2e65

Świeży klon gałęzi z GitHuba, pusty cache npm, Node 24.12.0. Zweryfikowano 24 składniki. Trzy procesy odbioru z ponownym otwarciem SQLite, kod 0. Pełny przebieg z TEST_RESULTS dla Alpha XII powtórzony na tym SHA. Zestawy 103, testy 5090, zaliczone 5089, błędy 0, anulowane 0, pominięte 1 (migracja poza commitem). Czas 481578,7754 ms. Klon po zakończeniu bez zmian.

Oddzielne uruchomienia w katalogu roboczym z dodatkowymi asercjami dla głosu • One 157, World 11, Next 1. Bez porażek. Rozszerzenie testów po zamrożeniu kodu aplikacji • pierwszy przebieg mutacji zatrzymał się na czternastej zmianie. Odrzucenie zera spowodowało RangeError zamiast wymaganego ERR_ASSERTION. Dodano doesNotThrow przy zachowaniu sprawdzenia wyniku 0%. Ponowiony komplet mutacje-ix 70/70, mutacje 32/32, mutacje-akcji 10/10. Aby powtórzyć wszystkie 112 mutacji, użyj bieżącego zestawu testów z gałęzi, nie wcześniejszego zestawu w zamrożonym klonie.

Pełne node one/proba.mjs w izolowanym profilu Chrome po mutacjach, kod 0. Zawiera m.in. odmowę, zmianę zgody w dwóch kartach, rzeczywisty plik raportu JSON, krótki odcinek World z kontrolowaną przerwą oraz scenariusz żywienia po dwóch tygodniach i zmianie strefy. Bez nowej pełnej próby 800 m na tym SHA.

## Coach Pro • 7b8968db

Na kodzie edytora przed rozszerzeniem asercji One 159 zaliczonych, 0 błędów. Po wzmocnieniu asercji terminy 20/20, rejestry 3/3. Chrome --biegi przeszedł dwukrotnie, druga próba sprawdza też przywrócenie ręcznie wpisanych 6 km. Pierwsza seria mutacji zatrzymała się na niewykrytej przerwie po jednym powtórzeniu. Po dodaniu przypadku ze zgodnym dystansem mutacje-ix wykryły 75/75. Restart SQLite w teście kalendarza, odmowa zawodnikowi, kopia grupowa i zmiana tempa bez zmiany dystansu. Kopia odbiorowa 24 składniki, 0 błędów. Ostrzeżenie bramki SQL dotyczy CREATE TABLE w lokalnej SQLite. Bez Supabase. Wynik pełnej regresji 28dc04c5 dotyczy wcześniejszego kodu.

## Regresja df8b03aec399b5094971b9df1e596b14c8f52dfd

Świeży klon jednej gałęzi, pusty cache npm, instaluj.mjs 24 składniki bez błędu, odbior-restart.mjs trzy procesy OK. node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs" one/world/test.mjs one/next/test.mjs. 103 zestawy, 5092 testy, 5091 zaliczonych, 0 błędów, 1 pominięty (migracja poza commitem), 600113,7274 ms. SHA bez zmiany.

## Dodatkowy kod 21fce5c8f04db4831d95f2052a8290dd728d0f6c

Test natychmiastowej odmowy najpierw zatrzymał się na pierwszym pytaniu. Po poprawce głos i odcinek 7/7. Chrome --podcast z symulacją emisji i przytrzymaniem odpowiedzi. Pierwszy Enter bez znaku powrotu karetki w CDP nie zamknął okna. Po podaniu pełnego zdarzenia potwierdzono fokus, Stop, brak spóźnionego napisu i wywołania syntezy, trzeci wpis w dzienniku i cofnięcie zgody próbnej. One najpierw 159/160, dopisek błędnie tworzył szesnastą pozycję rejestru. Po korekcie formatu dokumentu całe node --test --test-concurrency=1 one/*.test.mjs 160/160. Kontrola kopii odbiorowej 24 składniki, 0 błędów. Bez ponownej pełnej regresji po tej zmianie.

## Iron Engine • baza 7b4ea946c5d36f9a74ccc415c59e8e3fb6b8c0af

Windows, Node 24.12.0, nowy klon jednej gałęzi i pusty cache npm. Polecenia w FABLE_HANDOFF z powyższym SHA. Instalacja 24 składniki, 0 błędów. Trzy procesy odbior-restart OK. Pełny przebieg 103 zestawy, 5093 testy, 5092 zaliczone, 0 błędów, 1 pominięcie (migracja poza commitem), 612073,4547 ms. Osobno One 160/160, World 11/11, Next 1/1. Mutacje 75/75, 32/32 i 10/10. Chrome --podcast, --biegi i --wizyta --glos ukończone. Po zdarzeniu dostępności dwa lokalne głosy, 8 granic słów każdy, start po 1370,6 i 485,5 ms. Pojedyncze próby z wyciszonym wyjściem. Nie jest to pomiar słyszalnego dźwięku. Brak sprzętowego testu i uruchomienia aplikacji OBS. Po próbach stan śledzonych plików czysty.

## Iron Engine • dowody według wersji

- 63d8c6cdab616af516731a6008242450a623d61f • pełna regresja w drugim świeżym klonie GitHub na Windows, Node 24.12.0, nowy pusty cache npm, instalacja 24 składniki i 0 błędów. Test trzech procesów SQLite zakończony. 103 zestawy, 5103 testy, 5102 zaliczone, 0 błędów, 1 pominięcie dotyczące migracji poza commitem. 677207,8763 ms. Czysty stan przed i po. Lokalny log w TEMP/one-63d8c6cd-regresja.log.
- 913a334d1aa0cad1477f3a1fe93a358a0cdeb996 • sprawdzenie rewizji SQLite i spójności odczytu. Zobacz PERFORMANCE_REPORT.md. Przed zmianą 11/11, po dodaniu przypadku dwóch równoczesnych połączeń i poprawce 12/12. Testy historii, kart i stanowisk.
- 0d7133ea602247cb7b74f92d1062e31d182a3afe • trzy procesy, One 175/175, World 11/11, Next 1/1. Przed poprawką zmierzone trzy niepowodzenia w terminy.test (w tym test nadrzędny) oraz jeden brak obsługi sezonu w okres.test. Po poprawce 33/33 terminy, okres i plan-importu. Chrome --biegi podczas przygotowania commitu potwierdził odrzucenie starej wersji, filtrowanie sezonu, pełną zawartość obu pobranych plików JSON i brak przepełnienia na 390 i 1366 px. mutacje-ix wykryły 89/89, ale w trakcie tej ostatniej próby rozpoczęto zmiany żywienia w katalogu roboczym. Wyniku mutacji nie przypisujemy do nieruchomego SHA.
- 59a42ab1dc677853ea913cdeba3920d7c3bdd430 • źródła Android i historia energii. W trakcie pracy nad tym kodem przed dodaniem obliczenia nie przeszedł nowy test porównania energii. Po zmianie zywienie, mobilny i klub 21/21. Chrome --telefon na przygotowanych zasobach, test polskiej północy w dwóch strefach, wymuszony abort transakcji, odtworzenie i sprawdzenie 650 + 150 kcal, 150 kcal w dniu z celem, przejście do pustego okresu i powrót. Bez próby na Samsungu.

Android 0.9 • build offline 59a42ab1dc677853ea913cdeba3920d7c3bdd430, 2 840 765 B, f6192c2e384047d94c70f53b54e5a9c93dec9be3284d64eab28e798f82aad041. SprawdzApk i porównanie podpisów OK. Chrome --telefon z rozpakowanymi zasobami 0.8 i 0.9 kolejno w jednym profilu przechodzi, również po odświeżeniu i zmianie tygodnia. Szczegóły w ANDROID_BUILD.md. Nie potwierdzono instalacji ani uruchomienia na telefonie.

Próba pełnej regresji 59a42ab1dc677853ea913cdeba3920d7c3bdd430 • w płytkim klonie przeniesiono niezmienione zależności Next i Three z czystej kopii, ale wykonano tylko przygotuj.mjs. Kontrola 24 plików i próba trzech procesów przeszły. Pełny przebieg 5106 zaliczonych, 2 błędy, 1 pominięcie, 631576,1753 ms. Inwentaryzacja zgłosiła brak obiektu 08ee2340. Po uruchomieniu standardowego node one/instaluj.mjs pobrano oba obiekty historyczne i node --test one/inwentaryzacja.test.mjs zaliczył 2/2 na niezmienionym kodzie. Nie sumować tych wyników jako zielonej regresji.

World • node --test one/world/test.mjs 12/12, Chrome --world kod 0 przy wymuszeniu opóźnienia i utracie WebGL. Chrome --meta pierwsza próba kod 1, druga po poprawce pomiarów kod 0. [Meta](widoki/iron-meta.jpg) i [pauza](widoki/iron-pauza.jpg). Szczegóły w PERFORMANCE_REPORT.md.

## Nightshift • Windows, Node 24.12.0, Europe/Warsaw

- 4cefeef5157db8bf39b88fbd49e411a4579cd3bc • świeży płytki klon z osobnym pustym cache npm, instaluj.mjs i próba trzech procesów. Pełne polecenie z FABLE_HANDOFF.md, 5110 testów w 103 zestawach, 5109 zaliczonych, 0 błędów, 1 pominięty z powodu migracji spoza commitu. Czas 482856,1111 ms. Kod wyjścia 0. Lokalny log w katalogu TEMP, one-4cefeef5-regresja.log.
- 7e505e6bb0d4cda2fcb66f2798406b5f3a0513d5 • zmiana tylko prób odbiorowych. Trzy procesy z nową autoryzacją i ponownym odczytem bazy, poprawny kod wyjścia. Kolejno One 179/179, World 12/12, Next 1/1. mutacje-ix.mjs wykrył 89/89 zmian na czystej wersji. Nie jest to ponowna pełna regresja.
- Weryfikacja historycznych danych testowych obejmuje wcześniejsze cele odcinka po zmianie planu i porcję 150 kcal po zmianie przepisu. Osobno siedem dni przez przełom roku, 1300 kcal zapisanych porcji i suma ustawionych celów 14400 kcal. Są to dane syntetyczne. Sprawdzono też odrzucenie publikacji po upływie 1800000 ms, ponowienie z nową sesją i zachowanie decyzji realizatora w SQLite.

Kopia odbiorowa f9948c21052e8afd4f98e55477b762fea1844eae • zamroz.mjs 24 składniki bez błędu. W tej kopii node one/proba.mjs kod 0 w Chrome, m.in. dwie karty, odtworzenie IndexedDB i zapis World po wymuszonym przestoju.

## CP-05 i APP-004 • ochrona raportu po zamrożeniu kopii

Kod 65f8ad714a6be906ff3e0310ae31b4fc31340acc. Niespójna projekcja mogła wykazać tę samą aktywność w dwóch jednostkach. Odtworzono w teście kontraktu, bez dowodu takiej ścieżki przez zwykły import. Przed poprawką nowa asercja nie wykryła oczekiwanego wyjątku. Teraz raport odrzuca podwójny identyfikator planu, powtórzenie pary dostawcy i ID wykonania oraz niepełny klucz. Dopuszcza te same numery u różnych dostawców po rozstrzygnięciu duplikatu. Zakres VERIFIED dla tej walidacji. 41/41, odbior-restart.mjs i Chrome --biegi zakończone kodem 0. Nie powtarzano pełnego przebiegu na tej poprawce. Odtworzenie w czystej kopii z zależnościami

```powershell
git switch --detach 65f8ad714a6be906ff3e0310ae31b4fc31340acc
node --test --test-concurrency=1 one/plan-importu.test.mjs one/korekta-importu.test.mjs one/terminy.test.mjs one/okres.test.mjs one/dziennik.test.mjs
node one/odbior-restart.mjs
node one/proba.mjs --biegi
```

## Nightshift • plan i ręczne odcinki

Baza a0ae2efba15926c83bbee9601d97d2eebf6df377 • 41/41 testów raportu, terminów, dziennika i importu. Trzy nowe próby pomiarów nie przechodziły bez implementacji. Po zmianie 28/28 z kalendarzem. Chrome --biegi kod 0, zapis i korekta na 390 px, sprawdzenie wcześniejszej wartości w roli trenera. Pierwsze uruchomienie rozszerzonego odbior-restart.mjs zatrzymał błąd składni w teście. Usunięto kolizję nazwy i powtórzono próbę. [Zawodnik](widoki/noc-pomiar.jpg) i [trener](widoki/noc-analiza.jpg).

6cf7197f8c3b8c230b049d31246638e0246932ed • restart OK. One 182 zaliczone, 1 błąd formatu rejestru innowacji. Przebieg zatrzymany przed World, Next i mutacjami. Dwie dodatkowe próby spóźnionej odpowiedzi przed poprawką także nie przeszły. Po przywróceniu kontroli i poprawie formatu 9/9.

5be440ed1213fae6f2ed44a8333e051517dd61ea • świeża kopia repozytorium i pusty cache npm, Windows Node 24.12.0. node one/instaluj.mjs, 24 składniki bez błędu, node one/odbior-restart.mjs zaliczony na trzech procesach. Pełny przebieg z FABLE_HANDOFF.md 5118 zaliczonych, 0 błędów, 1 pominięta migracja spoza commitu. 103 zestawy, 1335154,2583 ms. Log w TEMP one-5be440ed-regresja.log. Późniejsze zmiany listy oczekujących poza tym zakresem.

be5fd45614bfb8c37435e6b2093b0bfb433f4e6e • 189/189 One, World 12/12, Next 1/1, trzy procesy OK. Przebieg mutacji zatrzymany na piątej zmianie. Podwójny zapis wymusił odmowę SQLite, a test wymagał kontrolowanego błędu asercji. Dodano jawne doesNotThrow i porównanie całej odpowiedzi na ponowienie. Przed kodem kolejki 6/6 testów wizyt, z nowymi przypadkami 2 błędy. Po zmianach 36/36 testów kontrolnych, Chrome --wizyta --kolejka przeszedł przed i po poprawie komunikatu. [Kolejka](widoki/noc-kolejka.jpg).

9f16e3033aa88940b0fd34845f5bdd350d816387 • kod 0 w Chrome --podcast z symulacją głosu i opóźnionym potwierdzeniem okna, trzy procesy, One 190/190, World 12/12, Next 1/1, mutacje-ix 101/101. Przed poprawką asercja okna OBS nie przeszła. Brak potwierdzenia źródła tej konkretnej awarii. Fizyczny OBS i odsłuch pozostają poza zakresem.

0f09c90c464b61b2e49a98693237af8ddda4d115 • Windows, Node 24.12.0. Chrome --pokaz po poprawce przeszedł, glos i pokaz z rejestrem 16/16. Pełny przebieg z lokalnego worktree mimo czystego git status zakończył się wynikiem 5121 zaliczonych, 6 błędów, 1 pominięty w 953357,7802 ms. TEMP tmp8422.tmp. Skanery 123, 213, 214, 395, 420 i 484 widziały również kopie one/.odbior oraz lokalne pliki binarne poza indeksem, m.in. sqlite. Nie kasować kopii. Nowa kontrola node one/regresja.mjs wyprowadza kod poza katalog źródłowy bez zmiany asercji.

c7ee6c8cc5e343efa5ee67ce892633566d2e3afe • 15/15 głos i karty, Chrome --podcast kod 0. Symulacja po pauzie otrzymała spóźnioną zgodę po Stop. Brak kolejnego wznowienia. cfcccd6ef42aaa0e9b37f0ac881018591db7a462 • 30/30 pomiary i terminy. Chrome --biegi kod 0, po korekcie 207 s/km, w historii także 211 s. Zrzut widoki/noc-seria.jpg.

d98d197fac7bfd690776a30c1d60ef0af5a158ac • node one/regresja.mjs, Windows Node 24.12.0. TEMP bm-gate-NEKcgj, log tmp4DE3.tmp. Nowy lokalny klon z obiektami Git współdzielonymi na czas próby, 24 składniki sprawdzone bez pobierania, trzy procesy SQLite, 103 zestawy. Z 5132 testów zaliczono 5131, 0 błędów, pominięto migrację spoza commitu. 2053143,7644 ms czasu ściennego. Kontrola SHA i czystości po próbie przeszła. Sześć poprzednich odmów już nie wystąpiło. To przebieg sprzed dodania odczuć po biegach.

2b9076c82c83562ec98e198b8b5f51df682193cb • wersja odbiorowa nocna. Windows, Node 24.12.0. node one/odbior-restart.mjs kod 0 na trzech procesach, w tym ponowienie zapisu odczuć i odczyt archiwalnej wersji przez obie role. node --test --test-concurrency=1 "one/*.test.mjs" 201/201. Osobno World 12/12, Next 1/1, node one/mutacje-ix.mjs 106/106. Po zmianie obliczeń poprawiono wzorce obu granic tempa i rozróżniono rewizję oceny i pomiaru. Przed implementacją oba nowe testy oceny nie przechodziły. Chrome --biegi przed commitem kod 0 na tych zmianach. [Udostępniona ocena](widoki/noc-odczucia.jpg). Główna próba Chrome z osobnej kopii 2b9076c82c83-BuBMnE kod 0. Zawiera próbę ról, odwołania zgody, 31 wpisów, 26 m gry i zapis wirtualny, wejście do studia, offline oraz dwa tygodnie posiłków. Logi w TEMP tmp2AFE.tmp i tmp45E.tmp. Nie zalicza pozostałych kryteriów sprzętowych.

2b9076c82c83562ec98e198b8b5f51df682193cb • Chrome --meta na kopii odbiorowej kod 0, pełna trasa z powtórką i sprawdzeniem zapisu wyniku. TEMP tmp1BD4.tmp. Szczegóły w PERFORMANCE_REPORT.md.

ae3a8cdb5ce7f133bf85c2371994e4558497d369 • osobny lokalny klon TEMP bm-gate-PrJI6O, Windows Node 24.12.0, log tmpFE1.tmp. Z 5136 testów w 103 zestawach 5135 zaliczonych, 0 błędów, 1 pominięty. Czas ścienny 3890516,187 ms z przerwą środowiska. Kontrola 24 plików, trzy procesy SQLite i stan Git po zakończeniu bez błędów. Przed commitem 17/17 prób uprawnień, odczuć i odpowiedzi, Chrome --biegi dwukrotnie kod 0. Zmiany etykiet i Androida są późniejsze.

0.10-local • 2b31f415b4083822b80dcc42cd131b59c2000c68 • run.biegamy.one.lab, kod 10, API 28–35 (min i target), 2 842 089 B, SHA-256 bd5d0ff04e8768eaec6e46a4dbf5a9a435d16e92b39e95d0d147054f03d74c50. SprawdzApk, zipalign i apksigner • manifest, uprawnienia, v2 także dla API 33, zgodność certyfikatu z 0.9, trzy DEX 039, 42 wpisy, 26 zasobów, bez bibliotek natywnych. Chrome --telefon na wypakowanych assets 0.9 i 0.10 w jednym profilu (BM_POPRZEDNIE_APK oraz BM_ZASOBY_APK). IndexedDB zachowuje sesję, zmianę tygodnia i korektę etykiety, suma tygodnia 800 kcal. Bez próby instalacji. Przed commitem 21/21 testów celowanych. Na tym SHA trzy procesy SQLite przeszły, zestaw One wykrył brak odsyłacza noc-etykieta-po.jpg w APP-008. Ponowna generacja zmieniła tylko odsyłacz, test macierz.test.mjs 1/1.

bc345e36a7e899db2a300070af8c9ba99eaf8120 • Windows, Node 24.12.0. node one/regresja.mjs, lokalny klon TEMP bm-gate-ub1HCT z współdzielonymi obiektami Git i lokalnymi zależnościami. 24 składniki, trzy procesy SQLite, 5138/5139, 0 błędów, 103 zestawy, pominięto test bonusu z zegarka (migracja poza commitem). 1 207 691,5459 ms czasu ściennego. Kontroler utracił połączenie, odebrano kod 0 z dotychczasowego procesu i końcowy SHA z tmp336C.tmp. Osobno One 205/205, World 12/12, Next 1/1, mutacje 111/111. Nie sumować. Chrome node one/proba.mjs na kopii odbiorowej kod 0, tmp2423.tmp.

0ed58e5f2b3a353b7caa7712359c5f91d81adf23 • NUT-02. Na poprzednim kodzie test po cofnięciu daty zwracał [80,50,180] zamiast [90,60,250]. Po zmianie 15/15 (zywienie, android, macierz), odbior-restart.mjs OK. Przed commitem 13/13 mutacji grupy zywienie.test.mjs. Chrome --telefon najpierw błąd testu na niezainicjalizowanym formularzu (tmpB84F.tmp), po oczekiwaniu na zapisany produkt kod 0 (tmpC903.tmp). Próba źródeł, bez APK. Bez pełnej regresji po tej zmianie.

494f09a139207057347c09e56860fd03e88a073e • Trust Chain, Windows Node 24.12.0, node one/regresja.mjs. Nowy lokalny klon TEMP bm-gate-uadWNa z lokalnymi zależnościami i obiektami Git. 24 składniki OK, trzy procesy SQLite, 5146/5147 w 103 zestawach, 0 błędów, 398339,1546 ms. Pominięta migracja bonusu z zegarka poza commitem. Przyrost o 8 względem bc345e36 (5138/0/1). Osobno One 213/213, World 12/12, Next 1/1. Mutacje podstawowe 32/32 i akcji 10/10. Dwa przebiegi mutacje-ix przerwane ETIMEDOUT (tmp3074.tmp i tmp327D.tmp). Przerwy zegara Windows, przyczyna niepotwierdzona. Bez zwiększania limitu.

Chrome przed zatwierdzeniem • pierwsza próba przejścia do pomiarów nie wyświetliła tempa. Tablica lista przesłaniała pomocniczą funkcję formularza. Po zmianie nazwy i oddzieleniu odczytu od edycji --biegi przeszedł wraz z 31 wiadomościami. Pierwsza próba obciążeniowa uzyskała 409 na powtórzeniu identycznego planu. Poprawiono generator tak, aby naprawdę zmieniał datę. Bramka Git zablokowała usunięcie wyzwalacza w teście. Zamiast usuwania obiektu zastosowano osobne bazy błędu i brakującej odpowiedzi.

Trust Chain • ta sama wersja w bm-gate-uadWNa, node one/mutacje-ix.mjs bez zmian limitu wykrył 116/116 (tmp921F.tmp). Chrome --biegi na tym klonie przeszedł, tmp8556.tmp. Osobno sprawdzono 31 wpisów rozmowy i powrót z archiwum. Próba dwóch sesji otwierających jednocześnie odpowiedź korzysta z HTTP w odbior-restart.mjs. Testy spóźnionych danych używają rzeczywistej usługi i funkcji api w środowisku testowym Node. Nie zmierzono czasu synchronizacji widocznych kart na różnych urządzeniach.

Chrome w klonie 494f09a139207057347c09e56860fd03e88a073e • domyślna próba tmpDB56.tmp i --wizyta --glos tmpB807.tmp zakończone kodem 0. Historia, odzyskanie po 8/16, żywienie, Studio OS, World i powrót do logowania. Dwa lokalne polskie głosy, callbacki dla 8 słów, przeglądarka wyciszona. Nie oceniano brzmienia. Dodatkowa próba odmowy transportu z FABLE_HANDOFF.md w kopii roboczej również zakończona kodem 0.

CP-04 • start a2922be3556f77bf35318d7b9a43807f165388a0, bazowe 25/25. Windows, Node 24.12.0. Pełny przebieg w świeżym klonie lokalnym z kontrolowanym przeniesieniem zależności, bez samodzielnego pobierania. b1f2feb547d2473924b5104b2cec89100f516ef3 dał 5155/0/1 w 647902 ms (tmpB8AF.tmp). Późniejszy test prywatności wykrył problem opisany w SECURITY_AUDIT.md. 77c65285afcc6cd5609e61eb452cf66afdefa431 po naprawie dał 5159/0/1 w 558434 ms (tmp58CA.tmp, bm-gate-DDu3mb). 24 składniki, trzy procesy i kod zakończenia 0. Pominięto test bonusu z zegarka z powodu migracji poza commitem. Wyniki łączne, bez potwierdzenia urządzeń. Poprzedni pełny Trust Chain 494f09a1 miał 5146/0/1.

Pierwsza próba Chrome nie czekała na kontrolkę FIT, druga iteracja biblioteki wykryła brak fokusu daty podczas blokady formularza. Po poprawkach Chrome --biegi --fit przeszedł na kodzie 77c65285afcc6cd5609e61eb452cf66afdefa431 przed commitem, z kontrolą odmowy przed udostępnieniem i z nowym planem po odpowiedzi. Pierwsze mutacje na 3d474184 przerwało niejednoznaczne wystąpienie warunku końca miesiąca. Zakresy nazwano osobno i dodano niezależną mutację granicy.

Christmas Legacy • odbiór kodu 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba • Windows, Node 24.12.0, Europe/Warsaw. node one/regresja.mjs, lokalny czysty klon bm-gate-7AgUYd, tmp601A.tmp. Kontrola 24 składników bez błędów, trzy procesy odbioru SQLite, 5162 zaliczone / 0 błędów / 1 pominięty z 5163, 103 zestawy, 585233 ms. Pominięty scenariusz dotyczy migracji bonusu z zegarka poza commitem. Kopia korzystała z przygotowanych zależności lokalnych, nie sprawdzano pobrania od zera. W tej samej kopii kolejno Chrome --biegi --fit, --cykl, --biegi i --wizyta --kolejka, wszystkie z kodem 0. Wersja 43 oraz nowa 44 w próbie FIT, odmowa przed udostępnieniem, odpowiedź, zmiana licznika, miesięczny filtr. Cykl z pominięciem tygodnia, rezerwacja, anulowanie pustego terminu, powrót klienta. Próba ręcznych odcinków, kolejka i 16 ruchów po wznowieniu. Zrzuty powstały w kopii roboczej podczas implementacji, osobne przejścia w klonie potwierdziły asercje.

Studio • pierwsze dwie próby cyklu przed implementacją zakończone błędem. Po zmianie mechanizmu wykryto błąd kolejności inicjalizacji podczas ponownego otwierania oraz błędne oczekiwanie kodu 400 dla obcej organizacji. Zachowano właściwą odmowę 403. Trzecia próba wykazała utratę historycznej godziny po zmianie wzoru. Zdarzenie zawiera teraz parametry z chwili utworzenia. 17/17 prób cyklu, wizyt i stanowisk przed commitem, ponownie w pełnym zestawie. Wynik 124 wykrytych mutacji z kopii roboczej podczas pracy nad Studio nie ma przypisania do pojedynczego SHA.

Po zamrożeniu aplikacji dodano niezależny skrypt odbior-zrodel.mjs. Uruchom go w kopii dokumentacyjnej. Przeszedł na modułach 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba. Bez połączenia z dostawcami. Ten skrypt nie jest wliczony do pełnego przebiegu.

Niezależne ponowienie node one/mutacje-ix.mjs w bm-gate-7AgUYd na 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba wykryło wszystkie 124 mutacje. Wśród nich prywatność FIT, stara wersja zapisu, kolejność i granica tolerancji, tempo ważone oraz ostatni dzień miesiąca. To jeden zestaw mutacyjny. Nie doliczono historycznych wyników pozostałych skryptów.

## CP-04 • po zamrożeniu • 44b9f9d492a0229bb2bde6ed23127698ae13404c

Windows, Node 24.12.0. Na tym SHA 58/58 testów celowanych, odbior-zrodel i odbior-restart OK (trzy procesy, dwie karty FIT, zmiana tygodnia i izolacja). Chrome na kodzie bezpośrednio przed commitem ze zrzutem serii przeszedł --biegi --fit. Zrzut po wymuszonym przewinięciu przez test zasłaniał pierwszą linię raportu. Po usunięciu przewinięcia test sprawdza widoczność naturalnie ustawionego podsumowania. Przed poprawką CP04-HR-02 na 047bbfaf test raportu zwracał +154 ud./min zamiast braku porównania. Po poprawce testy obejmują brak tętna, lukę w numeracji i +2 ud./min dla kolejnych odczytów. Syntetyczny FIT i profil Chrome, bez kwalifikacji zegarka. Pełny przebieg nadal dotyczy 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba.

```powershell
git rev-parse HEAD
git status --short
node --test --test-concurrency=1 one/plan-importu.test.mjs one/lapy.test.mjs one/wzorce.test.mjs one/pomiar-biegu.test.mjs one/karty.test.mjs one/cykl.test.mjs one/stanowiska.test.mjs one/wizyty.test.mjs
if($LASTEXITCODE){exit 1}
node one/odbior-zrodel.mjs
if($LASTEXITCODE){exit 1}
node one/odbior-restart.mjs
$env:BM_CHROMIUM='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA='1'
$env:BM_ZRZUT='bez-zapisu'
node -e "const s=require('node:net').createServer();if(require('node:os').freemem()<360000000)process.exit(2);s.listen(0,'127.0.0.1',()=>s.close())"
if($LASTEXITCODE){exit 2}
node one/proba.mjs --biegi --fit
```

Rozszerzony node one/mutacje-ix.mjs na kodzie 44b9f9d492a0229bb2bde6ed23127698ae13404c z pięcioma nowymi mutacjami w skrypcie z tego samego commitu co ta notatka wykrył 129/129. Nowe próby obejmują przerwy, rozstęp tempa, dwa błędy tętna i utratę równorzędnych możliwości.

## 20fec08893715b7343738e743dc9f98570690154 • korekta wskazanego wpisu

Windows, Node 24.12.0. Na kodzie przed zapisem commitu 17/17 prób dziennika, podglądu planu i korekt, Chrome --biegi --fit na lokalnych próbkach z zapisem ekranu. Po commicie node one/regresja.mjs utworzył nowy lokalny klon bm-gate-TibYNH z kontrolowanym przeniesieniem zależności. Nie pobierano ponownie z rejestru. Kontrola 24 składników bez błędów. Otwieranie SQLite przez trzy procesy OK. 5166 zaliczonych, 0 błędów, 1 pominięty z powodu migracji bonusu z zegarka poza commitem. 103 zestawy, 689016 ms. Log lokalny tmp23EF.tmp. Na końcu sprawdzono SHA i czystość kopii. Wobec 6ce038e2 cztery dodatkowe zaliczenia. Mutacje 129/129 dotyczą wcześniejszego kodu 44b9f9d4. Wyników nie dodawano do siebie.

World po bramce. --world na 20fec08893715b7343738e743dc9f98570690154 przeszedł, --meta zakończył się błędem na 706 m. Na zmianie d6ce3e3ccfae936cde653f7fb2e37cecce51a389 początkowo brak funkcji śladu w nowym teście, po implementacji HTTP 503 z powodu rozbieżności przypiętych skrótów dwóch zmienionych modułów. Sprawdzono poprzednie skróty z Git i zaktualizowano tylko te dwa wpisy w wersje.json. Ponownie 13/13 i Chrome --world OK. Nie zmieniano progu pauzy. Próby sprzętowe pozostają otwarte.

Na d6ce3e3ccfae936cde653f7fb2e37cecce51a389 ponowienie Chrome --meta przeszło, 800 m, 660 pkt i powtórzenie z dwoma wpisami historii. Pełny przebieg 5166/0/1 dotyczy 20fec08893715b7343738e743dc9f98570690154, sprzed zmiany diagnostyki World.

## Tea Spill • d9e2d3dafc85f336e82ba7c937fa277f592e64f5

Windows, Node.js 24.12.0. Świeży klon lokalny ze współdzielonymi obiektami Git i kopiowaniem przypiętych zależności z weryfikacją. Bez nowej instalacji z rejestru. Kontrola 24 składników bez błędów. Trzy procesy HTTP i SQLite, w tym ponowienie importu z dwóch kart, historia, odpowiedź i powiadomienie po restarcie. Pełny przebieg 5174 zaliczone, 0 błędów, 1 pominięty (migracja gry poza commitem), 103 zestawy, 475,15 s. Względem 20fec088 przybyło osiem zaliczonych testów. Wynik zbiorczy obejmuje starszą aplikację, One, Next i World.

Osobno 74/74 testów celowanych i 132/132 wykrytych mutacji. Wstępnie brak podstawionego SHA zatrzymał skrypt przed mutacjami. Sprawdzenie tymczasowego repozytorium spod innego użytkownika Windows zostało odrzucone. Bez zmian zaufania Git ponowiono kontrolę w kontekście właściciela klonu. Uruchomienia bez wymaganego zapasu RAM zatrzymano przed otwarciem Chrome. Test źródeł odróżnia 13 okrążeń od 12 splitów, kilometr 5 w 285 s, drugie powtórzenie w 206 s. Próbny dzień studia, 5 wizyt i 5 stanowisk, 4 otwarcia SQLite (276, 262, 135, 21 ms), plik 16 384 B.

Chrome --biegi --fit i --biegi --fit --gpx przeszły. Zapisy, korekty, numer ręcznego przypisania, prywatna ocena i odpowiedź, stare okno i wycofanie dostępu. Chrome --cykl i --wizyta --kolejka przeszły, w tym wznowienie, 16 ruchów i jedno wejście. Restart i awaria to próby usługi oraz SQLite, oddzielne od Chrome. Chrome --world przy pierwszym uruchomieniu z klonu nie przeszedł asercji gotowości przycisku Start w proba.mjs. Wcześniejszy lokalny sukces nie zastępuje tego wyniku. Ślad trasy w PERFORMANCE_REPORT.md. Instrukcja odtworzenia w TEA_SPILL.md. Dokumentacyjne zmiany macierzy sprawdzono oddzielnie (3/3).

## Po zamrożeniu Tea Spill • b219bbf83e28ec875d963a1289c6971f0ff9d657

JOURNAL-PAIR • błędny podgląd po cofnięciu decyzji. Przed zmianą w porównaniu wyświetlał się pierwotny dystans mimo korekty, w oczekującym wpisie brakowało stanu. Reprodukcja w korekta-importu.test.mjs. Pierwsze uruchomienie rozszerzonego testu wykazało brak pola stan. Przy wydzielaniu wspólnej funkcji testy wykazały nieprawidłowe odwołanie do wersji. Po naprawie 27/27, następnie 2/2 z dodatkową próbą wycofania po restarcie. Chrome przed commitem i w czystym klonie po commicie potwierdził oba dystanse i ponowną decyzję oraz dalszy przepływ FIT. [Zrzut porównania](widoki/tea-porownanie.jpg). Próba WWW korzystała z pamięci. Trwałość obu źródeł i zgody sprawdzono w usłudze.

Na tym SHA, osobny klon lokalny, Node 24.12.0 Windows, 24 składniki OK, restart 3 procesów OK. Pełny zestaw z --test-concurrency=1, 5174 zaliczone, 0 błędów, 1 pominięty test migracji gry, 103 zestawy, 1021,8 s. Po ograniczeniu równoległości kontrola pamięci pozwoliła uruchomić testy. Stan Git czysty. Dwa dodatkowe eksperymenty w pamięci, oba wykryte przez korekta-importu.test.mjs (ERR_ASSERTION). W platforma.mjs podano pustą listę do poPoprawkach, w dziennik.mjs pominięto negację stanu aktywności. Pełne 132 mutacje i oddzielne próby Chrome GPX, Studio i World dotyczą d9e2d3da. Nie przenosimy ich na nowszy SHA.

Fable Fix • 2d3b5e695c73b8b3f67ea52863b6333bbfcf0876 • oddzielny klon lokalny Windows Node 24.12.0. Pełny zestaw sekwencyjnie 5177/0/1, celowane 54/54, mutacje 132/132, 27 składników, trzy procesy SQLite, Chrome FIT, telefon WWW, klub, dwie mety. Pierwsze podejście Chrome FIT zatrzymane przed startem przez kontrolę RAM. Oddzielny SHA dla Pages. [Szczegóły](FABLE_FIX.md).

Dziennik • 27025352e2deaca9ddb41bed6adccdb2f54ca938 • Windows, Node 24.12.0, Chrome 159.0.8154.112. 69 testów celowanych, 27 składników, trzy procesy SQLite. Przed poprawką oba nowe testy korekt nie przeszły, a odrębna próba wykazała brak odrzucenia zapisu po zmianie zgody podczas oczekiwania. Pierwszą próbę kwalifikacji wstrzymał próg RAM. Katalog roboczy dał 5173/6/1. Kontrole 123, 213, 214, 395, 420, 484 skanują też starsze kopie pod one/.odbior lub lokalne binaria, w tym one/serie-lokalne.sqlite. Bez kasowania danych i bez zmiany asercji świeży lokalny klon tego samego SHA dał 5179/0/1 w 742 s (103 zestawy, pominięta migracja gry). Mutacje 32/32 oraz 132/132, Chrome --biegi --fit i pełna próba klubowa OK. Wymuszona pauza gry po 699,5 ms. Dwie pełne trasy poniżej odnoszą się do 2d3b5e69. [Odbiór korekt i Fable Fix](FABLE_FIX.md)

Android • [0.11-local](ANDROID_RC_11.md) • 8365ede9fb97c5b86a22bf6793e05306f425bba1 • dwie zgodne kompilacje offline, 26 zasobów, certyfikat jak w 0.10, 8/8 testów, Chrome na assets. Instalacja, aktualizacja i trwałość na Samsungu wymagają telefonu. Convergence RC1 bez potwierdzonego SHA.

[P0 • Samsung 13](ANDROID_P0.md) • BLOCKED od 0.11, kod 8365ede9. Zgłoszenie właściciela powtórzone. Statyczny odbiór pliku nie ustala przyczyny. Brak ADB i wyniku Package Managera. Wydania wstrzymane. Testy Android 10/10 z syntetycznym filtrem kodów.


Android • 7c11b52e71394790bdf1aa056a1e99ca6735127d • Windows, Node 24.12.0, node --test --test-concurrency=1 one/android*.test.mjs • 21/21, bez pominięć. --przygotuj dla 1 i 0 wygenerował 26 zasobów. --sprawdz wykrył brak Platform 36. Odczyt historyczny na Samsungu API 33 opisuje [diagnoza](SAMSUNG_WERYFIKACJA.md). Brak próby budowania, podpisania, udostępnienia i instalacji RC.

Próba procedury PLAY_INTERNAL.md na zwykłym ZIP z wygenerowanych zasobów potwierdziła zgodność 26 plików i odrzucenie po zmianie bajtu index.html. Sprawdzono składnię trzech bloków PowerShell. Brak weryfikacji rzeczywistego AAB.
