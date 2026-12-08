#!/usr/bin/env bash
# Test raportu dubli w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej: zapytanie z tools/treningi-duble-raport.sql (bez begin,
# read only i rollback) staje się funkcją pg_temp.raport(), potem tools/treningi-duble-raport-test.sql dokłada pary o znanej klasie.
# DUBLE_RAPORT_PLIK podmienia plik zapytania (narzędzie mutacji).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
ZAP="${DUBLE_RAPORT_PLIK:-tools/treningi-duble-raport.sql}"
{ echo 'begin;'
  echo 'create or replace function pg_temp.raport() returns jsonb language sql as $q$'
  sed -n '/^with$/,/^) as raport;$/p' "$ZAP" | sed 's/^) as raport;$/) as raport/'
  echo '$q$;'
  cat tools/treningi-duble-raport-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY RAPORTU DUBLI ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY RAPORTU DUBLI ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
