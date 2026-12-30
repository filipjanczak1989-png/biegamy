# NEVER LOSE A RUN V · NO FAKE SUCCESS

**NO GO dla rozmowy z Haiku i bezwarunkowego potwierdzania eksportu planu.** Dwie najważniejsze reprodukcje to obecność drugiej karty po STOP oraz inna treść zdalnego treningu przy prawidłowym identyfikatorze.

## Zakres odbioru

- One roboczy Klaudiusza I, codex/claudius-stabilizacja-133, 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Bez nominacji wydania w tym raporcie.
- GIVE HIM A VOICE, claude-cloud/your-running-companion, 1106241dba1abaae9c9e369143dc29b7fe3f0d0b. Zbudowany pakiet z widokiem Alive III oraz osobny widok techniczny.
- RC XXIV fd156d1e8af5c7bfa033e5c88ab416d3d50b4c64, RC XXV a35aba880b3e503a27187dbd4568d3a10ff92d05, RC XXVI 567ec030d1c8d6cbd2d81593241dbcc6b559ab21. Z raportów wykorzystano rozróżnienie daty treningu i wpisu, kontrolę 401 i ponowienia oraz przełom roku. Nie powtarzano testów 500 osób ani audytu dostępu trenera po transferze.
- Linux, Node 24.12.0, Chromium z Playwright, zegar testowy, lokalne HTTP i SQLite, syntetyczne konta, lokalny symulator Intervals, atrapy mowy, modelu i czytnika. Brak sprzętu i połączeń z usługami sportowymi lub modelem. Wynik One i odczyt symulatora są osobnymi dowodami. Producent i zegarek pozostają NOT TESTED.

| Zakres | Decyzja | Uzasadnienie |
|---|---|---|
| Lokalny lektor | NO GO w Alive | Pisanie z odczytem działa bez mikrofonu. Cofnięcie zgody nie wycisza już rozpoczętego odczytu |
| Mikrofon | NO GO | Nadal słucha po revoke. Drugi nasłuch w dwóch kartach zablokowany prawidłowo |
| Rozmowa ciągła | NO GO | Po revoke i zakończeniu lektora wraca nasłuch |
| Haiku | NO GO do próby live | Wariant dwóch kart przepuszcza anulowaną turę do atrapy. Sam Haiku NOT TESTED |
| Drugi czytnik | NO GO w pełnej ścieżce | Pojedyncza karta zalicza W4-02, druga może potwierdzić obecność |
| Import treningów | GO dla liczebności i ochrony korekt Intervals, NO GO dla pełnej zgodności | Start i strefa pozostają stare. FIT wymaga kontroli jakości |
| Eksport planów | NO GO | 8/10. Brak rozpoznania konfliktu treści w dwóch kierunkach |

## Klaudiusz I · eksport

[Wyniki 10 prób](logs/push.log) · [reprodukcje](outbound.mjs). Dwa plany 5 i 7 km i jeden obcy wpis kontrolny. Osobno obserwujemy stan One i prawdziwą zawartość mapy symulatora. Nie utożsamiamy deklaracji HTTP z zapisem.

- Z HTTP 200 bez trwałego wpisu i po częściowym zapisie licznik One wyniósł 0 z błędem, kalendarz odpowiednio 0 lub 1. Przy ukryciu pierwszego GET i utracie odpowiedzi po zapisie One również nie ogłosił sukcesu. Po restarcie, 61 i kolejnych 17 minutach wynik 2/2. Także 429, zerwanie, wymiana nieważnego tokenu i ponowne wejście po 401 przeszły. We wszystkich 10 próbach po restarcie obcy wpis zachowany, zero dodatkowych wierszy.
- **P1 conflict, jedno fałszywe potwierdzenie zgodności treści.** Pomiędzy POST i GET zmień w symulatorze description pierwszego własnego wpisu z 5 na 19 km, zachowując ID, datę i klienta. One pokazuje 2 bez błędu, kalendarz zawiera 19 i 7 km. Stan trwa po restarcie. To zmiana opisu, nie dowód zmiany odcinków na zegarku.
- **P1 edit, jedno nadpisanie edycji zdalnej.** Po pierwszym potwierdzeniu trener zmienia 5 na 6 km. Przed kolejnym wysłaniem zmień zdalny opis tej samej jednostki na 19 km. Upsert zapisuje 6 km bez ostrzeżenia. Decyzja integratora dotyczy pierwszeństwa One dla własnych wpisów. Kryterium laboratorium wymaga jawnego konfliktu lub jawnie uzgodnionego pierwszeństwa.
- Wymagać kontroli wersji lub porównania poprzedniej i bieżącej treści przed aktualizacją oraz zgodności istotnych pól po zapisie. Rozróżnić „znaleziono wpis” od „treść zgodna”.

## Klaudiusz I · pobieranie

[19/19 asercji liczebności i wybranych wartości](logs/import-final.log) · [kod](inbound.mjs). Po pełnym ponowieniu 0 brakujących logicznych treningów, 0 nadmiarowych, 0 nadpisanych ręcznych korekt w 4 próbach. Pierwsze HTTP 200 z pustą listą pominęło jeden bieg, częściowa lista jeden z dwóch. Po restarcie i ponowieniu oba scenariusze kompletne. Pusta odpowiedź nie dowodzi kompletności źródła. W lost odcięto odpowiedź One na uruchomienie synchronizacji, a zapis potwierdzono później w dzienniku. Obsłużono opóźnienie, 429, zerwanie, nowe połączenie OAuth i wznowienie po wygaśnięciu sesji.

- Dwa urządzenia, 7315 i 7271 m, ruch 2580 i 2561 s, starty oddalone o 35 s. Jeden wpis również przy przekroczeniu północy, zmianie strefy drugiego źródła i późniejszej zmianie jego czasu. Dwa identyczne biegi oddalone o 4 h dają dwa wpisy.
- Start 31 grudnia o 23:55 w Warszawie, korekta w styczniu do 7411 m. Po zmianie źródła na 8100 m i restarcie pozostaje 7411 m z ostrzeżeniem. Także równoległa edycja podczas pobierania nie nadpisała korekty.
- **P1 do ustalenia zasad.** W changed zmień oba pola startu o +120 s i ruch z 2580 na 2530 s. Ruch się zmienił, UTC pozostał pierwotny bez uwagi. W zoneShift zmień strefę na America/New_York i lokalny start na 06:00 przy stałym UTC. Pozostało Europe/Warsaw bez uwagi. Wymagać zgodności albo czytelnej informacji, że oryginalny czas jest chroniony. Te dwie obserwacje nie są objęte zieloną asercją liczebności.

## FIT

[21 plików](fixtures) · [18/21 prób](logs/fit-final.log) · [analiza niezależna od podglądu](logs/analysis.jsonl). Odczyt binarny, podgląd w Chromium, próba zatwierdzenia, odczyt dziennika. Sumy SHA-256 w logu. F02 bez środkowego LAP i niepełny F19 nie zapisały błędnego podsumowania. F07, F12 oraz połączony F18 ostrzegają o cofnięciu licznika lub luce. Po akceptacji 3000 m, 1020 s łącznie i 900 s ruchu. F17 z dwoma zdarzeniami pauzy również zachował te wartości. Nie badano automatycznego wykrywania postoju przez fizyczny zegarek.

- **F15**. Wstaw kadencję 248 na jedną nogę. Analiza miary zwraca średnią 496 i wylicza długość kroku, bez ostrzeżenia. Dziennik nie zapisał 496. Przed użyciem do analiz oznaczyć niewiarygodność.
- **F16 i F20**. Pozostaw 3000 m w liczniku i okrążeniach. Unieruchom współrzędne albo podwój ich odchylenia od początku. Zwykłe zatwierdzenie zapisuje 3000 m bez ostrzeżenia o rozbieżności. Kryterium QA wymaga rozpoznania konfliktu przed zapisem. Nie przesądzamy, że GPS ma zastąpić dystans urządzenia.

## Cloud III i Astra II · głos

- [20/20 sterownik](logs/contract-audio.log), [11/11 HTTP](logs/1106241d-http.log), [27/27 techniczny UI](logs/1106241d-ui.log), [12/12 zdarzenia ASR](logs/1106241d-voice.log). Zmieniono tylko warunek sygnału done w atrapie testowej, aby zero wywołań modelu mogło zakończyć próbę. [1000/1000](logs/soak.log) losowanych tur jednego sterownika, ziarno 87144, bez nakładania wejścia na start mowy. To nie jest 1000 rozmów w przeglądarce.
- [Alive 13/17](logs/alive.jsonl). ZG-01 po 26,7 s bez powrotu głosu, właściwe konto przy zmianie profilu, STOP podczas inicjalizacji i pierwszeństwo ochrony zaliczone. Ustawienia profilu i zgody ukryte w trakcie nasłuchu, przy samym offline aktywne wejście, spóźniony start po odłączeniu urządzenia porusza ustami mimo ciszy. Ukryte kontrolki badano także przez wymuszenie change.
- [12/14 kombinacji](logs/combos.jsonl). Cofnij zgodę w czasie słuchania albo odczytu. Wejście lub TTS pozostaje aktywne. [Po pełnym końcu TTS](logs/extra.jsonl) nasłuch wraca bez kliknięcia. Brak końca TTS poprawnie uruchamia limit. Dziesięć STOP daje jeden stop, ale dziesięć interrupt. Dwie karty mają jeden mikrofon. Tło, blokada, słuchawki i restart są symulowane.
- [Tryby pisane 7/9](logs/typed.jsonl). W4-01 ustępuje we wszystkich trzech trybach. Po unieważnieniu wraca pole pisania. Pisze-glos czyta bez startu wejścia. W dwóch trybach z głosem revoke po rozpoczęciu czytania nie wycisza. [XXIII-01 i XXIII-02 9/9](logs/flow.jsonl) wraz z kontrolami zgód, historii sportowej i restartem.
- [Online 24/24](logs/online.jsonl), [offline 12/12](logs/offline.jsonl) dla jednej karty, blokada czytnika lub modelu. W4-02 w tym zakresie zaliczony. [Granice czasu i zamknięcie klienta 18/18](logs/boundary.jsonl). Nie dodawać wyników powtarzanych warstw.
- **P0 do ponownego odbioru, W4-02 z drugą kartą**. [Sześć prób](logs/peer.jsonl). W tej samej sesji otwórz drugą kartę Alive. W pierwszej przytrzymaj czytnik po syntetycznej wypowiedzi Szafir. Zasymuluj offline tylko w tej karcie, odetnij nowe żądania turn i naciśnij STOP. Pozostaw kanał drugiej karty i stare żądanie. Po 350 ms zwolnij czytnik. Bez drugiej karty 0/3 wywołań, z drugą 3/3 oraz znacznik w sondzie kolejnej tury. Pierwsza karta milczy. Serwer grupuje kanały według wspólnego ciasteczka. Wymagać potwierdzenia od inicjującej karty i konkretnej tury. Symulacja selektywnego zerwania, bez rzeczywistego wycieku do dostawcy.

## Odtworzenie

W osobnym klonie po pobraniu obu rewizji przejdź do laboratorium/mobile-reliability/v i uruchom bash replay.sh. Wymagane Node 24.12.0, Playwright dla Python i Node, Chromium pod /usr/bin/chromium, Git i tar. Skrypt zapisuje logi i dane testowe w kopii. Sprawdzaj wartości ok, liczbę wierszy i obserwacje, sam kod wyjścia nie oznacza zaliczenia. [Protokół sprzętowy](LOKALNA.md) · [wcześniejszy AFTER](../hear/README.md).

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY
