#!/usr/bin/env bash
# Test 20261283 (porządki wellness: waga, ocena snu, VO2max i SpO2 wyzerowane, puste wiersze usunięte) na bazie połączonej, w transakcji ZAWSZE wycofanej.
# Użycie: bash tools/wellness-porzadki-test.sh [tryb]
#   zywa (domyślnie) — baza po wdrożeniu: ZIELONY (przed wdrożeniem CZERWONY na FAIL W1, gdy w bazie są te pola);
#   migracja | pelny — stan przed i cztery wiersze próbne, migracja dwa razy, porównanie: ZIELONY.
# WP_MIGRACJA_PLIK podmienia plik migracji. Wiersze próbne i zmiany giną przy rollback.
# PIPEFAIL: wynik polecenia najpierw do zmiennej, dopasowanie ze zmiennej (żadnego "polecenie | grep -q").
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG="${WP_MIGRACJA_PLIK:-supabase/migrations/20261283_wellness_porzadki.sql}"
TEST=tools/wellness-porzadki-test.sql
PRZED=tools/wellness-porzadki-test-przed.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d'; }
SBQ() { supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true; }
TRYB="${1:-zywa}"
{ echo 'begin;'
  case "$TRYB" in
    zywa) ;;
    migracja|pelny) tr -d '\r' < "$PRZED"; bez_tx "$MIG"; bez_tx "$MIG" ;;
    *) echo "nieznany tryb: $TRYB" >&2; exit 2 ;;
  esac
  tr -d '\r' < "$TEST"
  echo 'rollback;'; } > "$TMP"
OUT="$(SBQ)"
WYNIK="$(grep -o 'TESTY WELLNESS PORZADKI ZIELONE[^"\\]*\|FAIL [^"\\]*\|20261283: [^"\\]*\|ERROR:[^"\\]*' <<< "$OUT" || true)"
sed -n '1,3p' <<< "$WYNIK"
case "$OUT" in *"TESTY WELLNESS PORZADKI ZIELONE"*) exit 0 ;; esac
tail -5 <<< "$OUT"
exit 1
