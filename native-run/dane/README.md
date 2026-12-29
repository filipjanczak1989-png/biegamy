# NR-02 · Every Meter Survives

**BLOCK przed połączeniem z usługą telefonu.** Sprawdzono zamrożoną bazę 1 na Linuxie z Node 24.12.0. Nie jest to odbiór Androida, zgoda na synchronizację produkcyjną ani niezależny werdykt Janusza.

- Produkt i kontrakt `120ad29b9c47fd25321615bd99beb8a53b7baf93`, znacznik gałęzi `wydanie/native-run-baza-1`.
- Testy `d8a6bbaedc90865675df0deab971a1d8d1a898d6`. Własna gałąź według polecenia Dyrektora `astra-cloud-i/NR-02-every-meter-survives`, w tabeli przydziałów figurująca pod roboczą nazwą native-run-dane. Zakres zmian ograniczony do native-run/dane. Integruje Klaudiusz I.
- [Wyniki bramki](WYNIKI.txt), [regresja produktu](REGRESJA.txt), [cztery reprodukcje, kryteria zamknięcia, prywatność i próby Janusza](PROPOZYCJE.md).

## Odtworzenie

Z repozytorium zawierającego obie rewizje. Użyć dwóch nowych katalogów, bez sekretów i rzeczywistych danych. Uruchomienie instalatora przygotowuje zależności w laboratoryjnej kopii. Wymagany Git i Node 24.12.0. Kontrola pełnego nośnika korzysta z /dev/full na Linuksie. Na innych systemach brak tej próby oznacza INCOMPLETE.

```bash
S=120ad29b9c47fd25321615bd99beb8a53b7baf93
T=d8a6bbaedc90865675df0deab971a1d8d1a898d6
git worktree add --detach ../nr02-tests "$T"
git worktree add --detach ../nr02-code "$S"
D="$(cd ../nr02-tests/native-run/dane && pwd)"
cd ../nr02-code
node one/instaluj.mjs
node --no-warnings "$D/check.mjs" "$S"
```

Oczekiwany kod 1 na bazie 1. Kod 0 wymaga zaliczenia wszystkich grup, 2 oznacza niekompletny przebieg. Błąd weryfikacji wersji lub brak końca logu unieważnia przebieg. Wywołania pojedyncze z tego samego katalogu:

```bash
node "$D/sync.mjs" "$S"
node "$D/race.mjs" "$S"
node "$D/journey.mjs" "$S"
node "$D/gaps.mjs" "$S"
node "$D/reader-gaps.mjs"
```

Dodatkowa regresja 15 plików wymaga PostgreSQL 17 (BM_PG_BIN i PATH zawierający psql), zwykłego użytkownika i powłoki Bash.

```bash
TZ=Europe/Warsaw BM_FILM=0 node --no-warnings --test --test-concurrency=2 one/{dziennik,platforma,ten-sam-bieg,korekty,bramka-fit,convergence-fit-kontrakt,rc3-dziennik,rc3-kilometry,korekta-importu,fabianka,heritage-publikacja,plan-importu,migracja-licznik,migracja-powrot,archiwum}.test.mjs
```

Wycofanie polega na zaprzestaniu uruchamiania audytu. Nie dodano usługi, kolejki, migracji ani zmian bazy użytkownika. Próby generują własne katalogi tymczasowe. Do kontroli kolejnej bazy z innym kontraktem potrzebna jest ponowna kwalifikacja czytnika.

## Wyniki według zakresu

### Istniejący One

- Dziennik w one/dziennik.mjs rozpoznaje zakres, źródło, ID, okres i historię poprawek. Jest obiektem w pamięci. Trwałość w próbach pochodzi z SQLite w one/bramka-fit.mjs przez klub.importy.telefon i rekonstrukcji one/platforma.mjs. Podanie dodatkowego pola punktów, właściciela, źle zapisanej strefy albo wersji kończy się odmową. Zmiana treści pod tym samym kluczem daje konflikt. Blokada uprawnień, unieważnienie sesji przed COMMIT, korekta, wycofanie, przywrócenie i zmiana dnia mają osobne asercje. Wynik port 6/6.
- **1000 różnych podsumowań, 3000 wywołań portu**, 20 niezależnych baz po 50 wpisów. Dwie sesje tego samego konta. 200 przerwań przed zapisem, 200 wyjątków przed zatwierdzeniem, 400 pominiętych odpowiedzi po zatwierdzeniu, w tym 200 dodatkowych przerwań przy ponowieniu. 1000 finalnych odpowiedzi i 1000 ponowień po otwarciu baz. Łącznie 4 499 500 m, zero braków, nadmiarów, częściowych rekordów i różnic pól. 5596 ms dotyczy pętli zapisów i weryfikacji, bez kolejnych prób przerwania procesu. Kontrola wylicza oczekiwane wpisy z syntetycznego wejścia, nie z sumy aplikacji. Sprawdza też tożsamość każdego rekordu i integrity_check SQLite. Utrata odpowiedzi jest zasymulowana między wywołującym a portem, nie na radiu telefonu.
- Osobno przerwano dwa procesy Node przed i po COMMIT. Po otwarciu pozostało odpowiednio zero i jeden wpis, po ponowieniu w obu przypadkach jeden. Dwa równoległe procesy na jednej bazie dostały pierwszy zapis i powtórzenie. Odtworzenie kopii SQLite i ponowienie zachowało jeden wpis. Nie jest to test utraty zasilania ani pełna kopia Genesis.
- one/ten-sam-bieg.mjs rozróżnia zgodny start urządzeń, niepewność i oddzielne pory. 720 permutacji dotyczy klasyfikatora par z sześcioma etykietami. Nie są to 720 pełnych migracji. Osobno journey.mjs uruchamia syntetyczny serwer One z Genesis, lokalnym HTTP i drugim uchwytem do zaufanego portu w tej samej bazie. Telefon → drugi telefon → zegarek przez intervals → reprezentacja historycznego wpisu Stravy przez biegamy → Intervals → segmenty FIT i GPX. Bramka nie przyjmuje bezpośrednio dostawcy strava. Pliki reprezentują już odczytane segmenty. Nie sprawdzano OAuth, urządzeń ani surowych plików z telefonu. Przy pominięciu zapisu decyzji przez adapter ponowna partia znowu zwraca kolizję. Nie jest to dowód błędu kompletnej integracji dostawcy.
- Sześć opisów treningu dało **10 km**. Drugi bieg po 12 godzinach dał **20 km**. Po jawnym przypisaniu przy dwóch planach wykonano odpowiednio jedną i dwie jednostki. Po restarcie nie przybyło medali. Rekord 10 km 50:00, zgodne dystanse tygodnia, dziennika, Heritage i Ulicy Fabianka oraz lokalna odpowiedź Wiesława. Miesiąc policzono z odczytu dziennika, bez potwierdzenia osobnego widoku miesięcznego. Ulica to odrębna funkcja One. Nie testowano tu wpłat ani nie zmieniano licznika starej akcji.
- Bez publikacji drugi użytkownik nie widział treningu. Publikacja publiczna i próba bez zgody zostały odrzucone. Uprawniony znajomy widział wybrane statystyki. Cofnięcie schowało post bez utraty kilometrów. Kopia danych zawierała identyfikator wpisu wyłącznie u właściciela. Po usunięciu konta stara sesja nie czytała danych, kontrola pozostałości przeszła także po restarcie. To eksport i usunięcie podsumowania, bez przechowywania śladu w One.
- Regresja produktu na bazie 1 osobno **142/142**, 151,557 s. Na wstępnym 1.4.0 przed publikacją bazy pierwszy przebieg 69/137 z brakiem psql, po uzupełnieniu PATH osobno 137/137. Przy budowie journey pierwsza próba wyboru jedynego planu zgłosiła brak listy. Zostawiono tę ścieżkę jako osobną czerwoną asercję NR02-01. Podczas podglądu pierwszego logu reader-gaps przerwany potok head dał EPIPE. Pełny przebieg zapisano do pliku bez potoku.

### Kontrakt i laboratorium

Oryginalne próby kontraktu 6/6, dodatkowe próby dziennika 7/7. Przebadano wszystkie 1250 granic bajtowych syntetycznego pliku z polskimi znakami. Błąd w środku, ucięcie, duplikat, luka, cofnięcie godziny, przerwy, wycofanie oraz odczyt starszego v1. Model testuje ENOSPC, wyłączną rezerwację pliku i odrzucenie nieutrwalonego ogona. Nie dowodzi harmonogramu fsync na Androidzie. Dubler odbiorcy 6/6, w tym dodatkowe 1000 syntetycznych sesji. Nie dodawać ich do rzeczywistych wywołań portu. Kontrola logów sprawdza oznaczenia próbne i wybrane pola na stdout/stderr. Nie obejmuje logcat ani logów systemu operacyjnego.

### Nieweryfikowalne na bazie 1

Usługa Kotlin, most na urządzeniu, faktyczna kolejka, gesty i zmiany konta na telefonie, odłączona sieć, prywatna mapa, maskowanie okolic domu, fizyczne usunięcie śladu, Android Backup, aktualizacja APK, pomiar z wyłączonym ekranem i strata najwyżej pięciu sekund. Cztery czerwone asercje wskazują wymagania dla NR-00 i NR-04. Żaden wynik nie stanowi odbioru telefonu.

🔵 ASTRA CLOUD I — EVERY METER SURVIVES
