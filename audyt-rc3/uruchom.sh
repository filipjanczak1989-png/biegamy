#!/bin/bash
set -euo pipefail
export KANDYDAT=${1:?Podaj pełny SHA} TZ=Europe/Warsaw
[[ "$KANDYDAT" =~ ^[0-9a-f]{40}$ ]]
test "$(git rev-parse HEAD)" = "$KANDYDAT"
test -z "$(git status --porcelain)"
test "$(node -v)" = v24.12.0
test -x /usr/lib/postgresql/16/bin/initdb
/usr/lib/postgresql/16/bin/postgres --version
psql --version
exec node --no-warnings --test --test-reporter=tap "$(dirname "$0")/rekonstrukcje.mjs"
