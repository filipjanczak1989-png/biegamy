#!/usr/bin/env bash
# Test 20261284 (kasacja kluczy API intervals.icu od 31.12.2026) na bazie połączonej, w transakcjach ZAWSZE wycofanych.
# Użycie: bash tools/klucze-api-test.sh [tryb]
#   zywa (domyślnie) — baza po zastosowaniu 31.12: ZIELONY (wcześniej CZERWONY na FAIL A1, gdy w bazie są klucze);
#   przed_data       — konta próbne, chwila 30.12.2026 23:59:59, migracja: ma ODMÓWIĆ (strażnik daty);
#   po_dacie         — konta próbne, chwila 31.12.2026 00:00:01, migracja dwa razy, test: ZIELONY;
#   pelny            — przed_data i po_dacie po kolei; kod 0 tylko przy obu zgodnych z oczekiwaniem.
# Chwilę podaje ustawienie biegamy.teraz_627b (set_config w tej samej transakcji). KA_MIGRACJA_PLIK podmienia plik migracji.
# PIPEFAIL: wynik polecenia najpierw do zmiennej, dopasowanie ze zmiennej (żadnego "polecenie | grep -q").
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG="${KA_MIGRACJA_PLIK:-supabase/migrations/20261284_intervals_klucze_api_kasacja.sql}"
TEST=tools/klucze-api-test.sql
PRZED=tools/klucze-api-test-przed.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d'; }
SBQ() { supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true; }
chwila() { echo "select set_config('biegamy.teraz_627b', '$1', true);"; }
skladaj() {
  echo 'begin;'
  case "$1" in
    zywa) tr -d '\r' < "$TEST" ;;
    przed_data) tr -d '\r' < "$PRZED"; chwila '2026-12-30 23:59:59+01'; bez_tx "$MIG" ;;
    po_dacie) tr -d '\r' < "$PRZED"; chwila '2026-12-31 00:00:01+01'; bez_tx "$MIG"; bez_tx "$MIG"; tr -d '\r' < "$TEST" ;;
    *) echo "nieznany tryb: $1" >&2; exit 2 ;;
  esac
  echo 'rollback;'
}
oczekiwane() {
  case "$1" in
    zywa|po_dacie) echo 'TESTY KLUCZE API ZIELONE' ;;
    przed_data) echo '20261284: klucze API działają do końca 30.12.2026; migracja od 31.12.2026 00:00 czasu warszawskiego' ;;
  esac
}
przebieg() {
  local OUT OCZ WYNIK
  skladaj "$1" > "$TMP"
  OUT="$(SBQ)"
  OCZ="$(oczekiwane "$1")"
  WYNIK="$(grep -o 'TESTY KLUCZE API ZIELONE[^"\\]*\|FAIL [^"\\]*\|20261284: [^"\\]*\|ERROR:[^"\\]*' <<< "$OUT" || true)"
  case "$OUT" in *"$OCZ"*) echo "$1: zgodnie z oczekiwaniem: $(sed -n '1p' <<< "$WYNIK")"; return 0 ;; esac
  echo "$1: NIEZGODNIE, oczekiwane: $OCZ"
  sed -n '1,3p' <<< "$WYNIK"
  tail -5 <<< "$OUT"
  return 1
}
TRYB="${1:-zywa}"
if [ "$TRYB" = pelny ]; then
  ZLE=0
  for t in przed_data po_dacie; do przebieg "$t" || ZLE=$((ZLE + 1)); done
  echo "tryby niezgodne z oczekiwaniem: $ZLE"
  [ "$ZLE" -eq 0 ]
  exit $?
fi
przebieg "$TRYB"
