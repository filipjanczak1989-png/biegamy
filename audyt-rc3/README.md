# RC3 • rekonstrukcje K1–K3 i H1

Odtworzone na podstawie opisów Dyrektora. Nie zachował się pierwotny pakiet audytu. Daty, przesunięcia, źródła i czasy są syntetycznym wyborem autora rekonstrukcji. Badany kod pozostaje na 1d0ff4d3cecdb96df4ef210ac246df26cccacde2. Gałąź audytowa dodaje tylko ten katalog.

## Uruchomienie z istniejącego repozytorium

Linux, Git z pełną historią, Node 24.12.0, PostgreSQL 16 w /usr/lib/postgresql/16/bin, psql również w PATH. Zwykłe konto z możliwością uruchomienia initdb. Każda próba tworzy własny klaster na lokalnym gnieździe i tymczasowe bazy One. Bez produkcji, usług zewnętrznych i kluczy.

~~~bash
set -eu
git fetch --no-tags origin refs/heads/codex/rc3-audyt-k1-k3-h1
audyt=$(git rev-parse FETCH_HEAD)
sha=1d0ff4d3cecdb96df4ef210ac246df26cccacde2
k=$(mktemp -d)
git worktree add --detach "$k/proby" "$audyt"
git worktree add --detach "$k/kod" "$sha"
(cd "$k/proby/audyt-rc3" && sha256sum -c SHA256SUMS)
cd "$k/kod"
node one/instaluj.mjs
bash "$k/proby/audyt-rc3/uruchom.sh" "$sha"
~~~

Do powtórki po poprawkach podać pełny SHA poprawionej wersji w zmiennej sha przed utworzeniem nowej kopii. Kod wyjścia 1 na badanym SHA wynika z niespełnionych asercji. Sprawdzić każdą różnicę w logu. Awaria przygotowania bazy nie stanowi odtworzenia usterki.

## Dowody z niezmienionego RC3

GPX w One ma 5000 m i 1800 s. Stara baza dostaje bieg z zegarka o czasie 30 minut. Godziny w scenariusze.json są polskie. Każda próba K mierzy przyrost liczby rekordów i kilometrów akcji względem stanu przed oboma zapisami. SQL wygenerowany przez migracja/licznik.mjs jest wykonywany dwa razy wyłącznie w syntetycznej bazie. Drugie wykonanie nie zmienia sumy. Wartości obejmują tylko badane przyrosty.

| ID | Oczekiwanie | Faktyczny wynik |
|---|---|---|
| K1 | Jeden bieg po obu stronach północy, 5 km | Dwa, 10 km. Starty różnią się o minutę |
| K2 | Dwa biegi w odstępie 12 h, 10 km | Jeden, 5 km |
| K3 | Do decyzji jeden konflikt, pozostaje 5,6 km | Dwa biegi, 10,6 km, zero konfliktów w doDecyzji.podobne |
| H1 | Bez importu opis nadal wskazuje stan z 23 grudnia | 25 grudnia widok określa tę samą migawkę jako zestawienie organizatora |

Dla K1–K3 sprawdzić grupowanie po dniu, dystansie i czasie trwania w one/migracja/biegi.mjs. Dla H1 pole naZywo w one/convergence/dawne.mjs zależy od daty odczytu. Widok one/heritage/wspolny.mjs wybiera opis na podstawie obecności odnośnika. Zniknięcie odnośnika po końcu wydarzenia jest dozwolone. Nie jest ono potwierdzeniem wyniku przez organizatora. Rekonstrukcja wywołuje prawdziwy odczyt sesji i funkcję widoku z rejestratorem tekstu zamiast przeglądarki. Dane w dawne_wydarzenia, data migawki i 1 186 850 m pozostały niezmienione. Nie stwierdzono zmiany zapisu w bazie.

## Dwa oddzielne przebiegi

- pierwsza.log • K1–K3 nie przeszły, H1 przeszedł. W tej próbie przekazano późniejszy zegar do otworzOne, lecz globalny Date nadal wskazywał 23 grudnia. Nie potwierdziła odczytu po końcu akcji. Pierwotne H1 pozostaje nierozstrzygnięte bez oryginalnej próbki.
- odbior.log • ponowienie z przesunięciem również globalnego zegara i kontrolą daty. Cztery niespełnione asercje, zero pominięć. Dodatkowy wariant H1 wykazał zmianę opisu, mimo że stan danych nadal brzmi „trwa”. W pierwszej wersji nie było trzech linii z mock.timers.setTime(ms), assert.equal(Date.now(),ms) i kontrolą odczytPo względem koniec. Asercja opisu pozostała niezmieniona.
- Logi zawierają wersje narzędzi i wyjście TAP. Usunięto prefiks lokalnej ścieżki roboczej oraz końcowe białe znaki. Wszystkie czasy i wyniki pochodzą z wykonania. Nie jest to pełny odbiór RC3.
