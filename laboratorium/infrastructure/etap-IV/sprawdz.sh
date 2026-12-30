#!/bin/bash
# Testy lokalne bez audytu, logowania do usług i bez zapisów poza katalogiem próbnym.
set -euo pipefail
pkg=$(cd "$(dirname "$0")" && pwd)
sha=9ed3b0cbcf952614b4c6026b0c611b89d56666ab
tmp=$(mktemp -d)
trap 'chmod -R u+w "$tmp"; rm -rf -- "$tmp"' EXIT
cd "$pkg"
python3 -I -B budzet.py
if python3 -I -B rozpakuj.py ARM64.sha256 "$tmp/niezgodny" 2>/dev/null; then exit 1; fi
cp szablony/m3one* "$tmp/"
sed -i 's|^ExecStart=.*|ExecStart=/usr/bin/true|' "$tmp"/*.service
XDG_RUNTIME_DIR="$tmp" SYSTEMD_UNIT_PATH="$tmp:/usr/lib/systemd/user" systemd-analyze --user verify --man=no "$tmp"/m3one*
caddy adapt --config szablony/Caddyfile >/dev/null
python3 -I -B rozpakuj.py "${1:?podaj pełną ścieżkę tar.gz}" "$tmp/release"
mkdir "$tmp/bazy" "$tmp/kopie"
openssl rand -hex 32 > "$tmp/test.key"
sed "s|/var/lib/biegamy-one/test|$tmp|g;s|/etc/biegamy-one/test/klucz-kopii|$tmp/test.key|g" szablony/init.mjs > "$tmp/init.mjs"
cd "$tmp/release/wydania/$sha"
node --no-warnings "$tmp/init.mjs" >/dev/null
test -s "$tmp/kopie/usuniecia.json"
if node --no-warnings "$tmp/init.mjs" >/dev/null 2>&1; then exit 1; fi
echo 'PASS inicjalizacja i odmowa ponownego użycia'
node --no-warnings "$pkg/proba.mjs"
