#!/bin/bash
# BiegaMy LIVE na prywatnym serwerze. Na podstawie install.sh Wicedyrektora. Instrukcja: CZYTAJ.md obok tego pliku.
#   check     tylko patrzy, niczego nie zmienia
#   install   pierwsza instalacja, także na danych z wcześniejszej paczki oracle 1.4.11
#   paczka    ręczna aktualizacja do start.tgz z tego katalogu
set -euo pipefail
cd "$(dirname "$0")"
B=/opt/biegamy-live D=/var/lib/biegamy-live K=/var/backups/biegamy-live
NODE_WERSJA=24.24.0
case "$(uname -m)" in aarch64) ARCH=arm64;; x86_64) ARCH=x64;; *) echo "Nieznany procesor $(uname -m)";exit 1;; esac
stop(){ echo "STOP: $1";exit 1; }
sprawdz(){
  for c in systemctl systemd-analyze ssh-keygen python3 curl tar sha256sum;do command -v "$c" >/dev/null||stop "brak programu $c";done
  test -d /run/systemd/system||stop "system nie działa na systemd"
  python3 -c 'import sys;sys.exit(sys.version_info<(3,10))'||stop "potrzebny Python 3.10 albo nowszy"
  test "$(stat -fc %T /sys/fs/cgroup)" = cgroup2fs||stop "potrzebne cgroup v2, inaczej granice pamięci i procesora nie zadziałają"
  sha256sum -c --quiet SHA256SUMS||stop "plik w paczce jest zmieniony"
  echo "Procesor: $(uname -m), systemd $(systemctl --version|awk 'NR==1{print $2}'), $(python3 --version)"
  echo "Wolna pamięć: $(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo) MB, dysk /opt: $(df -Pm /opt|awk 'NR==2{print $4}') MB, /var: $(df -Pm /var|awk 'NR==2{print $4}') MB"
  test "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -ge 1024||stop "mniej niż 1 GB wolnej pamięci"
  test "$(df -Pm /var|awk 'NR==2{print $4}')" -ge 2048||stop "mniej niż 2 GB wolnego miejsca"
  echo "Zegar zsynchronizowany: $(timedatectl show -p NTPSynchronized --value)"
  if command -v tailscale >/dev/null;then echo "Tailscale: $(tailscale status --json|python3 -c 'import json,sys;s=json.load(sys.stdin);print(s["BackendState"],s["Self"]["DNSName"].rstrip("."))')";echo "Serve teraz:";tailscale serve status||true;else echo "Tailscale: BRAK";fi
  if python3 -c 'import socket,sys;s=socket.socket();s.settimeout(1);sys.exit(s.connect_ex(("127.0.0.1",47313))==0)';then echo "Port 47313: wolny";else echo "Port 47313: zajęty";fi
  for p in $B $D $K;do test -e $p&&echo "Istnieje: $p"||true;done
}
pobierz_node(){
  test -x $B/node/bin/node&&test "$($B/node/bin/node -v)" = v$NODE_WERSJA&&return
  local n=node-v$NODE_WERSJA-linux-$ARCH t;t=$(mktemp -d)
  # Własny Node w katalogu BiegaMy. Systemowego Node ani innych usług nie ruszamy. Suma pochodzi z tej paczki, nie z pobieranej strony.
  curl -fsSL --proto '=https' --max-time 300 -o "$t/$n.tar.gz" "https://nodejs.org/dist/v$NODE_WERSJA/$n.tar.gz"
  (cd "$t"&&grep " $n.tar.gz\$" "$OLDPWD/node.sha256"|sha256sum -c --quiet -)||stop "pobrany Node ma inną sumę"
  tar -xzf "$t/$n.tar.gz" -C "$t";install -d -m755 $B/node.nowy/bin;install -m755 "$t/$n/bin/node" $B/node.nowy/bin/node;install -m644 "$t/$n/LICENSE" $B/node.nowy/LICENSE
  if test -e $B/node;then mv $B/node "$B/node.stary.$(date +%s)";fi
  mv $B/node.nowy $B/node
}
pliki(){
  install -m644 live.py zawody.py $B/
  install -m644 biegamy-live.service biegamy-live-update.service biegamy-live-update.timer biegamy-live-zawody.service biegamy-live-zawody.timer /etc/systemd/system/
  systemctl daemon-reload
}
py(){ (set -a;. /etc/biegamy-live.conf;set +a;TZ=Europe/Warsaw python3 -B $B/live.py "$@"); }
case "${1:-}" in
check) sprawdz;echo "Kontrola przeszła. Niczego nie zmieniono.";;
install)
  test "$EUID" = 0||stop "uruchom przez sudo"
  sprawdz
  test "$(stat -c '%u:%a' /etc/biegamy-live.conf 2>/dev/null)" = 0:600||stop "najpierw /etc/biegamy-live.conf, właściciel root, prawa 600"
  python3 - <<'PY'||stop "zawartość /etc/biegamy-live.conf"
import re,sys
d=dict(l.split('=',1) for l in open('/etc/biegamy-live.conf').read().split('\n') if l)
ok=set(d)<={'ONE_HOST','ONE_USERS','ONE_ZAWODY'} and re.fullmatch(r'[a-z0-9.-]+\.ts\.net(:\d{2,5})?',d.get('ONE_HOST','')) and re.fullmatch(r'[A-Za-z0-9@._+-]+(,[A-Za-z0-9@._+-]+)?',d.get('ONE_USERS','')) and d.get('ONE_ZAWODY','brak')=='brak'
sys.exit(0 if ok else 1)
PY
  grep -q '^ONE_ZAWODY=brak$' /etc/biegamy-live.conf||test -f /etc/biegamy-live/calendar.json||stop "brak /etc/biegamy-live/calendar.json. Wzór: kalendarz-wzor.json. Na maszynie bez zawodów wpisz ONE_ZAWODY=brak do /etc/biegamy-live.conf"
  test -f wydawca.pub||stop "brak wydawca.pub, publicznej części klucza, którym podpisujecie wydania"
  python3 -c 'import re,sys;sys.exit(not re.fullmatch(r"ssh-ed25519 [A-Za-z0-9+/=]+( [^\n]*)?",open("wydawca.pub").read().strip()))'||stop "wydawca.pub nie jest publicznym kluczem ed25519"
  echo "Klucz wydawcy: $(ssh-keygen -lf wydawca.pub)"
  if systemctl cat biegamy-update.timer >/dev/null 2>&1;then
    # Wcześniejsza paczka Wicedyrektora (oracle 1.4.11). Program odkładamy, dane zostają na miejscu.
    systemctl disable --now biegamy-update.timer||true;systemctl stop biegamy-update.service||true
    install -d -m700 /etc/biegamy-live-poprzednia;mv /etc/systemd/system/biegamy-update.{service,timer} /etc/biegamy-live-poprzednia/
  fi
  systemctl disable --now biegamy-live.service 2>/dev/null||true
  if test -e $B;then
    test ! -f $B/zawody.py||stop "ta wersja jest już zainstalowana. Do aktualizacji służy: install.sh paczka"
    mv $B "$B-poprzednia-$(date +%s)"
  fi
  id biegamy-live >/dev/null 2>&1||useradd --system --user-group --no-create-home --shell /usr/sbin/nologin biegamy-live
  umask 022;install -d -m755 $B $B/releases $B/trial;install -d -m700 $K;install -d -m700 -o biegamy-live -g biegamy-live $D;install -d -m755 /etc/biegamy-live
  pobierz_node;pliki
  awk 'NR==1{print "wydanie",$1,$2}' wydawca.pub >$B/allowed_signers
  py init "$PWD/start.tgz"
  systemctl enable --now biegamy-live.service biegamy-live-zawody.timer
  py sprawdz
  echo "BiegaMy działa na tej maszynie, na 127.0.0.1:47313. Telefon zobaczy je dopiero po kroku z Tailscale Serve (CZYTAJ.md)."
  echo "Aktualizacje włączysz, gdy telefon już działa: systemctl enable --now biegamy-live-update.timer";;
paczka)
  test "$EUID" = 0||stop "uruchom przez sudo"
  sha256sum -c --quiet SHA256SUMS||stop "plik w paczce jest zmieniony";pobierz_node;pliki;py paczka "$PWD/start.tgz";py sprawdz;;
*) echo "Użycie: bash install.sh check | sudo bash install.sh install | sudo bash install.sh paczka";exit 2;;
esac
