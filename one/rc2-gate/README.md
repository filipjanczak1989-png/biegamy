# RC2 · niezależna kwalifikacja BiegaMy One

**Stan przygotowania — oczekiwanie na nominację.** Po sprawdzeniu gałęzi Convergence ostatni SHA to 9404d5633fc8573fb57ed703d786f0475c85f24e. Zamyka ZERO GHOSTS z wynikiem PASS w zakresie sprawdzonych poprawek. Nie jest nominacją RC2. Lokalna Astra opublikowała osobno aef87216, którego kontrakty odczytano bez zmiany jej gałęzi. Wyniki poprzednich przebiegów nie przechodzą na RC2.

## Uruchomienie

Z czystego Cloud Lab, z Node 24.12.0, Python 3, Playwright, Chromium, age, rsync, Caddy i izolacją sieci. SHA musi pochodzić z jawnej nominacji. Sam ruch gałęzi nie jest nominacją. Wyniki zapisywać w nowym katalogu poza repozytorium.

```bash
python3 -B one/rc2-gate/test_gate.py
python3 -B one/rc2-gate/odbior.py "$SHA" "$NOWY_KATALOG"
```

Domyślny ref to refs/heads/codex/biegamy-convergence-lab. Dla nominacji oznaczonej tagiem podać --ref refs/tags/RC2 lub właściwy tag RC2. Skrypt wymaga dokładnego SHA, potwierdza ref na początku i końcu, tworzy osobny worktree w stanie detached HEAD, sprawdza jego czystość i skróty audytora. Nie stosuje łat do kandydata. Nie uruchamia publikacji. Nie zawiera automatycznego obserwatora GitHub.

Na tej maszynie ścieżki narzędzi przygotowują activate.sh i black/host w katalogu laboratorium, ze zmienną X wskazującą black. BM_CHROMIUM wskazuje lokalny program uruchamiający Chromium. Pełny przebieg autora wymaga unshare -rn. W poprzednim środowisku tworzenie przestrzeni sieciowej bywało zablokowane. W takim przypadku zachować błąd, nie wystawiać serwera, osobno opisać ewentualną próbę na pętli lokalnej.

## Macierz odbioru

| ID | Próba i warunek zaliczenia | Pozostały dowód |
|---|---|---|
| B1 | Genesis G1–G6, izolacja organizacji, równoległość i odcięcie po restarcie na tym samym SHA | Spójność pochodzenia źródeł złożenia |
| B2 | Wszystkie grupy QA, pulpit i tętno, 20/20 oraz 15/15 kroków bez częściowego wyniku | Analiza odstępstw i pominięć |
| B3 | Podpis, rotacja, niedostępność, ponowienie dowodu, aktywna rola, MFA i unieważnienie sesji | Zatwierdzony odbiór rzeczywistego dostawcy na koncie testowym |
| B4 | Porty, uprawnienia, HTTPS, aktualizacja, cofnięcie, kopie i ZG7 | Prawdziwy serwer i zewnętrzny świadek |
| B5 | Migracja, role, przywrócenie, rezerwacja po odejściu, brak powrotu usuniętych profili | Porównanie przyjętych kontraktów One |
| B6 | QA03 potwierdza odmowę bez zapisu przed decyzją operatora oraz akceptację i powtórzenie po dopuszczeniu w obu organizacjach | Sprawdzić cofnięcie dopuszczenia |
| B7 | Obcy użytkownik nie wycofa FIT. Właściciel może go wycofać mimo cofnięcia zgody, zmiany trenera i zamknięcia bramki. Powtórzenie i restart nie przywracają wyniku | Prywatna korekta i historia wersji w interfejsie |
| B8 | Typ w dzienniku i rewizjach, progi odznak po korekcie i zachowanie historii | Pochodzenie typu z zatwierdzonego planu |
| B9 | Jawny przydział Genesis, organizacje, odwołanie, drugi moderator i usunięcie pliku | Regulamin, obsada i terminy |
| B10 | Eksport, zdjęcia, odznaki, obie sesje, restart, ZG2 i obowiązkowy ZG7 | Zatwierdzenie retencji, prywatności i granic usuwania u dostawcy |
| B11 | Chromium z izolacją i 41 zrzutami, telefon, dostępność, pełny ekran, World z progiem 500 ms | Android, Windows, OBS i zegarek na sprzęcie |
| B12 | Lokalny test Pages z prawdziwym rsync i próbą skażenia. Bez wdrożenia | Weryfikacja ochrony PR 10 w docelowym procesie publikacji |
| B13 | 105 sesji, 105 osób w jednej i dwóch organizacjach, pomiary 20/50/100, brak odmów importu i jawnych blokad SQLite | Ocena czasów i limitów przed Betą |
| B14 | Nowe studio bez przykładowego grafiku i nienadanych wejść. Kroki 11/20 i 8/15 muszą być kompletne | Ustawienie dystansu przez uprawnionego, historia tygodni, własne zajęcia i nadanie wejść. Bez fikcyjnej komendy w zastępstwie brakującego kontraktu |
| B15 | Po zmianie trenera i restarcie zawodnik widzi dawną jednostkę bez FIT oraz nową. Poprzedni trener traci dostęp. Nowy nie dostaje prywatnej historii | Odczyt historii także w UI |

ZG7 działa w dwóch trybach, bez podpisu i z lokalnie podpisaną kopią. Każdy obejmuje cztery rejestry przy utraconych bazach, z aktualnym świadkiem oraz bez niego. Wymaga siedmiu odmów 409 z zupełnie pustym katalogiem i jednego poprawnego odtworzenia na tryb. Po nim logowanie dwóch usuniętych osób ma dać 401, a trzeciej osoby 200, również po restarcie.

## Dowody i decyzja

Wyniki są zapisywane po każdej grupie w wyniki.json, z macierzą, kodami, czasem i skrótami SHA-256. Pełna regresja i mutacje są uruchamiane przez kandydat.mjs w badanej kopii. Niezależny skrypt osobno sprawdza stan, obecność grup, logi, liczniki pełnej regresji i pominięcia. Scenariusze 20 i 15 kroków sprawdza też bezpośrednio. Logi i zrzuty pozostają poza kandydatem. Nie sumować powtarzanych zestawów ani nadrzędnych testów z podtestami.

- BLOCK przy błędach bezpieczeństwa, utracie danych, niepełnym kluczowym przepływie lub niespójnym SHA. Nieukończona próba nie kwalifikuje do akceptacji. Oddzielić błąd aplikacji od błędu infrastruktury testowej.
- APPROVE WITH CONDITIONS wyłącznie po ocenie ograniczeń, z jawnym zakresem Bety, właścicielami, terminem i testem zamknięcia każdego warunku. Nie przenosić do warunków błędów bezpieczeństwa ani utraty historii.
- APPROVE dopiero po uzyskaniu i ocenie wszystkich wymaganych dowodów. Kod 0 skryptu oznacza DO OCENY. Werdykt człowieka lub audytora wymaga przeglądu wszystkich B1–B15 i pominięć.

## Próby przygotowawcze

Na 9404d563 potwierdzono wykrywanie odmów wycofania własnego FIT 403 i 404 oraz braku starego planu bez FIT. Pierwsze uruchomienie użyło za krótkiego tekstu zgody w danych QA. Po poprawieniu danych test dotarł do właściwych asercji. Studio pokazało 2 zajęcia i 4 wejścia bez przydziału. Oba scenariusze autora zwróciły kod 0, ale zawierały częściowe kroki 11/20 oraz 8 i 12/15. Niezależny parser prawidłowo odmówił zaliczenia. Osobno sprawdzono odczyt pomiarów 20 kont i pięć testów logiki bramki. Test PR 10 na oddzielnym 19646d4c przeszedł 5/5. W 9404d563 brakuje dwóch wierszy ochrony Pages z tego PR, dlatego przy nominacji trzeba porównać docelowy proces publikacji. Żadna z tych prób nie jest odbiorem nominowanego RC2.
