#!/bin/bash
# Instalator serwera BiegaMy One dla Debiana 12, 13 i Ubuntu 24.04. Można go uruchamiać wielokrotnie: istniejących danych, kluczy
# ani ustawień nie zmienia. Każde środowisko (test, beta) ma własne konto, dane, klucze i porty.
#
#   bash instaluj.sh --srodowisko test --domena test.one.biegamy.run --email adres@example.com --wydanie <40 znaków commita>
#
#   --logowanie plik.json     ustawienia logowania z one/supabase-test (można dodać później tym samym poleceniem)
#   --klucz-kopii plik        klucz podpisu kopii ze starego serwera, przy przenosinach albo po awarii
#   --bez-zapory              gdy zaporą zarządza panel dostawcy
set -euo pipefail
umask 022
R=${KORZEN:-}
O=/opt/biegamy-one E=/etc/biegamy-one D=/var/lib/biegamy-one
S='' domena='' email='' sha='' logowanie='' kluczKopii='' zapora=tak
blad() { printf 'BŁĄD: %s\n' "$*" >&2; exit 1; }
krok() { printf '\n== %s\n' "$*"; }
while [ $# -gt 0 ]; do case $1 in
  --srodowisko) S=${2:-}; shift 2;; --domena) domena=${2:-}; shift 2;; --email) email=${2:-}; shift 2;; --wydanie) sha=${2:-}; shift 2;;
  --logowanie) logowanie=${2:-}; shift 2;; --klucz-kopii) kluczKopii=${2:-}; shift 2;; --bez-zapory) zapora=nie; shift;;
  *) blad "nieznana opcja: $1";;
esac; done
[[ $S =~ ^(test|beta)$ ]] || blad '--srodowisko to test albo beta'
[[ $domena =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || blad '--domena to na przykład test.one.biegamy.run'
[[ $email =~ ^[^[:space:]@\"\'{}]+@[^[:space:]@\"\'{}]+\.[a-z]{2,}$ ]] || blad '--email jest potrzebny urzędowi certyfikatów'
[[ $sha =~ ^[0-9a-f]{40}$ ]] || blad '--wydanie to pełny, 40-znakowy numer commita'
[ -z "$logowanie" ] || [ -r "$logowanie" ] || blad "nie mogę odczytać $logowanie"
[ -z "$kluczKopii" ] || grep -qxE '[0-9a-f]{64}' "$kluczKopii" || blad 'klucz kopii to 64 znaki szesnastkowe'
[ "$(id -u)" = 0 ] || blad 'uruchom jako root'

krok 'Sprawdzam serwer'
. /etc/os-release
case "$ID:$VERSION_ID" in debian:12|debian:13|ubuntu:24.04) ;; *) blad "nieobsługiwany system: $PRETTY_NAME. Wybierz Debiana 12 albo 13.";; esac
[ "$(awk '/^MemTotal/{print $2}' /proc/meminfo)" -ge 1800000 ] || blad 'za mało pamięci: potrzeba co najmniej 2 GB, zalecane 4 GB'
[ "$(df --output=avail -k "${R:-/var}" | tail -1)" -ge 8000000 ] || blad 'za mało miejsca: potrzeba co najmniej 8 GB wolnego dysku'
adresy=$(hostname -I 2>/dev/null || true)
dns=$(getent ahosts "$domena" 2>/dev/null | awk '{print $1}' | sort -u || true)
if ! grep -qF -f <(printf '%s\n' $adresy | sed '/^$/d') <<<"$dns" 2>/dev/null; then
  printf 'UWAGA: %s nie wskazuje jeszcze na ten serwer (%s). Dodaj rekord DNS. Certyfikat pojawi się sam, gdy rekord zadziała.\n' "$domena" "${adresy%% *}"
fi

krok 'Programy i poprawki bezpieczeństwa'
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q --no-install-recommends ca-certificates curl git gnupg gpgv openssl xz-utils
mkdir -p "$R/usr/share/keyrings" "$R/etc/apt/sources.list.d" "$R/etc/apt/apt.conf.d" "$R/etc/systemd/journald.conf.d" "$R/etc/systemd/system" "$R/etc/caddy" "$R/usr/local/sbin" "$R/run"
if [ ! -s "$R/etc/apt/sources.list.d/caddy-stable.list" ]; then
  # Oficjalne repozytorium Caddy. Wersja z Debiana jest stara, a Caddy to jedyny program wystawiony do internetu.
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --batch --yes --dearmor -o "$R/usr/share/keyrings/caddy-stable-archive-keyring.gpg"
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > "$R/etc/apt/sources.list.d/caddy-stable.list"
  chmod o+r "$R/usr/share/keyrings/caddy-stable-archive-keyring.gpg" "$R/etc/apt/sources.list.d/caddy-stable.list"
  apt-get update -q
fi
# python3-pil przerabia zdjęcia ze Społeczności i usuwa z nich metadane.
apt-get install -y -q --no-install-recommends caddy age rsync openssh-client ufw unattended-upgrades python3 python3-pil
cat > "$R/etc/apt/apt.conf.d/52biegamy-one" <<'C'
// Poprawki bezpieczeństwa instalują się same, także dla Caddy. Restart, gdy jest potrzebny, o 4:30.
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
Unattended-Upgrade::Origins-Pattern { "site=dl.cloudsmith.io"; };
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
C
printf '[Journal]\nSystemMaxUse=500M\nMaxRetentionSec=30day\n' > "$R/etc/systemd/journald.conf.d/biegamy-one.conf"
systemctl restart systemd-journald
timedatectl set-ntp true || printf 'UWAGA: sprawdź synchronizację czasu. Bez dobrego zegara nikt się nie zaloguje.\n'

if [ "$zapora" = tak ]; then
  krok 'Zapora: wejście tylko dla SSH, HTTP i HTTPS'
  ssh_port=$(sshd -T 2>/dev/null | awk '/^port /{print $2; exit}' || true)
  ufw default deny incoming >/dev/null
  ufw default allow outgoing >/dev/null
  ufw limit "${ssh_port:-22}/tcp" >/dev/null
  for p in 80/tcp 443/tcp 443/udp; do ufw allow "$p" >/dev/null; done
  ufw --force enable
fi
if sshd -T 2>/dev/null | grep -qi '^passwordauthentication yes'; then printf 'UWAGA: SSH przyjmuje hasła. Po ustawieniu klucza wyłącz logowanie hasłem.\n'; fi

krok "Konto i katalogi środowiska $S"
U=biegamy-one-$S
id -u "$U" >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir "$D/$S" --shell /usr/sbin/nologin "$U"
kat() { mkdir -p "$R$3"; chmod "$1" "$R$3"; [ -n "$R" ] || chown "$2" "$R$3"; }
kat 755 root:root "$O"; kat 755 root:root "$O/$S"; kat 755 root:root "$E"; kat 755 root:root "$D"
kat 750 "root:$U" "$E/$S"; kat 700 "$U:$U" "$D/$S"; kat 700 "$U:$U" "$D/$S/bazy"; kat 700 "$U:$U" "$D/$S/kopie"
klucz=$R$E/$S/klucz-kopii
if [ ! -s "$klucz" ]; then
  (umask 077; if [ -n "$kluczKopii" ]; then tr -d '[:space:]' < "$kluczKopii" > "$klucz"; else openssl rand -hex 32 > "$klucz"; fi)
  chmod 640 "$klucz"; [ -n "$R" ] || chown "root:$U" "$klucz"
fi

krok 'Kod One'
REPO=${BIEGAMY_ONE_REPO:-https://github.com/filipjanczak1989-png/biegamy.git}
[ -d "$R$O/kod/.git" ] || git clone -q --no-checkout "$REPO" "$R$O/kod"
git -C "$R$O/kod" fetch -q --prune origin '+refs/heads/*:refs/remotes/origin/*'
git -C "$R$O/kod" show "$sha:one/hosting/vps/biegamy-one" > "$R/usr/local/sbin/biegamy-one.nowe" || blad "nie ma wydania $sha"
chmod 755 "$R/usr/local/sbin/biegamy-one.nowe"
mv "$R/usr/local/sbin/biegamy-one.nowe" "$R/usr/local/sbin/biegamy-one"
"$R/usr/local/sbin/biegamy-one" zbuduj "$S" "$sha"
dom=$R$O/$S/wydania/$sha
# Pierwszy udany start zawsze zostawia kopię. Dopóki jej nie ma, nie ma też czego aktualizować: obowiązuje wydanie z tego polecenia.
if [ ! -e "$R$O/$S/biezace" ] || [ -z "$(find "$R$D/$S/kopie" -maxdepth 1 -name 'kopia-*' -print -quit)" ]; then ln -sfn "wydania/$sha" "$R$O/$S/biezace"; fi
cp "$dom"/one/hosting/vps/systemd/* "$R/etc/systemd/system/"
systemctl daemon-reload

krok 'Ustawienia i HTTPS'
narzedzie() { "$dom/.node/bin/node" --no-warnings "$dom/one/hosting/vps/obsluga.mjs" "$@"; }
narzedzie konfiguruj "$S" "$domena" ${logowanie:+"$logowanie"}
chmod 640 "$R$E/$S/konfiguracja.json"; [ -n "$R" ] || chown "root:$U" "$R$E/$S/konfiguracja.json"
narzedzie caddy "$S" "$email" > "$R/etc/caddy/Caddyfile.nowy"
caddy validate --config "$R/etc/caddy/Caddyfile.nowy" --adapter caddyfile >/dev/null 2>&1 || blad 'wygenerowany Caddyfile jest nieprawidłowy'
if ! cmp -s "$R/etc/caddy/Caddyfile.nowy" "$R/etc/caddy/Caddyfile"; then
  mv "$R/etc/caddy/Caddyfile.nowy" "$R/etc/caddy/Caddyfile"
  systemctl enable -q caddy
  systemctl restart caddy
else rm "${R}/etc/caddy/Caddyfile.nowy"; fi

if grep -q '"logowanie": null' "$R$E/$S/konfiguracja.json"; then
  krok 'Prawie gotowe'
  printf 'Brakuje ustawień logowania. Uruchom to samo polecenie z opcją --logowanie logowanie-test.json (plik tworzy one/supabase-test).\n'
  exit 0
fi
systemctl enable -q "biegamy-one@$S" "biegamy-one-stroz@$S.timer"
if [ ! -f "$R$E/$S/lustro.json" ]; then
  krok 'Został jeden krok'
  printf 'One nie otworzy baz bez drugiej lokalizacji: to ona pilnuje, żeby usunięte konto nie wróciło z kopii.\nUruchom teraz:  biegamy-one druga-lokalizacja %s\nPo awarii starego serwera zamiast tego:  biegamy-one odtworz %s\n' "$S" "$S"
  exit 0
fi
krok 'Start'
if [ "$(basename "$(readlink "$R$O/$S/biezace")")" = "$sha" ]; then systemctl restart "biegamy-one@$S"; else "$R/usr/local/sbin/biegamy-one" wydaj "$S" "$sha"; fi
systemctl start "biegamy-one-stroz@$S.timer"
port=$(sed -n 's/^ "zdrowie": \([0-9]*\),*$/\1/p' "$R$E/$S/konfiguracja.json")
for _ in $(seq 60); do odp=$(curl -s -m 5 "http://127.0.0.1:$port/zdrowie" || true); [ -z "$odp" ] || break; sleep 1; done
[ -n "$odp" ] || blad "usługa nie wstała. Zobacz: biegamy-one logi $S"
printf '\nGOTOWE. One działa: https://%s\nStan: biegamy-one stan\n' "$domena"
