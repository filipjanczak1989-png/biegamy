#!/usr/bin/env bash
# Strażnik odznak sezonowych (20261241): testy w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# OS_Z_MIGRACJA=1 dokłada niewdrożoną migrację (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# OS_Z_WYCOFANIEM=1 (razem z OS_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, wyzwalacza nie ma).
# Wpisy testowe (treningi, odznaki) i odsunięte na czas testu prawdziwe odznaki trzech kont giną albo wracają przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${OS_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261241_odznaki_straznik_sezonowych.sql; fi
  if [ "${OS_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261241_WYCOFANIE_odznaki_straznik_sezonowych.sql; fi
  cat tools/odznaki-sezonowe-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY STRAZNIKA ODZNAK ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY STRAZNIKA ODZNAK ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
