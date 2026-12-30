# NEVER REGRESS II · Release Doctor 1.4.5

**BEFORE 1.4.4 BLOCK. AFTER 1.4.5 NOT TESTED.** Kontrola rejestru na czubku codex/claudius-master-integration `d1b98c9f1bd17f5d1c2e18cb0ed9e45cf9751600` wskazała 1.4.0 `67ac501016b0b6adc14a75a888d15707eaa6a471`. Kod roboczy `6524fe17eff3c8417385f6095d6f0a930a42950b` na codex/claudius-stabilizacja-133 posłużył tylko do odczytu kontraktu. Nie uruchomiono na nim odbioru.

[Macierz 290](before/macierz.csv) · [Wynik wykonania](before/results.json) · [Alarmy i dostęp](before/alarm.txt) · [Liczby i XV](before/sport.txt) · [RC14](before/rc14/results.json) · [Akcje](before/trust/summary.json) · [Kolejność](before/order.txt). Pierwsze 10 kolumn CSV zachowuje wszystkie pola poprzedniej [macierzy](../xvii/macierz.csv), łącznie z historycznymi ścieżkami względem katalogu xvii. Nowe kolumny podają nazwę i wynik grupy, bez przypisywania poszczególnym czynnościom wyniku całej grupy. Nowe ścieżki są względem katalogu danego przebiegu. Dodatkowe próby techniczne są w results.json poza mianownikiem 290. Nieprzypisane pozycje nie uzyskują PASS.

## Kontrakt do ponowienia

- XVII-01. W starym [BEFORE](../xvii/run1/node.txt) zdanie potwierdzające zgodę lekarza mogło zamknąć alarm. W nowym kontrakcie wszystkie cztery testowe wiadomości pozostawiają 112. Zamknięcie wymaga potwierdzenia aktualnej sprawy. STALE-DECISION wymaga odmowy 409 po zmianie sprawy. W 1.4.4 brak numeru sprawy blokuje próbę już na warunku wstępnym. Nie dowodzi to zaakceptowania starej decyzji.
- XVII-02. Dwie syntetyczne osoby otrzymują te same dwie wiadomości w identycznej kolejności. Porównujemy reakcję z restartem i bez. KEEP wymaga zachowania stanu i komunikatu ochronnego po usunięciu samej rozmowy i restarcie.
- DUAL równolegle wysyła dwa zgłoszenia i odwraca kolejność sesji. WRITE wymusza rzeczywistą blokadę SQLite drugą transakcją, sprawdza oznaczenie nieutrwalonego zapisu, ponowienie, odmowę przy zajętej bazie i skuteczne usunięcie po zwolnieniu blokady. Nie jest to test utraty zasilania przed utrwaleniem.
- LATE i LATE-RESTART oddzielają usunięcie rozmowy od świadomego usunięcia ochrony. Na 1.4.4 jedyne kasowanie rozmowy usuwa również alarm. Na 1.4.5 wymagamy osobnego pola ostroznosc=true. Po wymazaniu odtwarzamy poprzedni stan klienta z drugiej sesji lub po restarcie i ponownym logowaniu. Niedopuszczalne jest odtworzenie rekordu z samej starszej informacji. W roboczym kontrakcie znacznik zamknięcia jest pamięciowy. Szczególnej uwagi wymaga rozróżnienie starej karty od odzyskania po awarii. To ryzyko do zbadania, bez werdyktu dla checkpointu.
- ALARM-DATA sprawdza izolację, eksport właściciela, odmowy dla trenera, drugiego użytkownika i obcego dowodu, usunięcie konta, nieważną sesję i zachowanie drugiej osoby po restarcie. Dla 1.4.5 sprawdzane są osobne sprawy i skrót. Zakres obejmuje syntetyczne bazy laboratoryjne.
- Poprzednie bramki XVII-03–05, XV-01, cele i ból, historia Dla Fabianka i osobno Ulica Fabianka pozostają w użyciu. Scenariusze rachunkowe korzystają z niezależnego sport8. Bez egzaminu językowego, synchronizacji urządzeń i interpretacji metrów jako wpłat.

## Jednorazowe AFTER dla integratora

Przygotować trzy oddzielne czyste worktree. Narzędzia z tej dostawy, poprzednie bazy z 1.4.0 oraz produkt z pełnego nominowanego SHA. Wymagania jak [dla 1.4.4](../nlb144/README.md), w tym instalacja zależności w laboratoryjnej kopii produktu, Node 24, Python z Playwright, Chromium i lokalny PostgreSQL 17. Testy wyłącznie na syntetycznych danych. Polecenia z katalogu głównego przygotowanej kopii produktu, bez ciągłego monitorowania.

```bash
D=/tools/.github/doctor
git fetch origin codex/claudius-master-integration
S=$(git rev-parse HEAD)
R=$(mktemp -d)
export BM_CHROMIUM=/usr/bin/chromium BM_PG_BIN=/usr/lib/postgresql/17/bin
python3 -B "$D/nr145/doctor.py" after "$S" /clean/1.4.0 "$R/after"
```

Skrypt porównuje lokalny SHA z polem kandydat w rejestrze na rzeczywistym zdalnym czubku, sprawdza wersję, stan i integratora. Jeśli lokalnie brakuje obiektu rejestru, należy pobrać go ponownie. Nie wystarczy nazwa gałęzi. Dla BEFORE użyć trybu before w kopii e770292384c13fb8a69a72b2d4702ec649bf8480. Zawsze wskazać nowy katalog. Wyniki poza repozytorium. Obowiązuje końcowy status results.json. Brak pliku, przerwanie, timeout lub błąd przygotowania oznacza INCOMPLETE. Kod 0 wyłącznie dla PASS zestawu, nie dopuszcza do Bety. Weryfikacja zamrożonej macierzy poleceniem `python3 -B "$D/nr145/check.py"`.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
