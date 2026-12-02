#!/usr/bin/env bash
# SPOŁECZNOŚĆ W NOWYM DZIŚ (K1: 20261228, reguła odznak: 20261234, awatar i odznaki: 20261237): testy spolecznosc_dzis() w JEDNEJ transakcji
# na bazie połączonej, zawsze wycofanej.
# SD_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261237 (przed wdrożeniem; 20261234 jest już w bazie); bez niej test woła funkcję z bazy (po wdrożeniu).
# SD_Z_WYCOFANIEM=1 (razem z SD_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (stary kształt odpowiedzi),
#   a samo wycofanie sprawdza, że funkcja wróciła co do znaku (inaczej ERROR z wycofania).
# Odczyt i zapisy testowe (imiona, miasta, biegi, odznaki, plik miniatury pięciu kont) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${SD_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261237_spolecznosc_dzis_awatar_odznaki.sql; fi
  if [ "${SD_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261237_WYCOFANIE_spolecznosc_dzis_awatar_odznaki.sql; fi
  # SD_Z_KSZTALT=1 dokłada niewdrożoną migrację 20261240 (pole ksztalt): ten test ma przejść także na nowej wersji funkcji
  if [ "${SD_Z_KSZTALT:-0}" = "1" ]; then wytnij supabase/migrations/20261240_spolecznosc_dzis_ksztalt.sql; fi
  # SD_Z_DLA48=1 dokłada niewdrożoną migrację 20261248 (kafel woła spolecznosc_imie: Ktoś z BiegaMy); test ma przejść na obu wersjach
  if [ "${SD_Z_DLA48:-0}" = "1" ]; then wytnij supabase/migrations/20261248_spolecznosc_dla_ciebie_48h.sql; fi
  cat tools/spolecznosc-dzis-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY SPOLECZNOSC_DZIS ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY SPOLECZNOSC_DZIS ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
