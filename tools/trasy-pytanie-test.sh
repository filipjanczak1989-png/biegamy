#!/usr/bin/env bash
# MAPKI: testy pytania o kształt tras (20261243) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# TP_Z_MIGRACJA=1 dokłada niewdrożoną migrację (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# TP_Z_WYCOFANIEM=1 (razem z TP_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, funkcji nie ma).
# Zmiany testowe (stan dwóch kont, odpowiedzi) giną przy rollback. Wynik testu wraca wyjątkiem z napisem ZIELONE (db query nie pokazuje notice).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${TP_Z_MIGRACJA:-0}" = "1" ]; then
    echo "select set_config('test.zgod_przed', (select count(*) from public.athletes where trasy_publiczne)::text, true);"
    wytnij supabase/migrations/20261243_trasy_pytanie.sql
  fi
  if [ "${TP_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261243_WYCOFANIE_trasy_pytanie.sql; fi
  cat tools/trasy-pytanie-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY PYTANIA O TRASY ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY PYTANIA O TRASY ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
