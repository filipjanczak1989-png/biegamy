#!/bin/bash
# Na wydzielonej maszynie. Instalator One zmienia globalną konfigurację systemu.
set -euo pipefail
cd "$(dirname "$0")"
mode=${1:-}; sha=${2:-}; branch=${3:-}
[[ $sha =~ ^[0-9a-f]{40}$ && $branch =~ ^wydanie/one-[0-9]+\.[0-9]+\.[0-9]+$ ]]
repo=https://github.com/filipjanczak1989-png/biegamy.git
[[ $(git ls-remote --exit-code "$repo" "refs/heads/$branch" | cut -f1) == "$sha" ]]
export BIEGAMY_ONE_GALAZ="$branch"
if [[ $mode == check ]]; then echo "SHA zgodny z gałęzią. Sprawdź werdykt odbioru."; exit; fi
[[ $EUID == 0 && $(cat /etc/ruszamy-approved) == "$sha" ]]
systemctl is-active --quiet wg-quick@wg0
systemctl is-active --quiet ruszamy-dns
LC_ALL=C ufw status | grep -q '^Status: active'
case $mode in
  install|recover)
    [[ ! -e /srv/ruszamy && ! -e /etc/biegamy-one && ! -e /var/lib/biegamy-one && $# -ge 5 ]]
    [[ $4 =~ ^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+$ ]]
    python3 - "$5" <<'PY'
import json,re,sys
k=json.load(open(sys.argv[1]))
if not (re.fullmatch(r'https://[a-z0-9]{20}\.supabase\.co/auth/v1',k['wydawca']) and
        k.get('strona')=='https://one.ruszamy.fun' and k['sprawdzanie']=='wydawca' and
        k['klucz'].startswith('sb_publishable_')): sys.exit('Sprawdź izolowane Auth TEST')
PY
    args=()
    if [[ $mode == recover ]]; then args=(--klucz-kopii "${6:?brak klucza kopii}"); fi
    tmp=$(mktemp -d)
    trap 'rm -rf -- "$tmp"' EXIT
    git clone --depth 1 -b "$branch" "$repo" "$tmp/src"
    [[ $(git -C "$tmp/src" rev-parse HEAD) == "$sha" ]]
    bash "$tmp/src/one/hosting/vps/instaluj.sh" --srodowisko test --wydanie "$sha" --domena one.ruszamy.fun --email "$4" --logowanie "$5" --bez-zapory "${args[@]}"
    caddy validate --config "$PWD/Caddyfile" --adapter caddyfile
    install -m644 Caddyfile /etc/caddy/Caddyfile
    install -d -o root -g caddy -m 750 /srv/ruszamy /srv/ruszamy/empty
    python3 apk.py > /srv/ruszamy/empty/index.html
    chgrp caddy /srv/ruszamy/empty/index.html
    chmod 640 /srv/ruszamy/empty/index.html
    ln -s /srv/ruszamy/empty /srv/ruszamy/current
    systemctl restart caddy
    echo 'Dokończ lustro/odzyskanie zgodnie z DEPLOY.md'
    ;;
  update)
    cmp Caddyfile /etc/caddy/Caddyfile
    biegamy-one kopia test
    biegamy-one wyslij test
    biegamy-one wydaj test "$sha"
    curl -fsS --max-time 10 http://127.0.0.1:8292/zdrowie
    ;;
  *) exit 2;;
esac
