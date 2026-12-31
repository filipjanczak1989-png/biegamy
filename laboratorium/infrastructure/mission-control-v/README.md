# Mission Control V • narzędzia laboratoryjne

Nominacja db5785954e252a2d7feb81374f271eba37c54613 (1.4.6, sekwencja 23). Koordynacja 0e238c274fb0aeb5de69ba3fc8b09de04668524f. Odbiór Wicedyrektora dbecb9a3259edb95dc622fa1bd61ac51830f97d3. Wyłącznie lokalne, syntetyczne dane. Bez wystawiania portów, sekretów i rzeczywistych dostawców. Nie pracować na współdzielonym hoście usług. Wyniki i konfiguracja pozostają prywatne.

## Odtworzenie

Linux, Node 24.12.0, Python 3.11+. Użyć jednorazowego katalogu, zaufanej lokalnej kopii Git i pełnego drzewa One z potwierdzonymi składnikami. Zmienne repo i app to ścieżki bezwzględne do repozytorium i kopii na nominowanym SHA. Narzędzia uruchamiać z tego katalogu. Nie używać opcji wyłączających asercje.

```bash
set -euo pipefail
umask 077
export TMPDIR=$(mktemp -d)
lab=$(mktemp -d)
git -C "$repo" archive dbecb9a3259edb95dc622fa1bd61ac51830f97d3 laboratorium/wicedyrektor | tar xf - -C "$lab"
ln -s "$app/one" "$lab/one"
h="$lab/laboratorium/wicedyrektor"
(cd "$app" && node one/przygotuj.mjs)
node --no-warnings journal.mjs
node --no-warnings kop.mjs "$app"
(cd "$app" && node --no-warnings --test one/kolejka-raportow.test.mjs one/hosting-kopie.test.mjs one/hosting-zdrowie.test.mjs)
```

Dla prób drugiej lokalizacji wymagane lokalne age, age-keygen i rsync. W kop.mjs SIGKILL dotyczy tylko syntetycznego potomka. Skrypt jest testem regresji dla konkretnego SHA, potwierdza również wadliwe odpowiedzi HTTP 200 po odtworzeniu. Po naprawie powinien wymagać 403. Wariant guarded to odrębny eksperyment przed udostępnieniem, nie mechanizm wdrożony w One. Zakłada zamknięty serwer, wyłącznie badacz ma dostęp. Lokalne pliki dziennika i świadka jedynie udają dwa niezależne miejsca.

## Raporty

Sonda porównawcza według pierwszej części RC29 przed zmianą zegara. Użyć kontrolnego katalogu z próbnymi danymi.

```bash
(cd "$h/rc29" && sed '/^ const jobs=A.flatMap/,$d' run.mjs > comparison.mjs && echo '}finally{await end()}' >>comparison.mjs && node --no-warnings comparison.mjs)
```

Macierz końca sezonu. Zmiany dotyczą tylko generatora, dzięki nim relacje poprzedzają pierwszy z dwóch sezonów. Właściwe kody One pozostają nietknięte. Na czas generowania sezonu zalecany Node 24.22.3 zgodny z narzędziami RC26. Można wykorzystać wcześniej sprawdzony plik sezonu z Mission Control II (53 575 planów i 50 163 treningi). Próby obciążenia uruchomić na Node 24.12.0, Linux z CLK_TCK 100 i stroną 4096 B.

```bash
mkdir "$lab/year"
(cd "$h/rc26" && N=500 RC24="$lab/year" node --no-warnings season.mjs)
bash season.sh "$h/rc26" "$lab/y2"
sed -i 's/Date.UTC(2025,11,30)/Date.UTC(2024,11,30)/' "$h/rc29/server.mjs"
sed -i 's/2026-07-06T16:00:00Z/2026-12-31T22:59:00Z/' "$h/rc29/team.mjs"
node bench.mjs "$h/rc29" fresh "$lab/fresh.json"
node bench.mjs "$h/rc29" "$lab/year/klub.sqlite" "$lab/season.json"
node bench.mjs "$h/rc29" "$lab/y2/klub.sqlite" "$lab/y2.json"
python3 stats.py "$lab/fresh.json" "$lab/season.json" "$lab/y2.json" > "$lab/metrics.csv"
node bench.mjs "$h/rc29" "$lab/year/klub.sqlite" unused trace
node bench.mjs "$h/rc29" "$lab/year/klub.sqlite" unused stress
```

Porównanie czasu nie ładuje trace.mjs. Dwie dodatkowe próby stosują lokalny dekorator kolejki, stress także jednorazowo wymusza HTTP 500 w procesie testowym. W pierwszej serii diagnostycznej użyto 6 lipca z raportem 1–6 lipca. Odstępy i liczba dopuszczonych żądań zależą od planisty. Maksymalny rozmiar starej generacji V8 jest odrębny od RSS. Po testach zniszczyć wyłącznie VM i jej syntetyczne katalogi.

## Kalkulator

```bash
git -C "$repo" show 3279b02d19feefb3417751a7297e0fc08b872757:wieslaw-lab/wyniki/wieslaw-5/koszty-sesji.json > "$lab/prices.json"
python3 -B costs.py "$lab/prices.json" > "$lab/costs.csv"
python3 render.py "$lab/costs.csv" > "$lab/Kalkulator.html"
```

Wejście i prognoza cache pochodzą z Wiesława V. Ceny infrastruktury modeluje ../mission-control-iv/five.py przy 100% aktywnych osób. Drugi czytnik policzony osobno. Opcjonalny drugi argument costs.py przyjmuje JSON z nadpisaniami limitów i cen modelu infrastruktury.

## Pilot

Skrypty wymagają prywatnego pakietu zawierającego lokalne środowiska uruchomieniowe oraz zweryfikowaną paczkę. Nie uruchamiać pilot.mjs bezpośrednio. W odłączonej jednorazowej VM z konsolą, systemd i cgroup v2 zweryfikować pełny pakiet, użyć bash pilot.sh verify i sudo bash pilot.sh check. Dopiero po PASS sudo bash pilot.sh start. W osobnym terminalu sudo bash pilot.sh status i sudo bash pilot.sh stop. Po zamknięciu nie odtwarzać poprzedniej sesji.
