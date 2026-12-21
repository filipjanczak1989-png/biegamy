# Kontrola własna przed odbiorem

Zakres obejmuje syntetyczne konta, lokalny HTTP, Chrome i statyczny odczyt debug APK. Nie wykonywano operacji na produkcji.

| Granica | Dowód | Co pozostaje |
|---|---|---|
| Kod próbny | bilety.test.mjs, odbior-restart.mjs i proba.mjs. Dwie minuty, jednorazowe użycie, odmowa drugiej próby, normalizacja nazwy | Terminal umożliwia wydanie kodu. Każdy z dostępem do niego może użyć konta próbnego. Nie jest to system uwierzytelniania komercyjnego |
| Role i prywatność | klub.test.mjs odrzuca odczyt dnia zawodnika przez trenera, rozdziela rozmowy. Chrome sprawdza odebranie zgody w dwóch kartach | Cofnięcie nie wymazuje zapamiętanych lub utrwalonych wcześniej treści |
| Organizacje | Zmiana roli, ograniczenia listy, restart i separacja wyników w odbior-restart.mjs | Brak potwierdzenia reguł działającej bazy produkcyjnej |
| Pakiet | SprawdzApk.java, manifest, apksigner API 33, filtrowanie wzorców i sprawdzenie zasobów | Skan znanych formatów nie wyklucza wszystkich sekretów. Debug nie służy do publikacji |
| Galeria | odbior.test.mjs sprawdza listę JPEG i odmowę pobrania bazy, APK oraz innych plików | Dostęp lokalny bez logowania. Dodawać tylko sprawdzone zrzuty z danymi syntetycznymi |
| Wyniki | Powtórzenia ręczne. Wirtualna historia nie zasila akcji charytatywnych. Próba ponowienia po restarcie | Brak zatwierdzonego odczytu historii wydarzeń i kwalifikacji Vision |

Przed szerszym dostępem potrzebne są niezależne sprawdzenie izolacji, zakresów zgód i utrwalania danych, potwierdzenie praw do zasobów oraz decyzja właściciela. Wersje testowe uruchamiać lokalnie. Pomiędzy kopiami stosować oddzielne profile przeglądarki. Nie udostępniać plików SQLite, APK ani kluczy w repozytorium.

Studio. Odczyt mojeWizyty ustala klienta z konta bieżącej sesji i sprawdza pakiet oraz lokalizację. Nie przyjmuje identyfikatora klienta. Plan trenerski i zgoda na jego dostęp nie nadają uprawnień do wizyt. Zwracamy jedynie własne rezerwacje i saldo. Powtórzenie wejścia dostaje konflikt. Nie jest to dowód izolacji w produkcji ani obsługi równoczesnych zapisów na wielu serwerach.

W 2cb6d01e opóźniona wiadomość recepcji po rezygnacji i ponownym zapisie nie może zmienić nowszej wizyty. Cykl jest kontrolą aktualności. Nie nadaje dostępu do obcego klienta. Serwer osobno sprawdza rolę, pakiet, organizację, lokalizację i stan wejścia. Po potwierdzeniu obecności zwolnij zwraca konflikt.

## Alpha X • okres zgody i rezerwacja własna

Test regresji odtworzył ponowne ujawnienie notatki po przywróceniu dostępu w wersji 28fc2249. Aktualne udostępnienie wymaga zgodności trenera, organizacji, ukończonej serii i okresu zgody przechowywanego w tej samej migawce co decyzja. Wpisy bez identyfikatora okresu pozostają prywatne. Zawodnik może je jawnie udostępnić ponownie. Starsze wersje wpisów pozostają lokalnie, brak uzgodnionej retencji produkcyjnej.

Operacje zapiszMnie i wypiszMnie wymagają sesji zawodnika, modułu studia, członkostwa i miejsca. Identyfikator klienta pochodzi z sesji. Zapis korzysta z dziennika recepcji. Próba żądania ze starej sesji kończy się kodem 401, z niewłaściwej roli 403, a z niewłaściwą rewizją 409.

Podgląd planu po imporcie • konto pobrane z sesji lub aktywnej relacji trenera. Próba wstrzyknięcia planów przez żądanie HTTP odrzucona. Zmiana zgody albo decyzji o duplikacie podczas oczekiwania blokuje zwrot wyniku. Adapter produkcyjny niepodłączony.

Alpha XI • plan_biegow używa organizacji i relacji wyznaczonej po stronie usługi. Zapis wymaga roli trenera, wersji planu i rewizji dostępu. Konflikt odrzucany z 409. Ponowienie ostatniej operacji nie zwiększa wersji. Odczyt zmiany należy wyłącznie do zawodnika. Nowy trener nie widzi poprzedniej historii. Stary wpis pozostaje w bazie i może wrócić po przywróceniu tej samej relacji. To wymaga decyzji o retencji przed realnym wdrożeniem.

Decyzje dotyczące biegu • osobny kontrakt decyzjaBiegu wymaga trenera z aktywnym przypisaniem, rewizji dostępu, numeru biegu i oczekiwanej wersji planu. Data i metry pochodzą z bazy. Ponowienie ostatniej tej samej decyzji zwraca dotychczasową wersję. Po dalszej zmianie zwracany jest konflikt. Stare okno wymaga odświeżenia. Sprawdzono odmowę dla zawodnika i poprzedniej rewizji po cofnięciu zgody. Dwa identyczne żądania HTTP utworzyły jedną zmianę.

Alpha XII • Po odpowiedzi z treningWizyty i odcinek panel ponownie weryfikuje sesję, generację i aktualną rewizję przed pokazaniem danych. Zmiana kontekstu zamyka okno napisów. Plansza gaśnie po 6 sekundach. Brak gwarancji odwołania kopii już przechwyconej. Eksport dotyczy próbnego scenariusza.

Po Alpha XII • TTS po stronie serwera domyślnie wyłączony. Adapter ze stałym adresem pętli lokalnej, bez przekierowań. Sprawdza rolę, rewizję i ostatni zatwierdzony tekst. Zgoda próbna nie zastępuje zgody gościa. Nie stosować na komputerze z niezaufaną usługą na porcie 5000. Nazwa usługi i nazwa głosu nie uwierzytelniają wag. Wyłącznie konta syntetyczne. Eksport raportu ponawia kontrolę sesji przed przygotowaniem pliku. Zapisanej kopii nie da się odebrać przez cofnięcie uprawnień.

Iron Engine • Po wycofaniu próbnej zgody inna otwarta karta realizatora usuwa widok i przerywa mowę. Kanał wymaga działającego połączenia. Nie cofa kopii zapisanej przez odbiorcę. Test Chrome korzysta z kontrolera próbnego. Wersjonowane pytanie identyczne z tekstem publicznym nie może ominąć kontroli serwera. Cache ograniczony do stałej listy publicznych komunikatów i maksymalnie sześciu buforów po 2 MB. Stare połączenie SQLite odrzuca pełny odczyt i zapis. Nie ma dowodu izolacji niezależnych instalacji serwera ani uprawnień produkcyjnych.

Pomiary odcinków są ręcznymi adnotacjami. Serwer wiąże je z kontem, organizacją, trenerem i konkretną wersją planu. Odpowiedź po zmianie kontekstu jest odrzucana. Przy zwalnianiu miejsca ponownie sprawdzane są rola, lokalizacja i karnet. Okno napisów wymaga potwierdzenia pochodzenia i nadawcy. Cofnięcie nie usuwa już poznanej treści.

Kontrola lokalnej notatki po odcinkach. Zmiana widoczności oceny unieważnia obie karty trenera, który zachowuje dostęp do samego pomiaru przy aktywnej współpracy. Nowy okres zgody wymaga ponownego udostępnienia. Ostrzeżenie bramki o tabeli public dotyczyło CREATE TABLE oceny_biegu na połączeniu node:sqlite w klub.mjs. Brak zmian Supabase. Baza próbna przechowuje treść wcześniejszych wersji. Przed pilotażem wymaga zasad retencji i ochrony pliku.

CP-03 • uwagi_biegu jest drugą tabelą w lokalnym SQLite, ostrzeżenie o public sprawdzono jak przy oceny_biegu. Znacznik odpowiedzi sprawdza świeżość danych. Uprawnienie wymaga odrębnie aktywnej roli i udostępnionej oceny. Korekta i wycofanie w czasie wysyłania, próba zawodnika oraz powtórzenie po restarcie mają testy w karty.test.mjs, pomiar-biegu.test.mjs oraz odbior-restart.mjs.

Trust Chain • 494f09a139207057347c09e56860fd03e88a073e. sygnaly_biegu jest tabelą lokalnego node:sqlite. Ostrzeżenie bramki o public nie oznacza utworzenia tabeli Supabase. Klucz odbiorcy, organizacja, trener i okres zgody pochodzą z aktywnej sesji. Zapis odpowiedzi i zdarzenia jest atomowy. Odczyt zmienia tylko wskazany wiersz z pustą datą odczytu. Licznik oznacza otwarcie na serwerze. Zerwanie połączenia po zatwierdzeniu nie potwierdza przeczytania przez człowieka. Nie cofamy wiedzy odbiorcy. Wycofanie udostępnienia wyłącza powiadomienie, własne archiwum zawodnika zachowuje wcześniejszy komentarz. Nie rozsyłamy wstecz dawnych odpowiedzi. Skrzynka odświeża metadane po 5 s w widocznym widoku. Dotychczasowy mechanizm unieważniania sesji działa niezależnie.

CP04-PRIV-01 • P0 • 3d474184d2b2d652f2378b72310f9ac1d7c56d87. Po zapisie FIT bez udostępnionej oceny trener z aktywną relacją mógł zobaczyć pomiary, także tętno. Oczekiwano takiej samej odpowiedzi jak przy braku danych. Test „Nieudostępniony FIT” w lapy.test.mjs odtworzył błąd. Poprawka 77c65285afcc6cd5609e61eb452cf66afdefa431 sprawdza aktualny okres zgody i ocenę po stronie usługi. Trener widzi tylko ostatnią udostępnioną partię. Zmiana pomiarów wycofuje udostępnienie, bez usuwania historii zawodnika. Restart, wycofanie i ponowne połączenie przetestowano lokalnie. Ograniczenie przyszłego odczytu nie usuwa poznanych wcześniej danych. Nie używać pośrednich wersji do odbioru.
