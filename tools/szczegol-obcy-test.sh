#!/usr/bin/env bash
# „Cudzy trening” (blizna-447): test uprawnień w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej. Bez migracji: sprawdza bazę taką, jaka jest.
# Wpis testowy, zapis szczegółów, trasa i zmiana widoczności profilu giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
{ echo 'begin;'; cat tools/szczegol-obcy-test.sql; echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY CUDZEGO TRENINGU ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY CUDZEGO TRENINGU ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
