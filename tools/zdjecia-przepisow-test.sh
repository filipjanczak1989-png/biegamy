#!/usr/bin/env bash
# Test 20261266 (przepisy_ulubione) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# ZDJ_Z_MIGRACJA=1 dokłada niewdrożoną migrację; ZDJ_Z_WYCOFANIEM=1 (z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL U1).
# ZDJ_CYKL=1 (z ZDJ_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: ZIELONY.
# ZDJ_WYCOFANIE_Z_DANYMI=1 (z ZDJ_Z_MIGRACJA=1): jedna pozycja, potem wycofanie: ma ODMÓWIĆ.
# ZDJ_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${ZDJ_MIGRACJA_PLIK:-supabase/migrations/20261266_przepisy_zdjecia_biblioteka.sql}"
WYC="supabase/migrations/20261266_WYCOFANIE_przepisy_zdjecia_biblioteka.sql"
if [ "${ZDJ_WYCOFANIE_Z_DANYMI:-0}" = "1" ]; then
  { echo 'begin;'; wytnij "$MIG"
    echo "insert into public.recipes (id, title, kcal, zdjecie_sciezka) values ('0aaaaaaa-0000-4000-8000-000000000001', 'TEST', 1, 'biblioteka/0aaaaaaa-0000-4000-8000-000000000001.jpg');"
    wytnij "$WYC"; echo 'rollback;'; } > "$TMP"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o 'wycofanie 20261266: [0-9]* przepisów ma zdjecie_sciezka' | head -1
  echo "$OUT" | grep -q 'wycofanie 20261266: [0-9]* przepisów ma zdjecie_sciezka' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
{ echo 'begin;'
  if [ "${ZDJ_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${ZDJ_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; fi
  if [ "${ZDJ_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/zdjecia-przepisow-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ZDJECIA PRZEPISOW ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ZDJECIA PRZEPISOW ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
