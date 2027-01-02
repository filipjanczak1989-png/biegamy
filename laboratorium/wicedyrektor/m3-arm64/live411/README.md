# BiegaMy Oracle LIVE · M3 Finisz 411, wariant 1

Prywatna dostawa integracyjna ARM64 dla Astry Lokalnej. Baza One 1.4.11, sekwencja 28, z tekstowym Wiesławem. Wariant m3Variant=411-finisz-1 widoczny pod /wersja-live. Zawiera poprawkę 4ea4f9fa8c3a201d6b70e28d80210d0bf359fd05. Bez nowej nominacji, bez zmiany kanału aktualizacji i bez upoważnienia do zmiany produkcji. Brak potwierdzonego odbioru na M3 i fizycznym Androidzie.

## Weryfikacja przed rozpakowaniem

Pobierz z tego samego commitu BiegaMy-M3-Finisz-411.tar.gz, SHA256SUMS, SHA256SUMS.sig i finisz.pub. Sprawdź odcisk klucza przez niezależny kanał z Filipem. To jednorazowy podpis paczki transportowej, nie dodawaj tego klucza do zaufanych kluczy aktualizacji LIVE.

```bash
set -euo pipefail
ssh-keygen -lf finisz.pub
test "$(ssh-keygen -lf finisz.pub | awk '{print $2}')" = 'SHA256:a3inTHQ5r2OEuh9CJuaIEhhB+uyyQpX/hdnOdiopdsY'
awk 'NR==1 {print "finisz",$1,$2}' finisz.pub > allowed-finisz
ssh-keygen -Y verify -f allowed-finisz -I finisz -n biegamy-m3-finisz -s SHA256SUMS.sig < SHA256SUMS
sha256sum -c SHA256SUMS
mkdir -m 700 odbior
tar --no-same-owner -xzf BiegaMy-M3-Finisz-411.tar.gz -C odbior
cd odbior/M3-Finisz
sha256sum -c SHA256SUMS
```

## Przygotowanie bez startu

Obraz zawiera Node 24, One, lokalną bramę Unix i opcjonalnego Wiesława. Do przeniesienia wystarczy archiwum. Bez kompilacji na M3. Na zatwierdzonym hoście ARM64 z systemowym Dockerem i Compose v2, poza okresem ochronnym, po sprawdzeniu miejsca, braku kolizji nazwy projektu, obrazu i katalogów, wykonaj w odbior/M3-Finisz:

```bash
set -euo pipefail
test "$(uname -m)" = aarch64
docker info >/dev/null
test -z "$(docker ps -aq --filter label=com.docker.compose.project=biegamy-m3-lab)"
tag=biegamy-m3:411-finisz-1
test -z "$(docker image ls -q "$tag")"
docker load -i image.tar
test "$(docker image inspect "$tag" -f '{{.Id}} {{.Architecture}}')" = "$(cat IMAGE_ID) arm64"
cd zawody
python3 -B -m unittest -q
cd ..
```

Oczekiwany obraz sha256:573b0f52659cf045d309cad8d95054346f1ea70c8f7338af3059f7c399284ac4. W razie kolizji przerwij i sprawdź istniejącą instalację. Nie nadpisuj danych. Dla tej paczki użyj wyłącznie dołączonych compose.yaml oraz zawody/container.py. Kontroler z wcześniejszej gałęzi odrzuci ten obraz.

Wczytaj lokalnie poufne zmienne ONE_STATE (nowy katalog danych), ONE_SOCKET (osobny katalog gniazda, UID 1000 z prawem zapisu), ONE_DEVICE (rzeczywiste urządzenie blokowe danych), ONE_HOST (prywatna nazwa ts.net bez protokołu), ONE_USERS (jeden lub dwa zatwierdzone loginy Tailscale oddzielone przecinkiem). Zadbaj o własność i tryb katalogów. Nie publikuj pliku zmiennych ani wyniku inspect. Po sprawdzeniu uprawnień i dostępności limitów:

```bash
docker compose config -q
docker compose create --no-recreate one
cid=$(docker compose ps -aq one)
python3 -B - "$cid" <<'PY'
import sys
sys.path.insert(0,'zawody')
import container
d=container.identity(sys.argv[1])
if d['State']['Status']!='created' or not container.isolated(d):
    raise SystemExit('HOLD')
print('Zweryfikowano konfigurację kontenera przed startem')
PY
```

## Kontrolowane uruchomienie

Stosuj zawody/README.md od kroku 3. W samej paczce ścieżki ../ liczą się od katalogu zawody. STOP musi obowiązywać do potwierdzenia konfiguracji. Nie uruchamiaj przez compose up. Sprawdź rzeczywiste limity, prywatny proxy do ONE_SOCKET/one.sock, odrzucanie podszytych nagłówków i tożsamość Tailscale. Nie otwieraj publicznych portów. Pakiet nie instaluje Dockera, VPN ani proxy. Dołączone jednostki backup i update są szablonami wymagającymi oddzielnych programów operatora. Nie aktywuj ich bez tych programów i odbioru. Nie podłączaj hostowego aktualizatora do kontenera. Zwykły kanał nadal ma sekwencję 28. Kolejne wydanie musi zachować tryb zawodów i podpis operatora.

Bez wiarygodnego kalendarza lub podczas zawodów pozostaw HOLD. Po potwierdzeniu okna, pełnej konfiguracji i odbiorze izolacji uruchamiaj przez automat zgodnie z zawody/README.md. Najpierw konta próbne, prywatny HTTPS, odczyt /wersja-live, sprawdzenie kopii i odtworzenia. Przy problemie ustaw STOP, uruchom biegamy-m3-off.service zgodnie z procedurą i sprawdź stan dokładnie tego kontenera. Zachowaj dane. Nie zmieniaj radia ani wyników.

## Ścieżka w telefonie

Trening → Historia → Wczytaj plik treningu → Analizuj na urządzeniu. Wybierz ten przycisk przed wskazaniem pliku. Skrót Dodaj aktywność może od razu otworzyć wybór pliku. Poczekaj na gotowość przed utratą sieci. Analiza lokalna dotyczy otwartego pliku, bez historii. Zachowaj oryginał. Po wznowieniu serwera wybierz Połącz z dziennikiem → Zapisz trening → Zapytaj Wiesława o ten bieg → Włącz Wiesława. Lokalny silnik sportowy działa bez płatnego AI. Zatrzymanie serwera może uniemożliwić ponowne otwarcie aplikacji.
