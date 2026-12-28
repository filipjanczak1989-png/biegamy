# Środowisko odbiorowe One

Jedna zasada: **wynik testów liczy się tylko ze środowiska, w którym `node one/odbior-srodowisko.mjs` kończy się kodem 0.** Każdy inny przebieg jest nieważny. Nie „zaliczony z wyjątkami środowiskowymi”, tylko nieważny.

Powód jest w historii tej gałęzi. W fazie III zgłosiłem 4 porażki testów i 10 niezaliczonych prób Chromium jako „środowiskowe, takie same na kodzie bez moich zmian”. Dwie rzeczy były w tym nie tak. Po pierwsze przyczyną nie był kontener, tylko to, że nie uruchomiłem `node one/instaluj.mjs` i nie miałem programu `caddy`. Po drugie porównanie z kodem bazowym w tym samym niekompletnym środowisku niczego nie dowodziło: jedna z dziesięciu prób (`dziennik`) po uzupełnieniu środowiska okazała się prawdziwą porażką wywołaną moją zmianą F1.

## Co musi być

| Składnik | Wersja | Skąd |
|---|---|---|
| Node.js | dokładnie 24.12.0 | nvm albo `npm i node@24.12.0` do osobnego katalogu |
| Składniki One | `node one/instaluj.mjs` | pobiera przypięte obiekty Gita i `npm ci` w `one/world`. Potrzebuje GitHuba i registry.npmjs.org |
| Strefa czasu | `TZ=Europe/Warsaw` | zmienna środowiska |
| rsync | 3.x | pakiet systemu |
| caddy | 2.10.x | wydanie z GitHuba, patrz niżej |
| age | dowolna | pakiet systemu |
| sshd | dowolna | pakiet systemu `openssh-server`. Usługi nie trzeba włączać: próba instalatora uruchamia własny serwer na porcie lokalnym. Wymaga konta root |
| Postgres | 15, 16 albo 17 w `/usr/lib/postgresql/<wersja>/bin` | pakiet systemu. Bez niego testy `migracja-*` i `rc3-*` są pomijane |
| Chrome albo Chromium | zmienna `BM_CHROMIUM` wskazuje plik | pakiet systemu albo Chrome for Testing. Na koncie root próby same dodają `--no-sandbox`, bo bez tego Chrome się nie uruchamia |
| Python 3 z `Pillow` | 10 lub nowszy | pakiet systemu `python3-pil`. Nie `pip install --user`: serwer woła `python3 -I`, a ten tryb nie widzi pakietów z katalogu użytkownika. Serwer dekoduje nim każde zdjęcie (`heritage/jpeg.py`). Bez niego wysłanie zdjęcia kończy się kodem 415 |
| Python 3 z `playwright` | 1.4x lub nowszy | `pip install playwright` (bez `playwright install`, przeglądarkę wskazuje `BM_CHROMIUM`) |

Caddy 2.10.2 dla Linuksa x86-64, z kontrolą sumy:

    curl -fsSLO https://github.com/caddyserver/caddy/releases/download/v2.10.2/caddy_2.10.2_linux_amd64.tar.gz
    echo "747df7ee74de188485157a383633a1a963fd9233b71fbb4a69ddcbcc589ce4e2cc82dacf5dbbe136cb51d17e14c59daeb5d9bc92487610b0f3b93680b2646546  caddy_2.10.2_linux_amd64.tar.gz" | sha512sum -c
    tar -xzf caddy_2.10.2_linux_amd64.tar.gz caddy && mv caddy ~/bin/

Suma pochodzi z pliku `caddy_2.10.2_checksums.txt` tego samego wydania.

## Kolejność

    export TZ=Europe/Warsaw BM_CHROMIUM=/usr/bin/google-chrome
    node one/instaluj.mjs
    node one/odbior-srodowisko.mjs          # musi skończyć się kodem 0
    node --test --test-concurrency=2 "one/*.test.mjs"
    node one/convergence/proby.mjs          # 40 prób Chromium, z katalogu głównego repozytorium

Pojedyncza próba: `node one/convergence/proby.mjs dziennik`. Wariant bez nazwy nazywa się `domyslna`.

## To samo na maszynach GitHuba

Komplet z celowymi błędami trwa na jednym komputerze pół dnia. Gałąź `claude/odbior-linux` robi to samo na dwudziestu maszynach naraz: wszystkie bramki z `kandydat.mjs` i każdy zestaw celowych błędów osobno. Wpisz pełny numer w `badany.json` i wypchnij tę gałąź. Badana kopia jest dokładnie tym numerem, bez żadnego dodanego pliku, a przed próbami przechodzi tę samą kontrolę środowiska co wyżej. Windows ma swoją gałąź: `claude/trasa-windows`.

## Jak czytać wynik

- Odbiór rób w kopii, w której nikt nie uruchamiał laboratorium. Dawne (`one/convergence/start.mjs`) trzyma bazy obok siebie, a test o końcach linii ogląda każdy plik na dysku i uzna je za obce.
- Test pominięty (`skipped`) to test niewykonany. W kompletnym środowisku na Linuksie pominięty jest dokładnie 1: „Izolacja POSIX na Windows”, próba tylko dla Windows.
- Próba Chromium z kodem innym niż 0 jest porażką, dopóki ktoś nie wskaże przyczyny w jej wyjściu. „Na kodzie bazowym też pada” jest dowodem tylko wtedy, gdy kod bazowy w tym samym środowisku przechodzi inne próby tego rodzaju.
- Porażka, której przyczyną jest brak programu, nie jest ani zaliczeniem, ani błędem kodu. Uzupełnia się środowisko i powtarza całość.

## Lekcja z pierwszego przebiegu CI

Pierwszy przebieg workflow `one-izolacja` na GitHubie skończył się 6 porażkami: wszystkie na wysłaniu zdjęcia, kod 415. Runner nie miał Pillow. W moim kontenerze Pillow był, więc lokalnie wszystko przechodziło, a `INSTALACJA.md` o nim nie wspomina. Stąd wymaganie w tabeli, w skrypcie kontrolnym i krok instalacji w workflow. Drugi przebieg padł na samej instalacji: `pip` wstawił Pillow do katalogu użytkownika, a `python3 -I` go nie widział. Trzeci używa pakietu systemowego.

## Środowisko, w którym zamknięto finalizację

Node 24.12.0, rsync 3.4.1, caddy 2.10.2, age 1.3.2, Postgres 16.16, Google Chrome for Testing 159.0.8154.112, Python 3.13 z Pillow 13.0.0 i playwright 1.63.0, Linux x86-64, 2 rdzenie. To samo, co opisuje Klaudiusz III w `PARYTET.md` i `INSTALACJA.md` (Node 24.12.0, `instaluj.mjs`, rsync, caddy, strefa Europe/Warsaw). Różnica była po mojej stronie: brak `instaluj.mjs` i `caddy`.
