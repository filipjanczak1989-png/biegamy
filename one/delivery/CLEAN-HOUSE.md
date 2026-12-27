# Clean House • odbiór integracyjny

## Astra Cloud I — wybór wydania i ograniczenia

Wejście Centrum korzysta z pary katalogProduktu i produktSha w rc2.mjs. Kontrola startu obejmuje Git, zgodność bajtów modułu z serwera z plikiem i źródłem Chrome oraz SHA dostawcy głosu. To identyfikacja uruchomienia, nie ciągła atestacja całego procesu. Powrót do bazy Director II a968181f pozostaje dostępny przez BM_PF_ORIGINAL=1 po zakończeniu bieżącej sesji. Zachowano wcześniejsze kopie. Nominacja GC II dotyczy starszej ścieżki operatora. Nie używać jej do promocji Director ani Personal Alpha. Dla Director II widoczny jest endpoint /v1, brak potwierdzonego numeru API Personal Alpha.

Do uzgodnienia z integratorem — pełny SHA kodu wraz z zatwierdzonym opisem kanału, identyfikatorem build, wersją API i dopuszczonym przedziałem klienta, procedurą migracji i powrotu. Nie ogłaszać zatwierdzenia na podstawie przykładowego JSON. To samo SHA sprawdzać dla raportu. Po nominacji powtórzyć test obu kont Identity (odmowa id-czytaj w swietlik wobec wymogu bm), Dzisiaj po powrocie z tła, planu i rozmowy.

## Astra Cloud II — rozmowa i test zgłoszenia

W głównym czacie pojedynczy przycisk rozpoczyna jedno pytanie. Tekst częściowy wyłącznie w widoku, do silnika trafia komplet po końcu rozpoznawania. Wyjście, ukrycie, przerwanie, utrata urządzenia i zmiana roli muszą zatrzymać tor. Stop, wyciszenie i tryb tekstowy pozostają dostępne. Wyciszenie blokuje automatyczny odczyt. Wymagana świadoma decyzja w interfejsie o zmianie planu.

Poprzedni adapter zmieniał zarówno wyjątek NotAllowedError z przechwytywania, jak i not-allowed rozpoznawania na tę samą instrukcję odblokowania mikrofonu. Wskaźnik urządzenia nie dowodzi transkrypcji. Tor rozpoznawania tylko processLocally, pl-PL, start(track), bez przejścia do usługi sieciowej. W próbie z sygnałem syntetycznym obserwowano start i audiostart bez wyniku do limitu, a w izolowanym Chromium także aborted przed wynikiem. Brak dowodu wspólnej przyczyny z próbą użytkownika. Nie usuwać ograniczenia rozwiązywania nazw. Powtórzyć po zmianie origin. W Centrum w zaawansowanej diagnostyce widoczne wyłącznie znaczniki etapów i kod błędu, bez audio i treści. Każdy odczyt dotyczy ostatniej próby w tym dokumencie, nie historii sesji. Sygnał oznacza próbkę powyżej progu, nie rozpoznanie słów. Potwierdzenie odsłuchu należy do człowieka.

## Astra Cloud III — mobilny kandydat loopback

Baza 5f7bbc2b9e3059cc04681e68b61b773abc8c6fa0, gałąź codex/mobile-clean-house, testowana poprawka 86ca1c64aa65cbd4e49e33ec884ddc6a13d3646a. Wyłącznie lokalny test na świeżym studiu syntetycznym. Nie przenosić tej bramy wprost do LAN. Dostęp poza komputerem wyłączony. Wymagana dodatkowa weryfikacja powiązania użytkownika z sesją przy odświeżaniu tokenów i żądaniach biznesowych. Nie wystawiać endpointów logowania demonstracyjnego.

Próba wymaga osobnego BM_ZYWE utworzonego przez one/zywe/zbuduj.mjs z --director, BM_ONE_ALPHA ze scenariuszem testowym, BM_TLS_HOST zgodnego z SAN oraz BM_TLS_DIR z niezależnym kompletem próbnym. Uruchomienie z katalogu repozytorium poleceniem
`node --no-warnings --import=./one/product-first/para.mjs --import=./one/product-first/obsada.mjs one/zywe/proba-https.mjs --director`.
Sprawdzono pobranie manifestu oraz tylko właściwego skryptu pracownika po parowaniu, odmowę innego Origin, złego adresu pracownika i ponowienia kodu, przekazanie x-one-api i HTTP 426 dla niezgodnej wersji, dwa logowania 200 i odmowę po wylogowaniu. Sprawdza żądania kolejno. Równoległość i pełna aktualizacja na fizycznych urządzeniach pozostają otwarte. Weryfikacja składników początkowo wykazała brak Three.js. Po przywróceniu przypiętych plików 42/42. Próba częściowej kopii miała 3 błędy z brakami plików. Pełne drzewo przed zmianami 50/50. Po zmianach 52/52 z parowaniem.

## Janusz — przypadki do niezależnego odbioru

- Pierwsze otwarcie i ponowny start z innym portem. Porównać prompt, granted i denied oraz politykę dokumentu. Odróżnić odmowę getUserMedia od błędu po uzyskaniu ścieżki audio.
- Wynik pośredni, podwójny event, urwany fragment po wyniku końcowym, cisza, zmiana karty, odłączenie wejścia i Stop. Brak ponownego wysłania i zwolnienie urządzenia przed odczytem. Pytanie o dzisiejszy plan i kontynuacja o jutro. Porównać z planem bez utrwalania tekstu w logach.
- Szkic po przerwie przy 299 i 310 sekundach od ukrycia formularza. W aktualnej bazie mobilnej ukryjSzkic odrzuca formularz od 300 s, także po udanym odnowieniu uprawnień. Nie deklarować odtworzenia po 310 s. Sprawdzić również cofnięcie dostępu, zmianę rewizji i wylogowanie.
- Janusz 0.4.1 bdb418b829df78005fb10e30f5ac0ad8ee2d4a7c. Panel tylko z czystych kopii i dedykowanego środowiska Python z Playwright. Sprawdzić odrzucenie obcego SHA, stan STALE po dobie, INCOMPLETE po utracie sygnału i nieprzenoszenie werdyktu. Brak wyniku Janusza dla aktualnego One. Testy Centrum 26/26, Voice 21/21, w tym symulowany tor audio.

🟢 ASTRA LOKALNA
OPERATION CLEAN HOUSE
Wersja Centrum: 20e7191b1fcb82c025d3b0e3aa2e142f284ea794
Wersja One: 6bac16dab2de0ce5c8a3d195fc9d221e2833df86
Stan głosu: 3970ef402273b609bfc28e0f3e7e16aab5786ff3, oczekuje na próbę fizyczną
Stan Identity: 403 na Director II do ponownego odbioru
Stan Janusza: adapter bez kwalifikacji
Telefon Filipa: brak odbioru
Telefon Kasi: brak odbioru
Aktualizacje: brak wspólnej nominacji
Pozostałe decyzje Dyrektora: Playwright, potwierdzenie odsłuchu i późniejsza decyzja o dostępie domowym
