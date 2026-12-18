#!/usr/bin/env bash
# Test 20261281 (delete_my_account kasuje zgody konta i zeruje pola intervals_*) w transakcjach na bazie połączonej, ZAWSZE wycofanych.
# Użycie: bash tools/usuwanie-zgody-test.sh [tryb]
#   zywa (domyślnie) — funkcja w bazie, po wdrożeniu: ZIELONY;
#   migracja         — migracja dwa razy (ponowne zastosowanie), potem test: ZIELONY;
#   wycofanie        — migracja i jej WYCOFANIE, potem test: ma być CZERWONY na FAIL Z1;
#   cykl             — migracja, wycofanie, znowu migracja: ZIELONY;
#   wycofanie_dwa    — migracja i dwa wycofania: drugie ma ODMÓWIĆ;
#   straznik         — funkcja z podwojoną kotwicą przed migracją: migracja ma ODMÓWIĆ;
#   roundtrip        — migracja i wycofanie oddają funkcję o tym samym md5 co przed migracją;
#   pelny            — wszystkie tryby oprócz zywa, po kolei (przed wdrożeniem); kod 0 tylko przy wszystkich zgodnych z oczekiwaniem.
# UZ_MIGRACJA_PLIK podmienia plik migracji. Wiersze próbne powstają tylko w transakcji.
# PIPEFAIL: wynik polecenia najpierw do zmiennej, dopasowanie ze zmiennej (żadnego "polecenie | grep -q").
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG="${UZ_MIGRACJA_PLIK:-supabase/migrations/20261281_usuwanie_konta_zgody_intervals.sql}"
WYC=supabase/migrations/20261281_WYCOFANIE_usuwanie_konta_zgody_intervals.sql
TEST=tools/usuwanie-zgody-test.sql
KOTWICA='UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;'
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d'; }
SBQ() { supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true; }
skladaj() {
  echo 'begin;'
  case "$1" in
    zywa) tr -d '\r' < "$TEST" ;;
    migracja) bez_tx "$MIG"; bez_tx "$MIG"; tr -d '\r' < "$TEST" ;;
    wycofanie) bez_tx "$MIG"; bez_tx "$WYC"; tr -d '\r' < "$TEST" ;;
    cykl) bez_tx "$MIG"; bez_tx "$WYC"; bez_tx "$MIG"; tr -d '\r' < "$TEST" ;;
    wycofanie_dwa) bez_tx "$MIG"; bez_tx "$WYC"; bez_tx "$WYC" ;;
    straznik)
      echo "do \$z\$ begin execute replace(pg_get_functiondef('public.delete_my_account()'::regprocedure), '$KOTWICA', '$KOTWICA $KOTWICA'); end \$z\$;"
      bez_tx "$MIG" ;;
    roundtrip)
      echo "select set_config('test.md5', md5(pg_get_functiondef('public.delete_my_account()'::regprocedure)), true);"
      bez_tx "$MIG"; bez_tx "$WYC"
      echo "do \$z\$ begin if md5(pg_get_functiondef('public.delete_my_account()'::regprocedure)) = current_setting('test.md5') then raise exception 'ROUNDTRIP ZGODNY'; else raise exception 'ROUNDTRIP ROZNY'; end if; end \$z\$;" ;;
    *) echo "nieznany tryb: $1" >&2; exit 2 ;;
  esac
  echo 'rollback;'
}
oczekiwane() {
  case "$1" in
    zywa|migracja|cykl) echo 'TESTY USUWANIE ZGODY ZIELONE' ;;
    wycofanie) echo 'FAIL Z1 ' ;;
    wycofanie_dwa) echo 'wycofanie 20261281: w delete_my_account nie ma dokładnie jednego bloku zgód (0 razy)' ;;
    straznik) echo '20261281: delete_my_account ma inną treść niż znana (kotwica client_errors 2 razy)' ;;
    roundtrip) echo 'ROUNDTRIP ZGODNY' ;;
  esac
}
przebieg() {
  local OUT OCZ WYNIK
  skladaj "$1" > "$TMP"
  OUT="$(SBQ)"
  OCZ="$(oczekiwane "$1")"
  WYNIK="$(grep -o 'TESTY USUWANIE ZGODY ZIELONE[^"\\]*\|FAIL [^"\\]*\|ROUNDTRIP [A-Z]*\|20261281: [^"\\]*\|ERROR:[^"\\]*' <<< "$OUT" || true)"
  case "$OUT" in *"$OCZ"*) echo "$1: zgodnie z oczekiwaniem: $(sed -n '1p' <<< "$WYNIK")"; return 0 ;; esac
  echo "$1: NIEZGODNIE, oczekiwane: $OCZ"
  sed -n '1,3p' <<< "$WYNIK"
  tail -5 <<< "$OUT"
  return 1
}
TRYB="${1:-zywa}"
if [ "$TRYB" = pelny ]; then
  ZLE=0
  for t in migracja wycofanie cykl wycofanie_dwa straznik roundtrip; do przebieg "$t" || ZLE=$((ZLE + 1)); done
  echo "tryby niezgodne z oczekiwaniem: $ZLE"
  [ "$ZLE" -eq 0 ]
  exit $?
fi
przebieg "$TRYB"
