#!/usr/bin/env bash
# Jedzenie, zgoda trenera: testy migracji 20261260 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# JZGODA_Z_MIGRACJA=1 dokłada niewdrożoną migrację; JZGODA_Z_WYCOFANIEM=1 (razem z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL 0, flagi i funkcje znikają).
# JZGODA_CYKL=1 (razem z JZGODA_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: test ma być ZIELONY.
# JZGODA_MIGRACJA_PLIK i JZGODA_WYC_PLIK podmieniają plik migracji i wycofania (narzędzie mutacji).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${JZGODA_MIGRACJA_PLIK:-supabase/migrations/20261260_jedzenie_zgoda_trenera.sql}"
WYC="${JZGODA_WYC_PLIK:-supabase/migrations/20261260_WYCOFANIE_jedzenie_zgoda_trenera.sql}"
{ echo 'begin;'
  if [ "${JZGODA_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${JZGODA_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${JZGODA_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/jedzenie-zgoda-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ZGODY ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ZGODY ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
