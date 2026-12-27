# Odbiór Zero w Centrum

M8 rozwija checkpoint M7. Plik centrum.patch celuje wyłącznie w 11157da3fc9e6dd20bfc6afa01a7be9819612850 z gałęzi Centrum. Składanie czyta ten obiekt z Git. Nie zmienia katalogu innej gałęzi. Nie nakładać automatycznie na nowszego gospodarza. Do integracji przenieść po przeglądzie wpięcie diagnostyki za wynikiem, listę plików statycznych i katalog odbior. Zachować kontrolę hosta, sesji, uprawnień, brak CORS dla pomiarów i odrębne katalogi użytkowników.

## Odtworzenie

W przygotowanej kopii One z lokalnymi zależnościami, Node 24, Git, Pythonem 3 oraz Playwright i Chromium wykonaj z katalogu repozytorium

```sh
node --test one/studio/zero/*.test.mjs
python3 one/studio/zero/zloz.py /tmp/nowa-kopia-centrum
BM_CENTRUM=/tmp/nowa-kopia-centrum BM_CHROMIUM=/usr/bin/chromium python3 one/studio/zero/odbior.py
```

Podaj wolną nazwę katalogu poza repozytorium. Skrypt tworzy wycinek wykonawczy Centrum dla diagnostyki. Pozostałe moduły wymagają ich osobnych wydań. W Windows użyj istniejącego BiegaMy Centrum.vbs w one/delivery z odrębnego konta laboratoryjnego. Nie uruchamiaj dwóch kopii naraz. Nie wybieraj pobierania lub aktywowania wydań. Przed podłączeniem sprzętu sprawdź wersję i prawo do użycia.

## Granice integracji

* Przeglądarka dostaje wybór urządzenia po kliknięciu. Filtry korzystają wyłącznie z usług fitness. Brak standardu w reklamie może wykluczyć urządzenie z listy. Brak obsługi powiadomień kończy połączenie. Subskrypcja jest standardową operacją systemową GATT. Aplikacja nie używa punktów sterowania ani zapisów wartości. Wybór źródła należy do użytkownika.
* Czas pochodzi ze zdarzenia przeglądarki. Nie znamy wieku pomiaru wewnątrz sprzętu. Odrzucamy zdarzenia starsze niż 250 ms, przyszłe i powtórzone. Okres prędkości T użytkownik wybiera jawnie. Ważność to T + min(250 ms, 0,45 T). Tętno ma 2250 ms, kadencja i moc max(T, 1000 ms) + 250 ms, dystans i nachylenie T + 250 ms. Częstotliwość karty jest średnią z ostatnich maksymalnie 20 odstępów powiadomień profilu, poszczególne pola mogą występować rzadziej. Stabilność to co najmniej 5 próbek bez zarejestrowanych przerw i błędów w tej subskrypcji.
* Mierzymy od drugiej świeżej próbki prędkości po starcie, całkując liniowo między potwierdzonymi końcami. W czasie oczekiwania na następny pomiar model może dogonić tylko taki dystans. Obrót koła CSC wymaga prawdziwego obwodu w metrach. Nie przeliczamy mocy ani kadencji na prędkość. Postój z raportowanym zerem różni się od braku danych.
* Obraz i próbki sprawdzają odstęp od poprzedniej klatki. Pauza po ponad 500 ms obowiązuje także przy 0,5 Hz. Zmiana źródła prędkości, utrata ostrości, ukrycie strony i rozłączenie nie wznawiają próby. Po rozłączeniu trzeba ponownie wybrać urządzenie i nowe źródło. Widok kilometrów jest próbą lokalną. Nie ma zapisu do historii One ani automatycznego zasilania BM_STUDIO.
* Eksport zgodności powstaje w przeglądarce z listy dozwolonych pól. Po zmianie osoby wyczyść ekran i zakończ pracę stanowiska. Odbiór Windows, Bluetooth, przywrócenie po rzeczywistym śnie i testy ochotników pozostają do wykonania lokalnie.

## Kontrola czasu rzeczywistego M8

Zegar demonstracyjny Centrum wymaga także aktualnego centrum.patch i rytm.mjs. Zegar wysyła wyłącznie numer i czas taktu w obrębie tego samego pochodzenia. Utrata taktu wstrzymuje symulację. Limit świeżości prędkości w World ogranicza także dopuszczalny wiek próbki. Wariant ciągły jest dostępny wyłącznie w symulacji.

Po ustawieniu BM_CENTRUM i BM_CHROMIUM jak wyżej oraz zainstalowaniu psutil uruchamiaj próby osobno. Argumenty to częstotliwość lub home, minimalny czas ruchu w sekundach i liczba otwarć. HOME sprawdza zamknięcie podglądu bez kamery. Tylko sterownik testu ponawia kliknięcie po pauzie i zapisuje je w JSONL. Porównuj wall z sekundami w m. Odczyty pamięci obejmują procesy Chromium uruchomione przez test. Wymuszanie GC odbywa się dopiero po zamknięciu World.

```sh
python3 -u one/studio/zero/sesje.py home 0 30
python3 -u one/studio/zero/sesje.py 5 2 30
python3 -u one/studio/zero/sesje.py 1 7200 1
python3 -u one/studio/zero/sesje.py 10 3600 1
```
