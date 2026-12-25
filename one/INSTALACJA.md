# Instalacja i niezależny odbiór One

Windows PowerShell, Linux lub terminal Linux na ChromeOS. Wymagane Git, Node.js **24.12.0** z npm oraz strefa Europe/Warsaw dla oryginalnego kalendarza odznak. Sprawdź `node -v`. W menedżerze nvm użyj `nvm install 24.12.0` i `nvm use 24.12.0`. Node 22 i pozostałe wydania poza zakresem wsparcia tej próby. Przypięcie dotyczy odtworzenia lokalnego audytu. Nie wystawiaj serwera do sieci.

    git clone --single-branch --depth=1 --branch codex/biegamy-rc3-zlozenie https://github.com/filipjanczak1989-png/biegamy.git one-audyt
    cd one-audyt
    node one/instaluj.mjs
    node one/start.mjs

To wystarcza do uruchomienia. Do pełnego odbioru sklonuj repozytorium bez `--depth` i zacznij od `SRODOWISKO-ODBIORU.md`. Windows i Centrum II: `convergence/PAKIET-WINDOWS.md`.

Pierwsze przygotowanie wymaga dostępu do GitHuba i registry.npmjs.org. Git pobiera brakujące obiekty po SHA. Next trafia do one/next-lokalny. Three.js 0.180.0 ma licencję MIT w one/world/node_modules/three/LICENSE. Zachowaj ją przy dystrybucji. npm ci sprawdza integralność pakietu z lockfile, skrypty instalacyjne są wyłączone. Start ponawia lokalnie kontrolę licencji i 23 sum SHA-256. Przy niezgodności przygotuj świeży katalog, zachowaj dotychczasowe bazy. Nie zastępuj wersji innymi plikami. Kontrola startowa czyta zasoby na serwerze. Przeglądarka pobiera silnik gry po wyborze World.

1. Otwórz adres z terminala na tym samym komputerze. W terminalu wpisz demo i potwierdź Enterem. W przeglądarce użyj wyświetlonego kodu i konta Studio z trzema rolami. Wszystkie dane są próbne.
2. Przełącz kontekst na zawodnika i otwórz kalendarz. Wróć do tygodnia, wybierz trenera i podopiecznego powiązanego z kontem demo. Zatwierdź mobilność na dzień próbny.
3. Jako zawodnik wybierz Ćwicz, potwierdź ręcznie dwie serie po osiem z przerwą. Zapisz ukończoną serię. Otwórz historię i oceń odznaki mobilności.
4. Wróć do tygodnia, uruchom Czesława Next i wróć. W World wybierz symulator, uruchom trasę i po kilku metrach naciśnij Stop. Sprawdź wynik wirtualny na profilu oraz katalog odznak próbnych. Gra nie daje medali sportowych.
5. Zatrzymaj serwer Ctrl+C. Bez sieci powtórz tylko ostatnią komendę. Użyj nowego kodu demo. Sprawdź zapisaną historię mobilności i odznaki. Plan testowy, wizyty oraz ostatnie wyniki gry w pamięci nie są trwałe. Sprawdź też brak dostępu z konta b2.

## Osobne zestawy

    node --test --test-concurrency=2 "one/*.test.mjs"
    node --test one/world/test.mjs
    node --test one/next/test.mjs

Zestaw Next obejmuje tylko przypięte wejścia integracji. Pełna regresja i przeglądarka są opisane w [przekazaniu](HANDOFF.md).
