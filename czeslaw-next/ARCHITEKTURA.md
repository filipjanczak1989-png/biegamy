# Czesław Core | projekt po weekendzie

Wersja do przeglądu. Dwa niezależne moduły pozwalają sprawdzić założenia przed podłączeniem do aplikacji. Implementacja wspólnego rdzenia i prace przy 637 pozostają poza tą zmianą.

## Własność stanu

| Środowisko | Dostępne źródła | Granica sesji |
|---|---|---|
| Studio | Pilot, ekran, opcjonalne mikrofon i kamera, katalog BiegaMy | Jeden uczestnik naraz. Zmiana osoby kończy sesję i czyści ekran. |
| Run | Symulator albo w przyszłości natywny GPS, BLE i słuchawki | Osobny profil urządzenia. Testowe i rzeczywiste aktywności mają rozłączne magazyny i typy źródeł. |
| Robot | Przyciski, obecność, stan sterownika, ograniczony katalog gestów | Bez historii konta w recepcji. Utrata łączności zatrzymuje ruch. |

Każdy adapter deklaruje możliwości. Brak zgody albo możliwości wyłącza zależną funkcję. Trening z zegarem działa bez obrazu. Uszkodzenie modelu nie blokuje przycisku Stop. Uruchomienie drugiego aktywnego trybu wymaga zakończenia lub jawnego wstrzymania pierwszego i zwolnienia współdzielonych zasobów.

### Przepływ

1. Adapter tworzy zdarzenie z numerem sesji, kolejnym numerem źródła, czasem monotonicznym w ms, typem, jakością i sprawdzonymi danymi. Kamera przekazuje na szynę tylko zmianę fazy, licznik, stronę i utratę widoku. Klatki i punkty pozostają w analizatorze.
2. Rdzeń odrzuca złą sesję, duplikaty, stare numery i niedozwolone typy. Zaufany przycisk awaryjny działa również poza kolejką. Priorytet wyznacza kod. Model nie nadaje uprawnień, czasu ani priorytetu.
3. Reduktor zmienia stan i zwraca listę efektów. Stany obejmują spoczynek, przygotowanie, aktywność, pauzę, zamykanie i zakończenie. Błąd źródła oznacza utratę konkretnej możliwości. Utrata obowiązkowego źródła pomiaru zawiesza dany pomiar.
4. Wykonawca przypisuje efekty do sesji. Zakończenie najpierw unieważnia numer sesji, a następnie przerywa strumienie, rozpoznawanie, syntezę, zegary, ścieżki, wątki i nasłuchy. Spóźniona zgoda na kamerę wymaga natychmiastowego zamknięcia otrzymanego strumienia. Kolejny Stop jest bezpieczny.
5. Czas wynika z różnicy odczytów wstrzykniętego zegara pomniejszonej o pauzy. Zegar systemowy służy wyłącznie do prezentacji dat. Po awarii wracamy do pauzy bez dopisywania przerwy. Utrata sygnału nie oznacza zerowego tętna ani pokonania prostej między punktami.

### Kolejka głosu

| Kolejność | Przykłady | Reguła |
|---|---|---|
| 0 | Stop, ból, wycofanie zgody | Natychmiast przerwij działanie i mowę. Usuń kolejkę. |
| 1 | Pauza, utrata wiarygodności pomiaru | Unieważnij instrukcje zależne od pomiaru. |
| 2 | Zmiana odcinka, faza, powtórzenie | Zachowaj porządek w ramach aktywnej fazy. |
| 3 | Korekta techniki, tempa lub strefy | Łącz duplikaty. Wycofaj nieaktualną korektę. |
| 4 | Rozmowa, humor, animacje spoczynkowe | Przerywalne, tylko przy wolnym kanale. |

Jedno wyjście mowy i wspólne napisy. Przy remisie decyduje numer przyjęcia. Przed odtworzeniem ponownie sprawdzić sesję, fazę i ważność. Sygnał od użytkownika przerywa syntezę. W trakcie odtwarzania rozpoznawanie własnego głośnika jest wstrzymane. Wznowienie tylko w aktywnej sesji z nadal ważną zgodą. Testy muszą objąć utratę sieci między fragmentami i Stop podczas ładowania nagrania.

## Kontrakty i kolejne etapy

- **Postać i rozmowa.** Zachować dotychczasową postać SVG i polskie kwestie. Stan mowy steruje ustami, stan sesji spojrzeniem i gestem. Przy ograniczonym ruchu zostają statyczna ekspresja i napisy. Najpierw powitanie, słuchanie, namysł, mowa, skupienie i pożegnanie. Dalej machanie, śmiech, zaskoczenie, ziewanie, poprawianie czapki, zegarek, gwizdek, licznik, gratulacje, taniec i gazeta. Bez wymyślonej biografii. Wynik rozpoznania zamiaru z 637 jest propozycją. Niejednoznaczność wymaga doprecyzowania przed zmianą trybu.
- **Głos.** Adaptery syntezy lokalnej i obecnego dostawcy mają wspólną obsługę przerwania, napisów, tempa i głośności. Buforować wyłącznie publiczne nagrania z wersjonowanej listy. Strumień dzielić na zweryfikowane zdania. Tekst modelu nie trafia do wykonawcy poleceń. Przy braku lokalnego języka zaoferować tekst. Zmierzyć medianę i percentyl 95 od końca wypowiedzi do pierwszego dźwięku oddzielnie dla źródeł i zimnego startu.
- **Body i Breath.** Po przyjęciu 637 wykorzystać katalog 622 i czasy 641. Plan, własny zestaw i program rozwijać w sekwencję rozgrzewki, rund, stron, czasu lub powtórzeń, przerw i schłodzenia. Pilot i głos korzystają z tych samych kontroli pauzy, pominięcia i zakończenia. Pokazywać następny krok i podsumowanie. Na stanowisku Wim Hof i aliasy są zakazane na wszystkich wejściach, również w zapisanych programach. Stosować wyłącznie dozwoloną listę rytmów i walidować ustawienia własne. Oddech prowadzi zegar z opcjonalnym sygnałem i wibracją. Kamera nie potwierdza oddechu.
- **Vision.** Przed integracją porównać liczbę ruchów i czasy z obserwacją trenera dla obu stron, różnych ubrań, odległości, urządzeń i utraty widoku. Zapisywać wyłącznie zbiorcze błędy testu. Nie rozszerzać katalogu na podstawie samych danych sztucznych.
- **Run i Race.** Najpierw odtworzyć identyczne próbki w symulatorze i natywnym adapterze. Następnie sprawdzić telefon z wygaszonym ekranem, utratę GPS i BLE, wyjście audio, kadencję, wysokość i odzyskanie po zabiciu procesu. Biegi spokojne, regeneracyjne, ciągłe, progowe, interwały, fartlek, podbiegi, przebieżki, długie i progresywne składać z etapów czasowych i dystansowych. Zawody od 5 do 100 km, półmaraton, maraton, 6 do 48 godzin i własne wymagają zatwierdzonej strategii oraz sprawdzenia regulaminu. Liczyć międzyczasy, prognozę i pozostały dystans lub czas. Przypominać o przerwach, piciu i jedzeniu wyłącznie według tej strategii. Bez automatycznego zwiększania obciążenia.
- **Coach.** Po weryfikacji dostępu 624 i 634 kod porównuje plan z realizacją, podobne jednostki i okresy. Pokazuje tygodnie, miesiące, regularność, objętość, tempo, tętno, intensywność, długie i jakościowe jednostki, odczucia, cele i rekordy wraz z brakami i jednostkami. Wykresy 639 współdzielą dane raportu po treningu, odprawy i raportów okresowych. Model może opisać wyłącznie przekazane fakty. Propozycja dla trenera wymaga osobnego zatwierdzenia przez uprawnioną osobę przed zapisem.
- **Robot.** Lokalny kontroler przyjmuje wyłącznie znane gesty z krótkim czasem ważności. Niezależny układ wymusza ograniczenia i zatrzymanie po braku sygnału. Próby na sprzęcie dopiero po weryfikacji fizycznego wyłącznika i bezpiecznego zatrzymania.

## Pamięć, praca lokalna i synchronizacja

Wiedza ogólna, klubowa, studyjna i treningowa wymaga wersji, źródła i recenzji. Treści użytkownika nie zasilają katalogu automatycznie. Kontekst rozmowy istnieje w pamięci bieżącej sesji. Preferencje wymagają świadomego wyboru, izolacji kont, odczytu i możliwości cofnięcia. Wylogowanie usuwa lokalny kontekst i anuluje oczekujące odczyty.

W przyszłym Run wyłącznie zatwierdzone aktywności rzeczywiste trafiają do kolejki z kluczem idempotencji i wersją. Przy ponowieniu sprawdzić właściciela, zgodę i autoryzację po stronie serwera. Brak autoryzacji zatrzymuje wysyłkę. Konflikt wersji wymaga rozstrzygnięcia bez nadpisywania planu. Błędy przejściowe mają ograniczone ponowienia z rosnącą przerwą. Symulator nigdy nie trafia do tej kolejki.

Diagnostyka domyślnie lokalna. Liczniki odrzuconych próbek, opóźnienia, backend i liczba aktywnych zasobów bez treści rozmów, obrazu, trasy i identyfikatorów. Warunki odbioru rdzenia obejmują zero zasobów po Stop, brak podwójnego głosu, brak skutków spóźnionego wyniku i brak wycieku między kolejnymi użytkownikami. Do sprawdzenia zegarem testowym oraz na sprzęcie docelowym.
