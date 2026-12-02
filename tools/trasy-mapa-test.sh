#!/usr/bin/env bash
# MAPKI (b): testy linii trasy dla innych (20261244) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# TM_Z_MIGRACJA=1 dokłada niewdrożoną migrację (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# TM_Z_WYCOFANIEM=1 (razem z TM_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, tabeli nie ma).
# Zmiany testowe (profil i zgoda dwóch kont, trzy wpisy treningu, linie) giną przy rollback. Wynik wraca wyjątkiem z napisem ZIELONE.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${TM_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261244_trasy_mapa.sql; echo "select set_config('test.swieza', '1', true);"; fi
  if [ "${TM_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261244_WYCOFANIE_trasy_mapa.sql; fi
  cat tools/trasy-mapa-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY MAPY DLA INNYCH ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY MAPY DLA INNYCH ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
