#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
case "${1:-}" in check|install) ;; *) echo "Użyj check lub install"; exit 2;; esac
for cmd in systemctl systemd-analyze ssh-keygen ss python3 tailscale; do command -v "$cmd"; done
test -d /run/systemd/system
/usr/bin/python3 -c 'import sys; assert sys.version_info>=(3,10)'
/usr/bin/node -e "if(process.versions.node.split('.')[0]!=='24') process.exit(1); require('node:sqlite')"
df -h /opt /var
free -h
ss -ltnH | awk '$4 ~ /:47313$/ {found=1} END{exit found}'
for d in /opt/biegamy-live /var/lib/biegamy-live /var/backups/biegamy-live /etc/systemd/system/biegamy-{live.service,update.service,update.timer};do
 if [[ -e "$d" || -L "$d" ]];then echo "Zajęte $d";exit 1;fi
done
if getent passwd biegamy-live >/dev/null || getent group biegamy-live >/dev/null;then echo "Konto usługi już istnieje";exit 1;fi
tailscale status --json | python3 -c 'import json,sys;s=json.load(sys.stdin);assert s["BackendState"]=="Running"'
tailscale serve status --json | python3 -c 'import json,sys; assert not any(json.load(sys.stdin).values()),"Istnieje konfiguracja Serve, zatrzymaj instalację"'
sha256sum -c SHA256SUMS
systemd-analyze verify "$PWD"/biegamy-*.service "$PWD"/biegamy-update.timer
if [[ $1 == check ]];then echo "Kontrola lokalna OK. Sprawdź ACL i przeznaczenie instancji.";exit 0;fi
test "$EUID" = 0
test "$(stat -c '%u:%a' /etc/biegamy-live.conf)" = 0:600
test -f wydanie.pub
ssh-keygen -lf wydanie.pub
python3 - <<'PY'
import re,subprocess,json
from pathlib import Path
lines=Path('/etc/biegamy-live.conf').read_text().splitlines()
assert len(lines)==2 and re.fullmatch(r'ONE_HOST=[a-z0-9.-]+\.ts\.net',lines[0])
assert re.fullmatch(r'ONE_USERS=[a-zA-Z0-9@._+-]+(,[a-zA-Z0-9@._+-]+)?',lines[1])
assert json.loads(subprocess.check_output(['tailscale','status','--json']))['Self']['DNSName'].rstrip('.')==lines[0].split('=')[1]
assert re.fullmatch(r'ssh-ed25519 [A-Za-z0-9+/=]+( [^\n]*)?',Path('wydanie.pub').read_text().strip())
PY
umask 022
useradd --system --user-group --no-create-home --shell /usr/sbin/nologin biegamy-live
install -d -m755 /opt/biegamy-live/{releases,trial}
install -d -m700 /var/backups/biegamy-live
install -m644 live.py /opt/biegamy-live/
awk 'NR==1 {print "wydanie",$1,$2}' wydanie.pub >/opt/biegamy-live/allowed_signers
ONE_HOST=one.test.ts.net ONE_USERS=test /usr/bin/python3 /opt/biegamy-live/live.py init "$PWD/start.tgz"
install -m644 biegamy-*.service biegamy-update.timer /etc/systemd/system/
systemctl daemon-reload
systemctl start biegamy-live.service
systemctl is-active biegamy-live.service
echo "Serwer lokalny uruchomiony. Zweryfikuj działanie przed włączeniem Serve."
