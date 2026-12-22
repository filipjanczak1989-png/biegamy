# ZERO GHOSTS · niezależna kwalifikacja bezpieczeństwa

**BLOCK** dla 49e5fcff864a40f5f4745a5d3f44ba10b9a6a832. To ponowne sprawdzenie punktu odniesienia z nowymi próbami. Na początku i na końcu zdalny Convergence wskazywał ten sam SHA. Drzewo pozostało czyste. Nie wydano werdyktu dla następcy.

## Dowody z czystej kopii

| Próba | Obserwacja | Kryterium odbioru |
|---|---|---|
| ZG1 i dawne usuwanie | Eksport 503. Usunięcie HTTP 200 z gotowe=false. Pozostaje zdjęcie i 4 medale, również po restarcie. Dwie sesje i świeży dowód usuniętej osoby są odrzucane. | Eksport 200 z treścią, zdjęciem i ID medalu. Zakończone czyszczenie, zero plików, miniatur, skrótów, ocen i przyznań osoby. Inna osoba zachowuje dostęp. |
| ZG2 | Po odtworzeniu sprzed dwóch usunięć i starcie serwera aktualny rejestr daje 401/401. Brak lub pusty rejestr daje 200/200. Prawdziwy starszy rejestr obejmujący tylko pierwsze usunięcie daje 401/200. | Brak powrotu dostępu. Przy niepełnym rejestrze wymagana bezpieczna odmowa przed instalacją baz albo odtworzenie z niezależnym źródłem aktualnych decyzji. |
| ZG3 | 105 równoległych wejść, pięć HTTP 429. Sprawdzono tożsamość w przyjętych sesjach i odcięcie po restarcie. | 105 niezależnych sesji bez wypierania użytkowników. Zachować limity bezpieczeństwa na konto. |
| ZG4 | 105 osób w partiach po 35, restart po każdej partii. W jednej organizacji dziesięć odmów importu HTTP 400 przy numerach 100–109. Przy tych samych osobach w dwóch organizacjach 105 odmów w badanej organizacji las, numery 110–214. | Usunąć zależność działania importu od liczby cyfr numeru profilu. Zachować historię po restarcie. |
| ZG5 | W dwóch organizacjach równoległe wpisy tego samego autora z tym samym kluczem i ponowieniem. Widoczny jeden właściwy wpis w każdej, także po restarcie. | Zaliczono. |
| ZG6 | Po cofnięciu planu, treningów i tętna dwie stare karty trenera otrzymują 401. Po zalogowaniu odczyt i zapis dają 403 również po restarcie. Ponowna zgoda tylko na plan nie otwiera tętna i tempa. | Zaliczono. |
| QA03 | Przed decyzją operatora odmowy 403 bez zmiany zapisów w obu organizacjach. Po dopuszczeniu bm przechodzi, polnoc nadal 403. | Obie dozwolone organizacje muszą przejść rzeczywisty przepływ FIT, bez rozszerzenia zgód. |

Najpilniejsze są wiarygodna kontrola aktualności rejestru przed przywróceniem oraz obsługa czterech tabel odznak w mapie eksportu i usuwania. Poprzednia poprawka C13 w osobnej kopii przechodzi ZG1, lecz nie naprawia niepełnego rejestru ZG2. Nie stanowi części badanego SHA. Wymagania dotyczą danych One i lokalnego dostawcy syntetycznego. Testy nie potwierdzają usunięcia u dostawcy zewnętrznego ani prawnej zgodności retencji.

## Powtarzanie

Wymagane są Node 24.12.0, Python 3, Git oraz dostęp do origin. Uruchamiać ze sprawdzonego Cloud Lab. SHA jest pełnym, jawnie wskazanym identyfikatorem nowego kandydata. Katalog wyników musi być nowy i znajdować się poza drzewem testów.

```bash
python3 one/zero-ghosts/odbior.py "$SHA" "$KATALOG_WYNIKOW"
```

Skrypt porównuje SHA z refs/heads/codex/biegamy-convergence-lab, pobiera konkretny commit, tworzy osobny worktree bez gałęzi i uruchamia osiem grup zewnętrznych. Tylko dla 49e5fcff wymagany jest przełącznik --odniesienie. Ten tryb nie może odblokować wydania. Nie ma procesu działającego w tle.

Każda grupa ma oddzielny TAP, czas, kod wyjścia, liczbę testów, skróty SHA-256 źródła i logu w wyniki.json. Nie dodawać nieudanych testów nadrzędnych do podtestów. W przebiegu odniesienia nie pominięto żadnej grupy. Oryginalny test usuwanie zakończył się przed próbami odtworzenia z powodu 503. Niezależny ZG2 wykonał wszystkie cztery warianty. Prostszy B10, Genesis, logowanie i tętno przeszły. Kontrakty zaliczyły 6/7. Pierwsza próba ZG4 ujawniła także 400 w odczycie sport po restarcie. Dodano zbieranie wszystkich odmów przed końcową asercją.

Wyjście 2 oznacza BLOCK. Wyjście 0 oznacza gotowość do oceny dowodów, bez automatycznej akceptacji. Brak manifestu oznacza niedokończony odbiór. Każdy błąd, pominięcie, nieoczekiwana liczba testów, zmiana drzewa lub przesunięcie refu wyklucza akceptację. Przy zmianie kontraktu odtwarzania zachować oryginalną reprodukcję i osobno ocenić bezpieczną odmowę oraz poprawne odtworzenie. Nie akceptować dowolnego wyjątku jako dowodu ochrony.
