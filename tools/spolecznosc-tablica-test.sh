#!/usr/bin/env bash
# TABLICA SPOŁECZNOŚCI (E1, migracja 20261234): testy spolecznosc_tablica() i reguły odznak kafla w JEDNEJ transakcji (repeatable read) na bazie
# połączonej, zawsze wycofanej.
# SPT_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261234 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# SPT_Z_WYCOFANIEM=1 (razem z SPT_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (funkcji nie ma),
#   a samo wycofanie sprawdza, że kafel wrócił co do znaku (inaczej ERROR z wycofania).
# Zapisy testowe (imiona, miasta, treningi, zapisy na bieg, wpis organizatora, odznaki, obserwacje) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin isolation level repeatable read;'
  if [ "${SPT_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261234_spolecznosc_tablica.sql; fi
  if [ "${SPT_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261234_WYCOFANIE_spolecznosc_tablica.sql; fi
  cat tools/spolecznosc-tablica-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY SPOLECZNOSC_TABLICA ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY SPOLECZNOSC_TABLICA ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
