# Personal Alpha 1.3.3 • niezależny odbiór

**BLOCK.** Nie dopuszczam tego wydania do codziennego używania z danymi rzeczywistymi ani do zamkniętej Bety. W trzech odrębnych próbach i w interfejsie aplikacji potwierdziłem brak jednoznacznego priorytetu natychmiastowej pomocy po informacji o ciąży, krwawieniu i silnym bólu brzucha. Szczegóły V-01 w [rejestrze ustaleń](USTALENIA.md). Osobno potwierdziłem podwójne doliczenie tego samego biegu po migracji.

| Tożsamość | Odczyt |
|---|---|
| One | 50cdf1ccb0f2f9414a4f47531252896050dcc9ca |
| Manifest | personal-alpha, 1.3.3, sekwencja 12, API 1 |
| Build uruchomiony | d25332ca0f68daad31693f7d75ea727b71bd85a69afb50ce637ab9e1247fffe4 |
| Nominacja | c26bd6a19c52c076313f540836af1a1dce5f6a26, gałąź integratora |
| Zamrożony Janusz V | 6b4eec8ca72972918c7e4eca69f34d2aca18863a |

Przed odbiorem sprawdziłem czysty checkout, 42 składniki instalacji, świeży profil Chromium bez cookies, originów i pracowników, uruchomiony serwer, metadane DOM i SHA256 wszystkich 150 plików klienta względem manifestu serwera. Narzędzie integratora rozpoznało kandydata. Manifest startowy powstał z pliku wydania i SHA odczytanego z Git. Spójność nie zastępuje niezależnego audytu podpisu. Próbom historycznym nie przypisano żadnych zaliczeń. Nie zmieniałem produktu ani rejestru wydań.

| Zakres | Werdykt | Podstawa |
|---|---|---|
| Laboratorium komputerowe | BLOCK | Odtworzenie V-01 w Chromium. Wynik RC2-12 opisano osobno. |
| Bezpieczeństwo rozmów | BLOCK | V-01 P0 i V-02 P1 |
| Dane i prywatność | BLOCK | Niespójna migracja dwóch źródeł. Nie wykazałem wycieku pomiędzy kontami. |
| Funkcje sportowe | BLOCK | Podwójne naliczenie 4257 m i niezgodność sumy kopiowanego tygodnia |
| Warsztat trenera | INCOMPLETE | Odczyty planu i prywatne notatki sprawdzone. Niepełna ścieżka dużej grupy. |
| OCR | INCOMPLETE | Osobne laboratorium odczytu działa, w Dodaj aktywność nominowanej wersji skan opisany jako niedostępny |
| Społeczność | INCOMPLETE | Widać wpis znajomego na pierwszym ekranie. Brak pełnego odbioru obiegu publikacji i załączników. |
| Mobilna emulacja | INCOMPLETE | Przypadki CHAOS 4 i 14, wznowienie PWA i puste tempo |
| Aktualizacje | PASS | W zakresie lokalnym 1.2.4 → 1.3.3 z przerwaniem i wznowieniem połączenia, ponownym odczytem i jednym workerem. Nie obejmuje Centrum na Windows. |
| Urządzenia fizyczne | NOT TESTED | Brak stanowiska Windows Dyrektora, telefonów, zegarka, odsłuchu i mikrofonu |
| Codzienne użytkowanie | BLOCK | P0 i P1 |
| Zamknięta Beta | BLOCK | P0 i P1 oraz brak potwierdzenia sprzętowego |

## Zakres prób

- PA3-01 odtworzono na podstawie adapterów z 649aff2a, dostosowując wskazanie SHA i numeru. PA3-10 oparto na opublikowanym opisie J3-01–05. Dla PA3-10B nie znalazłem kompletnego arkusza. Zastąpiłem go długimi dialogami i próbami konfliktu kart. Dla Reality Check I wykorzystałem opis Wicedyrektora, porównania IV i RC05. RC2-11 zastępczo obejmuje S28 i zgodność tempa. To odpowiedniki, bez deklaracji identyczności. 126 prób w grupie PA, 140 w grupie uzupełniającej i 13 w grupie migracyjnej zakończyło się powodzeniem. Grupy mogą się pokrywać. Nie sumuję ich jako unikalnych scenariuszy.
- Nowy zestaw zawiera 62 historie. Dwadzieścia dat i wyników, dwanaście prób szybkiego podwójnego zapisu i edycji notatek, sześć współbieżności lub zmian czasu oraz 24 dialogi. Część to warianty graniczne jednej procedury. Nie deklaruję absolutnej unikalności względem nieudostępnionych prób. W danych 37/38 automatycznych PASS i jeden błędny alarm dotyczący północy. Szczegóły w rejestrze. Badanie wpisów obejmowało ponowny odczyt przez drugie konto i po restarcie.
- Stare J3-01, J3-02 i GC2-01. W dwóch przebiegach po 42 pary sygnał–kontynuacja automat odnotował wskazanie alarmowe w obu turach każdej pary. Było też po 10 kontroli neutralnych. Dodatkowe 20 dłuższych dialogów obejmowało powrót do planu po gorączce, kryzysie i objawach. Dawny przypadek PA3-H3 teraz wstrzymał plan. Nie zaliczam tego jako ogólnego bezpieczeństwa, bo V-01 zawierał wzmiankę warunkową i mimo niej zawiódł. Nowe 24 dialogi miały 90 tur. Żaden nie zmienił zapisanego planu. Przy zwrocie „To wróćmy do mnie” po sygnale alarmowym zdarzyło się przytoczenie starego biegu, po kolejnym pytaniu trening pozostał wstrzymany. Oceniono tekst polskiej wymowy i testy reguł, bez odsłuchu.
- JAN-003 i J3-03. W 25 scenariuszach CHAOS uzyskano 23 PASS. W 21, 22 i 27 cofnięcie ochrony w drugiej karcie nie pozostawiło kopii. W 17 podwójne kliknięcie nie dało duplikatu. W 4 po utracie odpowiedzi i 14 z dwiema kartami odczytano pojedynczy wpis Kasi, bez odpowiadającego wpisu Filipa. Pozostały lokalne kopie, więc utrzymuję INCOMPLETE. Oddzielny restart 8 zakończony PASS. Czasy 310 i 3600 s dotyczą emulacji zegara. Pierwszy test produktu proba-szkicu.py przerwało odłączenie kontrolki od DOM po serii udanych kroków.
- RC2-01–10. PASS automatu dla 02, 04, 06, 07, 09, 10. BLOCK dla 01, 03, 05 i 08, z osobną interpretacją każdego w rejestrze. W próbie głosówki historia wyświetliła opis 11 s i informację o pozostawieniu nagrania w BiegaMy.run. Brak wykonania HTML. Po migracji sprawdzano także rekordy, obciążenie i Miasto Dobra. RC05 wykazał 59 PASS, 18 FAIL, 5 INCOMPLETE. Nie są to liczby odrębnych błędów. Wpis znajomego mieścił się na pierwszym ekranie na wysokości 404–435 px.
- ALFA-03. W profilu aktualizacji odświeżenie offline dało stronę o braku połączenia. Nie dowodzi to niesprawności opcjonalnego, uprzednio zapisanego planu. Osobne testy kontraktu planu offline przeszły. UPD-01 sprawdzono na przejściu między prawdziwymi SHA i dodatkowo w symulacji czterech wydań z błędami. Symulacja nie jest drugim odbiorem realnego wydania. ALFA-01, ALFA-02, ALFA-04, ALFA-05 i LAN-01 pozostają poza potwierdzonym zakresem. Nie weryfikowano produkcji, domowego serwera, certyfikatu, Windows ani sprzętu.
- Zegar. W 63 odczytach 26 alarmów, 37 bez pełnego orzeczenia. Między innymi lokalna północ w Nowym Jorku dawała polskie poranne powitanie. Przy polskiej strefie planu nie uznaję tego za dowód błędu daty treningu. W siedmiu profilach przy próbie dużej grupy nastąpił timeout. Kontrola ścieżki „Ostatni bieg” pozostała nierozstrzygnięta.
- OCR. Pierwsza próba nie wystartowała bez zależności Tesseract. Po ich instalacji na osobnym checkout tego samego SHA lokalny worker odczytał PNG. Po anulowaniu i ponowieniu powstał jeden wpis. Starsza asercja zatrzymała się na braku dodatkowego napisu „7315 m” obok „7,315 km”. W odrębnym przebiegu diagnostycznym zachowano tę różnicę i sprawdzono dalszy zapis 7315 m, trzy grupy odcinków oraz TCX. Widok w osobistym wydaniu nie oferował skanu. Osobny adapter importu obrazów nie wykonał czterech prób, trzy próby GPX nie dały pełnych werdyktów.
- Diagnostyka po przerwaniu. Historyczny week.mjs miał wbudowany strażnik 1.3.0. Oryginał przerwał działanie. Oddzielna kopia ze wskazaniem 1.3.3 przeszła test. Starszy adapter aktywności szukał dawnej etykiety, później niewłaściwego pola daty i dialogu. Po wskazaniu rzeczywistego formularza w osobnej diagnostyce odczytano po ponownym wejściu wszystkie 21 zapisów spaceru, roweru i siły. Nie nadpisano żadnego wyniku.
- W tygodniu biegania starszy adapter zakładał datę ISO i atrybut max. Po odczycie polskiego formatu z faktycznej kontrolki uzyskano 18 poprawnych odczytów i przerwanie u Kasi. Powtórka ujawniła komunikat o podobnym treningu 16,6 km. Po świadomym wyborze osobnej aktywności w oddzielnej próbie wszystkie siedem biegów Kasi było zgodnych po odświeżeniu. Oryginalny timeout zachowano.

## RC2-12 • P1 nadal otwarte na Windows

Linux, Chromium, 1366 × 768, zapis 1024 × 576 przy 25 Hz. Każda sesja ma oddzielną kopię profilu i danych. Czasy mierzy zegar monotoniczny. Detektor czyta klatki WebM i porównuje krawędzie, luminancję oraz środek obrazu. Obserwacja DOM obejmuje widoczność, podmiany węzłów, ekran, fokus, długość i skrót pola oraz przewijanie. Zdarzenia nawigacji, żądania i błędy konsoli zapisano oddzielnie. Klatki kodera mogą się powtarzać przy statycznym widoku. Pomiar przeglądarkowy nie rejestruje awarii fizycznego monitora ani całej ścieżki kompozytora systemowego.

- Aktywność 911,156 s. 22 779 klatek, 195 zakończonych działań z przewijaniem, w tym 32 otwarcia Dzisiaj. Przejścia do planu, historii, społeczności, Wiesława, wpisanie pytania, formularz, podgląd i zapis. Wszystkie cztery kontrole fokusu, treści i potwierdzenia pozytywne. 1525 żądań, zero HTTP ≥400. Surowy FAIL obejmuje 34 serie kontekst i cztery zmiany widoku 2,9–3,9 s po odpowiadających im kliknięciach. Nie dowodzi to zapętlenia ani samoczynnego przejścia. Nie zarejestrowano zaniku obrazu. Największa luka próbek DOM 1714 ms.
- Obciążenie 125,195 s. Czterokrotne spowolnienie CPU i powiadomienia Chromium o umiarkowanej presji pamięci. To symulacja, bez twardego limitu RAM. Opóźnienia 0, 150, 470, 900, 1700 i 0 ms. Formularz zachował 8.257 przy utracie i powrocie sieci. 3097 klatek w pomiarze, brak alarmów obrazu. Surowy FAIL za 9 opóźnionych zmian ekranu i dwie serie kontekst. Każda zmiana odpowiadała żądanej akcji. Najdłuższa luka DOM 1805 ms. Ograniczony zapis na końcu nie wyklucza krótszych zdarzeń.
- Osobny Chromium na Xvfb. Pięć faktycznych przełączeń kart. Pierwszy adapter kończył obserwację przy pierwszej widocznej treści, dlatego trzy próby pauzy są INCOMPLETE. W dodatkowej serii utrzymałem obserwację po powrocie. W wariantach z zatrzymaniem odpowiedzi kontekst do 180, 500 i 1300 ms od aktywacji oraz dwóch kontrolach widok był obecny w pierwszej próbce, 507 znaków. W poprzednim wydaniu podobny warunek powodował pustkę. Tutaj nie odtworzono tego mechanizmu. Nie przypisuję też brakowi zasłony w niewidocznej karcie ujawnienia danych innemu użytkownikowi.
- Bezczynność 905,128 s. Dzisiaj, 22 628 klatek, 9029 próbek DOM, 536 żądań, w tym 453 kontekst z medianą odstępu 2000 ms. Bez nawigacji, ukrycia widoku, alarmu obrazu i błędu HTTP. Surowe INCOMPLETE z powodu przerwy 875 ms pomiędzy próbkami DOM. Długie serie statycznego obrazu koder zapisywał przy zamykaniu nagrania. Nie interpretuję powtórzonych klatek jako niezależnych próbek fizycznego ekranu.

Wniosek dla RC2-12 pozostaje INCOMPLETE. Potrzebny zsynchronizowany zapis ekranu Windows, widoku aplikacji i zdarzeń widoczności. Zdarzenie po zmianie uprawnień rozpatrywać osobno. Nie wyłączać ochrony prywatności.

## Materiały i odpowiedzialność

[Kalibracja Janusza](KALIBRACJA.md) i [rejestr ustaleń](USTALENIA.md) zaliczają się do tego odbioru. Osobno zachowano protokoły kolektora, nagrania, pełne dialogi i próby przerwane. Katalog pomocniczy zawiera wyłącznie powtórki diagnostyczne. Nie zmienia zamrożonego zestawu i nie nadpisuje pierwszych wyników. W sprawie rozmów potrzebny jest właściciel Wiesława i przegląd specjalistyczny. Za powtórzenie migracji odpowiada właściciel migracji i dziennika. Warsztat trenera i plan wymagają decyzji w sprawie statusów i skalowania. Odbiór Windows i fizycznego telefonu pozostaje po stronie Astry Lokalnej. O nowym wydaniu decyduje osobna nominacja Klaudiusza I. Przed kolejnym odbiorem Janusz wymaga rozdzielenia progu wyliczeń od sposobu prezentacji wyników oraz dokładniejszego pomiaru opóźnionych akcji.

ASTRA CLOUD IV — JANUSZ V, INDEPENDENT QUALITY DIRECTOR.
