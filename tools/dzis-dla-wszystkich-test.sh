#!/usr/bin/env bash
# NOWE DZIŚ DLA WSZYSTKICH (20261245, 2.12): test po skutku w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Przed wdrożeniem: DZIS_WSZYSCY_Z_MIGRACJA=1 (migracja w tej samej transakcji). Zawsze potem prawdziwy plik WYCOFANIA i sprawdzenie powrotu
# (też wycofane). Nie wypisuje kont. Zielone = komunikat „TESTY DZIŚ DLA WSZYSTKICH ZIELONE” (wyjątek kończy i cofa transakcję).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
bez_transakcji() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' -e '/^select .* as wynik;$/d'; }
{ echo 'begin;'
  if [ "${DZIS_WSZYSCY_Z_MIGRACJA:-0}" = 1 ]; then bez_transakcji supabase/migrations/20261245_dzis_nowe_dla_wszystkich.sql; fi
  tr -d '\r' < tools/dzis-dla-wszystkich-test.sql
  bez_transakcji supabase/migrations/20261245_WYCOFANIE_dzis_nowe_dla_wszystkich.sql
  tr -d '\r' < tools/dzis-dla-wszystkich-test-po-wycofaniu.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY DZIŚ DLA WSZYSTKICH ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY DZIŚ DLA WSZYSTKICH ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
