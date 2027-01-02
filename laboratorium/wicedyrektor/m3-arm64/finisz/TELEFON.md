# Tryb zawodów w BiegaMy One

**Wynik — limit poniżej 10% osiągnięty w 4 z 5 par z dwiema sesjami Chromium i 3 z 5 par w modelu ARM64. Ochrona RACE pozostaje aktywna.** Mierzymy wpływ lokalnej analizy na opóźnienie obsługi wyników. Ten wariant nie prowadzi zapisów podczas zawodów i wymaga wcześniejszego otwarcia aplikacji.

W dzienniku treningów otwórz **Wczytaj plik treningu**. Przed wskazaniem pliku wybierz **Analizuj na urządzeniu**. Poczekaj na gotowość, gdy masz jeszcze połączenie. Wczytaj FIT, GPX lub TCX. Na karcie wybierz **Co sądzisz o tym biegu?**. Odpowiedzi pochodzą z silnika analizy biegu. Nie uruchamiamy modelu ani rozmowy o zdrowiu.

Podgląd korzysta tylko z bieżącego pliku. Pomija pobranie dziennika, planu, wersji do zapisu, porównań historycznych, formularza komentarza i przyznawania rekordów. Zwykła karta wpisu nadal sprawdza jego aktualność. Kontrola dostępu do aplikacji pozostaje aktywna. Analiza trasy i obliczenia były już lokalne. Zmiana odłącza od nich odczyty sieciowe oraz odracza wszystkie zapisy użytkownika z tego widoku.

Po zawodach kliknij **Połącz z dziennikiem**. One sprawdzi sesję, odczyta aktualną wersję i otworzy zwykły formularz zapisu. Dopiero **Zapisz trening** wysyła dane do dziennika. Dotychczasowa obsługa konfliktów i duplikatów zostaje. Odrzucone połączenie na etapie kontroli sesji pozostawia podgląd. Nie ma automatycznej kolejki w tle. Zachowaj oryginał. Zamknięcie lub przeładowanie karty, wygaśnięcie sesji albo usunięcie procesu przez system mogą zakończyć podgląd.

## Pomiar ARM64

[Surowy log](telefon.txt) · [Pary CSV](telefon.csv)

Ta sama maszyna QEMU, wspólny dysk i symulator co w [pierwszej serii](README.md). Każda runda zawiera cztery okna w zmienianej kolejności. Warianty mają wspólne limity pin. Wszystkie porównania dotyczą p95 czasu wyników zawodów.

- off zamraża grupę One z klientem na czas pomiaru.
- read modeluje dwa podglądy po cztery wywołania klienta z kontrolą kontekstu. To model zapytań, nie przechwycony ruch przeglądarki.
- local pozostawia One uruchomione. Klient czeka 10 sekund bez wywołań. Symulujemy brak żądań analizy, bez ruchu kontroli sesji. Kod przeglądarki sprawdzamy osobno.
- pin wykonuje po sześć zapisów na osobę jak poprzednio. Oddzielenie analizy nie przyspiesza trwałego zapisu. W CSV operations liczy podglądy lub zapisy, a czas local to zaprogramowane oczekiwanie.

Podczas pierwszego okna local na tej samej maszynie rozpoczęła się też próba przeglądarkowa. Pierwsze oczekiwanie na ciszę sieciową zakończyło się po 7 sekundach błędem testera. One utrzymuje nasłuch zmian dostępu. Zastąpiono oczekiwanie na ciszę sprawdzeniem stanu widoku i rejestracją ruchu. Zachowano wszystkie rundy, również odstające. Współdzielony host i emulacja nie pozwalają przypisać skoków samemu One.

| Wariant ARM64 | Mediana p95 wyników | Mediana zmian względem kontroli w tej samej rundzie | Poniżej 10% |
| --- | ---: | ---: | ---: |
| Kontrola | 17,770 ms | — | — |
| Dwa podglądy z odczytami | 18,032 ms | +11,05% | 2/5 |
| Brak żądań analizy | 16,419 ms | −7,60% | 3/5 |
| Dwanaście zapisów | 33,960 ms | +135,65% | 1/5 |

Dwie skrajne wartości p95 w local to 772,908 i 313,364 ms przy kontrolach 14,411 i 19,115 ms. Brak zapytań nie usuwa zmienności laboratorium. Ujemna mediana nie oznacza, że włączenie aplikacji przyspiesza obsługę wyników. We wszystkich 20 oknach łącznie 10 000 wyników i 64 000 ramek, zero ramek spóźnionych ponad 250 ms, potwierdzono 60 dodatkowych zapisów treningów. Cztery serie zapisów przekroczyły 10 sekund. Poprzednie +32,3% dotyczyło intensywnych zapisów. Zmiana trybu pracy nie daje takiej samej liczby trwałych zapisów w czasie zawodów.

## Powtórzenie i wycofanie

Z katalogu one/ w pełnym repozytorium po przygotowaniu zależności. Wymaga Node 24, Pythona z Playwright, Chromium pod /usr/bin/chromium, a do pomiaru natywnego także Linux z pięcioma dostępnymi CPU, taskset i Go 1.24. Próby na danych syntetycznych.

```bash
f=../laboratorium/wicedyrektor/m3-arm64/finisz
kat=$(mktemp -d)
node --input-type=module - "$kat" < "$f/fixtures.mjs"
python3 "$f/test-telefon.py" "$kat"/sample.{fit,gpx,tcx}
python3 "$f/test-aplikacja.py" "$kat/sample.fit"
python3 "$f/test-aplikacja.py" "$kat/sample.fit" --race
BM_CHROMIUM=/usr/bin/chromium python3 convergence/proba-przebiegu.py
git show 984142d08a89c7f8d41d0df3a773c7ad6a8d0a9c:native-run/wzorzec/silnik.mjs > "$kat/silnik.mjs"
export SILNIK="$kat/silnik.mjs"
node --no-warnings --test sport-science/*.test.mjs jeden-plik.test.mjs przebieg.test.mjs mapy/*.test.mjs
cd "$f"
python3 -B compare.py telefon.txt "$kat/telefon.csv"
python3 -B -m unittest -q
```

Dla emulatora uruchomić z m3-arm64 polecenie MODE=phone bash lab/replay.sh z wymaganiami opisanymi w README. W kodzie UI włącza to wyłącznie parametr trybZawodow w widok-fit.mjs. Aby wycofać funkcję, usunąć ten parametr albo odwrócić commit na gałęzi integracyjnej. Bez migracji danych. Baza produktu c93432821928fc604b80aa902c8b082ca67629ef, bez modyfikacji wydania. Odbiór niezależny pozostaje po stronie Astry IV.

## Pełna aplikacja w Chromium

[Test interfejsu](test-aplikacja.py) uruchamia serwer tymczasowy One z syntetycznymi kontami. Na ekranie o szerokości 360 px zwykłe otwarcie pliku FIT, pytanie o bieg, wybór najszybszego kilometra i uruchomienie powtórki dały 8 POST i 9 pozostałych żądań. Przy wczytanym module i odłączeniu sieci zostały dwie próby sprawdzenia kontekstu konta, bez odczytów planu i dziennika. Po odzyskaniu połączenia aplikacja potwierdziła zapis tego samego treningu. Żądania liczymy od wskazania pliku, po wstępnym załadowaniu widoku. Wynik nie opisuje kosztu uruchomienia BiegaMy od zera.

[Pomiar natywny](dwie-sesje.txt) uruchamia ten sam test w trybie --race. Pierwsze ustawienie drugiej osoby odwoływało się do nieistniejącego profilu próbnego 03. Pomiar nie ruszył. Użyto dwóch dostępnych kont zawodników. Serwer demonstracyjny i symulator Go współdzielą dwa procesory logiczne x86-64, a Chromium i tester działają na trzech pozostałych na tej samej maszynie. Użyto kodu race.go ze zmianą ścieżki pliku wyników na katalog tymczasowy. Nie jest to kontener M3 ani pomiar telefonu. Brak limitu cgroup dla samego One w tej próbie.

Kontrola idle to dwa otwarte dzienniki. W view obie osoby kolejno otwierają plik, sprawdzają wynik, uruchamiają odtwarzanie i zamykają podgląd w ramach tych samych 10 sekund. W obu wariantach sieć pozostaje włączona. Tester odrzuca każde żądanie poza obserwacją i kontrolą sesji. W każdej parze porównujemy p95 view do idle. Kolejność zmienia się co rundę.

| Runda | p95 idle | p95 view | Zmiana |
| --- | ---: | ---: | ---: |
| 1 | 3,336 ms | 4,506 ms | +35,07% |
| 2 | 5,700 ms | 4,428 ms | −22,32% |
| 3 | 5,398 ms | 4,334 ms | −19,71% |
| 4 | 4,747 ms | 3,665 ms | −22,79% |
| 5 | 4,015 ms | 4,402 ms | +9,64% |

Mediana zmian w parach wyniosła −19,71%. W pierwszej rundzie różnica wyniosła +1,170 ms. Nie odrzucamy jej. Łącznie 5 000 wyników i 32 000 ramek, bez opóźnień ramek ponad 250 ms. W dziesięciu analizach widok nie pobrał historii ani planu. W tle pozostało 12 żądań obsługi sesji w oknach view i 8 w idle. Brak podstaw do gwarancji dla M3. Pozostawiamy dotychczasowe zatrzymanie usługi na czas zawodów, bez zmian w systemie operatora, radiu lub wynikach.

[Wyniki aplikacji](aplikacja.txt) obejmują test modułu na 360 i 1280 px dla FIT, GPX i TCX, niedostępność dziennika przy pierwszej próbie powrotu, pełną ścieżkę FIT, dotychczasową próbę przeglądarkową oraz 79/79 wybranych testów Node. Pierwszy przebieg bez SILNIK pominął jeden test. Powtórzenie z wzorcem Native Run 984142d0 przeszło bez pominięć. Nie wykonano całej regresji One ani prób na fizycznym telefonie.
