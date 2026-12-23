# PR 9 • odpowiedź po audycie

Stan Alpha. [Odtworzenie](INSTALACJA.md) • [macierz](MACIERZ.md) • [raport](TEST_RESULTS.md). Podstawą były trzy ustalenia przekazane przez właściciela. Wnioski dotyczą wyłącznie lokalnych kont próbnych.

## HIGH • HTTP 503 w World

**Odtworzenie.** W płytkim klonie b953f7e1 bez katalogów autora uruchomiono lokalny serwer z one/serwer.mjs. Sprawdzono rzeczywiste GET na 127.0.0.1. Ten eksperyment pomijał przygotowanie zależności, żeby rozdzielić przyczyny. Nie znamy stanu cache ani kolejności poleceń u audytora.

Stan kopii | /world/index.html | /world/three.module.js | /next.html
---|---:|---:|---:
Bez przygotowania | 503 | 503 | 503
Po npm ci z pustym cache i pobraniu obiektu Git | 503 | 200 | 503
Po odtworzeniu plików Next | 200 | 200 | 200

**Przyczyna.** Strona gry osadza postać z przypiętego Next. Sama instalacja Three.js nie przygotowuje tego szablonu. Poprzedni serwer mógł zamaskować brak plików przez odczyt sąsiednich worktree. Obecność .world01 nie jest konieczna do poprawnego startu.

**Zmiana 7a447a73.** Wyłącznie lokalne ścieżki w one/world i one/next-lokalny, dwa obiekty Git pobierane po pełnym SHA, bez ruchomej głowy PR. npm ci z lockfile i wyłączonymi skryptami. Sprawdzenie SHA-256 tekstu po normalizacji CRLF oraz surowych bajtów logo, wersji i kopii licencji MIT Three.js. To kontrola jednego pakietu, bez oceny praw do wszystkich materiałów. Brak pliku zatrzymuje sprawdzenie startowe z nazwą i instrukcją. Bezpośrednie wejście techniczne serwer.mjs może nadal zwrócić 503.

**Odbiór.** Dwa oddzielne klony HTTPS z GitHuba, depth 1, nowe katalogi, własny nieistniejący wcześniej npm_config_cache, bez katalogów autora. W obu instalator wykonany dwukrotnie, za każdym razem 23 zgodne składniki i 0 błędów. Wszystkie trzy GET zwróciły 200.

SHA | One | World | Next w One
---|---:|---:|---:
7a447a73 | 77/77 | 8/8 | 1/1
406daad9 | 84/84 | 8/8 | 1/1

Na świeżej kopii 7a447a73 Chrome headless z nowym profilem wykonał proba.mjs do końca. Scenariusz obejmuje kalendarz, prowadzenie obu serii, Next, rzeczywistą ramkę 3D, napęd symulowany, Stop i potwierdzony zapis wyniku wirtualnego w profilu. Żądania widoku sprawdzano pod kątem wyjścia poza serwer lokalny. Test Next dotyczy Body, bez pełnej regresji osobnego PR 7. Brak pomiaru sprzętu docelowego i testu fizycznych czujników.

## MEDIUM • odznaki

**Weryfikacja.** Powtórzenie przyznania było chronione unikalnością. Stary wiersz nie wyjaśniał pochodzenia i zmian. Brak podstaw, by po zmianie trenera unieważnić prawidłowy wynik.

**Zmiana f40b4d8c.** W lokalnej bazie jedno pierwsze przyznanie na organizację, konto i identyfikator. Dziennik dopisuje źródło, SHA reguły, datę próby, rewizję, status i powód unieważnienia w tej samej transakcji. Wycofanie zgody lub dostępu nie zmienia historii. Bez danych źródłowych pozostaje poprzednia ocena. Zmiana podstawy w danym oknie nie odbiera innej podstawy. Widok pokazuje historię. Starsze wpisy bez metadanych są opisane jawnie.

Rodzaj | Decyzja
---|---
Trwałe osiągnięcie sportowe | Korekta lub usunięcie podstawy wymaga ponownego policzenia oryginalnej reguły, z uwzględnieniem innych aktywności
Czasowa | Po końcu ważności wygasa, ślad pozostaje
Organizacyjna | Koniec członkostwa uruchamia sprawdzenie jej własnych warunków
Wydarzenie | Stosuj wersję regulaminu z okna wydarzenia, bez automatycznego otwarcia
Charytatywna | Zachowaj historyczne kamienie i zasady akcji, bez naliczania od gry
Wirtualna | Osobny wynik gry, bez zapisu medalu sportowego
Demonstracyjna | Wyłącznie lokalna próba
Przyznana błędnie | Po potwierdzeniu błędu dopisz unieważnienie z przyczyną, zachowaj historię

**Dowód i granice.** los-medalu.test.mjs, odznaki.test.mjs i historia-serii.test.mjs. Spis 144 identyfikatorów w 16 kategoriach. Próg 5000 → 4999 → 5000 m, usunięcie, równoległe żądania, restart i odmowa obcej organizacji. Polityka rodzajów jest testowanym kontraktem. Korekty sprawdzono na poziomie reguły i dziennika. Pełne podłączenie korekt ze wszystkich źródeł, decyzji historycznych, rzeczywistych osiągnięć i indywidualna weryfikacja wszystkich grafik pozostają otwarte. Katalog i obrazy zachowano bez zmian.

## MEDIUM • Node i SQLite

**Weryfikacja i zmiana 7a447a73.** Jedynym wykrytym Node na PATH jest 24.12.0. Plik one/.node-version przypina dokładnie tę wersję. Instalator i start sprawdzają ją przed otwarciem baz. srodowisko.test.mjs sprawdza rollback, STRICT, ponowienie zapisu oraz odmowę deklaracji 22.0.0. Osobna próba po pierwszym odbiorze na a9641219. Pobrano przenośny Node 22.14.0 z nodejs.org, zweryfikowano SHA-256 i podpis Windows. W pamięci SQLite po wycofaniu transakcji zapis i duplikat zwróciły odpowiednio 1 i 0 zmian. Niezależnie od bramki instalacji uruchomiono na obu wersjach pliki one/*.test.mjs z wyjątkiem srodowisko.test.mjs (zawiera kontrolę wersji), one/world/test.mjs i one/next/test.mjs, TAP z równoległością 2. Node 22.14.0 zaliczył 91/91 w 49,02 s, Node 24.12.0 zaliczył 91/91 w 12,02 s. Pojedyncze przebiegi bez kontroli obciążenia nie dowodzą przewagi wydajności. Nie odtworzono awarii SQLite w tym zestawie. Na Node 22.14.0 przygotuj.mjs odmówił startu zgodnie z deklaracją, kod 1. Brak pełnego odbioru na 22. Odbiór i wsparcie pozostają przypięte do 24.12.0. SQLite w tym wydaniu zgłasza ostrzeżenie eksperymentalne. Próby na Windows, instrukcje dla Linux i ChromeOS wymagają niezależnego wykonania.

## Izolacja i wznowienie

a9cd5915 wprowadza oczekujące POST z rewizją dostępu. Sygnał nie przenosi treści rozmów. Widok zasłania dane, odczyt wymaga aktualnego kontekstu. Kontrola co dwie sekundy pozostaje jako zabezpieczenie. Karty uśpione i zerwane połączenia nie mają gwarancji czasu reakcji. Cofnięcie dostępu nie usuwa informacji poznanych ani zapisanych wcześniej przez odbiorcę.

W świeżym klonie 406daad9 dwukrotnie uruchomiono node one/start.mjs z osobnych procesów. Kod jednorazowy odrzucono przy powtórzeniu. Dwa równoległe zapisy utworzyły jeden posiłek. Po restarcie poprzednia sesja nie działała. Nowe logowanie przywróciło 340 kcal i cztery próbne odznaki, ponowna ocena dała zero nowych. Konto drugiej organizacji miało pustą historię. Próba dotyczyła API. Chrome używał osobnego serwera testowego w pamięci.

## Android

406daad9. Build zatrzymany przed Gradle z kodem 2. Kontrole źródła i odmowy 3/3. Do ponowienia potrzebne zatwierdzone JDK z javac 17, Android SDK Platform 35, Build Tools 35.0.0, licencje i dostęp do repozytoriów narzędzi. [Procedura](ANDROID_BUILD.md). Brak APK, testu emulatora oraz samodzielnego serwera na urządzeniu. Żaden wynik tego raportu nie stanowi zgody na wydanie.

## Dodatkowy odbiór gry

Na drugim klonie z 406daad9 użyto rozszerzonego scenariusza Chrome. Asercja po pierwszej obręczy potwierdziła 26 m i 10 punktów, [klatka gry](widoki/world-bieg.jpg) pokazuje 27 m po czasie przechwytywania. Podczas pauzy przez 550 ms licznik pozostał bez zmian, po wznowieniu wzrósł. Stop zapisał wynik wirtualny. Próba kwalifikacji w Mieście Dobra odrzuciła go. Nie testowano całych 800 m w przeglądarce ani sensorów. Zmiana dotyczy testu proba.mjs. Silnik gry w tej iteracji zachował przypiętą wersję.

Uzupełnienie po odbiorze. przerwanie-medali.test.mjs kończy proces po każdym z pięciu zapisów przed zatwierdzeniem. Po każdej próbie PRAGMA integrity_check zwraca ok i brak wierszy. Następnie dwa procesy zapisują tę samą ocenę. Jeden raportuje dwie nowe pozycje, drugi zero. Ponowny proces po restarcie nie przyznaje nic. To dowód dla izolowanej bazy SQLite, bez testu zaniku zasilania.
