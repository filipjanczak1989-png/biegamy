# NEVER LOSE A RUN XII · REAL LIFE

**GO do integracji laboratoryjnej. HOLD dla zapewnienia ciągłości na Samsungu M12.** Własny port i testy nie zmieniają instalacji Filipa. W trakcie rzeczywistego biegu trzeba zachować źródło do odczytu zwrotnego.

## Ile zachowano

Jedna rozłączna seria [24 podstawowych wpisów](logs/final.log). Każdy po pierwszej nieudanej lub niepewnej próbie wrócił z zaszyfrowanej kolejki. Po sześć przypadków offline, zapisu bez odpowiedzi, fałszywego ID bez zapisu oraz odmowy sesji. Zegar testowy przesuwany o godzinę po każdej próbie, trzy restarty, dwie sesje. Odczyt HTTP i rzeczywista baza One na Linuksie. W tej serii magazyn przeglądarki zastępuje obiekt transakcyjny. Trwałość Chromium sprawdzona osobno.

| Moment | Rozpoczęte | Odzyskane operacje | Aktywne wpisy | Duplikaty | Nieplanowane straty | Metry |
|---|---:|---:|---:|---:|---:|---:|
| Po odzyskaniu i równoczesnej wysyłce | 24 | 24 | 24 | 0 | 0 | 175836 |
| Po korekcie, wycofaniu i powtórkach | 24 | 24 | 23 | 0 | 0 | 168605 |

Różnica to +85 m po zmianie 7315 na 7400 oraz świadome wycofanie 7316 m. Po tygodniu od końca serii 72 żądania z zachowanego syntetycznego źródła, 69 odpowiedzi 200 i 3 konflikty 409. Nie przedłużam ochrony szkicu poza 48 h. Porównanie mapy ID → metry oraz liczby wierszy. „Odzyskane” oznacza 24 ponownie otwarte operacje, w tym 6 już zapisanych na serwerze. To nie są 24 przypadki odzyskania po fizycznej awarii. Osobnej kontroli 5000 → 5020 m i innych regresji nie dodaję do licznika.

## Dowody i ograniczenia

- One 1.4.11 `c93432821928fc604b80aa902c8b082ca67629ef`, rejestr integratora `1600852dc5dd8303df5719549341873993828dbe`. Wicedyrektor `96ec3c8cfc7944dd74ef6b7faedd1d945205c09d` i Oracle `8b132d237a3f294e7a7b5d1f63c90c7e2a3e3735`. W host/edycja.js sygnał edycji co 20 s przy podłączonych polach, ograniczenie do jednego na 5 s. Jest wskazówką do odroczenia aktualizacji. Uśpiona lub zabita karta może zamilknąć. Nie stanowi potwierdzenia zapisu. Brak próby na działającym Oracle.
- Z dostępnych źródeł zidentyfikowałam Centrum startu, zawody.mjs, wyscig.mjs, widok-wyscigu.mjs i reguły terminów oraz wyników. [Regresje zawodów i szkiców](logs/formularz.log) obejmują zmianę terminu, powtórzenie zapisów, DNF, widoczność dla trenera, archiwalne wyniki i kopię. Deklaracja startu ani wpisanie wyniku nie zastępuje zapisu aktywności. Nie znalazłam wydzielonego trybu Wicedyrektora o nazwie „tryb zawodów”, więc nie potwierdzam osobnej implementacji.
- [Kod](kolejka.mjs) i [podłączenie](INTEGRACJA.md). Lokalny UUID, właściciel z serwera, osobny klucz pochodny HKDF i AES-GCM, autoryzacja metadanych, kontrola współbieżności, brak jawnych pól w magazynie. Ponowienie dopiero po świadomym zleceniu. Odczyt po zapisie wymaga ID, źródła ręcznego i zgodnych metrów, UTC, czasu oraz ruchu. Przy braku potwierdzenia kopia pozostaje. Nowy kod nie obejmuje formularza zawodów ani całej trasy. Zmiana konta wymaga unieważnienia poprzedniego uchwytu.
- [Chromium](logs/browser-final.log) z rzeczywistym transakcjaKopii z One. Jedna syntetyczna pozycja, odświeżenie, trzy SIGKILL wyłącznie procesu testowego, zamknięcie karty, odmienny właściciel, wyłączenie kopii w drugiej karcie. Wyjątek QuotaExceededError w lustrze symulowany. Po odmowie poprzednia pozycja dostępna. Bez prawdziwego rozładowania, pełnego nośnika, restartu Androida lub utraty pamięci flash.
- [4/4 urwań HTTP](logs/utrata.log) obejmują wylogowanie i wygaśnięcie przed ostatnim bajtem. Po czterech powtórkach i restarcie zawsze 7315 m raz. [Restart z awariami](logs/restart.log) 2/2. Zachowane [pierwsze błędy przygotowania](first) z brakującą ikoną i [pierwszy błąd składników](logs/formularz.log) przed odtworzeniem Next i Three. Pierwsze uruchomienia nakładały się, first/native.log jest fragmentem. Nie kwalifikuję błędów środowiska jako strat biegu.
- Native Run 0.5-lab `984142d08a89c7f8d41d0df3a773c7ad6a8d0a9c`, [zgodność przypięcia](logs/pin.log), [197/197 Node](logs/native.log). Zegar, GPS, pauza, odzyskanie dziennika, szyfrowana paczka trasy, porównanie bajtów, mapy i Replay w One. Wysyłka śladu wymaga osobnej zgody. To lokalny kontrakt i testy referencyjne. W Pomiar.kt widzę START_STICKY, elapsedRealtime, blokadę procesora i kontrolę lokalizacji na starcie. Pusty onProviderDisabled sam nie rozstrzyga utraty uprawnienia. Po restarcie usługa może zgłosić przerwę. Nie dowodzi to ciągłości pomiaru. Ekran.kt przewiduje wznowienie przerwanej sesji. Nadal wymagany dowód pierwszego trwałego taktu, pracy przy wygaszonym ekranie i zachowania po odebraniu uprawnienia. Nie uruchamiałam APK, JVM, emulatora ani sprzętu.
- [14 własnych plików](pliki) z generatora One i [wyniki dekodowania](pliki.csv). Profile syntetyczne, bez cudzych tras. 11 odczytów i 3 odmowy. Dwie odmowy stałej pozycji XML i TCX bez GPS. Liczba okrążeń w CSV oznacza długość wyniku dekodera. Kolumna alertu dotyczy metadanych FIT, false przy XML nie potwierdza wiarygodności dystansu. W FIT ręczne okrążenia mają trigger 0. [Starsza ścieżka](logs/plan.log) bez znacznika daje niezasłużony rekord w F16 i F20. Aktualne widok-fit.mjs w liniach 156 i 207 wysyła slad:true dla rozbieżności. [18/18 aktualnego kontraktu](logs/fit.log), te same skróty, dwa razy 5000 m w dzienniku i zero rekordów do wyjaśnienia. Obie kontrole GPS i braku GPS po jednym rekordzie. Wpływ na kilometry i odznaki pozostaje odrębny. Dla Cloud II i Klaudiusza I zalecam wymaganie pochodzenia oceny śladu w nowej wersji portu, bez traktowania nieznanej jakości jak potwierdzonej. Nie zmieniałam reguł sportowych.
- Cloud III `484fec870f8ee53ebd1bb358fa44abf848214d5f` zestawiony laboratoryjnie z One 1.4.11. [72/72](logs/voice.log), [6/6 kasa](logs/kasa.log) i [8/8 własnych](logs/voice-own.log). Wyłączenie podczas tury, dwie karty i stare zgody, anulowanie bez sieci, skok czasu, sen, brak odczytu usuniętej treści, kontrola następnej tury. Zabicie procesu podczas modelu pozostawia najwyżej jedną niepewną rezerwację do rozliczenia, kolejny dzień dostępny. Nie potwierdzam automatycznego rozliczenia ani wszystkich kombinacji przeglądarki z Alive. Nie powtarzałam fizycznego audio. 0 płatnych wywołań. [Poprzednie odrębne wyniki](../xii/README.md) pozostają ważne dla ich wersji.

## Ponowienie w osobnej kopii laboratorium

Linux, Node 24.12.0, Python Playwright, Node Playwright przez NODE_PATH, Chromium /usr/bin/chromium. Pełny Git z obiektami podanych rewizji, Next i lokalny cache npm Three. Poniższe polecenia zapisują logi w nowym katalogu. Zestaw baseline zachowuje czerwone asercje wcześniejszego kontraktu. Po wykonaniu zawsze sprawdź liczbę testów, pominięcia i logi.

```bash
cd laboratorium/mobile-reliability
mkdir real-run
cp real/*.{mjs,py,sh} real-run/
cd real-run
export Q=$(mktemp -d)
top=$(git rev-parse --show-toplevel)
git -C "$top" archive c93432821928fc604b80aa902c8b082ca67629ef one js supabase zawodnik.html 'icon*png' 'favicon*' apple-touch-icon.png css/styl-biegamy.css kalendarz.html logo_transparent.png | tar xf - -C "$Q"
git -C "$top" archive 984142d08a89c7f8d41d0df3a773c7ad6a8d0a9c native-run | tar xf - -C "$Q"
npm ci --offline --prefix "$Q/one/world" --ignore-scripts --no-audit --no-fund
GIT_DIR="$(git rev-parse --absolute-git-dir)" node "$Q/one/przygotuj.mjs"
bash baseline.sh
bash fit.sh
bash run.sh
(cd "$Q" && node native-run/zgodnosc/one.mjs)
export ONE_147=$Q
source ../obok147/start.sh
bash voice.sh
```

[Procedura M12](M12.md). Odbiór fizyczny pozostaje po stronie Astry Lokalnej.

ASTRA CLOUD III — VOICE, MOBILE & DATA RELIABILITY
