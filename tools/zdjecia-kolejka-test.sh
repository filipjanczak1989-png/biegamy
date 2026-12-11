#!/usr/bin/env bash
# Test 20261269 (kolejka zdjęć przepisów) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# ZDK_Z_MIGRACJA=1 dokłada niewdrożoną migrację; ZDK_Z_WYCOFANIEM=1 (z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL U1).
# ZDK_CYKL=1 (z ZDK_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: ZIELONY.
# ZDK_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${ZDK_MIGRACJA_PLIK:-supabase/migrations/20261269_przepisy_zdjecia_kolejka.sql}"
WYC="supabase/migrations/20261269_WYCOFANIE_przepisy_zdjecia_kolejka.sql"
{ echo 'begin;'
  if [ "${ZDK_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${ZDK_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; fi
  if [ "${ZDK_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/zdjecia-kolejka-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ZDJECIA KOLEJKA ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ZDJECIA KOLEJKA ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
