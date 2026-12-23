# Alpha IX • przegląd zależności

Punkt początkowy 6153e820. Kolumna bieżąca pochodzi z BIEGAMY_MASTER_REQUIREMENTS.md. Grupa wskazuje wspólny mechanizm wymagający sprawdzenia. Przypisanie nie potwierdza spełnienia kryteriów. Szczegóły i dowody w [macierzy](MACIERZ.md). [Innowacje](INNOWACJE.md) mają osobny zakres.

## Tożsamość, członkostwo i zgody

Usunięcie dostępu zamyka widok i blokuje zapis w drugiej karcie.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
ONE-004 | P0 | Reguły dostępu i dane | W trakcie | W trakcie | pełny przegląd dynamiczny
ONE-007 | P0 | Wspólne konto, profil i ustawienia | Demonstrator | Demonstrator | konto docelowe i profil
APP-007 | P0 | Profil publiczny, zgody i prywatność | Nie rozpoczęto | Nie rozpoczęto | odbiór w One
APP-016 | P0 | Zawodnicy, trener i historia współpracy | Nie rozpoczęto | Nie rozpoczęto | odbiór w One
ORG-001 | P0 | Trzy różne organizacje | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-002 | P0 | Konto, wiele ról i przełączanie | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-003 | P0 | Lokalizacje i przypisania | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-004 | P0 | Weryfikacja każdego żądania | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-005 | P0 | Odwołanie sesji i roli | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-006 | P0 | Zgoda trenerska i odwołanie | Przetestowano integracyjnie | Przetestowano integracyjnie | sieć i kopie odbiorcy
ORG-007 | P0 | Izolacja operatora i publicznej tożsamości | Demonstrator | Demonstrator | produkcyjna kontrola dostępu
ORG-014 | P0 | Szkic, wersja, odrzucenie i akceptacja planu | Przetestowano integracyjnie | Przetestowano integracyjnie | obsługa sezonowych planów wielotygodniowych
ORG-015 | P0 | Kopiowanie tygodnia z zachowaniem parametrów | Przetestowano integracyjnie | Przetestowano integracyjnie | trwałość dotyczy czterech lokalnych profili
BIZ-012 | P1 | Role pracowników i delegowanie | Demonstrator | Demonstrator | pełny odbiór
NEXT-004 | P1 | Wycofanie zgód i usuwanie pamięci | Demonstrator | Demonstrator | bez kwalifikacji w One
DEV-002 | P1 | Logowanie, bezpieczna sesja i aktualizacje | Wymaga zgody | Wymaga zgody | SDK i urządzenia
QA-001 | P0 | Brak zmian produkcji, main i płatności | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-002 | P0 | Bez sprzętu, sekretów i danych rzeczywistych | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-003 | P0 | Minimalne uprawnienia, zgody, retencja, eksport, usuwanie i incydenty | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-004 | P0 | Ochrona przed wstrzyknięciem instrukcji i danych | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-005 | P0 | Odporność na ponowienie, przejęcie, konflikt, utratę sieci i restart | W trakcie | W trakcie | trwałość pozostałych usług
JOIN-005 | P0 | Wybór podopiecznego i powrót z roli zawodnika | Przetestowano integracyjnie | Przetestowano integracyjnie | pomiary na fizycznym telefonie

## Pochodzenie, wersja, trwałość i czas

Odtworzyć zapis po awarii, ponowić i przeliczyć po korekcie bez podwojenia.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
APP-002 | P0 | Samopoczucie, notatki i odczucia | Nie rozpoczęto | W trakcie | pozostałe aktywności, dziennik i telefon
APP-003 | P0 | Historia, trening ręczny, import | Demonstrator | Demonstrator | dostawcy i pełny dziennik
APP-008 | P0 | Dziennik jedzenia, produkty i porcje | W trakcie | W trakcie | zgodność z pełnym katalogiem i historią aplikacji bazowej
APP-009 | P0 | Posiłki, przepisy, podsumowania i cele | Demonstrator | W trakcie | planowanie posiłków, ulubione i wersjonowanie produktów
APP-010 | P0 | Paliwo dnia oraz zgoda żywieniowa | Demonstrator | Demonstrator | zgoda żywieniowa i dane rzeczywiste
HER-001 | P0 | Oryginalny katalog, grafiki i reguły wszystkich odznak | Demonstrator | Demonstrator | brak pełnej walidacji reguł i grafik
HER-002 | P0 | Brak ponownego nadania | Przetestowano integracyjnie | Przetestowano integracyjnie | pełna historia wymaga źródła
HER-003 | P0 | Cele indywidualne i grupowe | Demonstrator | Demonstrator | cele grupowe i trwałość
ORG-016 | P0 | Oddzielenie źródeł World | Przetestowano integracyjnie | Przetestowano integracyjnie | brak pomiaru sprzętowego, bez publicznych kont
DATA-001 | P0 | Brak podwójnego zapisu | W trakcie | W trakcie | rzeczywiste importy i audyt
DATA-002 | P0 | Uzgodnienie dwóch importów | W trakcie | W trakcie | rzeczywiste importy i audyt
DATA-003 | P0 | Strefy czasowe, miesiąc i rok | Demonstrator | Demonstrator | weryfikacja rzeczywistych stref źródłowych
DATA-004 | P0 | Edycje, usunięcia i przeliczenie historii | Przetestowano integracyjnie | Przetestowano integracyjnie | inne źródła i daty
DATA-005 | P0 | Jednostki, cele, rekordy i odznaki | W trakcie | W trakcie | rekordy i pozostałe reguły
DATA-006 | P0 | Nie mieszać gier, punktów, prawdziwego sportu i dobroczynności | Demonstrator | Demonstrator | brak obsługi konfliktów w panelu i trwałości
DATA-007 | P0 | Migracja kontrolna, liczności, relacje i identyfikatory | Demonstrator | Demonstrator | bez bazy
DATA-008 | P0 | Kopie, przywracanie i etapowe wycofanie | Demonstrator | Demonstrator | bez bazy
DATA-009 | P0 | Offline, kolejka i konflikt synchronizacji | Nie rozpoczęto | Nie rozpoczęto | próba syntetyczna i audyt
DATA-010 | P0 | Jedna definicja obliczeń | W trakcie | W trakcie | połączenie z pełną historią i rzeczywistym planem
JOIN-003 | P0 | Wynik gry na profilu | Przetestowano integracyjnie | Przetestowano integracyjnie | tylko 30 w pamięci
JOIN-004 | P0 | Odtworzenie ręcznego kroku | Przetestowano integracyjnie | Przetestowano integracyjnie | osobno sprawdzić pełny restart w przeglądarce

## Kalendarz i obliczenia

Porównać obie role przed decyzją, po akceptacji i po korekcie. Brak danych nie jest zerem.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
APP-001 | P0 | Dzień, kalendarz i przypomnienia | W trakcie | W trakcie | przypomnienia i zgodność całego dnia
APP-004 | P0 | Generator, plan dnia i plan trenera | Nie rozpoczęto | W trakcie | generator, pełny import etapów i synchronizacja
APP-005 | P0 | Realizacja i analiza treningów | Nie rozpoczęto | W trakcie | zapis potwierdzonych powiązań poza próbą
APP-006 | P0 | Zdjęcia, statystyki i rekordy | Nie rozpoczęto | Nie rozpoczęto | odbiór w One
APP-017 | P0 | Raporty, uwagi i czat | Demonstrator | Demonstrator | pozostałe dyscypliny i raporty
BIZ-001 | P1 | Coach Pro, grupy, profile i pulpit | Demonstrator | Demonstrator | komunikacja, historia i grupy
BIZ-002 | P1 | Kalendarz przeciągania i obsługa klawiaturą | W trakcie | W trakcie | dwa studia i dłuższe bloki
BIZ-003 | P1 | Biblioteka, tygodnie, bloki i periodyzacja | Demonstrator | Demonstrator | komunikacja, historia i grupy
BIZ-004 | P1 | Cele sezonu i kalendarz startów | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-005 | P1 | Wielu zawodników i porównanie wykonania | Demonstrator | Demonstrator | komunikacja, historia i grupy
BIZ-006 | P1 | Tempo, tętno, objętość, intensywność, obciążenie i odczucia | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-007 | P1 | Odprawy, trendy, braki, raporty i źródła | W trakcie | W trakcie | trendy i pokrycie wszystkich dyscyplin
BIZ-008 | P1 | Szkice wiadomości, sugestie i historia decyzji | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
NEXT-019 | P1 | Run, treningi i praca przy wygaszonym ekranie | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-020 | P1 | Race, Ultra, strategie, limity, postoje, żywienie i próby 48 h | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-021 | P1 | Coach, raporty od dnia do roku, wykresy i zatwierdzenia | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-022 | P1 | Replay i Morning | Demonstrator | Demonstrator | bez kwalifikacji w One
DATA-011 | P0 | Czas aktywny, całkowity, tempo, prędkość, km i okrążenia | Demonstrator | Demonstrator | brak obsługi konfliktów w panelu i trwałości
DATA-012 | P0 | Tętno, strefy, kadencja, wysokość i moc | Nie rozpoczęto | Nie rozpoczęto | próba syntetyczna i audyt
DATA-013 | P0 | Plan, intensywność, obciążenie i prognozy | Nie rozpoczęto | Nie rozpoczęto | próba syntetyczna i audyt
DATA-014 | P0 | Braki, błędy, nieregularność i niezależne wzorce | Demonstrator | Demonstrator | brak obsługi konfliktów w panelu i trwałości
JOIN-001 | P0 | Odczyt tygodnia przez oryginalny renderer | Przetestowano integracyjnie | Przetestowano integracyjnie | powiązać posiłki i historię
JOIN-002 | P0 | Mobilność z planu przez silnik Body | Przetestowano integracyjnie | Przetestowano integracyjnie | inne ćwiczenia i sprzęt
JOIN-006 | P0 | Szkic zamiany dwóch dni | Przetestowano integracyjnie | Przetestowano integracyjnie | trwałość szkiców i historii

## Społeczność i archiwa

Sprawdzić zakres widoczności i daty. Odrzucić powtórzenie i wynik gry. Zachować wycofanie Biegusia.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
APP-011 | P0 | Feed, posty, zdjęcia, komentarze i reakcje | Demonstrator | Demonstrator | bez zdjęć i swobodnych komentarzy
APP-012 | P0 | Znajomi, zaproszenia i obserwowanie | Nie rozpoczęto | Nie rozpoczęto | odbiór w One
APP-013 | P0 | Prywatne wiadomości i blokady | Demonstrator | Demonstrator | oryginalny komunikator, blokady i archiwum
APP-014 | P0 | Pojedynki i wydarzenia | Nie rozpoczęto | Nie rozpoczęto | odbiór w One
APP-015 | P0 | Powiadomienia i radio | Demonstrator | Demonstrator | radio, push i pozostałe zdarzenia
HER-004 | P0 | Historyczne i przyszłe wyzwania | Demonstrator | Demonstrator | kolejne wydarzenia i pełna historia
HER-005 | P0 | Bieguś, sklep, waluty, skiny, tła i animacje | Wymaga zgody | Wymaga zgody | osobna decyzja o towarzyszu World
HER-006 | P0 | Miasto Dobra, firmy i drużyny | Demonstrator | Demonstrator | historia, firmy, drużyny i regulaminy
HER-007 | P0 | Dla Fabianka i 12 500 km | Demonstrator | Demonstrator | zatwierdzony odczyt, historia i test SQL
HER-008 | P0 | Wirtualny Bieg Mikołajkowy | Nie rozpoczęto | Nie rozpoczęto | audyt historii
HER-009 | P0 | Pozostałe akcje i nowe konfiguracje | Nie rozpoczęto | Nie rozpoczęto | audyt historii
HER-010 | P0 | Regulaminy, rankingi, linki, cegiełki i uczestnicy | Demonstrator | Demonstrator | gra, rankingi i historia
HER-011 | P0 | Brak zmiany rozliczeń i ponownego otwarcia | W trakcie | W trakcie | wyjątki synchronizacji i SQL
HER-012 | P0 | Zakaz fikcyjnych wpłat, osób i odległości | W trakcie | W trakcie | pełna weryfikacja pochodzenia importu

## Stanowiska, oferta i personel

Próba w dwóch organizacjach. Konflikt rezerwacji i utrata uprawnień nie mogą rozszerzać dostępu.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
ORG-008 | P0 | Pakiety i limity z konfiguracji | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-009 | P0 | Agregaty i rejestr operatora | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-010 | P0 | Personalizacja kolorów i powitania | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-011 | P0 | Jednorazowe parowanie, odwołanie i diagnostyka | Demonstrator | Demonstrator | kontrola dostępu w bazie
ORG-012 | P0 | Rezerwacja, miejsca, obecność, karnet | Przetestowano integracyjnie | Przetestowano integracyjnie | cykle z dwóch wzorów, bez zmiany obsady i odwołania zajętego terminu
ORG-013 | P0 | Rozliczenia wyłącznie symulowane | Demonstrator | Demonstrator | kontrola dostępu w bazie
BIZ-009 | P1 | CRM, umowy, wizyty, pakiety treningowe | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-010 | P1 | Grafik personelu, zajęcia grupowe i indywidualne | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-011 | P1 | QR, check-in, obłożenie, powiadomienia | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-013 | P1 | Wszystkie typy urządzeń i wersje | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-014 | P1 | White label, oferta, kontakt, regulaminy i wydarzenia | Demonstrator | Demonstrator | pełny odbiór
BIZ-015 | P1 | Branding opcjonalny Powered by BiegaMy | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-016 | P1 | Administracja organizacjami, licencje, zgłoszenia i stan usług | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-017 | P1 | Limity asystenta i raportów | Nie rozpoczęto | Nie rozpoczęto | implementacja i audyt
BIZ-018 | P1 | Komercjalizacja po zgodzie | Wymaga zgody | Wymaga zgody | implementacja i audyt
NEXT-014 | P1 | Studio, recepcja, grupa i sterowanie pilotem | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-015 | P1 | Smart Mirror, trzy układy, Full HD i 4K | Demonstrator | Demonstrator | brak kwalifikacji kamery i monitora
NEXT-016 | P1 | Planer TV, kamery i kalibracja | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-017 | P1 | Koordynator lokalny, OBS, ponowne połączenie | Demonstrator | Demonstrator | okno przechwytywania bez próby w aplikacji OBS
NEXT-018 | P1 | Jeden głos na strefę, diagnostyka i izolacja | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-024 | P1 | Robot, dwa ramiona, sześć gniazd, tacka, kolizje i niezależny Stop | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-025 | P1 | Symulacja awarii i kontrakty sprzętu | Demonstrator | Demonstrator | bez kwalifikacji w One

## Sesja i Czesław

Przerwać na każdym etapie. Zbadać ciszę, utratę widoku, brak zgody i zwolnienie zasobów.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
NEXT-001 | P1 | Core, stan, kolejka i priorytety | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-002 | P1 | Safety, brak diagnoz, zakaz niedozwolonych technik, brak decyzji modelu | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-003 | P1 | Brain, polskie intencje, wiedza i kontekst | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-005 | P1 | Alive, oryginalny SVG, 18 stanów, 150 kwestii | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-006 | P1 | Voice, polski głos lokalny, Piper, napisy i przerwanie | Demonstrator | W trakcie | bez odsłuchu wag, testu fizycznego i OBS
NEXT-007 | P1 | Vision, kolejka, WebGL, WASM, CPU i WebGPU | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-008 | P1 | MediaPipe, MoveNet, ONNX i próby 1, 10, 60 min | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-009 | P1 | 15 do 30 FPS i p95 poniżej 150 ms | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-010 | P1 | 11 ćwiczeń, strony, fazy, pauzy i jakość | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-011 | P1 | Blokada liczenia do walidacji osób i sprzętu | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-012 | P1 | Body, katalog 40, warianty i zestawy 5 do 30 min | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-013 | P1 | Oddech, zegar, rytm, ograniczenie ruchu | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-023 | P1 | Recovery, Challenge, Live i Charity | Demonstrator | Demonstrator | bez kwalifikacji w One
NEXT-026 | P1 | Pakiety, onboarding i pokaz offline | Demonstrator | Demonstrator | bez kwalifikacji w One
QA-007 | P0 | Prywatność kamery i brak wysyłania surowych danych | W trakcie | W trakcie | pełne scenariusze i niezależny audyt

## World i wejścia

Pauza po utracie sygnału, historia prywatna, brak wpływu na sport i zbiórki.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
WORLD-001 | P1 | Three.js, jezioro, las i wzgórza | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-002 | P1 | Biegacz i rower, animacja i płynna kamera | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-003 | P1 | Światło, woda, mgła, cienie i pory dnia | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-004 | P1 | Generacja trasy, Low do Ultra i pomiar FPS | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-005 | P1 | Klawiatura i adapter ruchu | Demonstrator | Demonstrator | misje i kwalifikacja urządzeń
WORLD-006 | P1 | Kalibracja, kadry, jakość, gesty i Stop | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-007 | P1 | Przeszkody, tory, monety, misje i przerwy | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-008 | P1 | Tryb dziecięcy, bez podskoków i bezpieczeństwo przestrzeni | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-009 | P1 | Kinect 360, v2, Azure, alternatywy i most lokalny | Wymaga sprzętu | Wymaga sprzętu | brak kompletnej gry
WORLD-010 | P1 | Virtual Run, tempo, kadencja, plany, ghost i pacer | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-011 | P1 | Virtual Ride, moc, podjazdy i interwały | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-012 | P1 | Symulatory, FTMS wyłącznie odczyt | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-013 | P1 | Czesław, instrukcje i dźwięk | Demonstrator | Demonstrator | pełny scenariusz i kwalifikacja urządzeń
WORLD-014 | P1 | Kolejne mapy po odbiorze pierwszej | Nie rozpoczęto | Nie rozpoczęto | brak kompletnej gry
WORLD-015 | P1 | Stroje, progresja i wirtualne nagrody | Nie rozpoczęto | Nie rozpoczęto | brak kompletnej gry
WORLD-016 | P1 | Grupy, wyścigi i symulator wielu osób | Nie rozpoczęto | Nie rozpoczęto | brak kompletnej gry
WORLD-017 | P1 | Integracja wyników tylko wirtualnych | Demonstrator | Demonstrator | wybór postaci i trwałość
WORLD-018 | P1 | Testy opóźnień i profile urządzeń | Wymaga sprzętu | Wymaga sprzętu | sprzęt i test długotrwały

## Dystrybucja, kontrakty i integracje

Przetestować czystą instalację, aktualizację, odmowę i wycofanie bez utraty danych.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
ONE-001 | P0 | Inwentaryzacja wszystkich ścieżek | W trakcie | W trakcie | pełny przegląd dynamiczny
ONE-002 | P0 | Mapa modułów i zależności | W trakcie | W trakcie | pełny przegląd dynamiczny
ONE-003 | P0 | Historia decyzji i gałęzi | W trakcie | W trakcie | pełny przegląd dynamiczny
ONE-005 | P0 | Zasoby, licencje i identyfikatory | W trakcie | W trakcie | pełny przegląd dynamiczny
ONE-006 | P0 | Jeden APK z ciągłością podpisu | W trakcie | W trakcie | Samsung, aktualizacja danych i pozostałe moduły
ONE-008 | P0 | Wersja webowa i PWA | W trakcie | W trakcie | pełny przegląd dynamiczny
ONE-009 | P0 | Zachować niezależny plik Next | W trakcie | W trakcie | pełny przegląd dynamiczny
ONE-010 | P0 | Opcjonalne moduły pobierane z kontrolą integralności | W trakcie | W trakcie | pełny przegląd dynamiczny
APP-018 | P0 | Zachowanie każdej pozostałej ścieżki z INDEKS.md | Nie rozpoczęto | Nie rozpoczęto | odbiór w One
DEV-001 | P1 | Natywne usługi, WebView i alternatywy | Nie rozpoczęto | Nie rozpoczęto | SDK i urządzenia
DEV-003 | P1 | Android GPS, BLE i Health Connect | Wymaga sprzętu | Wymaga sprzętu | SDK i urządzenia
DEV-004 | P1 | Kamera, mikrofon, słuchawki i powiadomienia | Wymaga sprzętu | Wymaga sprzętu | SDK i urządzenia
DEV-005 | P1 | Strava i Intervals.icu | Wymaga zgody | Wymaga zgody | SDK i urządzenia
DEV-006 | P1 | GPX, FIT, Garmin | Wymaga zgody | Wymaga zgody | SDK i urządzenia
DEV-007 | P1 | HR, FTMS, Cycling Power i CSC | Wymaga sprzętu | Wymaga sprzętu | SDK i urządzenia
DEV-008 | P1 | Debug APK i ścieżka AAB | W trakcie | W trakcie | APK, odbiór i osobna decyzja o AAB
DEV-009 | P1 | ChromeOS 8 GB, Linux i Windows | Wymaga sprzętu | Wymaga sprzętu | SDK i urządzenia
DEV-010 | P1 | Telefon, tablet, TV, FHD i pionowe 4K | Wymaga sprzętu | Wymaga sprzętu | sprzęt i odbiór pionowych ekranów
DEV-011 | P1 | Diagnostyka, bateria, pamięć i ładowanie na żądanie | Wymaga sprzętu | Wymaga sprzętu | SDK i urządzenia
QA-006 | P0 | Integralność zależności i zasobów | Przetestowano integracyjnie | Przetestowano integracyjnie | Android i inne systemy operacyjne

## Odbiór przekrojowy

Powtórzyć na tej samej wersji z błędem, dwiema sesjami, restartem i interfejsem.

ID | Priorytet | Funkcja | Początek | Teraz | Brak do odbioru
---|---|---|---|---|---
QA-008 | P0 | Wspólna typografia, ikony, kolory i komponenty | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-009 | P0 | Nawigacja według roli, Wstecz i kontekst | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-010 | P0 | Klawiatura, kontrast, puste stany i błędy | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-011 | P0 | Przegląd każdego ekranu i zrzutów | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-012 | P0 | Izolacja awarii 3D, asystenta i Vision | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-013 | P0 | Obciążenie 100, 1000 i 10 000 użytkowników | W trakcie | W trakcie | brak prób współbieżności na dużej skali
QA-014 | P0 | Wiele studiów, trenerów, historia, katalog i synchronizacje | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-015 | P0 | Stronicowanie, cache i limity | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-016 | P0 | Testy jednostkowe, integracyjne, kontraktowe i właściwościowe | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-017 | P0 | E2E, wizualne, mutacyjne, bezpieczeństwo i regresja | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-018 | P0 | Długie sesje, chaos i urządzenia | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-019 | P0 | Przegląd dziewięciu perspektyw po iteracji | W trakcie | W trakcie | pełne scenariusze i niezależny audyt
QA-020 | P0 | Rejestry, powtarzalny build, przekazanie, zgoda i niezależny audyt | W trakcie | W trakcie | niezależny odbiór i zgoda
FLOW-001 | P0 | A • Rejestracja do społeczności | W trakcie | W trakcie | konto, uwierzytelnienie i prywatne usługi
FLOW-002 | P0 | B • Zaproszenie do zmiany planu | Demonstrator | Demonstrator | zaproszenie i współpraca w docelowych usługach
FLOW-003 | P0 | C • Sesja trenera do raportu | Przetestowano integracyjnie | Przetestowano integracyjnie | pozostałe dyscypliny i grupy
FLOW-004 | P0 | D • Rezerwacja do wyjścia | Demonstrator | W trakcie | wybór urządzenia i pełna obsługa lokalizacji
FLOW-005 | P0 | E • Lustro od wyboru do podsumowania | Nie rozpoczęto | Nie rozpoczęto | pozytywny, odmowa i granica
FLOW-006 | P0 | F • Bieg z utratą sygnału do synchronizacji | Wymaga sprzętu | Wymaga sprzętu | pozytywny, odmowa i granica
FLOW-007 | P0 | G • World od postaci do historii | Demonstrator | Demonstrator | wybór postaci i trwałość
FLOW-008 | P0 | H • Miasto od regulaminu do zamknięcia | Demonstrator | Demonstrator | bez rzeczywistego udziału i wyniku
FLOW-009 | P0 | I • Nowa organizacja do raportu | Nie rozpoczęto | Nie rozpoczęto | pozytywny, odmowa i granica
FLOW-010 | P0 | J • Awaria, odzyskanie i bezpieczny koniec | W trakcie | W trakcie | awaria urządzenia i offline
