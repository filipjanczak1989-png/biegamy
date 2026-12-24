#!/usr/bin/env bash
# Test 20261290 (delete_my_account kasuje dane społeczności) w transakcjach ZAWSZE wycofanych.
# Użycie: bash tools/usuwanie-spolecznosc-test.sh [tryb]
#   lokalnie         — BEZ PRODUKCJI: wszystkie tryby z „pelny” na bazie lokalnej z atrapą (tools/usuwanie-spolecznosc-atrapa.sql, dane sztuczne).
#                      Adres bazy w BM_PG_LOKALNA (np. "postgresql://localhost:5432/postgres?user=postgres"); potrzebny psql i PostgreSQL 14+.
#   zywa (domyślnie) — funkcja w bazie połączonej, po wdrożeniu: ZIELONY;
#   migracja         — migracja dwa razy (ponowne zastosowanie), potem test: ZIELONY;
#   wycofanie        — migracja i jej WYCOFANIE, potem test: ma być CZERWONY na FAIL S1;
#   cykl             — migracja, wycofanie, znowu migracja: ZIELONY;
#   wycofanie_dwa    — migracja i dwa wycofania: drugie ma ODMÓWIĆ;
#   straznik         — funkcja z podwojoną kotwicą przed migracją: migracja ma ODMÓWIĆ;
#   roundtrip        — migracja i wycofanie oddają funkcję o tym samym md5 co przed migracją;
#   bez_migracji     — sam test na funkcji sprzed migracji: ma być CZERWONY na FAIL S1 (dowód, że test widzi lukę);
#   pelny            — wszystkie tryby oprócz zywa, po kolei (przed wdrożeniem); kod 0 tylko przy wszystkich zgodnych z oczekiwaniem.
# US_MIGRACJA_PLIK podmienia plik migracji. Wiersze próbne powstają tylko w transakcji.
# PIPEFAIL: wynik polecenia najpierw do zmiennej, dopasowanie ze zmiennej (żadnego "polecenie | grep -q").
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG="${US_MIGRACJA_PLIK:-supabase/migrations/20261290_usuwanie_konta_spolecznosc.sql}"
WYC=supabase/migrations/20261290_WYCOFANIE_usuwanie_konta_spolecznosc.sql
TEST=tools/usuwanie-spolecznosc-test.sql
ATRAPA=tools/usuwanie-spolecznosc-atrapa.sql
KOTWICA='UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;'
LOKALNIE=0
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d'; }
SBQ() {
  if [ "$LOKALNIE" -eq 1 ]; then psql "$BM_PG_LOKALNA" -X -q -v ON_ERROR_STOP=1 -f "$TMP" 2>&1 || true
  else supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true; fi
}
skladaj() {
  echo 'begin;'
  if [ "$LOKALNIE" -eq 1 ]; then tr -d '\r' < "$ATRAPA"; fi
  case "$1" in
    zywa|bez_migracji) tr -d '\r' < "$TEST" ;;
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
    zywa|migracja|cykl) echo 'TESTY USUWANIE SPOLECZNOSC ZIELONE' ;;
    wycofanie|bez_migracji) echo 'FAIL S1 ' ;;
    wycofanie_dwa) echo 'wycofanie 20261290: w delete_my_account nie ma dokładnie jednego bloku społeczności (0 razy)' ;;
    straznik) echo '20261290: delete_my_account ma inną treść niż znana (kotwica client_errors 2 razy)' ;;
    roundtrip) echo 'ROUNDTRIP ZGODNY' ;;
  esac
}
przebieg() {
  local OUT OCZ WYNIK
  skladaj "$1" > "$TMP"
  OUT="$(SBQ)"
  OCZ="$(oczekiwane "$1")"
  WYNIK="$(grep -o 'TESTY USUWANIE SPOLECZNOSC ZIELONE[^"\\]*\|FAIL [^"\\]*\|ROUNDTRIP [A-Z]*\|20261290: [^"\\]*\|ERROR:[^"\\]*' <<< "$OUT" || true)"
  case "$OUT" in *"$OCZ"*) echo "$1: zgodnie z oczekiwaniem: $(sed -n '$p' <<< "$WYNIK")"; return 0 ;; esac
  echo "$1: NIEZGODNIE, oczekiwane: $OCZ"
  sed -n '1,3p' <<< "$WYNIK"
  tail -5 <<< "$OUT"
  return 1
}
wszystkie() {
  local ZLE=0 t
  for t in bez_migracji migracja wycofanie cykl wycofanie_dwa straznik roundtrip; do przebieg "$t" || ZLE=$((ZLE + 1)); done
  echo "tryby niezgodne z oczekiwaniem: $ZLE"
  [ "$ZLE" -eq 0 ]
}
TRYB="${1:-zywa}"
if [ "$TRYB" = lokalnie ]; then
  : "${BM_PG_LOKALNA:?ustaw BM_PG_LOKALNA na adres LOKALNEJ bazy PostgreSQL (nie produkcji)}"
  case "$BM_PG_LOKALNA" in *supabase.co*|*supabase.com*|*pooler*) echo "BM_PG_LOKALNA wskazuje bazę Supabase; tryb lokalnie działa tylko na bazie lokalnej" >&2; exit 2 ;; esac
  LOKALNIE=1
  wszystkie; exit $?
fi
if [ "$TRYB" = pelny ]; then wszystkie; exit $?; fi
przebieg "$TRYB"
