#!/usr/bin/env bash
# Test 20261264 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej. STO_Z_MIGRACJA=1 dokłada niewdrożoną migrację.
# STO_Z_WYCOFANIEM=1 (z migracją): po niej wycofanie, test ma być CZERWONY (FAIL S1).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${STO_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261264_storage_zajetosc.sql; fi
  if [ "${STO_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261264_WYCOFANIE_storage_zajetosc.sql; fi
  cat tools/storage-zajetosc-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY STORAGE ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY STORAGE ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
