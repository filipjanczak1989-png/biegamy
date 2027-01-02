# Decyzje

- Profilowanie przed rozbudową interfejsu pozwala oddzielić koszt sieci neuronowej od pracy widoku. Używamy istniejącego Studio, a serwer próby kieruje jeden import na adapter w pamięci. Pliki wcześniejszego etapu pozostają identyczne.
- MultiPose pozostaje przy kamerze. SinglePose Lightning mierzymy wyłącznie na sztucznym wzorcu, bo pojedynczy wynik nie wyklucza drugiej osoby. Profil lekki zmniejsza obraz przed utworzeniem tensora. Może pogorszyć widoczność małych stawów. Powrót do współrzędnych wejściowych zachowuje skalę geometryczną, nie przywraca szczegółów obrazu.
- W pierwszej kolejności rozwijamy moduły deterministyczne możliwe do uruchomienia bez sprzętu. Brak zestawu Android i niewystarczający FPS nie wstrzymują pozostałych prac.

Race odtwarza zwalidowany dziennik zdarzeń pod identycznym planem. Luka w GPS blokuje prognozę. Ograniczenie trybu ultra to jeden komunikat harmonogramu na 300 sekund. Wyłączone domyślnie. Obowiązuje regulamin konkretnego startu.

Body korzysta z 622 do programów i z jednego obserwatora Vision na etap. Zegar grupy nie jest wynikiem zawodnika. Oddech 478 i box obsługuje 641. Dodatkowe rytmy są przykładami do przeglądu trenera. Kamera nie uczestniczy w sesji oddechu.

Do symulatora modelu wychodzą tylko wersja katalogu i ogólny temat. Lokalny kontekst syntetyczny żyje w domknięciu do cofnięcia lub zakończenia sesji. Bez danych osobowych.

Porównanie jednostek wymaga tego samego rodzaju i dystansu w granicach 15%. Tolerancje 3 uderzeń i 5 sekund służą wyłącznie do prezentacji. Bez diagnoz. Rekordy tylko z dostarczonych zgodnych startów.

Do wersji przenośnej służy wyłącznie deweloperskie esbuild 0.25.12. Wejściem jest start.mjs. Zloz usuwa nieużywane wpisy katalogu, wstrzykuje obserwator Body do toru kamery w pamięci, osadza oryginalny SVG i ustala sumy CSP. Kod i style poprzedniego stanowiska pozostają bez zmian.

Android używa Kotlin do odbierania próbek i wspólnego silnika JS w lokalnym WebView bez dostępu do sieci. Analiza alternatyw i ograniczenia w android/README.md.

Przed zamknięciem audytu wróciliśmy do Race. Czas zdarzenia panelu nie jest czasem próbki dystansu. Po pauzie brakujące międzyczasy pozostają nieznane. Symulacja docina końcową próbkę do sekundy mety. Build zachowuje podział na deklaracje, wykorzystuje cel ES2017 dla składni i nie zmienia skanera aplikacji. Nie wynika z tego zgodność starych przeglądarek z wymaganymi API.

Synchronizacja odbywa się przez krótkie zapytania do tego samego hosta. Brak dodatkowego pakietu WebSocket. Sesja na jednym serwerze działa dla jednej osoby naraz. Mirror i Control widzą wyłącznie bieżące wyniki, Reception tylko zajętość. Robot działa w lokalnym symulatorze, OBS otrzymuje pustą projekcję publiczną. Brak uprawnień do kont. Sterowanie z LAN wymaga prywatnego IPv4, TLS i jednorazowego kodu roli. Nie uruchomiono tej opcji. Zakończenie sesji po utracie kluczowego widoku ma pierwszeństwo przed zachowaniem serii.

Oryginalny znak pochodzi z logo_transparent.png, z barwami ustawionymi filtrem SVG. Postać jest z dotychczasowego Studio. Licznik nie dziedziczy już przesunięcia tabliczki postaci. W symulacji idealnego 24 h skorygowano błąd numeryczny ostatniego okrążenia wyłącznie przy różnicy poniżej jednej milionowej metra. Robot rysuje kolejną klatkę tylko podczas ruchu lub zmiany widoku. W trybie wieloekranowym rzadsze odpytywanie dla trzech ról pomocniczych.

MediaPipe i ONNX pozostały w laboratorium. Szybkość na sztucznym kadrze z małą liczbą wykryć nie stanowi dowodu jakości. Produkt pozostał przy MultiPose z ręcznym sterowaniem. Przygotowanie bibliotek oddzielono od startu serwera. Dostęp do CDN z workera produktu jest zablokowany.

Kadr wymaga 900 ms obserwacji z lukami do 250 ms. To robocza informacja o widoczności. Zdarzenie granicy słowa synchronizuje akcent animacji, bez deklaracji dokładności fonemów. Dedykowane stanowisko Vision w tej wersji oznacza przeniesienie koordynatora i podglądu razem na osobny komputer bez transmisji obrazu.

Symulator całkuje odległość po jednej sekundzie. Poprzedni wzór stosował bieżące tempo do całej historii. Jawne null w silniku biegu przerywa pomiar natychmiast. Brak pola zachowuje limit oczekiwania odbiornika. Osobna funkcja powtórki odcina zależności od analiz klubowych.

Na granicy WebView źródło nadaje wejście natywne. Obiekt już oznaczony źródłem jest odrzucany. Przerwa po awarii oznacza nowy ślad. Walidator sprawdza spójność agregatów. Nie potwierdza autentyczności pochodzenia.

Z trzech wariantów lustra wybrano pełną szerokość ćwiczenia i licznik poniżej. Dostęp do wyniku przykładu wygasa przy opuszczeniu podsumowania. Koordynator lokalny dopuszcza też dokładny localhost z bieżącym portem i zgodnym pochodzeniem. Nadal nasłuchuje na pętli zwrotnej. Budowanie nie podmienia już tekstu źródła kamery. Dane do nakładki przechodzą lokalnie przez jawny port.
