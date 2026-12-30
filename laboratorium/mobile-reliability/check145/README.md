> **Ponowny odbiór na polecenie Dyrektora.** [INT-08, wybory FIT, ocena F07 i F12 oraz ONE BUTTON](followup/README.md).

> **Odbiór 1.4.5 zakończony.** [Raport AFTER i porównanie](AFTER.md). Poniżej zachowano historyczny stan BEFORE.

# Never Lose a Run II · odbiór przed 1.4.5

**Nie zamykać odbioru synchronizacji ani integralności FIT.** W pięciu wariantach kolizji identyfikatora symulator usunął także cudze zdarzenie. W osobnej próbie cudzy wpis posłużył jako potwierdzenie własnego. Przy braku pierwszego LAP import zmienił jednocześnie godzinę startu i dystans.

**BEFORE** to One 1.4.4 `e770292384c13fb8a69a72b2d4702ec649bf8480`. Punkt wyjścia laboratorium `60ff09c6a0ffc16f19f9320c7cac148c8c52d93d`. Zamrożony zestaw prób `06732ac0e82cd11fbd4daf6d0b2d0805d83d38b8`.

**AFTER 1.4.5 · NOT TESTED.** W chwili odczytu pole kandydat w obu sprawdzonych rejestrach wskazywało 1.4.0, a gałąź wydanie/one-1.4.5 nie istniała. [Zapis kontroli](results/nomination.json). Nie wykorzystano roboczego HEAD jako wydania.

| Zakres BEFORE | PASS | FAIL | Do oceny |
|---|---:|---:|---:|
| Synchronizacja | 12 | 12 | 0 |
| FIT | 6 | 7 | 2 |
| Razem | 18 | 19 | 2 |

Wiersze liczą przypadki testowe. Kilka prób dotyczy tej samej przyczyny. Dwie zielone asercje techniczne FIT przeniesiono do oceny jakości próbek. [Macierz](results/before.md) · [Dane i podglądy](results/before-matrix.json) · [Log synchronizacji](results/before-sync.log) · [Log FIT](results/before-fit.log).

## Granice potwierdzeń

| Poziom | Co faktycznie zbadano |
|---|---|
| One | Rzeczywisty kod serwera, stan planu, błędy, restart serwera i dziennik w syntetycznych środowiskach. |
| Intervals.icu | Wyłącznie lokalny symulator HTTP i jego niezależnie odczytany kalendarz. Oddzielono numer klienta OAuth, external_id i serwerowy id. Brak kontaktu z rzeczywistym pośrednikiem. |
| Producent | NOT TESTED. Brak potwierdzenia API dostawcy. |
| Fizyczny zegarek | NOT TESTED. Zero prób sprzętowych. Plik syntetyczny ani obecność zdarzenia w kalendarzu nie potwierdzają doręczenia do zegarka. |

## Dla Klaudiusza I · reprodukcje i kryteria naprawy

### P0 · usunięcie cudzego zdarzenia w tym samym kalendarzu

S01 to kontrola z innym external_id. Obcy wpis pozostał. W S02–S06 po wysłaniu własnego biegu 5000 m dołożono zdarzenie 1002 obok własnego 1001, z takim samym external_id. Warianty obejmują anulowanie, wyłączenie planu, brak identyfikatora właściciela, zakończenie współpracy i zerowy licznik przy pierwszym usunięciu. We wszystkich pięciu przypadkach po sekwencji PUT → GET → PUT → GET kalendarz był pusty, także po restarcie. To ryzyko w obrębie konta, a nie wykazany wyciek między użytkownikami. Kolizje zostały wymuszone. Nie mierzono ich częstości w usłudze.

W one/convergence/plan-zegarka.mjs funkcja usunIPotwierdz wybiera pozostałe zdarzenia po samym external_id, następnie zleca usunięcie po id. Przed usuwaniem po id wymagać jednoznacznego powiązania z właściwym kontem, aplikacją i wcześniej potwierdzonym zdarzeniem. Nie usuwać obcego lub nierozstrzygniętego wpisu. Przy braku dowodu własności pokazać stan wymagający sprawdzenia. Odbiór wymaga, aby 1001 zniknął, a 1002 pozostał bez zmian również po restarcie.

### P1 · fałszywy sukces utrwalony po restarcie

S07, S10 i S11. Dwa zlecenia na różne dni. Po pierwszym 503 ponowienie zwraca prawidłowe external_id i dni, ale kolejno ten sam id=42, obcego klienta OAuth lub id=0. One pokazuje 2 bez błędu, symulator 0. Po restarcie i 61 minutach symulowanego czasu nadal 2 do 0. Odrzucenie zera jest proponowanym kryterium defensywnym do potwierdzenia w kontrakcie dostawcy. S08 i S09 prawidłowo odrzucają obcy external_id i błędny dzień, następnie zapisują oba treningi po jednym razie.

**S24**. Po 503 dodano tylko cudzy wpis o takim samym dniu i numerze zlecenia. Po błędnym ACK odczyt kalendarza podnosi licznik One do 1. Po restarcie własnych zdarzeń nadal 0. Sprawdzić tę samą tożsamość zarówno w odpowiedzi zapisu, jak i przy odczycie zastępczym. Każde zlecenie ma odpowiadać jednemu, odrębnemu zdarzeniu. Przy braku dowodu nie zatwierdzać podpisu planu, zachować klucz ponowienia. Po naprawie wymagać zgodności liczby własnych zdarzeń po obu stronach.

### P1 · dwa treningi i cel sportowy

S12–S15. Dwie piątki tego samego dnia mają dwa różne klucze, a po anulowaniu pierwszej druga pozostaje. Oba zdarzenia mają jednak tę samą etykietę i północ. Próba zlecBieg z dodatkowym polem godzina równym 06:15 zwraca HTTP 400. To wynik dla konkretnego wejścia, nie dowód utraty wcześniej zapisanej godziny. W eksporcie 3 km przy tempie 5:00 i Z3 brakuje kadencji 174.

Uzgodnić obsługiwane pole czasu lokalnego i strefę. Oddzielić porę dnia od dokładnej godziny. Nie zamieniać „rano” na arbitralną godzinę. Pokazać odbiorcy oba treningi osobno. Sprawdzić zachowanie wartości i jednostki kadencji w formacie pośrednika. Jeżeli nie da się przesłać celu maszynowego, ujawnić ograniczenie. Sama obecność 174 w opisie nie dowodzi wykonania celu przez urządzenie.

### Odporność na ponowienia i wycofanie

- S16. Po trzech utraconych odpowiedziach po zapisie i restarcie cztery obserwacje tego samego id=1001. Jeden wpis, zero duplikatów.
- S17–S19. Wstrzymano zakończenie rzeczywistej odpowiedzi lokalnego serwera symulatora po zmianie kalendarza. W czasie oczekiwania wycofano zgodę, anulowano jednostkę albo powtórzono synchronizację. Po restarcie stan obu stron wynosił odpowiednio 0, 0 i 1. Przy anulowaniu wpis przejściowo pozostawał do kolejnej tury. Nie utrwalił się po ponowieniu.
- S20–S22. Dwa nieskuteczne usunięcia HTTP 200 dały licznik 1 i ostrzeżenie. Po wycofaniu zgody od razu wyłączono wysyłkę bez deklarowania usunięcia. Po restarcie i 17 minutach oba liczniki 0, także dla anulowania i końca współpracy.
- S23. Cofnięcie zgody w czasie oczekiwania na sam zapis w symulatorze. Po wznowieniu, restarcie i kolejnej turze wysyłka wyłączona, oba liczniki 0.

## FIT · dowody dla integratora

Chromium offline ładuje samodzielny moduł importu widok-fit.mjs przez lokalną atrapę strony. Uproszczone funkcje DOM oraz most laboratoryjny przekazują podglądowi rewizję i kierują jego żądanie zapisu do badanego serwera One. Wynik weryfikuje odczyt dziennika. Każdy wariant ma własny stan. Zapis zawsze wymaga kliknięcia ogólnego przycisku potwierdzenia. Rozbieżności nie były automatycznym zapisem bez zgody.

| Próba | Wynik |
|---|---|
| F00 · kontrola | 06:15 Warszawa, 3 × 1000 m, 17 min całkowitych, 15 min ruchu. Powtórzenie tego samego żądania po restarcie daje HTTP 200 i nadal jeden wpis 3000 m. |
| F01–F03 · brak pierwszego, środkowego albo ostatniego LAP | Za każdym razem 2000 zamiast 3000 m. Bez pierwszego LAP start przesuwa się do 06:21. Przy braku środkowego luka 420 s obejmuje przerwy i utracony odcinek. |
| F14 · bez przerw, bez środkowego LAP | Zapis 2000 m i luka 300 s. Rozbieżności nie tłumaczą same postoje. |
| F05 · zawyżone okrążenie | Dziennik 3500 m mimo 3000 m w końcowym RECORD i SESSION. |
| F06, F08 · sprzeczne SESSION | SESSION 3900 m albo 1080 s. Podgląd 3000 m i 1020 s, zwykłe potwierdzenie wystarczy do zapisu. Brak wyniku rozstrzygającego, które źródło jest prawidłowe. |
| F07, F12 · do oceny | Cofnięcie licznika w środku śladu albo usunięcie 299 próbek. Pozostaje 3000 m. Komunikat o 120 s przerw jest taki sam jak w kontroli. Brak osobnego ostrzeżenia o jakości próbek. |
| F04, F09–F11, F13 · odrzucone | Powtórzony LAP, brak wszystkich LAP, wadliwa suma, obcięty plik i nakładanie się okrążeń nie utworzyły wpisów. |

**Kryterium P1.** Przed zwykłym potwierdzeniem zestawić lokalnie SESSION, granice LAP i dostępne RECORD. Pokazać wartości, pochodzenie oraz brakujące fragmenty. Dla istotnej sprzeczności wymagać odrębnego rozstrzygnięcia lub zablokować zapis. Nie dopisywać dystansu ani czasu za lukę. Odróżnić brak próbek od rzeczywistego postoju. Zespół sportowy ustala interpretację i tolerancje. Nie wysyłać trasy GPS do serwera w celu rozwiązania konfliktu. Obecny zapis przekazuje wyłącznie lapy, wersja, zrodlo, potwierdzam. Kontrola samego API nie wykryje pominiętego SESSION.

Minimalne pliki do otwarcia w środowisku testowym z włączonym importem FIT · [kontrola](fixtures/F00.fit), [bez pierwszego](fixtures/F01.fit), [bez środkowego](fixtures/F02.fit), [nadmiar 500 m](fixtures/F05.fit), [bez środkowego i bez postojów](fixtures/F14.fit). Warianty semantyczne zachowują prawidłowe CRC. [Sumy syntetycznych plików FIT](files.sha256).

## PWA i odtworzenie

**Kontrola mechanizmu** · 1.4.3 `65bf4e3e3309e6ba68e909195a30f262e6966ba7` → 1.4.4 → 1.4.3. Dwa trwałe profile Chromium i cztery przejścia. Poprzedni kod wraca z wyższą sekwencją i flagą rollback w tymczasowym manifeście. [Log](results/before-pwa.log). Właściwa próba 1.4.4 → 1.4.5 → 1.4.4 wymaga nominacji 1.4.5.

Uruchamiać z katalogu laboratorium/mobile-reliability/check145 w pełnym klonie gałęzi astra-cloud-iii/never-lose-a-run. Linux, Node 24.12.0, npm, Playwright dla Node i Pythona, Chromium pod BM_CHROMIUM, wolny port lokalny 8191. Potrzebne obiekty obu wydań, instalacja zależności wydania i dostęp do loopback. Konta tylko z lokalnych danych próbnych. Na czas powtórki zachować pierwotne logi w oddzielnej kopii.

- `python3 audit.py probe` odczytuje rejestry i gałąź bez uruchamiania produktu.
- `python3 audit.py before` odtwarza serię 1.4.4, wraz z kontrolą PWA.
- `python3 audit.py after` wymaga zgodności kandydata 1.4.5 i gałęzi wydania. Gdy integrator wskaże wprost zamrożony SHA 1.4.5, można użyć `python3 audit.py after PEŁNY_SHA`. W obu trybach sprawdzane są numer gałęzi i wersja. Brak zgodności wstrzymuje test.
- Skrypt rozpakowuje produkt do katalogu tymczasowego. PWA używa odłączonych kopii Git. Pliki FIT są czytane z zamrożonego zestawu, a nie generowane na nowo przez kandydata. Kod wyjścia 1 po sporządzeniu macierzy oznacza niezaliczone asercje. Brak kompletu obserwacji wymaga sprawdzenia logów, nie oznacza PASS.
- Po wykonaniu AFTER porównać results/after.md i results/after-matrix.json z BEFORE. Ręcznie sprawdzić ostrzeżenia, oznaczenie celów oraz zgodność kryteriów w przypadku zmian kontraktu. Samo odrzucenie wszystkich plików nie spełnia kontroli F00.

ASTRA CLOUD III — NEVER LOSE A RUN II
