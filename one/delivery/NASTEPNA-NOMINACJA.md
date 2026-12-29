# Następna nominacja • odbiór stanowiska

## Dla Filipa i Kasi

Dopiero po potwierdzeniu przez Centrum dostępu przez zaufane HTTPS wykonajcie osobno te kroki. Dziś usługa działa wyłącznie w próbie lokalnej.

1. W Centrum wybierz Telefony Filipa i Kasi. Otwórz potwierdzony adres w przeglądarce z kodu QR. Przy ostrzeżeniu certyfikatu zatrzymaj próbę. Android z Chrome → Dodaj do ekranu głównego → Zainstaluj. iPhone z Safari → Udostępnij → Do ekranu głównego → Otwórz jako aplikację internetową.
2. Z ikony potwierdź własne zaproszenie z Centrum. Każde konto używa odrębnego jednorazowego kodu. Sprawdź imię i numer wersji. Na każdym telefonie zapisz inny trening przykładowy i notatkę. Upewnij się, że nie widzisz cudzej prywatnej notatki.
3. Po naciśnięciu mikrofonu zapytaj o plan i potem o jutro. Oceń osobno tekst pytania, treść odpowiedzi i słyszalność. Zakończ rozmowę. Sprawdź zgaśnięcie kontrolki mikrofonu. Wybierz z galerii wyłącznie syntetyczny przykład treningu do OCR, porównaj liczby i anuluj import.
4. Odłącz telefon od sieci, otwórz wcześniej pobrany plan. Sprawdź oznaczenie trybu offline. Uśpij ekran, wróć do sieci i sprawdź liczbę zapisów. Zostaw szkic na ponad 5 minut. Odłóż aktualizację, upewnij się, że nie utracono pól. Zapisz pracę.
5. Przy kolejnym dopuszczonym wydaniu zaktualizuj najpierw jedno urządzenie. Sprawdź, czy drugie pozostaje na poprzedniej wersji do własnego potwierdzenia. Po obu aktualizacjach uruchom ponownie telefony. Z ikon sprawdź imię, wersję, treningi, notatki i preferencje. Nie kasuj pamięci aplikacji.

## Stanowisko Windows

29.12.2026. Fizyczne 3893 MiB RAM widoczne w systemie. Po testach próbka 266 MiB wolnych, CPU systemu 62%, maksymalne obciążenie pojedynczego silnika GPU 2% wśród 233 liczników, Intel UHD 605. To pojedynczy pomiar poza próbą. Osobno 18 procesów Chrome łącznie 1252 MiB sumy zestawów roboczych z możliwym wielokrotnym liczeniem stron współdzielonych. Nie przypisujemy prywatnych kart do One. Brak rozpoznanych nasłuchów BiegaMy po zamknięciu prób, również na 8443 i zgłoszonym porcie. Nie wyklucza procesu z nierozpoznawalną linią poleceń.

W widocznym teście 1.3.3 dwie próbki w odstępie 17,263 s. Node One 108 → 113 MiB oraz 1,234 s CPU w tym przedziale. Suma procesów Chrome tej próby 533 → 573 MiB, w tym proces GPU 140 → 155 MiB i 4,5 s CPU samego procesu GPU. To RAM i czas procesora, nie procent użycia GPU. Presja pamięci jest ryzykiem przekroczeń czasu. Nie ustalono związku przyczynowego z miganiem. Nie uruchamiać jednocześnie Vosk, Janusza i drugiego okna One. Wolne zasoby sprawdzać tuż przed próbą.

## Integracja Centrum

Rejestr integratora czyta się ponownie przy sprawdzeniu kanału. Zmiana rejestru nie podmienia działającej sesji. Po zakończeniu pracy zamknij i otwórz Centrum. W zaawansowanych opcjach przy nieprzygotowanej nominacji wybierz Przygotuj do oceny i potwierdź. Nowa kopia powstaje obok poprzedniej, tylko dla pełnego SHA z okna zgodnego ze świeżo pobranym rejestrem, po kontroli pochodzenia w historii integratora. Weryfikacja środowiska przewiduje zapas 2 GiB dysku i 450 MiB RAM. To minimum przygotowania, nie gwarancja płynności. Zmiana zależności, inny kontrakt bazy lub niepełne istniejące studio wymagają przeglądu. Brak automatycznego kasowania i naprawiania takich katalogów. Dopiero po przygotowaniu dostępny jest przycisk Kandydat do oceny. Nie oznacza akceptacji przez Janusza. Zakończ próbę przed powrotem do Uruchom BiegaMy. Wydania używają różnych baz, więc nowe dane demonstracyjne nie przechodzą do poprzedniego wydania. Nie ma cofania migracji na bazie użytkownika.

Po starcie kontrola rzeczywistego kodu modułów w Chrome porównuje je z manifestem serwera. Przy odczycie stanu Centrum nie częściej niż co 12 sekund sprawdza metadane strony, nawigację, serwer i skróty zasobów zapasu workera. Zmiana dokumentu wymaga ponownego potwierdzenia przez start. Kontrola nie obejmuje prywatnych okien Chrome. Odczyt stanu nie wymusza przeładowania. Nie uznawać pliku rejestru w katalogu za potwierdzenie uruchomienia.

## Blokady infrastruktury i kontrakt

Brama wyłącznie na pętli zwrotnej. Próba proba-bramy-pa3.mjs sprawdziła 42 składniki, zaproszenia dla obu profili, ponowne użycie, wygaśnięcie w zegarze testowym, atrybuty cookies, zgodność wydania, odmowę po odłączeniu i restarcie, ciągłość drugiego konta oraz ponowne parowanie i wylogowanie. Nie jest to kompletny audyt LAN-01 ani dowód bezpieczeństwa logów. Nie wydawać kodów dla telefonów. Brak potwierdzenia fizycznego zaufania. Certyfikat dla nazwy lokalnej ważny do 27.01.2027, godz. 20:50 czasu polskiego. Profil publiczny i niepotwierdzony DNS biegamy.home.arpa. Nie zmieniano sieci.

Wariant domowy wymaga ponownego zatwierdzenia dla konkretnej sieci. Po akceptacji bramy ustalić rezerwację DHCP i lokalny wpis DNS. W razie pomyłki konflikt adresów lub utrata dostępu, przywrócić stare wpisy. Profil prywatny może uaktywnić istniejące reguły prywatne. Ewentualna nowa reguła tylko na program bramy, właściwy interfejs, TCP 8443 i własną podsieć, bez przekierowania routera. Powrót przez zatrzymanie usługi, usunięcie tylko tej reguły i przywrócenie publicznego profilu. Zaufanie lokalnemu CA obejmuje certyfikaty wystawione przez ten urząd. Przed instalacją porównać odcisk niezależnym kanałem, po testach usunąć profil lub urząd z zaufanych na telefonach. Bez tych zmian wybrać prywatny hosting z zaufanym HTTPS po odbiorze integratora. Nie uruchomiono hostingu.

Klaudiusz potwierdza zakres danych i dostęp dla telefonów, pochodzenie pakietu oraz zgodność danych przy powrocie. Astra III przekazuje bieżący stan klienta po połączeniu, czas i wersję, blokady zapisu, rozmowy i szkicu, wynik aktualizacji oraz zakres offline. Bez świeżego potwierdzenia wyświetlać stan historyczny. Astra I i IV przekazują oddzielne raporty przypisane do pełnego SHA. Nie zastępować ich pomiarem Centrum.

## Próby 1.3.3

Pełny SHA 50cdf1ccb0f2f9414a4f47531252896050dcc9ca. Start kandydata z mechanizmu Centrum na syntetycznych profilach w Chrome bez widocznego okna potwierdził klienta, serwer, kontroler i pięć plików zapasu. Filip 16,44 s, Kasia 25,20 s z rejestratorem. To nie są urządzenia mobilne. Gotowość na kolejną nominację obejmuje sprawdzenie rejestru przy starcie i co godzinę, gdy stanowisko jest wolne. Kontrola pozostaje też dostępna na żądanie. Przyjęcie kolejnego, jeszcze nieistniejącego SHA z nowymi zależnościami pozostaje niezweryfikowane. Wykonane przygotowanie 1.3.3 korzystało z uprzednio pobranej czystej kopii kandydata.

W profilu kandydata jest lokalny głos PL, rozpoznawanie Chrome zwraca downloadable, zgoda prompt, polityka dokumentu dopuszcza mikrofon. Nie włączano Vosk w tej próbie. proba-glosu-alpha.mjs --ii w trybie syntetycznym przeszła przy jednym przycisku i jednym adapterze. Pierwsze pytanie przekazano po 55 ms, odpowiedź 610 ms od kliknięcia, symulowana synteza 700 ms. Fragment pozostał do korekty, przerwanie i wyciszenie przeszły. Po wyciszeniu odpowiedź po 1322 ms bez odczytu. Nie oznacza to pracy mikrofonu, Adama ani odsłuchu. Wspólny normalizator 1.3.3 dał oczekiwane teksty dla 8,2 km, 5,5 km, 10,05 km, 4:35 min/km i 6 × 800 m. Próbki do osobnej oceny brzmienia w Centrum.

ASTRA LOKALNA • ONE APPLICATION
