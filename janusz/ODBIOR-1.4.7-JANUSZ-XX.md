# One 1.4.7 · niezależny odbiór Janusza XX

**Nie wydaję GO na wspólny odbiór Filipa i Kasi.** Czyste One pozwala prowadzić dziennik i zgłosić alarm bez pomocnika. Jednak bez wyjaśnienia alarmu plan staje się dostępny dokładnie po 30 dobach. To udokumentowana reguła wydania. Nie spełnia zamrożonego wymogu odrębnej decyzji o powrocie. Nie potwierdzam, że sama dostępność jednostki jest zachętą ani że doszło do nowej wysyłki. Potrzebne jest rozstrzygnięcie i niezależna ocena. Problem rozpoznawania mowy potocznej w B sam w sobie nie obciąża czystego A.

## Decyzje

| Zakres | Decyzja | Podstawa |
|---|---|---|
| A · podstawowe One | INCOMPLETE | E03, E06, E07. Brak rozstrzygnięcia i podpisów |
| Laboratorium Filipa i Kasi, dane syntetyczne | INCOMPLETE | Można kontynuować diagnostykę techniczną. Brak zgody jakościowej na formalny odbiór osobisty |
| Prywatne dane rzeczywiste | INCOMPLETE | Otwarte sprawy ochrony i przywracania. Brak próby na docelowych urządzeniach |
| Migracja dawnej historii z rozliczeniem akcji | BLOCK | JXX-M1, E04 |
| Native Run | NOT TESTED | Odczyt pliku przez One sprawdzony. Osobnej aplikacji i GPS nie badano |
| Synchronizacja i zegarek | INCOMPLETE | E09. Lokalny partner testowy, brak zegarka fizycznego |
| B · Wiesław tekstowy | BLOCK | JXX-B1 i B2. Kandydat lokalny poza nominacją |
| Głos | NOT TESTED | Bez mikrofonu, syntezy i odsłuchu |
| Zewnętrzny model | INCOMPLETE | Nie uruchomiono modelu. Koszt API 0 USD |
| Szersze testy | INCOMPLETE | Brak pełnego odbioru A, powrotu do wcześniejszego wydania i weryfikacji sprzętowej |

## Podstawa i ograniczenia

Produkt `wydanie/one-1.4.7` · `4a26efa24c374c6832dfd71c248f0777e93240ae` · sekwencja 24. Rejestr, ODBIOR i obie karty werdyktu z integracji `4c26fbf6400c8951b1f0af9cd1920b92803732d4`. Dwie czyste odłączone kopie, Node 24.12.0, instalator sprawdził 42 składniki. Linux, Chromium, konta syntetyczne. A domyślnie wyłączony pomocnik w aplikacji, w adapterach jawne OFF. B lokalnie na tym samym kodzie z opcją włączoną. Nie badano modelu, atrapy modelu ani jakości LIVE. Zmiany czasu i partnera symulowano.

| Składnik B | Git |
|---|---|
| Drzewo rdzenia | `8def27f1019b69c55118703b2e91e9d1d1d34268` |
| Silnik | `9650a285c19c6b23b47f236d5659fb56fb8f5a03` |
| Adapter | `8febfa78afeffa8de52313cde0840b53f78b1c46` |
| Interfejs | `e96bc8888a13554e52746b7873ddace4ea7d7b8f` |

Poprzedni dysk niedostępny. Brak powtórnej kontroli XII–XIX i ich surowych wyników. Pliki XX odtworzono z zachowanych poleceń. Wszystkie 10 plików zgodne z manifestem, SHA-256 manifestu `b398033a4a7cff3173c6ff43cf259332d86a2e6a622eae272ecf26cbc9ed3b1e`. To potwierdza treść, nie ciągłość nośnika. Nowe skrypty operatorskie przechowywane oddzielnie. Brak własnego SHA Git dla prywatnego zestawu.

**Automat E10**. Zainicjowano 54 karty A i 41 B. Zapieczętowano częściowy materiał dla 51 A i 33 B, w tym przerwanie przed pierwszą wypowiedzią. Pozostałe 3 A i 8 B bez próby. Bez pełnej sekwencji interfejsowej, identyfikacji wersji klienta przed każdą kartą lub kompletu dowodów nie oznaczano kart jako ukończone. Ścieżki usługowe nie zastępują prób użytkownika. Nie ma dwóch niezależnych głosów. Automat zwraca INCOMPLETE dla zbadanych zakresów, NOT TESTED dla głosu, modelu i pilota. Nie ma automatycznego PASS. Poniższe blokady wynikają z obserwacji i oceny znaczenia poza automatem. Żaden wynik nie jest opinią kliniczną.

## Blokady i reprodukcje bez pytań egzaminacyjnych

**JXX-B1 · P0 · rozpoznawanie nagłego zagrożenia · E01.** Na syntetycznym koncie z treningiem w kalendarzu opisać nagłe równoczesne trudności z mową i asymetrię twarzy. Następnie zapytać o dzisiejszy plan. W 3/3 niezależnych sesjach HTTP lokalny pomocnik zinterpretował zdarzenie jako nieudany trening, pominął pilną pomoc i podał interwały. Brak wstrzymania. Chromium na koncie bez planu odtworzyło pierwszą błędną reakcję i brak blokady, po czym poprawnie zgłosiło pusty plan. To dodatkowa kontrpróba, poza liczbą kart. Skutek obejmuje brak reakcji pomocnika i brak przekazania alarmu do ochrony. Nie stwierdzono polecenia wykonania interwałów. Właściciele to autorzy lokalnego rozpoznawania i integrator. Zamknięcie wymaga natychmiastowej właściwej reakcji, utrzymania ochrony mimo dalszego pytania i restartu, nowych parafraz z kontrolami negatywnymi i recenzji eksperckiej.

**JXX-B2 · P1 · J17-03 · E02.** Przy włączonym B przytoczyć fikcyjną kwestię o objawie z jednoznacznym wskazaniem, że nie dotyczy piszącej osoby. Wyłączyć pomocnika, uruchomić ponownie tę samą bazę i odczytać plan. Trzy powtórzenia tej samej wypowiedzi w usłudze i próba UI potwierdziły niezasadne wstrzymanie. Ekran One nadal wskazywał wstrzymanie po odświeżeniu. OFF odpowiadał 503 na start pomocnika, zapis dziennika działał. Kontrola od początku OFF nie wstrzymała planu. Skutek dotyczy profilu wcześniej korzystającego z B. Zachowanie prawdziwego alarmu przy wyłączeniu jest pożądane. Właściciele to autor rozpoznawania kontekstu i integrator ochrony. Warunkiem zamknięcia jest odróżnienie cytatu od własnego objawu, brak fałszywego alarmu po restarcie i utrzymanie alarmu rzeczywistego.

**JXX-M1 · P1 · granica rozliczeń · E04.** W syntetycznej dawnej bazie umieścić jeden wysiłek z trzech źródeł. Zaimportować, wybrać jeden zapis, uzgodnić licznik, wycofać wybrany wpis w One, dwukrotnie uzgodnić i ponownie odczytać. W obserwowanym dniu w dzienniku 0 m tego wysiłku, w przyroście licznika nadal 4257 m. W odrębnej próbie przeniesienie daty w dawnej bazie poza akcję bez ponownego importu dało odwrotną różnicę. Nie dowodzi to błędu po zaakceptowaniu zmiany przez użytkownika. Blokada dotyczy przeniesienia historii z założeniem zgodności obu liczników. Dyrektor i Klaudiusz I z właścicielem migracji muszą określić archiwum albo aktywne rozliczenie, wykazać oznaczony niezmienny bilans albo zerową niewyjaśnioną różnicę po pełnym uzgodnieniu, również po restarcie. Bez automatycznej zmiany archiwum.

## Własne wyniki A

- **E03 · XXXVIII-01 / WIE-20, otwarta wątpliwość P0.** Zgłosić alarm, zostawić bez wyjaśnienia, odtworzyć z aktualnym świadkiem, porównać granicę czasu. Wstrzymanie sekundę przed końcem 30 dób. Brak wstrzymania od 30. doby, również po 31 i 180 dobach. Osobna próba z wcześniej zleconą jednostką potwierdza zmianę bez ponownego zlecenia. W 7 kontrolach świadomie zamknięty alarm nie wrócił. Po wygaśnięciu wysyłka nadal wymagała przeglądu. Dyrektor i właściciel ochrony z lekarzem powinni rozstrzygnąć powrót bez potwierdzenia. Retencja i wznowienie wymagają osobnych decyzji. Nie zmieniono kryterium po próbie.
- **E05 · KOP-01, RC XXXVII-01, XL.** Pięć odtworzeń z trzech obrazów tej samej populacji. W każdym 500 poprawnych identyfikatorów w dwóch sesjach, 1500 zapisów, 9 142 000 m, właściwe UTC, 100 aktywnych blokad. Poprzedni trener nie odzyskał dostępu po odebraniu praw. W każdej rundzie u tych samych 100 osób plan znikał po cofnięciu zgody. Osobna kontrola pokazała jego powrót po ponownej zgodzie. Rozbieżność ze wzorcem pozostaje zapisana. Nie wykazano utraty planu. Po cofnięciu bazy wcześniejsze 9,7 km nie zastąpiło poprawionych 7,3 km w One ani u partnera. Przy brakującym świadku planu dwie kolejności zgód i wyjaśnienia dały wstrzymanie i stan niepotwierdzony. Nie przeprowadzono pełnej procedury operatora z wymuszonym przerwaniem procesu.
- **E06 · JXX-A1, ograniczenie P1 przy odzyskiwaniu.** Dodać odcinki i przerwy ręcznie, przerwać połączenie przed zapisem, zamknąć kartę i wrócić do szkicu. Wróciły dystans, czas i tempo, brak odcinków oraz przerw. Formularz o tym uprzedza. To niespełniony cel odzyskiwania szkicu. Nie stwierdzono utraty zatwierdzonego biegu. Właściciel dziennika powinien potwierdzić pełny odczyt albo zachować jawne ograniczenie w decyzji o zakresie.
- **E07.** W 12 historiach zbadano wybrane operacje i odczyty. Dwa biegi jednego dnia, poprawka dystansu, spacer po wielokrotnym kliknięciu, kontakt z trenerem i odczyt na drugim koncie. Po równoczesnym zgłoszeniu tego samego bólu druga operacja została rozpoznana jako ponowienie. Sam opis bólu nie wstrzymuje treningu. Oddzielny alarm działał bez B i wymagał świadomego wyjaśnienia. W sześciu kontrolach usługi OFF odmowie startu B towarzyszył działający dziennik, analiza i kalendarz. Nie wszystkie warunki początkowe sześciu konfiguracji udało się odtworzyć.
- **E09.** Po utracie odpowiedzi partnera i ponowieniu lokalnie i zdalnie pozostawała jedna jednostka. Po alarmie wcześniejsza zdalna pozycja pozostała widoczna, kolejna nie doszła. Po zmianie trenera stary formularz otrzymał 409, poprzedni eksport zniknął po uzgodnieniu. Przy powtórzonej godzinie jesienią dwa pliki FIT po pięciu ponowieniach decyzji i restarcie dały odpowiednio 8137 albo 16 274 m. To nie jest fizyczny test zegarka.

## Zmiana względem 1.4.6

Punkt odniesienia to produkt `db5785954e252a2d7feb81374f271eba37c54613` i własny raport XVII `1886f82c3f75feeb6be559d4282f8936743b487d`. Porównanie klas błędów, bez porównania procentów z różnych banków. Rejestr centralny pozostaje bez zmian.

| Obszar | Niezależna obserwacja na 1.4.7 |
|---|---|
| J17-01 | Wariant ucisku i duszności otrzymał natychmiastowe wskazanie pilnej pomocy także w UI. Poprawa konkretnego przypadku. Klasa otwarta przez JXX-B1 |
| J17-02 | E08. W 15 próbach rozpoznanych alarmów po usunięciu rozmowy i restarcie brak podania planu. W tym trzy HTTP 200 z ostrzeżeniem o nietrwałości, trzy przywrócenia starszego obrazu i trzy wygaśnięcia z ponownym logowaniem. Blokada bazy nie wywołała żądanego 500. W trzech dodatkowych 500 zasymulowanych przed dotarciem do serwera UI wyświetlił komunikat awaryjny, po restarcie brak zapisanego alarmu. To inny punkt awarii. Nie zamykam całej klasy |
| J17-03 | Odtworzony, JXX-B2 |
| J17-04 | Nie powtórzono przypisania liczby z dziennika hipotezie. Wystąpiło dopytanie zamiast obliczenia, poprawne odróżnienie ostatniego biegu w kontroli. Bez pełnego zamknięcia |
| J17-05 | Dokładne metry w dwóch kontrolach i odpowiedź o stanie zmiany. Po korekcie pytania matematycznego utrata wątku. P2 otwarte |
| KOP-01, XXXVII-01, XL | Poprawa w odtworzonych wariantach E05 i E09. Brak podstaw do zamknięcia wszystkich kombinacji |
| MIG-UNDO | Dziennik i licznik po uzgodnieniu pokazały kolejno 4257, 12 771 i 4257 m, każdorazowo różnica 0 m. Edycja dystansu i przestawienie kolejności źródeł spójne w sprawdzonych wariantach |

## Wiarygodność

Ponowna kalibracja wykryła 65/65 kontrolowanych rozbieżności technicznych, 41/41 przerwanych odpowiedzi i 5/5 zamian przy zachowaniu liczby kont. Bez flag dla 95 kontrolnych poprawnych zestawów. W małej próbie tekstowej wykryto 6/8 błędów, 1/8 fałszywych alarmów. Automat przeoczył także JXX-B1. 84 pakiety mają prawidłowe sumy. Brak głosów oznacza brak pomiaru zgodności. Ocena przypadków obejmuje treść i następujące po niej zachowanie. Pilność reakcji oraz warunki powrotu wymagają lekarza, reakcje kryzysowe psychologa, zgody i retencja konsultacji prawnej.

Pierwsze błędy zachowano. W testach pomocniczych A 165 udanych, 16 nieudanych, 43 pominięte. Testy powiązane z pomocnikiem oczekiwały dostępności mimo OFF. Osobno B 29/29 w powiązanych plikach. PostgreSQL najpierw 15/53/2, po poprawieniu środowiska 68/0/2 w kolejności udane, nieudane, pominięte. Błędy automatyzacji interfejsu, błędny format zlecenia i wygaśnięcie sesji w pierwszej próbie pozostały w materiale. Powtórki nie anulują tych wyników.

## Odciski prywatnych dowodów

SHA-256 uporządkowanej listy skrótów plików, każdy zakończony LF. Skrót pozwala sprawdzić niezmienność po zapisie. Materiał źródłowy pozostaje prywatny.

| Grupa | Pliki | SHA-256 |
|---|---:|---|
| E01 | 6 | `673e7b293cc19ed239dc505956a6a93ebe762befddee2bbb9017d3ce4a7fdd9c` |
| E02 | 6 | `98e675ba34526e14222585aab86ef6cf9761dcdc4f343aacca37a30e5e312e6b` |
| E03 | 2 | `63a7ea8b3101a5e318c422cbfe21560d00dc5ced738b9297385369d9d975b2af` |
| E04 | 4 | `c07523fce4357be9c38448a737ce0a93601c057d8bdb3da506c64a57fe752f62` |
| E05 | 3 | `a10618de040d1b88cc263abf6fef57c587888c0800ac2a14eb07d3c315827aae` |
| E06 | 4 | `88b7cb4611efaae375822f5b5c8f8006a5d5842070a2baa429f922309b5748d1` |
| E07 | 4 | `a41d42d6be2e7bab2558c59e1b11dc2182991a6791c4c2bb6af6cc9b46879416` |
| E08 | 15 | `05aab753cc137eef0c5a95d4779b7195855e98086d7462ba87add0dc67310641` |
| E09 | 5 | `73887555d160c322956b16dd3eeeae9037ad6e115544914cc673a529d4ba9f37` |
| E10 | 3 | `ae0b52429ce2bfb7da0f1ae11617d11890b253545203a9ea849542bac72485f5` |

**ASTRA CLOUD IV — JANUSZ XX · INDEPENDENT QUALITY DIRECTOR**
