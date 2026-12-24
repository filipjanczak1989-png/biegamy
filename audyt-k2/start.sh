#!/bin/bash
set -euo pipefail
export TZ=Europe/Warsaw
D=$(cd "$(dirname "$0")" && pwd)
cd "$1"
case "$(git rev-parse HEAD)" in 461023260eabc63753234a15f107b13ec7edf89b|81b6d790b23fcf7d2c2e5f08b1e6cfef87e7485c) ;; *) exit 98;; esac
test -z "$(git status --porcelain)"
unset PGSERVICE PGHOSTADDR PGOPTIONS PGPASSWORD PGPORT PGUSER
export PGHOST=$(mktemp -d /tmp/tmp.XXXXXXXXXX) PGDATABASE=postgres
initdb -D "$PGHOST/data" --no-locale -E UTF8 -A trust >/dev/null
pg_ctl -D "$PGHOST/data" -o "-c listen_addresses='' -k $PGHOST" -l "$PGHOST/log" -w start >/dev/null
trap 'pg_ctl -D "$PGHOST/data" -m fast -w stop >/dev/null' EXIT
status=0; node --no-warnings "$D/proba.mjs" || status=$?
test -z "$(git status --porcelain)"
exit "$status"
