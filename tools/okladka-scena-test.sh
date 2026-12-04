#!/usr/bin/env bash
# Okładka profilu: testy kolumny athletes.okladka_scena i widoku public_athletes w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# OS_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261249 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# OS_Z_WYCOFANIEM=1 (razem z OS_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, kolumny nie ma).
# Zmiany testowe (ustawienie sceny, jawność profilu na dwóch kontach) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${OS_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261249_athletes_okladka_scena.sql; echo "select set_config('test.swieza', '1', true);"; fi
  if [ "${OS_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261249_WYCOFANIE_athletes_okladka_scena.sql; echo "select set_config('test.wycofane', '1', true);"; fi
  cat tools/okladka-scena-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY OKLADKI PROFILU ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY OKLADKI PROFILU ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
