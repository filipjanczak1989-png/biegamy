#!/usr/bin/env bash
# Test 20261271 (literówki w przepisach) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# PL_Z_MIGRACJA=1 dokłada niewdrożoną migrację; PL_Z_WYCOFANIEM=1 (z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL L1).
# PL_CYKL=1 (z PL_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: ZIELONY. Bez zmiennych: test stanu po wdrożeniu.
# PL_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${PL_MIGRACJA_PLIK:-supabase/migrations/20261271_przepisy_literowki.sql}"
WYC="supabase/migrations/20261271_WYCOFANIE_przepisy_literowki.sql"
{ echo 'begin;'
  if [ "${PL_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${PL_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; fi
  if [ "${PL_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/przepisy-literowki-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY LITEROWKI ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY LITEROWKI ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
