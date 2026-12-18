#!/usr/bin/env bash
# Test 20261282 (training_logs.icu_zrodlo i icu_urzadzenie, strażnik pól trenera) w transakcjach na bazie połączonej, ZAWSZE wycofanych.
# Użycie: bash tools/zrodlo-zegarka-test.sh [tryb]
#   zywa (domyślnie) — baza po wdrożeniu: ZIELONY;
#   migracja         — migracja dwa razy (ponowne zastosowanie), potem test: ZIELONY;
#   wycofanie        — migracja i jej WYCOFANIE, potem test: ma być CZERWONY na FAIL K1;
#   cykl             — migracja, wycofanie, znowu migracja: ZIELONY;
#   wycofanie_dwa    — migracja i dwa wycofania: drugie ma ODMÓWIĆ;
#   straznik         — strażnik z podwojoną kotwicą przed migracją: migracja ma ODMÓWIĆ;
#   roundtrip        — migracja i wycofanie oddają strażnika o tym samym md5 co przed migracją;
#   pelny            — wszystkie tryby oprócz zywa, po kolei (przed wdrożeniem); kod 0 tylko przy wszystkich zgodnych z oczekiwaniem.
# ZZ_MIGRACJA_PLIK podmienia plik migracji. Zmiany próbne powstają tylko w transakcji.
# PIPEFAIL: wynik polecenia najpierw do zmiennej, dopasowanie ze zmiennej (żadnego "polecenie | grep -q").
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG="${ZZ_MIGRACJA_PLIK:-supabase/migrations/20261282_treningi_zrodlo_urzadzenie.sql}"
WYC=supabase/migrations/20261282_WYCOFANIE_treningi_zrodlo_urzadzenie.sql
TEST=tools/zrodlo-zegarka-test.sql
KOTWICA="if new.planned_training_id is distinct from old.planned_training_id then zmienione := array_append(zmienione, ''planned_training_id''); end if;"
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d'; }
SBQ() { supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true; }
STRAZ="pg_get_functiondef('public.training_logs_guard_coach_fields()'::regprocedure)"
skladaj() {
  echo 'begin;'
  case "$1" in
    zywa) tr -d '\r' < "$TEST" ;;
    migracja) bez_tx "$MIG"; bez_tx "$MIG"; tr -d '\r' < "$TEST" ;;
    wycofanie) bez_tx "$MIG"; bez_tx "$WYC"; tr -d '\r' < "$TEST" ;;
    cykl) bez_tx "$MIG"; bez_tx "$WYC"; bez_tx "$MIG"; tr -d '\r' < "$TEST" ;;
    wycofanie_dwa) bez_tx "$MIG"; bez_tx "$WYC"; bez_tx "$WYC" ;;
    straznik)
      echo "do \$z\$ begin execute replace($STRAZ, '$KOTWICA', '$KOTWICA $KOTWICA'); end \$z\$;"
      bez_tx "$MIG" ;;
    roundtrip)
      echo "select set_config('test.md5', md5($STRAZ), true);"
      bez_tx "$MIG"; bez_tx "$WYC"
      echo "do \$z\$ begin if md5($STRAZ) = current_setting('test.md5') and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'training_logs' and column_name in ('icu_zrodlo', 'icu_urzadzenie')) then raise exception 'ROUNDTRIP ZGODNY'; else raise exception 'ROUNDTRIP ROZNY'; end if; end \$z\$;" ;;
    *) echo "nieznany tryb: $1" >&2; exit 2 ;;
  esac
  echo 'rollback;'
}
oczekiwane() {
  case "$1" in
    zywa|migracja|cykl) echo 'TESTY ZRODLO ZEGARKA ZIELONE' ;;
    wycofanie) echo 'FAIL K1 ' ;;
    wycofanie_dwa) echo 'wycofanie 20261282: w strażniku pól trenera nie ma dokładnie jednego bloku nowych kolumn (0 razy)' ;;
    straznik) echo '20261282: training_logs_guard_coach_fields ma inną treść niż znana (kotwica planned_training_id 2 razy)' ;;
    roundtrip) echo 'ROUNDTRIP ZGODNY' ;;
  esac
}
przebieg() {
  local OUT OCZ WYNIK
  skladaj "$1" > "$TMP"
  OUT="$(SBQ)"
  OCZ="$(oczekiwane "$1")"
  WYNIK="$(grep -o 'TESTY ZRODLO ZEGARKA ZIELONE[^"\\]*\|FAIL [^"\\]*\|ROUNDTRIP [A-Z]*\|20261282: [^"\\]*\|ERROR:[^"\\]*' <<< "$OUT" || true)"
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
