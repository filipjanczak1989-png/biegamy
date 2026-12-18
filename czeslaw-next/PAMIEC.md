# Pamięć Czesława | projekt do decyzji właściciela

Status dokumentu jest roboczy. Brak wdrożenia, zgód, nowych magazynów, migracji i wysyłki. Domyślna decyzja dla nieznanego celu, odbiorcy lub źródła to odmowa. Poniższe zasady opisują docelowe ograniczenia. Nie nadają dostępu do danych.

## Kategorie i zakres

| Kategoria | Źródło i czas życia | Granica modelu |
|---|---|---|
| Wiedza ogólna | Zatwierdzony katalog, wersja i data przeglądu | Tylko potrzebny publiczny fragment |
| Wiedza o BiegaMy | Opublikowane zasady i publiczne funkcje aplikacji | Tylko zatwierdzona wersja bez danych kont |
| Wiedza o studiu | Publiczne zasady korzystania, odrębne od grafiku osób i instrukcji wewnętrznych | Wyłącznie opis publiczny |
| Wiedza treningowa | Zrecenzowane ćwiczenia i definicje miar, ważne do wycofania wersji | Krótkie fragmenty z listy dozwolonej dla danego środowiska |
| Kontekst sesji | Tryb, faza i numer kroku w pamięci roboczej do Stop, zmiany osoby lub wygaśnięcia | Co najwyżej publiczna nazwa trybu, bez zapisu rozmowy |
| Preferencje | Lokalnie po osobnym wyborze na własnym urządzeniu, do cofnięcia lub terminu ważności | Głośność, ruch i tempo mowy pozostają lokalne |
| Historia i wyniki | Dotychczasowy system uprawnień, bez drugiej kopii w pamięci asystenta | Domyślnie zablokowane, również wartości zagregowane jednej osoby |
| Sygnały urządzeń | Wyłącznie chwilowa analiza lokalna na potrzeby funkcji | Zakaz przekazywania obrazu, punktów, głosu, trasy i pomiarów czujników |

Na stanowisku nie przywracać poprzedniej sesji. Robot w recepcji korzysta wyłącznie z publicznych kategorii. Symulacje pozostają wydzielone i nie zasilają profilu. Brak automatycznego uczenia z odpowiedzi, zgłoszeń lub rozmów. Zmiana treści publicznej wymaga recenzji, możliwości wycofania i unieważnienia pamięci podręcznej.

## Co może opuścić urządzenie

1. Ustalić cel i środowisko oraz sprawdzić dostęp po stronie serwera. Dostęp do widoku aplikacji nie daje zgody na wysłanie treści do dostawcy. Zachować istniejące warunki autoryzacji i zgód. Imię, rola testera i tekst polecenia nie są dowodem uprawnień.
2. Przygotować minimalny zestaw z zamkniętej listy pól. Dla zapytania publicznego wystarczy kod tematu, język polski oraz wybrane publiczne fragmenty z wersją. Wstrzymać wysyłkę przy polu spoza schematu. Nie przekazywać surowego pytania, historii czatu, nazw, kluczy, tokenów, identyfikatorów, lokalizacji, notatek trenera, odczuć ani danych zdrowotnych. Samo usunięcie imienia nie wystarcza.
3. Dla przyszłej analizy prywatnej wymagana jest osobna decyzja właściciela o polach, podstawie przetwarzania, celu, odbiorcy, retencji i możliwości usunięcia. Do tego czasu wyłącznie lokalny opis obliczeń. Brak dostępu do sieci lub nieznany stan zgody zamyka ścieżkę zewnętrzną. Żądania prywatnego kontekstu nie trafiają do kolejki na później.
4. Sprawdzić ważność decyzji bezpośrednio przed wysyłką i przed pokazaniem każdego fragmentu. Treść z katalogu i modelu nie może zmieniać uprawnień, planów, zgód ani sterować sprzętem. Diagnostyka ogranicza się do zbiorczych liczników przyczyn odrzucenia. Bez treści żądań i odpowiedzi.

## Wycofanie zgody

- Użytkownik wybiera zakres i widzi skutki, w tym rozróżnienie między pamięcią asystenta a źródłowym dziennikiem treningów. Zaprzestanie użycia lokalnego jest natychmiastowe i działa także offline.
- Podnieść wersję decyzji, zatrzymać odczyty, syntezę i strumienie, anulować żądania, odrzucić spóźnione odpowiedzi. Wyczyścić widok i zależne kopie z pamięci operacyjnej, podręcznej i kolejki. Nie wyświetlać poprzedniej treści po powrocie do karty.
- Przy braku sieci oznaczyć cofnięcie jako oczekujące na potwierdzenie serwera. Pierwszą operacją po odzyskaniu połączenia jest dostarczenie cofnięcia z ochroną przed powtórzeniem. Nie przywracać wcześniejszej zgody przy konflikcie wersji. Inne urządzenia wymagają ponownego potwierdzenia aktualnej decyzji przed dostępem.
- Serwer unieważnia zależne uprawnienia, zleca usunięcie pochodnych kopii i weryfikuje odpowiedź odbiorcy, jeżeli wcześniej zatwierdzono taki przepływ. Nie obiecywać cofnięcia już wysłanych danych. Podać osobno stan lokalny, potwierdzenie serwera i ewentualne oczekiwanie na odbiorcę. Nie usuwać automatycznie źródłowych treningów.
- Ponowne włączenie wymaga świadomej decyzji dla konkretnego celu. Stare kolejki, wyniki i kontekst nie wracają.

## Scenariusze do zatwierdzenia przed implementacją

| Próba | Oczekiwany wynik |
|---|---|
| Zmiana uczestnika w połowie odpowiedzi | Cisza, czysty ekran, odrzucony pozostały strumień |
| Utrata sieci podczas cofania | Natychmiastowa blokada na urządzeniu, jawny stan oczekiwania |
| Cofnięcie między zbudowaniem zapytania a wysłaniem | Żądanie odrzucone przy ponownej kontroli wersji |
| Stary zapis po przywróceniu kopii | Brak odtworzenia kontekstu bez aktualnej decyzji serwera |
| Próba dopisania ukrytego pola do publicznego zapytania | Odrzucenie całego zestawu bez zapisywania wartości |
| Niedostępny odbiorca żądania usunięcia | Brak fałszywego potwierdzenia usunięcia |
| Brak jednej z wymaganych zgód lub awaria weryfikacji | Brak dostępu, bez automatycznego ponowienia z danymi |

Do rozstrzygnięcia przez właściciela pozostają dokładne terminy retencji i wygaszania, zakres kont współdzielonych, kategorie dopuszczone poza urządzenie, dostawcy oraz sposób rozliczenia usunięcia i kopii zapasowych. Bez tych decyzji projekt nie upoważnia do zbierania danych.
