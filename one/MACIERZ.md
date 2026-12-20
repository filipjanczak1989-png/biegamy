# Stan integracji według wymagań

Źródło stanowi [rejestr](BIEGAMY_MASTER_REQUIREMENTS.md). Zestawienie obejmuje 179 pozycji. Stan dotyczy wyłącznie opisanego zakresu. Plik testu wskazuje sposób próby. Wyniki konkretnych przebiegów zapisano w [raporcie](TEST_RESULTS.md). Dokumentacja, obraz i identyfikator z innej gałęzi nie potwierdzają działania.

- W trakcie · 47
- Demonstrator · 76
- Nie rozpoczęto · 27
- Przetestowano integracyjnie · 15
- Wymaga zgody · 5
- Wymaga sprzętu · 9

ID | Zakres | Stan | Materiał | Sprawdzenie | Pozostaje
---|---|---|---|---|---
ONE-001 | Inwentaryzacja wszystkich ścieżek | W trakcie • indeks | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | kontrola statyczna | pełny przegląd dynamiczny
ONE-002 | Mapa modułów i zależności | W trakcie • indeks | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | kontrola statyczna | pełny przegląd dynamiczny
ONE-003 | Historia decyzji i gałęzi | W trakcie • indeks | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | kontrola statyczna | pełny przegląd dynamiczny
ONE-004 | Reguły dostępu i dane | W trakcie • indeks | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | kontrola statyczna | pełny przegląd dynamiczny
ONE-005 | Zasoby, licencje i identyfikatory | W trakcie • indeks | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | kontrola statyczna | pełny przegląd dynamiczny
ONE-006 | Jeden APK z ciągłością podpisu | W trakcie • debug 0.1 do 0.5 | Dokumentacja · [TELEFON.md](TELEFON.md) | apksigner API 33, 3 DEX, 25 zasobów, ikona | Samsung, aktualizacja danych i pozostałe moduły
ONE-007 | Wspólne konto, profil i ustawienia | Demonstrator • logowanie w usłudze lokalnej | Próba częściowa · [bilety.test.mjs](bilety.test.mjs), [widoki/mobile-logowanie.jpg](widoki/mobile-logowanie.jpg) | równoległe loginy, kod jednorazowy i Enter | konto docelowe i profil
ONE-008 | Wersja webowa i PWA | W trakcie • indeks | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | kontrola statyczna | pełny przegląd dynamiczny
ONE-009 | Zachować niezależny plik Next | W trakcie • indeks | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | kontrola statyczna | pełny przegląd dynamiczny
ONE-010 | Opcjonalne moduły pobierane z kontrolą integralności | W trakcie • indeks | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | kontrola statyczna | pełny przegląd dynamiczny
APP-001 | Dzień, kalendarz i przypomnienia | W trakcie • dzień, tydzień i cel | Próba częściowa · [mobilny.test.mjs](mobilny.test.mjs), [klub.test.mjs](klub.test.mjs), [widoki/dzien-nowy.jpg](widoki/dzien-nowy.jpg) | Chrome 390, 820 i 1366 px, offline dwa tygodnie | przypomnienia i zgodność całego dnia
APP-002 | Samopoczucie, notatki i odczucia | W trakcie • ocena i komentarz po mobilności | Próba częściowa · [odczucia.test.mjs](odczucia.test.mjs), [widoki/x-ocena.jpg](widoki/x-ocena.jpg), [widoki/x-trener.jpg](widoki/x-trener.jpg) | odczyt po zmianie tygodnia, korekta, wycofanie i ponowna zgoda | pozostałe aktywności, dziennik i telefon
APP-003 | Historia, trening ręczny, import | Demonstrator • historia próbnych importów i strony archiwum mobilności | Próba częściowa · [korekty.test.mjs](korekty.test.mjs), [historia-serii.test.mjs](historia-serii.test.mjs) | korekty, ponowienia, kursor właściciela | dostawcy i pełny dziennik
APP-004 | Generator, plan dnia i plan trenera | W trakcie • datowane biegi | Próba częściowa · [widoki/xii-kopia.jpg](widoki/xii-kopia.jpg), [widoki/xi-odwolanie.jpg](widoki/xi-odwolanie.jpg), [terminy.test.mjs](terminy.test.mjs), [tydzien.test.mjs](tydzien.test.mjs), [widoki/xi-kalendarz.jpg](widoki/xi-kalendarz.jpg), [odbior-restart.mjs](odbior-restart.mjs), [proba.mjs](proba.mjs), [widoki/xi-plan.jpg](widoki/xi-plan.jpg), [widoki/xi-dzien.jpg](widoki/xi-dzien.jpg), [widoki/xiv-odcinki.jpg](widoki/xiv-odcinki.jpg), [odcinki.mjs](odcinki.mjs), [widoki/iron-plan.jpg](widoki/iron-plan.jpg), [widoki/iron-telefon.jpg](widoki/iron-telefon.jpg) | obie role, dzień, korekta, odwołanie, przywrócenie, import, restart, konflikt i cofnięcie grupy | generator, pomiary odcinków i synchronizacja
APP-005 | Realizacja i analiza treningów | W trakcie • mobilność i biegi z datą w obu rolach | Próba częściowa · [historia-serii.test.mjs](historia-serii.test.mjs), [proba.mjs](proba.mjs), [plan-importu.test.mjs](plan-importu.test.mjs), [widoki/x-historia.jpg](widoki/x-historia.jpg), [widoki/x-import.jpg](widoki/x-import.jpg), [widoki/xii-raport.jpg](widoki/xii-raport.jpg), [okres.test.mjs](okres.test.mjs), [widoki/xiv-rok.jpg](widoki/xiv-rok.jpg) | ponowne zlecenie, granica tygodnia, restart, 31 zapisów i odmowa | zapis potwierdzonych powiązań poza próbą
APP-006 | Zdjęcia, statystyki i rekordy | Nie rozpoczęto • zachowany kod bazowy | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | część testów bazowych | odbiór w One
APP-007 | Profil publiczny, zgody i prywatność | Nie rozpoczęto • zachowany kod bazowy | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | część testów bazowych | odbiór w One
APP-008 | Dziennik jedzenia, produkty i porcje | W trakcie • porcja i makro w klubie i lokalnie | Próba częściowa · [zywienie.test.mjs](zywienie.test.mjs), [klub.test.mjs](klub.test.mjs), [mobilny.test.mjs](mobilny.test.mjs), [widoki/ix-archiwum.jpg](widoki/ix-archiwum.jpg) | prywatny katalog i archiwum SQLite i IndexedDB | edycja produktów i kompletna zgodność
APP-009 | Posiłki, przepisy, podsumowania i cele | W trakcie • przepisy wagowe, cele kcal i siedem dni | Próba częściowa · [zywienie.test.mjs](zywienie.test.mjs), [proba.mjs](proba.mjs), [widoki/porcja.jpg](widoki/porcja.jpg), [widoki/xi-jedzenie.jpg](widoki/xi-jedzenie.jpg), [widoki/xii-przepis.jpg](widoki/xii-przepis.jpg), [widoki/xvi-makro.jpg](widoki/xvi-makro.jpg) | 150 g, zmiana roku, restart, cel od daty i izolacja | planowanie posiłków, ulubione i wersjonowanie produktów
APP-010 | Paliwo dnia oraz zgoda żywieniowa | Demonstrator • Oryginalny mechanizm paliwa | Kod · [klub.mjs](klub.mjs) | część lokalna | zgoda żywieniowa i dane rzeczywiste
APP-011 | Feed, posty, zdjęcia, komentarze i reakcje | Demonstrator • publikacja mobilności, brawa, gotowa wiadomość, wycofanie | Próba częściowa · [klub.test.mjs](klub.test.mjs), [widoki/wsparcie.jpg](widoki/wsparcie.jpg) | Chrome oraz drugie konto HTTP | bez zdjęć i swobodnych komentarzy
APP-012 | Znajomi, zaproszenia i obserwowanie | Nie rozpoczęto • zachowany kod bazowy | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | część testów bazowych | odbiór w One
APP-013 | Prywatne wiadomości i blokady | Demonstrator • zdania w aktywnej relacji trenerskiej | Próba częściowa · [klub.test.mjs](klub.test.mjs), [widoki/skrzynka.jpg](widoki/skrzynka.jpg) | zmiana trenera i wycofanie zgody | oryginalny komunikator, blokady i archiwum
APP-014 | Pojedynki i wydarzenia | Nie rozpoczęto • zachowany kod bazowy | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | część testów bazowych | odbiór w One
APP-015 | Powiadomienia i radio | Demonstrator • ostatnie 30 wiadomości i wersje planu | Próba częściowa · [klub.test.mjs](klub.test.mjs), [terminy.test.mjs](terminy.test.mjs), [odbior-restart.mjs](odbior-restart.mjs), [widoki/skrzynka.jpg](widoki/skrzynka.jpg) | zmiana trenerów, opóźniony odczyt i restart SQLite | radio, push i pozostałe zdarzenia
APP-016 | Zawodnicy, trener i historia współpracy | Nie rozpoczęto • zachowany kod bazowy | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | część testów bazowych | odbiór w One
APP-017 | Raporty, uwagi i czat | Demonstrator • komentarz przypisany do serii | Próba częściowa · [historia-serii.test.mjs](historia-serii.test.mjs), [widoki/analiza-serii.jpg](widoki/analiza-serii.jpg) | trener i zawodnik | pozostałe dyscypliny i raporty
APP-018 | Zachowanie każdej pozostałej ścieżki z INDEKS.md | Nie rozpoczęto • zachowany kod bazowy | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | część testów bazowych | odbiór w One
HER-001 | Oryginalny katalog, grafiki i reguły wszystkich odznak | Demonstrator • 144 definicje, kontrola 16 kategorii | Próba częściowa · [los-medalu.test.mjs](los-medalu.test.mjs), [odznaki.test.mjs](odznaki.test.mjs) | próg 5 km i bramki wykluczeń | brak pełnej walidacji reguł i grafik
HER-002 | Brak ponownego nadania | Przetestowano integracyjnie • jedna pozycja próbna i dziennik zmian | Próba częściowa · [los-medalu.test.mjs](los-medalu.test.mjs), [przerwanie-medali.test.mjs](przerwanie-medali.test.mjs), [odznaki.test.mjs](odznaki.test.mjs) | równoległe żądania, konflikt wersji i restart | pełna historia wymaga źródła
HER-003 | Cele indywidualne i grupowe | Demonstrator • wspólny cel tygodniowy | Próba częściowa · [cele.test.mjs](cele.test.mjs) | braki i przekroczenie | cele grupowe i trwałość
HER-004 | Historyczne i przyszłe wyzwania | Demonstrator • oryginalne okna i progi | Próba częściowa · [odznaki.test.mjs](odznaki.test.mjs), [widoki/miasto.jpg](widoki/miasto.jpg) | próg i zamknięcie | kolejne wydarzenia i pełna historia
HER-005 | Bieguś, sklep, waluty, skiny, tła i animacje | Wymaga zgody • wycofane w 62b55a9f | Próba częściowa · [../tests/blizna-41-kasacja-biegusia.test.js](../tests/blizna-41-kasacja-biegusia.test.js), [BIEGUS_WORLD.md](BIEGUS_WORLD.md) | bramka 41 bez zmian | osobna decyzja o towarzyszu World
HER-006 | Miasto Dobra, firmy i drużyny | Demonstrator • Widok zasad akcji bez licznika | Widok · [widoki/miasto.jpg](widoki/miasto.jpg) | część lokalna | historia, firmy, drużyny i regulaminy
HER-007 | Dla Fabianka i 12 500 km | Demonstrator • cel i kontrola kamieni | Próba częściowa · [cele.test.mjs](cele.test.mjs), [widoki/miasto.jpg](widoki/miasto.jpg) | granice i korekta sumy | zatwierdzony odczyt, historia i test SQL
HER-008 | Wirtualny Bieg Mikołajkowy | Nie rozpoczęto • zachowany kod bazowy | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | część testów bazowych | audyt historii
HER-009 | Pozostałe akcje i nowe konfiguracje | Nie rozpoczęto • zachowany kod bazowy | Dokumentacja · [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) | część testów bazowych | audyt historii
HER-010 | Regulaminy, rankingi, linki, cegiełki i uczestnicy | Demonstrator • wyzwanie dnia Cegiełek | Próba częściowa · [klub.test.mjs](klub.test.mjs), [widoki/miasto.jpg](widoki/miasto.jpg) | odczyt zadania | gra, rankingi i historia
HER-011 | Brak zmiany rozliczeń i ponownego otwarcia | W trakcie • archiwum bez przeliczania | Próba częściowa · [akcje.test.mjs](akcje.test.mjs) | granice i jawne zamknięcie | wyjątki synchronizacji i SQL
HER-012 | Zakaz fikcyjnych wpłat, osób i odległości | W trakcie • wykluczenia według źródeł | Próba częściowa · [akcje.test.mjs](akcje.test.mjs) | tylko liczby kontrolne | pełna weryfikacja pochodzenia importu
ORG-001 | Trzy różne organizacje | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-002 | Konto, wiele ról i przełączanie | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-003 | Lokalizacje i przypisania | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-004 | Weryfikacja każdego żądania | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-005 | Odwołanie sesji i roli | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-006 | Zgoda trenerska i odwołanie | Przetestowano integracyjnie • lokalna rewizja i sygnał do kart | Próba częściowa · [kanal.test.mjs](kanal.test.mjs), [karty.test.mjs](karty.test.mjs) | HTTP i dwie karty Chrome | sieć i kopie odbiorcy
ORG-007 | Izolacja operatora i publicznej tożsamości | Demonstrator • oddzielny panel operatora i administratora | Próba częściowa · [platforma.test.mjs](platforma.test.mjs), [widoki/administrator.jpg](widoki/administrator.jpg) | odmowa danych i operacji | produkcyjna kontrola dostępu
ORG-008 | Pakiety i limity z konfiguracji | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-009 | Agregaty i rejestr operatora | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-010 | Personalizacja kolorów i powitania | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-011 | Jednorazowe parowanie, odwołanie i diagnostyka | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-012 | Rezerwacja, miejsca, obecność, karnet | Przetestowano integracyjnie • rezerwacja własna i przez recepcję, wejście i wizyta | Próba częściowa · [wizyty.test.mjs](wizyty.test.mjs), [odbior-restart.mjs](odbior-restart.mjs), [widoki/x-wizyta.jpg](widoki/x-wizyta.jpg), [widoki/ix-rezygnacja.jpg](widoki/ix-rezygnacja.jpg) | odmowa, rywalizacja o miejsce, rezygnacja, równoległy check-in, zapis i restart | dwa stałe terminy, brak obsługi cyklicznej
ORG-013 | Rozliczenia wyłącznie symulowane | Demonstrator • model syntetyczny | Próba częściowa · [platforma.test.mjs](platforma.test.mjs) | próby częściowe | kontrola dostępu w bazie
ORG-014 | Szkic, wersja, odrzucenie i akceptacja planu | Przetestowano integracyjnie • szkice tygodnia i historia w SQLite | Próba częściowa · [coach.test.mjs](coach.test.mjs), [proba.mjs](proba.mjs) | restart, cofnięcie zgody, decyzja i konflikt | obsługa sezonowych planów wielotygodniowych
ORG-015 | Kopiowanie tygodnia z zachowaniem parametrów | Przetestowano integracyjnie • kopia pomiędzy stronami | Próba częściowa · [coach.test.mjs](coach.test.mjs), [proba.mjs](proba.mjs) | grupy 5, 25, 100, 500 i zmiana źródła | trwałość dotyczy czterech lokalnych profili
ORG-016 | Oddzielenie źródeł World | Przetestowano integracyjnie • oddzielna historia syntetyczna | Próba częściowa · [wyniki-world.test.mjs](wyniki-world.test.mjs), [odbior-restart.mjs](odbior-restart.mjs) | SQLite, dwa procesy, role, powtórzenie po 31 wpisach | brak pomiaru sprzętowego, bez publicznych kont
BIZ-001 | Coach Pro, grupy, profile i pulpit | Demonstrator • część panelu demo | Powiązanie · JOIN-005 i JOIN-006 | ścieżki częściowe | komunikacja, historia i grupy
BIZ-002 | Kalendarz przeciągania i obsługa klawiaturą | W trakcie • zamiana w tygodniu | Próba częściowa · [proba.mjs](proba.mjs), [widoki/plan-mobilny.jpg](widoki/plan-mobilny.jpg) | Chrome, Enter i zdarzenia przeciągania | dwa studia i dłuższe bloki
BIZ-003 | Biblioteka, tygodnie, bloki i periodyzacja | Demonstrator • część panelu demo | Powiązanie · JOIN-005 i JOIN-006 | ścieżki częściowe | komunikacja, historia i grupy
BIZ-004 | Cele sezonu i kalendarz startów | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-005 | Wielu zawodników i porównanie wykonania | Demonstrator • część panelu demo | Powiązanie · JOIN-005 i JOIN-006 | ścieżki częściowe | komunikacja, historia i grupy
BIZ-006 | Tempo, tętno, objętość, intensywność, obciążenie i odczucia | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-007 | Odprawy, trendy, braki, raporty i źródła | W trakcie • raport sezonu według roku zapisu | Próba częściowa · [coach.test.mjs](coach.test.mjs), [widoki/sezon.jpg](widoki/sezon.jpg) | odmowa, tydzień odtworzony jako szkic | trendy i pokrycie wszystkich dyscyplin
BIZ-008 | Szkice wiadomości, sugestie i historia decyzji | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-009 | CRM, umowy, wizyty, pakiety treningowe | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-010 | Grafik personelu, zajęcia grupowe i indywidualne | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-011 | QR, check-in, obłożenie, powiadomienia | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-012 | Role pracowników i delegowanie | Demonstrator • część panelu demo | Kod · [panel.mjs](panel.mjs) | tylko wycinek | pełny odbiór
BIZ-013 | Wszystkie typy urządzeń i wersje | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-014 | White label, oferta, kontakt, regulaminy i wydarzenia | Demonstrator • część panelu demo | Kod · [panel.mjs](panel.mjs) | tylko wycinek | pełny odbiór
BIZ-015 | Branding opcjonalny Powered by BiegaMy | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-016 | Administracja organizacjami, licencje, zgłoszenia i stan usług | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-017 | Limity asystenta i raportów | Nie rozpoczęto • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
BIZ-018 | Komercjalizacja po zgodzie | Wymaga zgody • plan | Dokumentacja · [ARCHITECTURE.md](ARCHITECTURE.md) | brak odbioru | implementacja i audyt
NEXT-001 | Core, stan, kolejka i priorytety | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-002 | Safety, brak diagnoz, zakaz niedozwolonych technik, brak decyzji modelu | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-003 | Brain, polskie intencje, wiedza i kontekst | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-004 | Wycofanie zgód i usuwanie pamięci | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-005 | Alive, oryginalny SVG, 18 stanów, 150 kwestii | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-006 | Voice, polski głos lokalny, Piper, napisy i przerwanie | W trakcie • system i adapter Piper | Próba częściowa · [glos.test.mjs](glos.test.mjs), [proba.mjs](proba.mjs), [VOICE_LAB.md](VOICE_LAB.md), [widoki/xix-stop.jpg](widoki/xix-stop.jpg), [kanal.test.mjs](kanal.test.mjs), [widoki/iron-zgoda.jpg](widoki/iron-zgoda.jpg) | Chrome, testy sterowania | bez odsłuchu wag, testu fizycznego i OBS
NEXT-007 | Vision, kolejka, WebGL, WASM, CPU i WebGPU | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-008 | MediaPipe, MoveNet, ONNX i próby 1, 10, 60 min | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-009 | 15 do 30 FPS i p95 poniżej 150 ms | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-010 | 11 ćwiczeń, strony, fazy, pauzy i jakość | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-011 | Blokada liczenia do walidacji osób i sprzętu | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-012 | Body, katalog 40, warianty i zestawy 5 do 30 min | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-013 | Oddech, zegar, rytm, ograniczenie ruchu | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-014 | Studio, recepcja, grupa i sterowanie pilotem | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-015 | Smart Mirror, trzy układy, Full HD i 4K | Demonstrator • osobna Alpha | Próba częściowa · [widoki/xii-pion.jpg](widoki/xii-pion.jpg), [proba.mjs](proba.mjs) | próba ręczna w Chrome w dwóch rozmiarach | brak kwalifikacji kamery i monitora
NEXT-016 | Planer TV, kamery i kalibracja | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-017 | Koordynator lokalny, OBS, ponowne połączenie | Demonstrator • osobna Alpha | Próba częściowa · [odcinek.test.mjs](odcinek.test.mjs), [proba.mjs](proba.mjs), [widoki/xii-obs.jpg](widoki/xii-obs.jpg) | częściowe w Next i Chrome w One | okno przechwytywania bez próby w aplikacji OBS
NEXT-018 | Jeden głos na strefę, diagnostyka i izolacja | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-019 | Run, treningi i praca przy wygaszonym ekranie | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-020 | Race, Ultra, strategie, limity, postoje, żywienie i próby 48 h | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-021 | Coach, raporty od dnia do roku, wykresy i zatwierdzenia | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-022 | Replay i Morning | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-023 | Recovery, Challenge, Live i Charity | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-024 | Robot, dwa ramiona, sześć gniazd, tacka, kolizje i niezależny Stop | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-025 | Symulacja awarii i kontrakty sprzętu | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
NEXT-026 | Pakiety, onboarding i pokaz offline | Demonstrator • osobna Alpha | Poza One · 1b1c0a40 | częściowe w Next | bez kwalifikacji w One
WORLD-001 | Three.js, jezioro, las i wzgórza | Demonstrator • lokalna trasa | Widok · [widoki/world.jpg](widoki/world.jpg) | podgląd w Chrome | pełny scenariusz i kwalifikacja urządzeń
WORLD-002 | Biegacz i rower, animacja i płynna kamera | Demonstrator • lokalna trasa | Widok · [widoki/world.jpg](widoki/world.jpg) | podgląd w Chrome | pełny scenariusz i kwalifikacja urządzeń
WORLD-003 | Światło, woda, mgła, cienie i pory dnia | Demonstrator • lokalna trasa | Widok · [widoki/world.jpg](widoki/world.jpg) | podgląd w Chrome | pełny scenariusz i kwalifikacja urządzeń
WORLD-004 | Generacja trasy, Low do Ultra i pomiar FPS | Demonstrator • lokalna trasa | Widok · [widoki/world.jpg](widoki/world.jpg) | podgląd w Chrome | pełny scenariusz i kwalifikacja urządzeń
WORLD-005 | Klawiatura i adapter ruchu | Demonstrator • lokalna trasa | Próba częściowa · [world/test.mjs](world/test.mjs) | syntetyczne wejścia | pełny scenariusz i kwalifikacja urządzeń
WORLD-006 | Kalibracja, kadry, jakość, gesty i Stop | Demonstrator • lokalna trasa | Próba częściowa · [world/test.mjs](world/test.mjs) | syntetyczne wejścia | pełny scenariusz i kwalifikacja urządzeń
WORLD-007 | Przeszkody, tory, monety, misje i przerwy | Demonstrator • lokalna trasa | Próba częściowa · [world/test.mjs](world/test.mjs) | syntetyczne wejścia | pełny scenariusz i kwalifikacja urządzeń
WORLD-008 | Tryb dziecięcy, bez podskoków i bezpieczeństwo przestrzeni | Demonstrator • lokalna trasa | Próba częściowa · [world/test.mjs](world/test.mjs) | syntetyczne wejścia | pełny scenariusz i kwalifikacja urządzeń
WORLD-009 | Kinect 360, v2, Azure, alternatywy i most lokalny | Wymaga sprzętu • odrębna praca | Poza One · 14e4d0e3 | brak odbioru w One | brak kompletnej gry
WORLD-010 | Virtual Run, tempo, kadencja, plany, ghost i pacer | Demonstrator • lokalna trasa | Widok · [widoki/world.jpg](widoki/world.jpg) | podgląd w Chrome | pełny scenariusz i kwalifikacja urządzeń
WORLD-011 | Virtual Ride, moc, podjazdy i interwały | Demonstrator • lokalna trasa | Widok · [widoki/world.jpg](widoki/world.jpg) | podgląd w Chrome | pełny scenariusz i kwalifikacja urządzeń
WORLD-012 | Symulatory, FTMS wyłącznie odczyt | Demonstrator • lokalna trasa | Próba częściowa · [world/test.mjs](world/test.mjs) | syntetyczne wejścia | pełny scenariusz i kwalifikacja urządzeń
WORLD-013 | Czesław, instrukcje i dźwięk | Demonstrator • lokalna trasa | Widok · [widoki/world.jpg](widoki/world.jpg) | podgląd w Chrome | pełny scenariusz i kwalifikacja urządzeń
WORLD-014 | Kolejne mapy po odbiorze pierwszej | Nie rozpoczęto • odrębna praca | Poza One · 14e4d0e3 | brak odbioru w One | brak kompletnej gry
WORLD-015 | Stroje, progresja i wirtualne nagrody | Nie rozpoczęto • odrębna praca | Poza One · 14e4d0e3 | brak odbioru w One | brak kompletnej gry
WORLD-016 | Grupy, wyścigi i symulator wielu osób | Nie rozpoczęto • odrębna praca | Poza One · 14e4d0e3 | brak odbioru w One | brak kompletnej gry
WORLD-017 | Integracja wyników tylko wirtualnych | Demonstrator • część panelu demo | Powiązanie · JOIN-003 | wynik po grze | wybór postaci i trwałość
WORLD-018 | Testy opóźnień i profile urządzeń | Wymaga sprzętu • kontrola pauzy w One | Próba częściowa · [proba.mjs](proba.mjs), [widoki/ix-pauza.jpg](widoki/ix-pauza.jpg) | Chrome, 683 ms i odtworzenie WebGL | sprzęt i test długotrwały
DATA-001 | Brak podwójnego zapisu | W trakcie • para syntetyczna i opcjonalne SQLite | Próba częściowa · [archiwum.test.mjs](archiwum.test.mjs), [widoki/import.jpg](widoki/import.jpg) | Node przez HTTP i Chromium w pamięci | rzeczywiste importy i audyt
DATA-002 | Uzgodnienie dwóch importów | W trakcie • para syntetyczna i opcjonalne SQLite | Próba częściowa · [archiwum.test.mjs](archiwum.test.mjs), [widoki/import.jpg](widoki/import.jpg) | Node przez HTTP i Chromium w pamięci | rzeczywiste importy i audyt
DATA-003 | Strefy czasowe, miesiąc i rok | Demonstrator • model w pamięci | Próba częściowa · [dziennik.test.mjs](dziennik.test.mjs) | wycinek 6/6 | weryfikacja rzeczywistych stref źródłowych
DATA-004 | Edycje, usunięcia i przeliczenie historii | Przetestowano integracyjnie • korekty i wycofanie z raportu importu | Próba częściowa · [korekta-importu.test.mjs](korekta-importu.test.mjs), [widoki/korekta.jpg](widoki/korekta.jpg) | dwa procesy startowe, dwie role, konflikt i ponowne rozstrzygnięcie | inne źródła i daty
DATA-005 | Jednostki, cele, rekordy i odznaki | W trakcie • raport i wkład do celu na próbce | Próba częściowa · [korekta-importu.test.mjs](korekta-importu.test.mjs), [los-medalu.test.mjs](los-medalu.test.mjs) | zmiana progu i historia nadania | rekordy i pozostałe reguły
DATA-006 | Nie mieszać gier, punktów, prawdziwego sportu i dobroczynności | Demonstrator • model w pamięci | Próba częściowa · [dziennik.test.mjs](dziennik.test.mjs) | wycinek 6/6 | brak obsługi konfliktów w panelu i trwałości
DATA-007 | Migracja kontrolna, liczności, relacje i identyfikatory | Demonstrator • próba w pamięci | Próba częściowa · [migracja.test.mjs](migracja.test.mjs) | 2/2 | bez bazy
DATA-008 | Kopie, przywracanie i etapowe wycofanie | Demonstrator • próba w pamięci | Próba częściowa · [migracja.test.mjs](migracja.test.mjs) | 2/2 | bez bazy
DATA-009 | Offline, kolejka i konflikt synchronizacji | Nie rozpoczęto • plan | Dokumentacja · [DATA_MIGRATION_PLAN.md](DATA_MIGRATION_PLAN.md) | do wykonania | próba syntetyczna i audyt
DATA-010 | Jedna definicja obliczeń | W trakcie • ta sama projekcja dziennika dla dwóch ról | Próba częściowa · [korekta-importu.test.mjs](korekta-importu.test.mjs), [proba.mjs](proba.mjs) | dystans i tempo po korekcie i przywróceniu | połączenie z pełną historią i rzeczywistym planem
DATA-011 | Czas aktywny, całkowity, tempo, prędkość, km i okrążenia | Demonstrator • model w pamięci | Próba częściowa · [dziennik.test.mjs](dziennik.test.mjs) | wycinek 6/6 | brak obsługi konfliktów w panelu i trwałości
DATA-012 | Tętno, strefy, kadencja, wysokość i moc | Nie rozpoczęto • plan | Dokumentacja · [DATA_MIGRATION_PLAN.md](DATA_MIGRATION_PLAN.md) | do wykonania | próba syntetyczna i audyt
DATA-013 | Plan, intensywność, obciążenie i prognozy | Nie rozpoczęto • plan | Dokumentacja · [DATA_MIGRATION_PLAN.md](DATA_MIGRATION_PLAN.md) | do wykonania | próba syntetyczna i audyt
DATA-014 | Braki, błędy, nieregularność i niezależne wzorce | Demonstrator • model w pamięci | Próba częściowa · [dziennik.test.mjs](dziennik.test.mjs) | wycinek 6/6 | brak obsługi konfliktów w panelu i trwałości
DEV-001 | Natywne usługi, WebView i alternatywy | Nie rozpoczęto • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
DEV-002 | Logowanie, bezpieczna sesja i aktualizacje | Wymaga zgody • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
DEV-003 | Android GPS, BLE i Health Connect | Wymaga sprzętu • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
DEV-004 | Kamera, mikrofon, słuchawki i powiadomienia | Wymaga sprzętu • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
DEV-005 | Strava i Intervals.icu | Wymaga zgody • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
DEV-006 | GPX, FIT, Garmin | Wymaga zgody • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
DEV-007 | HR, FTMS, Cycling Power i CSC | Wymaga sprzętu • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
DEV-008 | Debug APK i ścieżka AAB | W trakcie • projekt debug | Kod · [android/build.mjs](android/build.mjs), [ANDROID_BUILD.md](ANDROID_BUILD.md) | próba przerwana przed kompilacją | APK, odbiór i osobna decyzja o AAB
DEV-009 | ChromeOS 8 GB, Linux i Windows | Wymaga sprzętu • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
DEV-010 | Telefon, tablet, TV, FHD i pionowe 4K | Wymaga sprzętu • emulowane wymiary | Widok · [widoki/tablet.jpg](widoki/tablet.jpg), [widoki/medale.jpg](widoki/medale.jpg) | Chrome na Windows | sprzęt i odbiór pionowych ekranów
DEV-011 | Diagnostyka, bateria, pamięć i ładowanie na żądanie | Wymaga sprzętu • plan | Dokumentacja · [ANDROID_BUILD.md](ANDROID_BUILD.md) | brak prób docelowych | SDK i urządzenia
QA-001 | Brak zmian produkcji, main i płatności | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-002 | Bez sprzętu, sekretów i danych rzeczywistych | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-003 | Minimalne uprawnienia, zgody, retencja, eksport, usuwanie i incydenty | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-004 | Ochrona przed wstrzyknięciem instrukcji i danych | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-005 | Odporność na ponowienie, przejęcie, konflikt, utratę sieci i restart | W trakcie • przerwanie i ponowne logowanie | Próba częściowa · [odbior-restart.mjs](odbior-restart.mjs), [karty.test.mjs](karty.test.mjs) | dwa procesy na portach systemowych i stare żądania | trwałość pozostałych usług
QA-006 | Integralność zależności i zasobów | Przetestowano integracyjnie • 23 składniki, MIT i npm ci | Próba częściowa · [srodowisko.test.mjs](srodowisko.test.mjs), [instaluj.mjs](instaluj.mjs), [AUDIT_RESPONSE.md](AUDIT_RESPONSE.md) | dwa płytkie klony z pustym cache npm | Android i inne systemy operacyjne
QA-007 | Prywatność kamery i brak wysyłania surowych danych | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-008 | Wspólna typografia, ikony, kolory i komponenty | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-009 | Nawigacja według roli, Wstecz i kontekst | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-010 | Klawiatura, kontrast, puste stany i błędy | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-011 | Przegląd każdego ekranu i zrzutów | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-012 | Izolacja awarii 3D, asystenta i Vision | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-013 | Obciążenie 100, 1000 i 10 000 użytkowników | W trakcie • pomiar lokalny | Kod · [obciazenie.mjs](obciazenie.mjs) | trzy skale | brak prób współbieżności na dużej skali
QA-014 | Wiele studiów, trenerów, historia, katalog i synchronizacje | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-015 | Stronicowanie, cache i limity | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-016 | Testy jednostkowe, integracyjne, kontraktowe i właściwościowe | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-017 | E2E, wizualne, mutacyjne, bezpieczeństwo i regresja | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-018 | Długie sesje, chaos i urządzenia | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-019 | Przegląd dziewięciu perspektyw po iteracji | W trakcie • częściowo | Dokumentacja · [TEST_RESULTS.md](TEST_RESULTS.md) | do rozszerzenia | pełne scenariusze i niezależny audyt
QA-020 | Rejestry, powtarzalny build, przekazanie, zgoda i niezależny audyt | W trakcie • centrum odbioru i rejestr | Próba częściowa · [odbior.test.mjs](odbior.test.mjs), [ODBIOR.md](ODBIOR.md) | HTTP, galeria, telefon w Chrome | niezależny odbiór i zgoda
FLOW-001 | A • Rejestracja do społeczności | W trakcie • oryginalny ekran powitalny i formularze | Próba częściowa · [oryginal.mjs](oryginal.mjs), [proba.mjs](proba.mjs) | Chromium bez wysłania formularza | konto, uwierzytelnienie i prywatne usługi
FLOW-002 | B • Zaproszenie do zmiany planu | Demonstrator • Plan, zgoda, wykonanie, wiadomość i raport | Próba częściowa · [klub.test.mjs](klub.test.mjs) | część lokalna | zaproszenie i współpraca w docelowych usługach
FLOW-003 | C • Sesja trenera do raportu | Przetestowano integracyjnie • mobilność do komentarza i raportu sezonu | Próba częściowa · [coach.test.mjs](coach.test.mjs), [proba.mjs](proba.mjs), [widoki/sezon.jpg](widoki/sezon.jpg) | zmiana ról, odtworzenie i odrzucenie szkicu | pozostałe dyscypliny i grupy
FLOW-004 | D • Rezerwacja do wyjścia | W trakcie • samoobsługa i ręczny trening | Próba częściowa · [odbior-restart.mjs](odbior-restart.mjs), [proba.mjs](proba.mjs), [widoki/xii-wizyta.jpg](widoki/xii-wizyta.jpg), [widoki/xii-trening.jpg](widoki/xii-trening.jpg) | Chrome, odmowa i trzy procesy | wybór urządzenia i pełna obsługa lokalizacji
FLOW-005 | E • Lustro od wyboru do podsumowania | Nie rozpoczęto • plan | Dokumentacja · [FEATURE_PARITY.md](FEATURE_PARITY.md) | brak pełnej próby | pozytywny, odmowa i granica
FLOW-006 | F • Bieg z utratą sygnału do synchronizacji | Wymaga sprzętu • plan | Dokumentacja · [FEATURE_PARITY.md](FEATURE_PARITY.md) | brak pełnej próby | pozytywny, odmowa i granica
FLOW-007 | G • World od postaci do historii | Demonstrator • gra do wyniku wirtualnego | Próba częściowa · [AUDIT_RESPONSE.md](AUDIT_RESPONSE.md), [proba.mjs](proba.mjs) | Chrome w świeżym klonie | wybór postaci i trwałość
FLOW-008 | H • Miasto od regulaminu do zamknięcia | Demonstrator • negatywna kwalifikacja i archiwum techniczne | Próba częściowa · [klub.test.mjs](klub.test.mjs), [widoki/archiwum.jpg](widoki/archiwum.jpg) | World bez naliczenia | bez rzeczywistego udziału i wyniku
FLOW-009 | I • Nowa organizacja do raportu | Nie rozpoczęto • plan | Dokumentacja · [FEATURE_PARITY.md](FEATURE_PARITY.md) | brak pełnej próby | pozytywny, odmowa i granica
FLOW-010 | J • Awaria, odzyskanie i bezpieczny koniec | W trakcie • restart próby importu i ręcznego kroku | Próba częściowa · [archiwum.test.mjs](archiwum.test.mjs) | Node i Chromium osobno | awaria urządzenia i offline
JOIN-001 | Odczyt tygodnia przez oryginalny renderer | Przetestowano integracyjnie • lokalna ścieżka | Próba częściowa · [proba.mjs](proba.mjs), [widoki/tydzien.jpg](widoki/tydzien.jpg) | syntetyczne | powiązać posiłki i historię
JOIN-002 | Mobilność z planu przez silnik Body | Przetestowano integracyjnie • dwie ręczne serie mobilności | Próba częściowa · [historia-serii.test.mjs](historia-serii.test.mjs), [next/test.mjs](next/test.mjs), [widoki/historia-serii.jpg](widoki/historia-serii.jpg) | plan do historii, cel i ocena odznak | inne ćwiczenia i sprzęt
JOIN-003 | Wynik gry na profilu | Przetestowano integracyjnie • lokalna ścieżka | Próba częściowa · [proba.mjs](proba.mjs), [platforma.test.mjs](platforma.test.mjs) | syntetyczne | tylko 30 w pamięci
JOIN-004 | Odtworzenie ręcznego kroku | Przetestowano integracyjnie • lokalna ścieżka | Próba częściowa · [postep.test.mjs](postep.test.mjs) | syntetyczne | osobno sprawdzić pełny restart w przeglądarce
JOIN-005 | Wybór podopiecznego i powrót z roli zawodnika | Przetestowano integracyjnie • lokalna ścieżka | Próba częściowa · [pulpit.test.mjs](pulpit.test.mjs), [proba.mjs](proba.mjs) | syntetyczne | pomiary na fizycznym telefonie
JOIN-006 | Szkic zamiany dwóch dni | Przetestowano integracyjnie • lokalna ścieżka | Próba częściowa · [pulpit.test.mjs](pulpit.test.mjs), [proba.mjs](proba.mjs) | syntetyczne | trwałość szkiców i historii
