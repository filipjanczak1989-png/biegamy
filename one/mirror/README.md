# Visual Mirror Next • laboratorium
Node 24.12.0. Uruchom `node one/mirror/serwer.mjs` i otwórz jednorazowy adres stanowiska z terminala w jednej karcie. Link umożliwia sterowanie przez cały czas działania procesu. Nie udostępniaj go. Ctrl+C kończy pracę. Wybierz ćwiczenie, następnie Widok oraz tryb ręczny, demo lub świadomie kamerę. Kamera jest opcjonalna. Graficzny wzorzec pokazuje fazy pomiaru, nie zastępuje instrukcji trenera.

## Integracja laboratoryjna
Jedyny host to 127.0.0.1. Dla testowego One podaj jako argument http://127.0.0.1:PORT i kod dodatkowego urządzenia Smart Mirror z tego samego stanowiska. Rozpocznij plan w aplikacji testowej. Tylko dla fikcyjnych danych dodaj drugi argument `--syntetyczne`, żeby odblokować źródło demo. Wybór planu i zapis wykonania pozostają w Studio OS. W domu używamy tej samej maszyny stanów i tymczasowego katalogu w pamięci. Rozszerzenie widoku nie dopisuje ruchów do One. Brak wzorca oznacza obsługę ręczną.

## Model offline
Ustaw BM_MODEL na katalog z rozpakowaną paczką modelu. Domyślnie jest to model/ obok one/. Pliki vision_bundle.mjs i wasm/ z @mediapipe/tasks-vision 0.10.32 oraz [pose.task](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task). Przed uruchomieniem zweryfikuj sumy w model/SHA256SUMS. Nie pobieramy nic w trakcie treningu. Brak modelu wyłącza analizę. W trybie publicznym sam obraz jest ukryty, a postronni nadal mogą wejść w kadr. Potrzebna jest wydzielona przestrzeń.

## Próby
Po przygotowaniu zależności One uruchom `node one/przygotuj.mjs` i `node --test one/mirror/ruch.test.mjs one/studio-os*.test.mjs`. Skrypty Python wymagają Playwright, Chromium (BM_CHROMIUM) i katalogu BM_ZRZUTY. proba.py wykonuje scenariusz telefonu i zapisu na kontach testowych, dom.py nagrywa demonstrację syntetyczną (wymaga ffmpeg Playwright), sygnal.py zastępuje źródło obrazu pustym strumieniem canvas. Nie używają fizycznej kamery.

## Human Performance Lab

Ostatnia pozycja listy uruchamia test dyrektorski. A liczy cykle albo czas, B pokazuje wybrane parametry przy ręcznym wyniku, C prowadzi bez kamery. Przed serią z kamerą stań w stabilnym kadrze. Po utracie widoczności przerwij albo wpisz wynik ręcznie. W zakładce z zapisem rozwiń przebieg pomiaru, aby zobaczyć momenty zaobserwowanych faz i powrotów. Ślad istnieje tylko przed zatwierdzeniem. Ustawienie kamery w profilu jest prośbą do sterownika. Nie gwarantuje wskazanej rozdzielczości.

Testowy serwer One wymaga aktualizacji z tej samej gałęzi. Opcjonalne pole odcinek w kopercie urządzenia wiąże polecenie z konkretną sesją i etapem. Żądania do starszego serwera bez tej obsługi nie są automatycznie ponawiane. Pole nie zastępuje autoryzacji.

Dodatkowe kontrole: node one/mirror/kontrola.mjs, node --test one/mirror/*.test.mjs, python3 one/mirror/profile.py z Playwright i psutil. Dane testowe pochodzą z generatorów, bez prywatnych nagrań.

## Diagnostyka pojedynczej serii v1

Lokalne laboratorium, bez kwalifikacji do Bety. W HOME włącz opcję Diagnostyka M6 w Ustawieniach przed serią A. Demo korzysta z punktów pokazu. Wideo korzysta z lokalnego modelu. Po potwierdzeniu wyniku na ekranie przerwy albo podsumowania można ręcznie pobrać JSON. Nie włączać diagnostyki na ekranach wspólnych. Przycisk znika po przejściu dalej. Eksport nie trafia do One.

Częstość obejmuje ostatnie 3 sekundy próbek. Stabilność oznacza udział pomiarów z zaakceptowanymi punktami. Utracone klatki to przyrost droppedVideoFrames podany przez przeglądarkę, kreska oznacza brak pomiaru. Nie obejmuje klatek celowo pominiętych przez regulator. Odrzucone to próbki niewystarczającej jakości. Niepotwierdzone to zaobserwowane fazy B bez pewnego powrotu do A, również bieżąca. Nie jest to liczba wszystkich brakujących powtórzeń. Przy wspięciach i pajacykach miara nie jest kątem. Deska podaje sekundy.

Eksport v1 obejmuje numer wzorca, źródło demo lub wideo, zagregowane liczniki, automat i wynik potwierdzony, do 250 ostatnich zmian stanu z czasem względnym w ms. Użycie testowego strumienia canvas jest opisane w protokole próby, przeglądarka widzi go jako wideo. Stosować wyłącznie do lokalnych porównań z niezależnym obserwatorem. Eksport nie zawiera obrazu ani surowych punktów. Po próbie usuń plik, jeżeli nie jest już potrzebny.

Warunki początkowe obowiązują przez 850 ms. W serii po kalibracji strefa graniczna orientacji trwa do 250 ms. Pierwsza słaba próbka nie potwierdza fazy i przerywa pomiar czasu. Po drugiej albo utracie ciągłości powraca pełna kalibracja. Pusta scena i więcej niż jedna wykryta osoba zatrzymują źródło podczas serii. Jedna kamera nie potrafi zagwarantować tożsamości osoby. Przy niepewności zakończ serię i potwierdź własny wynik bez wykonywania dodatkowych ruchów.

## M6 • porównanie z obserwatorem v2

W HOME wybierz „Test dyrektorski · 11 prób”. Diagnostyka włącza się dla tej próby. Przed serią ustal obserwatora poza kadrem. Niech zapisuje pełne cykle bez podglądania licznika. Podczas deski mierzy sekundy. Ręczne zatwierdzenie i obserwacja to osobne pola. Dla próby zerowej obserwator wpisuje 0, jeśli nie było pełnego przysiadu. Zgoda drugiej osoby jest konieczna przed ostatnią próbą. Można ją pominąć.

Pobierz raport M6 przed opuszczeniem podsumowania. Numer odpowiada kolejności w teście. Brak danych automatu daje null. Różnica to automat minus obserwacja. W pliku nie ma nagrania, klatek, trajektorii, identyfikatorów ani adresu stanowiska. Wyłączenie diagnostyki usuwa porównania z karty. Nie usuwa pliku pobranego przez użytkownika.

Profil Automatycznie rozpoczyna od 640 × 480. Koszt detekcji i rzeczywiste odstępy wpływają na częstość analizy i rysowania. Przy komunikacie o niewiarygodnym pomiarze wybierz „Wyłącz kamerę” i wpisz wynik ręcznie. Demo służy wyłącznie do sprawdzenia obsługi. Próbę interfejsu bez kamery uruchamia python3 one/mirror/dyrektor.py.
