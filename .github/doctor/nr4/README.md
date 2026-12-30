# NEVER REGRESS IV · BREAK THE RELEASE

**BLOCK na 1.4.5, SHA 9ed3b0cbcf952614b4c6026b0c611b89d56666ab.** Stan referencyjny. Rejestr Klaudiusza I 422f8df87290f3bdb258cf93d67a8966fa6dc8e3 nadal wskazywał tę nominację. AFTER 1.4.6 pozostaje NOT TESTED. Nie oceniano produkcji, modeli, charakteru ani głosu.

[Panel](evidence/index.html) · [CSV](evidence/matrix.csv) · [Werdykt](evidence/decision.json) · [Manifest](evidence/sha256.json) · [Testy narzędzia](evidence/verification.txt)

## Decyzja dla integratora

1. **IV-SHARED · P0 · K1 / Genesis i most One.** [Reprodukcja](life.mjs) i [log](evidence/extra/life.txt). Na izolowanym serwerze z testowym dostawcą nowa osoba akceptuje zaproszenie. Relacja z Piotrem działa. Właściciel przez HTTP wysyła polecenie polacz z Tolą jako drugim trenerem. Dostaje 409, ale Genesis pokazuje obu trenerów. Wejścia dwóch trenerów i zawodniczki zmieniają się z 200 na 409. Po ponownym otwarciu plików SQLite serwer testowy nie startuje. one/convergence/tozsamosc.mjs obsługuje polacz przez po(g.polaczZTrenerem(...)), one/genesis/most-one.mjs:104 odrzuca więcej niż jednego trenera. Nie dowiedziono dostępności drugiego wyboru w UI. Kryterium zamknięcia przy obecnej zasadzie jednego trenera to atomowa odmowa, niezmieniona lista, nadal działające wejścia i restart. Kontrpróba RECOVER na osobnej bazie daje 200 po rozłączeniu dodatkowej relacji przez właściciela **przed** restartem, następnie trzy poprawne wejścia. Nie sprawdzono naprawy już niedostępnego wdrożenia.
2. **IV-FULL · P1 · K1 / migracja.** [Próba](faults.mjs) i [log](evidence/extra/faults.txt). Po drugim etapie ograniczono liczbę stron SQLite na połączeniu bazy klubu. Obserwacja prawdziwych błędów sterownika w procesie testowym. Zapis zwraca 13, następnie bezwarunkowy ROLLBACK w one/migracja/wczytaj.mjs:46 zwraca 1, który przesłania przyczynę. Wymagane zachowanie pierwszego kodu, bez aktywnej transakcji po błędzie. Po otwarciu bez limitu oba ponowienia zgodne, integralność SQLite OK. BUSY sprawdził konkurencyjny zapis na drugim połączeniu tej samej bazy i zachowanie dodatkowego wiersza po kodzie 5. Zapis konkurencyjny był syntetyczny, nie symulował jednoczesnej edycji tego samego treningu. Nie zapełniano dysku systemowego.
3. **XIX-01 · P1 · K1 / zespół.** [Chromium](evidence/extra/tabs.txt) z trzema kartami, dwoma sesjami trenera, sesją zawodnika i ośmioma wyszukiwaniami. Zduplikowany test0011, pominięty test0049 z silnym bólem. Pełne odświeżenie pokazuje go pierwszego. Kontrola używa fetch na lokalnym /v1 w kartach z pustym dokumentem, bez oceny wizualnej. [Wygaśnięcie](evidence/base/rc19/report.json) i [restart](evidence/base/cold.txt) potwierdzają ten sam skutek. Wymagany komplet lub jawny restart przeglądu z przekierowaniem do nowego alarmu i kontrolą praw.
4. **XV-03 · P1 · K1.** Ten sam plan 8 km i [5 km](evidence/base/rc19/plan-5000-2.json) albo [12 km](evidence/base/rc19/plan-12000-2.json) wpisane dwa dni później. Metry poprawne, filtr nie sygnalizuje różnic. Wymagana widoczność obu wariantów po późnym zapisie. XV-02 i XV-05 nadal P2. [XV-04 i XIX-02](../nr146/xix/README.md) wymagają decyzji co do daty zastosowania zgody i granic procentowych.
5. **Historyczna akcja Dla Fabianka · K1.** [P0 bilans](evidence/base/trust/undo.log) 4257 m w One i 12 771 m w starej akcji, różnica +8514 m. Po zmianie decyzji możliwe −8514 m. [Edycja](evidence/base/trust/edit.log) 5021 vs 5020 po wyrównaniu i 5020 m po wycofaniu. [Daty](evidence/base/trust/date.log) 8/11 etapów z błędnym rozkładem mimo poprawnej sumy. [Usunięcie u źródła](evidence/base/trust/remove.log) One 4257, akcja 0. [Kolejność](evidence/base/order.txt) zmienia reprezentanta 4 z 6 importów etapowych. Do zamknięcia wymagane zgodne identyfikatory, okresy i metry po każdej decyzji oraz ponowieniu lub jawne, uzgodnione wyjątki dla zamkniętych ksiąg. [Ulica Fabianka](evidence/base/trust/deletion4.log) przeszła 8 wariantów usuwania konta. Brak przeliczania rzeczywistych kilometrów i płatności.

## Co rzeczywiście wykonano

- [Oryginalne 332](../nr146/persistent/macierz.csv) pozostają dostępne. W panelu pierwsze 332 identyfikatory i opisy mają osobno wynik poprzedni, grupę i decyzję IV. 271 bez przypisanego bieżącego testu zachowuje NOT TESTED. 28 wierszy grupowych ma INCOMPLETE, dotyczy to również pozytywnego wyniku grupy bez dowodu pojedynczej czynności. Osobne kontrole ksiąg analizują raw logi. Łącznie 453 pozycje, 132 PASS, 17 BLOCK, 30 INCOMPLETE, 274 NOT TESTED. Wiersze nakładają się. Nie są odsetkiem kompletności produktu ani liczbą niezależnych błędów.
- [Profil NR III](evidence/base/results.json) na f5426a65ab80943db75a1c0c2dfe6040d5336c4e zakończył 47 bramek z wynikiem 31 PASS, 14 BLOCK, 2 INCOMPLETE. Kod 2 zachowany. [Rozszerzenie](evidence/extra/suites.json) na f6a4b07f03d29fbf441bdc7435b4670a5d4248a9. Oddzielne przebiegi. [LIFE](evidence/extra/life.txt) obejmuje rejestrację, zaproszenie, dwie role, zawieszenie obu sesji, przywrócenie, odłączenie i ponowne połączenie bez odziedziczenia zgody, ponowne udzielenie, eksport, skasowanie i rejestrację tego samego podmiotu po restarcie z innym ID, bez ról i starej nazwy. Część operacji wykonano przez API Genesis. [Kopie i korekty](evidence/extra/restore.txt) 27/27, w tym odmowa odtworzenia usuniętej osoby. Odzyskanie danych dotyczy uprawnionego przywrócenia kopii lub odwieszenia konta.
- [Skala](evidence/extra/scale.txt) 1, 2, 12, 13, 50, 125, 250, 500 i 1000 osób. Dwie sesje Piotra, drugi trener z odrębnym zespołem, sprawdzenie obcego układu, dwa równoczesne odczyty po zmianie kolejności. 1000 osób, 84 strony, 42,007 s całej próby wraz z przygotowaniem, RSS na końcu 427642880 B. Nie jest to czas odpowiedzi jednej strony ani dowód obsługi tysiąca równoczesnych klientów. Zestaw sprawdza widoczność na świeżej liście i dalszych stronach. Stara pierwsza strona nie odświeża się w tym teście. [Osobna próba aktywnej karty](evidence/base/rc14/live14.txt).
- [Aktualizacje](evidence/extra/upgrade.txt) 1.3.4, 1.3.5, 1.3.6, 1.3.7, 1.4.0 oraz osobny [przebieg](evidence/older.txt) 1.3.0 i 1.2.4. To wszystkie wersje oznaczone zastąpione w sprawdzonym rejestrze, bez deklaracji formalnego wsparcia. Każdy UP zawiera pełny SHA. Kontrola jednego wpisu ręcznego, ID, dostawcy, 4257 m, 1299 s i czasu UTC przy aktualizacji, ponownym otwarciu i uruchomieniu starej wersji na zimnej kopii sprzed aktualizacji. Nie dowodzi przeniesienia późniejszych zmian wstecz. [Migracja](evidence/extra/migration.txt) 24/24 obejmuje cztery przerwania i powrót danych do starej aplikacji. [Genesis i wspólne konto](evidence/extra/account.txt) 24/24, [pozostałe](evidence/extra/more.txt) 16/16.
- [Pierwsze próby](evidence/pre/) pozostają oddzielne. Pierwszy profil fcf8d23b912af32dd710761241e85b64ffb2e8d7 zgłosił brak first/report.json po testach, poprawiono tylko ścieżkę narzędzia. Pomyłki środowiska obejmowały brak psql oraz age-keygen w PATH. Wersje ćwiczeń LIFE obejmują 403 dla zbyt wąskiej zgody oraz próby z nieadekwatnym polem eksportu. Zachowano obie serie z drugim trenerem, nie zastąpiono ich wynikiem rozłącznych grup. Usunięto końcowe spacje z logów. Pierwsze otwarcie panelu przez file:// zablokowała polityka Chromium, uruchomienie lokalne HTTP i filtry [sprawdzone](evidence/verification.txt).

## Zgody · mechanizmy warunkowe

[XXII](evidence/lab22.json) 37a9e98184e3e5138235915afaaab0a5eeb0c188 i [XXIII](evidence/lab23.json) 5a907db40aaf6aa55e4ce9df214033a46cc40292 to demonstratory. Sprawdzono tylko gotowe ślady HTTP. XXII-01 obejmuje późne przekazanie po anulowaniu. XXIII-01 dotyczy notatki lokalnej wysłanej bez jawnego udostępnienia, XXIII-02 przekazania planu we wcześniejszej odpowiedzi po wyłączeniu lub cofnięciu zgody sportowej. BLOCK na odpowiednich śladach laboratoryjnych. Bez dowodu transmisji do dostawcy. Nie uruchamiano ocen osobowości, głosu ani egzaminów Janusza.

Na One [XXII](evidence/base/scope.json) i [XXIII](evidence/scope23.json) pozostają NOT TESTED. Na kolejnym SHA Doctor szuka importu znanych portów w One, bez sond koordynacyjnych. Nieznana topologia ze śladami integracji daje INCOMPLETE. Brak rozpoznania przy zmianie nazewnictwa wymaga potwierdzenia przez integratora. Jedynie przy zgodnym imporcie adapter używa oryginalnego testera HTTP z przypiętego commitu i atrapy. Weryfikuje pozytywne i negatywne warianty, w tym obecność w historii. Nie dowodzi to wykluczenia wszystkich parafraz. Materiały Wicedyrektora są odczytywane z Git po pełnych SHA.

## Uruchomienie dla Klaudiusza

Linux, Node 24.12.0, PostgreSQL 17 z psql, age, age-keygen, Chromium pod /usr/bin/chromium, Python z Playwright. Ścieżki bezwzględne. Katalog pracy to czysta, odłączona kopia produktu. D wskazuje .github/doctor osobnej, czystej kopii narzędzi. Nie uruchamiać skryptu na rzeczywistych bazach.

```bash
export BM_PG_BIN=/usr/lib/postgresql/17/bin BM_CHROMIUM=/usr/bin/chromium
export PATH="$BM_PG_BIN:$PATH" TZ=Europe/Warsaw BM_FILM=0 PYTHONDONTWRITEBYTECODE=1
git -C "$D" fetch origin wicedyrektor/rc19 wicedyrektor/rc21 wicedyrektor/rc22 wicedyrektor/rc23
git fetch origin codex/claudius-master-integration
python3 -B "$D/nr4/verify.py" -v
python3 -B "$D/nr4/release.py" after "$(git rev-parse HEAD)" /tmp/nowy-odbior-IV \
  /clean/134 /clean/135 /clean/136 /clean/137 /clean/140 /clean/130 /clean/124
```

Dopiero po nominacji. Sprawdzana wersja, SHA, jedyny kandydat i integrator. Skrypt nie szuka nowych wersji w tle. Dla BEFORE użyć before z 9ed3b0cbcf952614b4c6026b0c611b89d56666ab. Wymagane SHA poprzedników określają PREV w suites.py i OLD w decisions.py. Każdy przebieg do nowego katalogu. Zatrzymanie lub brak końcowego raportu oznacza INCOMPLETE. Końcowy kod 1 oznacza co najmniej jedną blokadę, kod 2 niepełny odbiór, kod 0 wymaga kompletu kontroli. Wyjątek techniczny zawsze wymaga odczytania decision.json. Weryfikacja obecnej dostawy odbywała się etapami z przypiętymi SHA. Pełnego AFTER oraz jednokomendowego przebiegu nowego wrappera na 1.4.6 nie wykonywano.

Minimalna reprodukcja P0 z katalogu 1.4.5 poniżej. Uruchomienie bez filtra obejmuje też kontrpróbę i cykl życia konta.

```bash
node --no-warnings --test-name-pattern='^SHARED$' "$D/nr4/life.mjs" "$(git rev-parse HEAD)"
python3 -m http.server 8146 --bind 127.0.0.1 --directory "$D/nr4/evidence"
```

Otwórz http://127.0.0.1:8146/ i wybierz BLOCK. Panel czyta tylko lokalne dowody. SHA w kolumnie wskazuje narzędzie wykonujące próbę. Do odtworzenia klasyfikacji użyć decisions.py z opublikowanego checkpointu. Nie pobierać samych plików HTML bez logów.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
