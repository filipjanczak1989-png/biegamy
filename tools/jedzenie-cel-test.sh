#!/usr/bin/env bash
# Jedzenie, cel bez deficytu: testy migracji 20261259 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# JCEL_Z_MIGRACJA=1 dokłada niewdrożoną migrację; JCEL_Z_WYCOFANIEM=1 (razem z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL 0, baza znów przyjmuje deficit).
# JCEL_CYKL=1 (razem z JCEL_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: test ma być ZIELONY.
# JCEL_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${JCEL_MIGRACJA_PLIK:-supabase/migrations/20261259_jedzenie_cel_bez_deficytu.sql}"
WYC=supabase/migrations/20261259_WYCOFANIE_jedzenie_cel_bez_deficytu.sql
{ echo 'begin;'
  echo "select set_config('test.deficit_przed', (select count(*)::text from public.nutrition_profiles where goal = 'deficit'), true);"
  if [ "${JCEL_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${JCEL_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${JCEL_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/jedzenie-cel-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY CEL ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY CEL ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
