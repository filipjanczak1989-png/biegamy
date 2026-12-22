# Czesław Live • odbiór PWA

## Dla Filipa

1. Na tym komputerze kliknij **Czesław Live** na pulpicie. Poprzedni skrót One Demo ma oddzielną pamięć. Poczekaj na **Dostępna offline**. Przycisk **Zainstaluj** pojawi się, gdy przeglądarka udostępni tę opcję.
2. **Bieg → 3 × 1 min → Symulator → Rozpocznij**. Włącz głos, przełącz kartę, wróć. Wznów ręcznie. Odśwież w trakcie, wybierz **Wróć do biegu → Odtwórz zapisaną pauzę → Wznów**. Stop kończy bieg. Sprawdź **Ostatnie biegi na tym urządzeniu**. Dane próbne są lokalne i widoczne w tym profilu przeglądarki. Używaj prywatnego profilu testowego.
3. **Ćwiczenia → Vision** pokazuje rozpoznawanie ruchu syntetycznej sylwetki. Zamknij pokaz. Rozpocznij serię, potwierdzaj powtórzenia ręcznie. Podgląd kamery jest opcjonalny. Sprawdź pauzę, Stop i spokojny oddech.
4. **World → Low → Napęd → Bieżnia • sym. → Rozpocznij**. Możesz także wybrać rower. Po grze wróć przez **← Live**. Oryginalny dziennik próbny jest w **Mój dzień**. Historia RUN pozostaje osobna od dziennika RC2. Gra nie dopisuje biegów.

## Samsung • do odbioru

Wymagany jest **oddzielny zatwierdzony adres HTTPS** z zawartością katalogu www w korzeniu domeny. Nie udostępniaj portu komputera. Lokalny 127.0.0.1 na telefonie kieruje do telefonu. Archiwum służy administratorowi. Nie otwieraj HTML z pliku. Zachowaj typy MIME i nagłówki jak w serwer.mjs, w szczególności JavaScript dla mjs, ograniczenia czujników World, brak przekierowań i cache HTTP dla sw.js. Używaj stałego adresu bez innych aplikacji i publicznych danych. W tym odbiorze niczego nie opublikowano.

W Chrome otwórz adres, wybierz **Zainstaluj** lub **⋮ → Dodaj do ekranu głównego**. Po komunikacie gotowości otwórz aplikację z ikony, następnie odłącz internet. Sprawdź symulator, zmianę aplikacji, zablokowanie i odblokowanie ekranu, zamknięcie oraz odtworzenie biegu. Osobno sprawdź GPS na zewnątrz, odmowę i cofnięcie zgody w ustawieniach witryny. Przy ponownym wejściu sprawdź czas i ciągłość dystansu. Po odłączeniu paska brak tętna powinien dać kreskę. Po pauzie połącz pasek ponownie. Zapisz model telefonu, wersję systemu i Chrome oraz wynik każdego kroku. Nie przesyłaj lokalizacji.

## Macierz kompatybilności

| Funkcja | Co wykonuje PWA | Dowód i granice |
|---|---|---|
| Uruchomienie | Manifest, ikony, tryb standalone, cache SHA-256 | Chrome Windows bez błędów instalowalności. Instalacja z ikony na Samsungu otwarta. Lokalny program Node i WScript tylko do startu Windows bez hostingu. |
| RUN | Oryginalny Next bieg.mjs, GPS za zgodą, tempo chwilowe i średnie w min/km, kilometrówki, odcinki czasowe lub dystansowe | Symulator i syntetyczne zdarzenia GPS. Średnie tempo obejmuje aktywny czas bez pauz, także podczas zaniku. Po utracie sygnału nie łączymy punktów przez lukę. Filtr dokładności 30 m, próg przerwy 15 s, skoki ponad 12 m/s pomijane. Bez kwalifikacji terenowej. |
| Zapis | Stan biegu i historia w jednym kluczu lokalnym, blokada Web Locks. Bez zapisu współrzędnych i transmisji pomiarów. | Próba po przeładowaniu, historia po aktualizacji. Zapis przy próbce GPS i okresowo około sekundy. Nagłe zabicie procesu może utracić końcówkę. Wyczyszczenie danych witryny usuwa lokalny zapis. Brak kont i synchronizacji. |
| Ekran i tło | Prośba o utrzymanie ekranu, pauza po ukryciu, ręczne wznowienie | Zmiana karty Chrome sprawdzona. System może zwolnić blokadę. Blokada Samsunga nieprzetestowana. Ciągły GPS przy wygaszonym ekranie wymaga osobnego zakresu natywnego Androida i odbioru. |
| BLE | RUN z GPS, wybór pulsometru Heart Rate, tylko odczyt 0x2A37 | Test pakietów 8/16 bitów, rozłączenia i opóźnionego wyboru. Wymaga Web Bluetooth i zgodnego paska. Brak API blokuje przycisk. Bez fizycznej próby. |
| BODY | Siła, mobilność, oddech, pauza i Stop, lokalny podgląd bez audio | Odmowa kamery w Chrome, potwierdzanie ręczne. Vision analizuje tylko syntetyczny przysiad. Brak modelu obrazu i automatycznego liczenia z kamery. Po ukryciu podgląd wyłączany. Brak odtwarzania sesji BODY po zamknięciu. |
| Czesław | Oryginalny Alive i kolejka One, lokalny głos PL, napisy, ruch ust po znaczniku mowy | Próba zdarzeń syntezy i anulowania. Animacja przybliżona. Bez głosu pozostają napisy. Odsłuch fizyczny otwarty. |
| World | WebGL, domyślnie Low. Pliki w cache offline, uruchomienie 3D dopiero na żądanie. Dotyk, klawiatura i symulacja | Limit 500 ms zachowany. Wynik gry na ekranie. Brak połączenia z FTMS, BLE i silnikami. Kinect wymaga osobnego kwalifikowanego adaptera lokalnego. Telefon i dotyk do odbioru. |
| Aktualizacja | Opcje → Sprawdź aktualizacje. Po zakończeniu biegu zamknij wszystkie okna i uruchom ponownie. | Chrome odrzucił niekompletną kopię, zachował poprzedni cache, zgłosił nową wersję i zachował dane po zmianie. |

Ograniczenia API opisują [Geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition), [Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API), [kamera](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) i [Web Bluetooth](https://developer.chrome.com/docs/capabilities/bluetooth).

## Odtworzenie przez zespół

Kod 712bc8cf7535f47c1bc2e21755e8d118dfbab9b6, baza 56162fc5. Windows, Node 24.12.0, Chrome 159.0.8154.112, oddzielny profil CDP. Po przygotowaniu zależności World z istniejącego lockfile i obiektu Next 1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c z gałęzi codex/czeslaw-next-1.0, użyj nowego katalogu wyjściowego.

    node one/przygotuj.mjs
    node one/pwa/wydaj.mjs one/.odbior/live-odbior-01 --live
    node --test --test-concurrency=1 one/mobilny.test.mjs one/android-pakiet.test.mjs one/port.test.mjs one/pwa/pwa.test.mjs one/pwa/live.test.mjs one/glos.test.mjs one/world/test.mjs
    node one/pwa/chrome.mjs --live

40/40 testów celowanych. Chrome offline przeszedł RUN, BODY, Vision syntetyczne, odmowy, aktualizację i 17 m World w 5,5 s na symulatorze. 277 klatek, 73 pominięte, maksymalny odstęp rAF 17,3 ms i krok 50,1 ms w tej krótkiej próbie. Brak pełnej regresji One. W trakcie pracy poprawiono nadpisanie strony Live przez pakowanie, zapis pustego biegu po odmowie GPS, nazwę uprawnienia kamery w CDP, test pól lokalizacji i wybór źródła GPS w teście. Dawny nieudany przebieg rejestr-fit nie jest wynikiem walidacji Live.

Skrót na pulpicie otworzył HTTP 200 z wersją 5be276b7904361d4. Katalog lokalny one/.odbior/live-712bc8cf. Przenośna paczka Czeslaw-Live-5be276b7904361d4.zip ma 3 858 582 bajty i SHA-256 111b220275272a85c0a7373d08308aaa56c5d1c86faed326b17adef66a56a7d3. Zweryfikowano 51 plików po rozpakowaniu strumieniowym. Pierwszy ZIP Windows miał dodatkowy wpis folderu i separatory Windows. Do odbioru używaj paczki z numerem wersji.

## World • pełna próba offline

Na tym samym pakiecie z rozszerzonym testem chrome.mjs (obiekt Git 37e9dee2689388feb7b1fb0cdc91f52838c5f6a6) uruchomiono dodatkowo poniższe polecenie.

    node one/pwa/chrome.mjs --live --800

Chrome na Windows, Low, 1280 × 840, serwer zatrzymany przed wejściem, napęd symulowany, tryb roweru. [Meta](odbior/live-meta.png) po 800 m w 02:09, 320 pkt. Licznik diagnostyczny 7790 klatek, 1048 pominiętych, maksymalny rAF 133,3 ms, maksymalny krok 149,8 ms. Bez przekroczenia 500 ms. Asercja po mecie potwierdziła zachowanie liczby dwóch prób RUN. Jeden przebieg nie rozstrzyga wcześniejszych przestojów ani wydajności Samsunga.

[Start](odbior/live-live.png) · [RUN](odbior/live-run.png) · [BODY](odbior/live-body.png) · [Vision](odbior/live-vision.png) · [World](odbior/live-world.png) · [Trasa](odbior/live-trasa.png)
