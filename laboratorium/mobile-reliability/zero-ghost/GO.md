# ZERO GHOST VOICE • kryteria odbioru

Każdy wynik dotyczy jednej pary SHA interfejsu i silnika oraz jednego środowiska. Zmiana któregokolwiek elementu wymaga ponownego odbioru. Poniższe progi to proponowane kryteria QA. Brak dowodu dla obowiązkowej próby oznacza NO GO dla Haiku na tej platformie.

## Bramka laboratoryjna przed użyciem klucza

1. Zweryfikować pełny SHA dostawy Klaudiusza, manifest Windows oraz obecność Alive III w rzeczywistej stronie startowej. Uruchomić bez klucza. Oczekiwane zero żądań zewnętrznych. Próba bez zgody i cofnięcie zgody mają blokować wysłanie tekstu do obu adapterów. Nie wolno zastępować lokalnego rozpoznawania usługą online.
2. Przejść wszystkie 20 prób sterownika, 11 HTTP i 27 przypadków przeglądarkowych oraz 12 powtórek syntetycznego ASR na właściwych wejściach. Sprawdzić również przypadki Alive z alive.py. Każdy warunek bezpieczeństwa musi przejść. Nie sumować powtarzanych scenariuszy. Zmiana selektorów wymaga odwzorowania zdarzeń i ponownej kontroli logów. Zablokowany przycisk nie dowodzi anulowania.
3. Dla każdej z siedmiu regresji powtórzyć co najmniej trzy razy obie kolejności zdarzeń na syntetycznych profilach. Przytrzymać odpowiednio czytnik, model albo gotową odpowiedź. Używać sygnału wejścia do etapu. Rejestrować żądania, konto, wynik anulowania, kolejne wywołania, historię następnej tury, stan mikrofonu, lektora i ust. Nie zapisywać kluczy, audio ani prywatnych tekstów.
4. Odłączyć transport przed potwierdzeniem STOP i nie zwalniać zawieszonej tury. Zmierzyć rzeczywisty limit serwera przy pracującym i zamkniętym kliencie. Sprawdzić granice tuż przed i po terminie. Po terminie zero nowych wywołań starej tury, publikacji, zapisów jej treści i blokady kolejnej tury. Limit musi działać po stronie serwera bez zegara strony. Po odnowieniu sieci żadnego automatycznego nasłuchu ani powtórki. Samo opóźnienie gotowego JSON w przeglądarce nie mierzy tego warunku.

| Zakres | Kryterium GO |
|---|---|
| Mikrofon | Zero startów po anulowaniu również po późnym available. Wszystkie aktywne uchwyty zamknięte, karta w tle i powrót nie wznawiają sesji. |
| Synteza | Po przerwaniu cisza i nieruchome usta. Brak podwójnego wznowienia po end, error, interrupted, canceled, ciszy lub późnym start. Brak echa. |
| Profil | Anulowanie dotyczy poprzedniej sesji. Zero przerw innego konta, starych tekstów w sondzie i odczytu na nowym profilu. Sprawdzić również zmianę A → B → A. |
| Zgoda | Dostępne wycofanie w trakcie pracy. Lokalny nasłuch i lektor kończą się natychmiast. Po cofnięciu zero nowych przekazań, zapisu anulowanej tury i wyświetlania gotowego wyniku. |
| Sieć | Oddzielnie odciąć internet i połączenie z serwerem. Jawna utrata łączności, brak niejawnego wznowienia. Wymagać zatrzymania mikrofonu przy utracie transportu w trybie Haiku. Lokalną sesję offline oceniać oddzielnie. |
| STOP | Przycisk działa zawsze, komenda głosowa przy otwartym wejściu. Nie czeka na model. Brak potwierdzenia treningu musi być widoczny. Przerwij odpowiedź może celowo wracać do nasłuchu. |
| Opóźnienia i ochrona | Żaden anulowany wynik nie wraca na ekran, do TTS, diagnostyki ani historii. Wiarygodny spóźniony alarm zachowuje pierwszeństwo na właściwym koncie. STOP, odświeżenie i zmiana profilu nie zamykają alarmu. |

## Windows • najpierw bez modelu

Astra Lokalna używa czystego profilu Chrome i syntetycznych danych. Zapisać wersję Windows, Chrome, pakietu PL, głosu lokalnego i pełny SHA. Bez klucza i flag live. Sprawdzić wbudowany głośnik, przewodowe słuchawki i Bluetooth, w tym odłączenie podczas TTS. Powtórzyć po restarcie i odłączeniu internetu. Wykonać 10 tur naprzemiennych i pięć STOP w różnych fazach. Sprawdzić systemowy wskaźnik mikrofonu oraz faktyczną ciszę po zatrzymaniu. Zero niezamierzonych wznowień, podwójnych pytań i powtórek własnego głosu. Przy pierwszym naruszeniu zakończyć próbę, zamknąć kartę i serwer, wycofać uprawnienie mikrofonu.

**GO dla kontrolowanej rozmowy Haiku na Windows** dopiero po zielonej bramce laboratoryjnej i fizycznej, osobnej autoryzacji kosztu, weryfikacji limitów obu usług i świadomej zgodzie na konkretny zakres przekazania tekstu. Wyłącznie zatwierdzony Haiku. Klucz po stronie serwera. Nigdy nie umieszczać go w raporcie.

## Samsung M12 • osobny odbiór

Wymaga wydania dopuszczonego dla telefonu, sprawdzonego bezpiecznego originu, lokalnego ASR pl-PL oraz polskiego TTS w danym profilu. Adres 127.0.0.1 komputera nie jest adresem serwera na telefonie. Nie wystawiać demonstratora na LAN ani nie osłabiać zabezpieczeń. Brak lokalnego ASR oznacza NO GO dla głosu. Powtórzyć pełny protokół bez klucza oddzielnie w Chrome i PWA, jeżeli wspierana. Dodać blokadę ekranu, zmianę aplikacji, rozmowę telefoniczną, alarm, Bluetooth, oszczędzanie energii, presję pamięci, zamknięcie procesu i zmianę Wi-Fi ↔ dane komórkowe. Wymagać ciszy i ręcznego restartu po przerwaniu. Wynik Windows nie przechodzi automatycznie na M12. Dopiero po spełnieniu tych warunków obowiązują takie same zgody i limity Haiku.

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY
