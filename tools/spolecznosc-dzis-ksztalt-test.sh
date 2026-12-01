#!/usr/bin/env bash
# MAPKI T4c (20261240): testy pola ksztalt w spolecznosc_dzis() w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# SK_Z_MIGRACJA=1 dokłada niewdrożoną migrację (przed wdrożeniem); bez niej test woła funkcję z bazy (po wdrożeniu).
# SK_Z_WYCOFANIEM=1 (razem z SK_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL K1, pola nie ma),
#   a samo wycofanie sprawdza, że funkcja wróciła co do znaku (inaczej ERROR z wycofania).
# Zapisy testowe (bieg, trasa, widoczność i zgoda jednego konta) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${SK_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261240_spolecznosc_dzis_ksztalt.sql; fi
  if [ "${SK_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261240_WYCOFANIE_spolecznosc_dzis_ksztalt.sql; fi
  cat tools/spolecznosc-dzis-ksztalt-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY KSZTALTU W KAFLU ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY KSZTALTU W KAFLU ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
