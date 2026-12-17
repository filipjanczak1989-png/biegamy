#!/usr/bin/env bash
# MINIMALNE ZGODY (blizna 634, paczka 627z): testy po skutku migracji 20261280 w JEDNEJ transakcji na bazie połączonej, ZAWSZE wycofanej.
# ZGODY_Z_MIGRACJA=1 dokłada niewdrożoną migrację, dwa razy (sprawdza ponowne zastosowanie); po wdrożeniu test idzie bez zmiennej.
# ZGODY_Z_WYCOFANIEM=1 (razem z ZGODY_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma być CZERWONY na FAIL 0 (brak tabeli i funkcji).
# ZGODY_CYKL=1 (razem z ZGODY_Z_MIGRACJA=1) dokłada wycofanie i ponownie migrację: test ma być ZIELONY.
# Wiersze próbne powstają tylko w transakcji; nic nie jest wypisywane poza wynikiem testów.
# PIPEFAIL: wynik polecenia najpierw do zmiennej, dopasowanie ze zmiennej (żadnego "polecenie | grep -q").
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG=supabase/migrations/20261280_zgody_minimalne.sql
WYC=supabase/migrations/20261280_WYCOFANIE_zgody_minimalne.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d'; }
{ echo 'begin;'
  if [ "${ZGODY_Z_MIGRACJA:-0}" = 1 ]; then bez_tx "$MIG"; bez_tx "$MIG"; fi
  if [ "${ZGODY_Z_WYCOFANIEM:-0}" = 1 ]; then bez_tx "$WYC"; fi
  if [ "${ZGODY_CYKL:-0}" = 1 ]; then bez_tx "$WYC"; bez_tx "$MIG"; fi
  tr -d '\r' < tools/zgody-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
WYNIK="$(grep -o 'TESTY ZGOD ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' <<< "$OUT" || true)"
sed -n '1,3p' <<< "$WYNIK"
case "$OUT" in *"TESTY ZGOD ZIELONE"*) exit 0 ;; esac
tail -5 <<< "$OUT"
exit 1
