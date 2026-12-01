#!/usr/bin/env bash
# MAPKI, etap „zgoda”: testy kolumny athletes.trasy_publiczne w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# TZ_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261238 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# TZ_Z_WYCOFANIEM=1 (razem z TZ_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, kolumny nie ma).
# Zmiany testowe (włączenie i wyłączenie zgody na jednym koncie) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${TZ_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261238_trasy_zgoda.sql; echo "select set_config('test.swieza', '1', true);"; fi
  if [ "${TZ_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261238_WYCOFANIE_trasy_zgoda.sql; fi
  cat tools/trasy-zgoda-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ZGODY NA TRASY ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ZGODY NA TRASY ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
