# Architektura danych i kontrakt lokalny

## Model docelowy

Jedna tożsamość istniejącego Auth. Profil publiczny zawiera wyłącznie pola opublikowane za zgodą. Członkostwo łączy konto, organizację, rolę, zakres lokalizacji, okres ważności i wersję odwołania. Nie wyprowadzać identyfikatora organizacji z nazwy, koloru, adresu ani deklaracji klienta. Klucze złożone organizacja + identyfikator dotyczą także odwołań między rekordami. Trener potrzebuje jednocześnie aktualnego przypisania, właściwego celu i zgody. Personel obsługuje karnety w przydzielonych lokalizacjach. Operator ma osobny zakres platformy, wyłącznie agregaty. Wspólna społeczność nie dziedziczy praw do danych klubu.

Katalog pakietów jest konfiguracją, a nie cennikiem. Uprawnienie efektywne jest częścią wspólną autoryzacji operacji, funkcji pakietu, ważności zgód i dozwolonego zakresu. Docelowo sprawdzać to w API i bazie również przy eksporcie, zadaniach tła, pamięci podręcznej i subskrypcjach. W demo nie ma połączenia z bazą. Limity w dane.mjs służą wyłącznie próbom zmiany pakietu.

## POST /v1 w lokalnym demo

JSON z polami typ, q i sesja. Identyfikator sesji istnieje tylko w pamięci klienta. Host i Origin muszą wskazywać port procesu na pętli lokalnej. Testowy wybór konta jest otwarty. Nie publikować tej funkcji w przyszłym API.

| Operacje | Wywołujący i cel | Sprawdzenie i efekt | Błąd i powrót |
|---|---|---|---|
| konta, demo, kontekst, zmien, wyjdz | lokalny tester wybiera fikcyjną tożsamość | serwer odczytuje role, wymienia kontekst, odcina stary | 401 wygasła sesja, 403 brak roli, wybrać ponownie |
| wlasne, zgoda | zawodnik czyta swój tydzień, zmienia zgodę | konto z sesji, unieważnienie szkicu i wersji | ponowna zgoda nie odtwarza szkicu |
| plan, szkic, zatwierdz, odrzuc | przypisany trener przygotowuje plan | cel i wersja, źródło i wersjaZ, trening oraz dzień lub caly. Szkic kopiuje typy bez tempa i odczuć. Decyzja zostaje w historii | 409 konflikt, odczytać ponownie. Cofnięcie przez nową wersję |
| studio, rezerwuj, obecnosc | uprawniony personel potwierdza zajęcia klienta | lokalizacja, unikalność i miejsca. Pierwsze wejście zmniejsza stan karnetu | ponowienie bez drugiego obciążenia. Korekta wizyty jeszcze niedostępna |
| branding, rozlicz, odwolaj | administrator wyglądu lub właściciel | walidacja koloru, tekstu, wersji lub relacji. Odwołanie zamyka sesje | zmiana wyglądu przez następny zapis, członkostwo przez restart demo |
| symuluj, uniewaznij | personel z prawem konfiguracji | jednorazowe parowanie w procesie, generacja i ważność. Brak adaptera wykonawczego | powtórzyć po odłączeniu |
| platforma, pakiet | operator odczytuje wykorzystanie i zmienia licencję | sprawdzenie limitów i wersji, unieważnienie sesji organizacji | odmowa bez częściowego zapisu. Powrót przez kolejną dozwoloną zmianę |
| gra, wydarzenia | zawodnik testuje izolację źródeł, członek klubu widzi listę | wyłącznie gra i symulacja, bez nadawania osiągnięć lub kilometrów | nieprawidłowe źródło odrzucone |

## Granice systemu

Przeglądarka korzysta tylko z lokalnego serwera. Brak internetu nie blokuje panelu. Brak serwera przerywa operację. Restart kasuje testowe dane. Brak trwałej kolejki. W przyszłości osobna kolejka offline dla każdego konta i organizacji z kluczem idempotencji, wersją planu i stanem potwierdzenia. Przed synchronizacją ponowna autoryzacja. Konflikt trafia do człowieka. Sport, gra, aktywność ręczna i import mają oddzielne źródła. Powiązać zdublowane identyfikatory dostawców dopiero po sprawdzeniu zgodności. Nigdy automatycznie nie sumować podobnych prób. O wyniku akcji, odznace i prawie zapisu rozstrzyga istniejąca logika serwerowa.

Przeglądarka trenera nie otrzymuje obrazu z kamery. Studio docelowo stosuje lokalny koordynator, oddzielną tożsamość urządzenia i jedną dzierżawę głosu na strefę. Model nie otrzymuje uprawnień, surowych danych ruchu ani dostępu do silników. Zakaz niedozwolonej techniki oddechowej i diagnostyki medycznej pozostaje. Utrata modułu pozostawia ręczny plan i kalendarz dostępne.

## Kontrakt importu w izolacji

dziennik.mjs jest biblioteką bez trasy HTTP. Tylko zaufany host po autoryzacji może wybrać organizację, konto i port dostawcy. Nie traktować parametrów otworz jako uwierzytelnienia. Identyfikator zewnętrzny jest unikalny w obrębie dostawcy, profilu i rodzaju rejestru. Wpisy wirtualne mają osobny magazyn. Wynik sportowy wymaga jeszcze kwalifikacji do każdej akcji według jej regulaminu. Moduł nie nalicza wpłat ani odznak.

Dzień z chwili rozpoczęcia w strefie źródłowej jest ustalany przy imporcie. Obsługiwane lata lokalne od 1900 do 2099. Dwa importy nachodzące na siebie albo rozpoczynające się w odstępie do 120 sekund trafiają do sprawdzenia zamiast podwajać sumę. To konserwatywny filtr, może zatrzymać odrębne krótkie wysiłki lub przeoczyć duże przesunięcia czasu. Zakaz automatycznego rozstrzygania. Zmiana treści pod tym samym identyfikatorem wymaga rozpatrzenia konfliktu. Brak czasu ruchu wyłącza obliczenie tempa i prędkości. Zapis wyłącznie w pamięci, bez automatycznego zasilenia innych modułów.

Aktualizacja kontraktu testowego. W v1 zawodnik może wybrać importuj, porownaj i rozstrzygnij. Tylko para próbek zdefiniowana przez serwer. Pola źródła i dystansu nie są przyjmowane od użytkownika. Jedynym parametrem decyzji jest decyzja z wartością duplikat albo osobny. Dane trwają do restartu serwera. Zapis decyzji powstrzymuje ponowny import tego samego identyfikatora. Decyzja o osobnym wpisie wymaga dodatkowego potwierdzenia w interfejsie. Brak cofania decyzji poza restartem prób. Obsługę dowolnej liczby konfliktów i identyfikator decyzji trzeba zaprojektować przed rozszerzeniem poza stałą parę.

## Decyzje o próbnym imporcie

Serwer wybiera jeden z czterech stałych zakresów fikcyjnego konta i organizacji po weryfikacji roli. Przeglądarka wysyła wersję i decyzję. Odrzucenie starej wersji zwraca 409. Cofnięcie dopisuje zdarzenie. Odczyt odtwarza tę samą parę z kodu, więc zmiana próbek wymaga nowej wersji formatu. Obie implementacje używają decyzje.mjs. Opcjonalny plik one/proba-lokalna.sqlite zawiera tylko zakres, numer i decyzję. Bez kont, sesji, ról, planów i pomiarów. Transakcja obejmuje kontrolę wersji i dopisanie zdarzenia. Niezgodny numer formatu lub identyfikator bazy blokuje start, luka w historii blokuje odczyt. Brak odporności na celowe zmiany lokalnego pliku. Koszt odtworzenia rośnie liniowo z liczbą decyzji, synchroniczny dostęp ogranicza ten wariant do lokalnych prób.

Pulpit używa operacji pulpit z filtrem nazwy, numerem strony od zera i wybranym identyfikatorem. Najpierw serwer filtruje przypisanie i zgodę, potem wyszukuje oraz stronicuje. Szczegóły tylko dla jednego profilu, najwyżej cztery decyzje. Zachowano wcześniejszy kontrakt plan dla zgodności. Zamiana dni jest szkicem. Kopiowanie tygodnia z menu jest ograniczone do bieżącej strony.

Wizyty lokalne. Migawka JSON 3 w istniejącej bazie serii dodaje dziennik rezerwacji, obecności, rozpoczęć i zakończeń. Format 2 miał tylko profile i odmowy. Starsze klienty nie powinny otwierać nowego pliku. Zawsze uruchamiaj wersje w osobnych katalogach. Saldo wynika ze stałego karnetu próby i potwierdzonych wejść. Zapis warunkowy całej migawki poprzedza zmianę pamięci, a odczyt wykonuje ponownie te same reguły. Obowiązuje jedna wizyta na klienta i identyfikator terminu. Dwa testowe terminy nie odnawiają się codziennie. Przed zajęciami cyklicznymi potrzebne są trwałe identyfikatory wystąpień, historia zakupionych wejść i obsługa korekt. Zegar raportu mierzy czas ścienny od startu do końca, również w trakcie przerwy serwera.

Rezygnacja. Operacja zwolnij dopisuje zdarzenie wyłącznie przed obecnością. Nie usuwa historii. Cykl klienta na terminie wzrasta przy każdej rezygnacji. Stary klient bez numeru działa tylko w pierwszym cyklu. Zmiany dotyczą tej samej organizacji i lokalizacji co rezerwacja. Przy wyścigu z potwierdzeniem wejścia pierwsza poprawna operacja wygrywa, druga otrzymuje konflikt. Starszy program nie odtworzy nowego zdarzenia. Używać osobnych baz poszczególnych wersji.

## Podgląd dopasowania importu do planu

Serwer czyta porownaj albo raportBiegu z obecnego dziennika. Konflikt wstrzymuje porównanie. Wycofane wpisy i kanały gier nie należą do zbioru wejściowego. Dla aktywnych wpisów wyznacza dzień w Polsce przez kluczDnia. Odczyt kalendarza otrzymuje org, konto, daty i oddzielny AbortSignal. Host musi potwierdzić relację konto do profilu zawodnika. Zwraca org, konto, zawodnik oraz plany z id, athlete_id, date, type, status i distance_km. Brak adaptera zwraca null. Zawodnik w odpowiedzi jest identyfikatorem profilu w danej organizacji. Aplikacja nie przyjmuje tego mapowania z przeglądarki.

Wybór przez wybierzPlanDoDomkniecia i wiarygodneWykonanie z supabase/functions/_shared/domknij-plan.mjs, bez klienta bazy. Kolejność rozstrzygniętego dziennika odpowiada kolejności przetwarzania. Domknięcie i wiarygodność dystansu to osobne wyniki. Jeden plan zajmuje najwyżej jeden log. Kontrola sesji i wersji powtarza się po oczekiwaniu. Obowiązuje limit 1500 ms na odczyt. W przypadku awarii historia nadal działa, odpowiedź spoza zakresu jest odrzucana. Brak zapisu do trainings lub training_logs. Do rzeczywistej synchronizacji potrzebna będzie również wersja kalendarza i transakcyjne sprawdzenie decyzji przy zapisie.
