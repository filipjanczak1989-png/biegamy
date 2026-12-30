# ONE BUILD 1.4.4 · decyzja dla Filipa i Kasi

**NIE — BLOCK dla wyłączenia pierwszego BiegaMy.** Zachowajcie dostęp do archiwum z dotychczasowymi uprawnieniami i niezależnym eksportem. Nie wpisujcie ponownie tych samych biegów w obu systemach. Nie korygujcie zbiorczo zamkniętych akcji.

[Macierz 285](index.html) · [CSV](macierz.csv) · [13 grup](ready/RAPORT.md) · [RC14](rc14/results.json) · [przekazanie katalogu](ASTRY.md)

Badany laboratoryjny czubek wydanie/one-1.4.4 to `e770292384c13fb8a69a72b2d4702ec649bf8480`. Rejestr w tej kopii wskazuje nadal `67ac501016b0b6adc14a75a888d15707eaa6a471` (1.4.0), użyty wyłącznie jako baza aktualizacji. Pierwsze BiegaMy `51cdcf41e515ffefafd384bf5efecb4c2ace77b0`. Silnik prób `6d738578253f775de64ea98342b461d739162903`. Dane syntetyczne. Bez zmian produktu, egzaminu Janusza i decyzji o nominacji.

## Co blokuje przesiadkę

| Priorytet, odpowiedzialność | Dowód i warunek zamknięcia |
|---|---|
| P0 · VI-01/02 · integrator i operator archiwum | [Decyzje](ready/trust/undo.log). Ręcznie, Intervals i Strava po 4 257 m. Po wyborze jednego biegu One 4 257, historyczna akcja Dla Fabianka 12 771 nawet po ponowieniu i dwóch wyrównaniach. Jawne wyłączenie kopii wyrównuje saldo. Po uznaniu trzech osobnych One 12 771, akcja 4 257. Wymagane rozliczenie po każdej decyzji albo jawny, zatwierdzony wyjątek zamkniętej akcji. Import chroni archiwum przed nadpisaniem. To różnice metrów, bez wniosków o wpłatach czy deklaracjach. |
| P1 · M5/W5/VI-04 · migracja | [Korekta](ready/trust/edit.log) 5 021 m daje 5 020 w akcji po zaokrągleniu do 0,01 km. Wycofanie pozostawia 5 020 wobec 0, przywrócenie ponownie −1 m. [Zniknięcie źródła](ready/trust/remove.log) pozostawia 4 257 w One i 0 w akcji. Wymagane pełne metry oraz rozstrzygnięcie wycofania. Sam brak źródła nie upoważnia do usunięcia. |
| P1 · D5/O9 · migracja | [Zmiana daty](ready/trust/date.log) na 2025-12-31 pozostawia 2026-12-18 w One. W 8 z 11 etapów niezgodne okresy pomimo 4 257 m. Wymagane zgodne dni, tygodnie, miesiące i lata. [Kolejność](ready/order4.txt) daje poprawny dystans w 12/12, ale inne źródło reprezentujące bieg w 4/6 dogrywek. Wymagana stabilna tożsamość lub śledzalna reguła korekty. |
| P1 · ciągłość · integrator i właściciele danych | [30 celowo wybranych wyłączeń](ready/coverage6.txt), m.in. historia zmian planu, prywatne notatki, komentarze, samopoczucie, tętno i załączniki. To zakres importu, nie odsetek straconych danych. Przed wyłączeniem zapewnić dostęp uprawnionych osób, eksport lub udokumentowaną decyzję o retencji. Nie przenosić automatycznie zgód. |
| P1 · Z04/05 · sprzęt | [Domyślne przypisania](ready/equipment7.txt) doliczają stadion do bieżni (+4 257 m) i szosę do trenażera (+40 000 m). Jawny wybór usuwa nadwyżkę. Wymagane zero na nieużywanym sprzęcie także domyślnie. |
| P2 · D09 · nawigacja | [F5](ready/return7.txt) zamyka pusty formularz dodania aktywności z 3/3 punktów wejścia. Przywrócić kontekst. To nie dowodzi utraty wpisanej treści. |

## Co można zachować

- [RC14-G, 5/5](rc14/goals14.txt). Cele 25 301 i 32 617 m rozdzielone. Dwa bloki z tą samą średnią 26 500 m zachowują różną kolejność i tydzień zerowy. Sprawdzono aktualizację baz, restart, kopię, przywrócenie oraz osobno zmianę nazwy, eksport i migrację. [RC14-B, 1/1](rc14/live14.txt). Druga sesja zgłosiła ból. Aktywna karta trenera po 65 s pokazała jedno zgłoszenie przy jednym odczycie w tle, również po F5. 65 s to okno obserwacji.
- [Nowa Ulica Fabianka](ready/trust/deletion4.log) 8/8 wariantów usunięcia i anonimizacji, także operator oraz cofnięta rola. [Dodatkowe próby](more/suite.txt) obejmują korektę, pauzę i zamknięcie. Nie przenosić tego wyniku na starą akcję.
- [Cztery osoby po 49 wpisów](ready/history9.txt), w tym konto oczekujące bez widocznych wpisów. [Dwa przejścia 1 800 wpisów](ready/years6.txt) bez brakujących rekordów, 622 biegi i 2 587 827 m z różnicą 0 m, 806 pozostałych aktywności i 372 tylko w historii. [Korekty zawodów](ready/race7.txt) 2710 → 2650 → DNF → 2700. Bezkonfliktowa historia nie rozstrzyga D5.

## Jak czytać dowody

[Pełny przebieg Doctora](ready/doctor.json) 8 PASS i 5 BLOCK, suma czasów grup 227,88 s. [Pierwszy start](first/run/doctor.json) niepełny bez Three.js, także błąd startowy scan6. [Instalacja](first/setup.log) nie powiodła się, [osobny cache i czysta kopia](setup2.log) pozwoliły na pełne powtórzenie.

Dodatkowe grupy Node [suite](more/suite.txt) 201/201, [sport](more/sport.txt) 102/102, [extra](more/extra.txt) 145/145, [access](more/access.txt) 165/166. Caddy nie przyjął konfiguracji. Oddzielna [kontrpróba](more/caddy.txt) z izolacją HOME i katalogów XDG 1/1. Przyczyna środowiskowa prawdopodobna. [Kontrola statyczna](more/gaps.txt) 6/7. X03 szuka bezpośrednich pól, kod używa adaptera. [Osobna próba szkicu](more/draft.txt) przeszła. Nie zastępuje testu całej aplikacji.

Macierz zachowuje 285 ID. 60 PASS w opisanym zakresie, 14 BLOCK, 84 częściowe, 44 poza importem, 28 obserwacji nawigacji, 55 bez testu. Jedna rozbieżność może dotyczyć kilku ID. Kolumny historyczne służą wyłącznie porównaniu. [Kontrola widoku](kontrola.txt) obejmuje treść HTML w Chromium offline i istnienie plików. Polityka przeglądarki zablokowała bezpośrednie file://. Po wypakowaniu można udostępnić folder lokalnie poleceniem `python3 -m http.server 8080 --bind 127.0.0.1` i otworzyć http://127.0.0.1:8080/nlb144/.

## Powtórzenie przez Klaudiusza I

Linux, Node 24.12.0, Python 3.12 z Playwright, Chromium 156, PostgreSQL 17 (BM_PG_BIN), Caddy 2.10.2. Pełne repo z historią i osobne czyste worktree narzędzi, 1.4.4 oraz 1.4.0. ZIP służy do czytania dowodów. Poniższe polecenia w katalogu głównym kopii 1.4.4. Wynik BLOCK zwraca niezerowy kod, zachować go.

```bash
D=/tools/.github/doctor
export S=e770292384c13fb8a69a72b2d4702ec649bf8480
export BM_FILM=0 BM_CHROMIUM=/usr/bin/chromium TZ=Europe/Warsaw PYTHONDONTWRITEBYTECODE=1
export DOCTOR_SHA="$S" npm_config_cache="$(mktemp -d)"
test "$(git rev-parse HEAD)" = "$S" || exit 3
node one/instaluj.mjs || exit 4
export R="$(mktemp -d)"
python3 -u "$D/doctor9.py" "$S" "$R/ready"
python3 "$D/report9.py" "$R/ready"
python3 "$D/doctor14.py" /clean/1.4.0 "$S" "$R/rc14"
node --no-warnings "$D/meter5.mjs" "$S" undo
mkdir "$R/more"
cp "$D/nlb144/files" "$R/files"
bash "$D/nlb144/groups.sh"
```

Dla pozostałych minimalnych prób podmień undo na edit, date, remove. Skrypty matrix.py i check.py dotyczą wyłącznie zamrożonych dowodów w tej dostawie.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
