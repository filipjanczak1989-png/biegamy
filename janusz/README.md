> **Aktualny odbiór Janusz II** — [werdykt 1.2.3](ii/ODBIOR.md) · [nowy SHA](ii/URUCHOMIENIE.md) · [pokrycie](ii/pokrycie.csv). Poniższe wyniki Janusza I są historyczne.

# 🔴 Janusz 0.4.1 • niezależny odbiór One

[Raport](AUDIT.md) · [Centrum i CI](CENTRUM.md) · [Telefony](TELEFONY.md) · [Rejestr](findings.json)

## Uruchomienie na Windows i Linux

Użyj zaufanego pełnego klonu BiegaMy z historią Git, Python 3.12 i Node.js 24.12.0 z npm. Instalacja pobiera zależności. Nie używaj produkcji ani katalogu danych użytkownika. Badany kod Node wykonuje się z uprawnieniami operatora, więc obce SHA wymagają osobnej maszyny. Wszystkie próby wykorzystują syntetyczne studio. Nie włączaj zmiennych dostawców usług. Nie uruchamiaj przez publiczny serwer.

Z katalogu głównego repozytorium lub rozpakowanej paczki z katalogiem janusz wykonaj w PowerShell lub bash poniższe polecenia. Na Linux w razie potrzeby zastąp python przez python3. W paczce bez .git wykonaj polecenie worktree w pełnym klonie i podaj jego ścieżkę zamiast ../director. Do samokontroli zalecany jest checkout gałęzi Janusza.

    python -m pip install -r janusz/requirements.txt
    python -m playwright install chromium
    git worktree add --detach ../director be924a6597d23112e2956b7b0628fca09dec4fb6
    cd ../director
    node one/instaluj.mjs
    cd -
    python janusz/centrum.py ../director be924a6597d23112e2956b7b0628fca09dec4fb6

W Windows PowerShell 5 zamiast cd - wróć przez Set-Location ze ścieżką do klonu Janusza. Otwórz adres 127.0.0.1 wypisany przez panel. Ctrl+C kończy serwer. Dla systemowego Chromium ustaw BM_CHROMIUM na pełną ścieżkę, nadal wymagany jest ffmpeg Playwright. Wariant pwa wymaga też Caddy 2 na PATH. Używa istniejącego lokalnego testu HTTPS z własnym certyfikatem. Nie przenoś jego ustawień TLS poza laboratorium.

    python janusz/runner.py express ../director be924a6597d23112e2956b7b0628fca09dec4fb6
    python janusz/runner.py release ../director be924a6597d23112e2956b7b0628fca09dec4fb6
    python janusz/launch.py . be924a6597d23112e2956b7b0628fca09dec4fb6 express
    python janusz/selftest.py ../nowa-samokontrola
    python -m unittest discover -s janusz

launch.py tworzy tymczasowe worktree przypięte do pełnego SHA i usuwa tylko własne worktree. Wariant runner przyjmuje przygotowany katalog Git z One. Paczka laboratoryjna bez metadanych Git i dowolny URL nie kwalifikują się. Porty Device i Adviser są interfejsami. Prawdziwe urządzenie, usługi Alpha, model językowy i model obrazu wymagają osobnego adaptera. Nic nie jest wywoływane odpłatnie.

## Tryby i dowody

- express otwiera One i profil Filipa. standard dodaje egzaminy Filipa i Kasi, trenera, dziennik i eksplorację.
- full dodaje dwa konteksty, matrycę ekranów, szkic, profile, ruch na ulicy, tekst, pakiety Node i samokontrolę. night powtarza standard trzy razy po full. Nie jest gwarancją ośmiu godzin.
- release dodaje laboratorium aktualizacji delivery i HTTPS PWA i wymaga decyzji technicznej A–Q. Funkcje eksperymentalne pozostają poza A–Q. self bada mechanizmy QA. phones, chaos, coach, world i mirror uruchamiają wybrane pakiety.
- Wykonanie pakietu DONE oznacza pozyskanie obserwacji. Bramka nie podpisuje automatycznie niepełnego odbioru. Kod 0 trybu diagnostycznego oznacza wykonanie, wynik wydania odczytaj osobno. release i gate.py zwracają zero wyłącznie dla PASS.
- runner.py nadzoruje osobny proces, zapisuje run.json co około 2 s i pilnuje limitu zadania 120–900 s. Panel oznacza urwany nadzór po 15 s, wyniki po 24 h są przeterminowane. watch.py osobno sprawdza puls czynności probe.py i sumy dowodów. Po wyłączeniu całego komputera dopiero kolejny odczyt stwierdzi przerwę. Nie ma zewnętrznego alarmu.
- Wyniki powstają w janusz/runs. Wznowienie przez dodatkowe --resume ścieżka_do_przebiegu kopiuje tylko świeże, ukończone próby o zgodnym trybie, SHA i sumach plików. Zmiana testów wymaga nowej serii. Budżet to 4 GiB w bazie przebiegów, 4 h na serię i 8 h dla night. Zewnętrzny limit CPU, RAM i przestrzeni tymczasowej ustaw na hoście. Polecenie python janusz/archive.py janusz/runs ../archiwum przenosi ukończone serie starsze niż 14 dni. Nie kasuje archiwum.
- Pierwsze 120 sekund osobno uruchamia python janusz/first.py ../nowy-pomiar ../director. To obserwacja po logowaniu. Stoper w exams.py dla Filipa startuje przed nawigacją. Osobne wywołania np. python janusz/exams.py ../director ../film Filip i python janusz/historical.py ../director-II ../historyczne wymagają nowego katalogu. Poprzednie próby zachowuj. Badanie historyczne wymaga również obiektu Git Centrum 4e0afe52ac6c269fd841751d6ec85b428f50b48c.
- Dla powtórki danych ustaw SEED na 1317466200 dla III lub 829244459 dla II i uruchom node ze ścieżką bezwzględną do janusz/beyond.mjs z katalogu badanego SHA. Domyślne losowanie zapisuje seed. JANUSZ_SEED dotyczy innego mechanizmu, opcjonalnej kopii tymczasowej syntetycznego studia utworzonej przez director.mjs --przygotuj w katalogu nazwanym pełnym SHA. Pozostaw puste przy kwalifikacji.
- mobile.py przyjmuje na końcu opcjonalną nazwę silnika po zainstalowaniu go w Playwright. 150% oznacza CSS zoom. Emulacja nie ocenia dotyku ludzkiego ani fizycznej klawiatury.
- Tryb odkrywania używa dostępnych ról i widocznych etykiet. Heurystyczne dopasowanie celu nie oznacza poprawnego rezultatu. Po zalogowaniu nie zna trasy. 110 celów w scenarios.txt i 15 kart w profiles.tsv to projekt zakresu, tylko część ma wykonawców.

## Rozszerzenie

Nowy test wykonaj w oddzielnym procesie w świeżym studiu. Zapisz SHA, środowisko, kroki, czas i niezależny odczyt. Dodaj wywołanie do worker, wpis do MODES i SCOPE, walidację do findings oraz próbę usterki do selftest.py. Nie zapisuj sekretów sesji. Przetestuj pusty przebieg, inny SHA i brak dowodu. Użyj niezmiennego identyfikatora błędu do retestu. Programista dostarcza poprawkę, decyzję o zamknięciu zapisuje niezależny operator QA po ponowieniu scenariusza.

Pytania tekstowe pochodzą z one/product-first/pytania.txt w Director III. control.mjs zakłada oddzielne bazy i uzupełnia ten korpus. Zmienne sesje w jednej bazie mogą zachować wcześniejszy alarm. Nie licz każdej parafrazy jako niezależnej intencji.
