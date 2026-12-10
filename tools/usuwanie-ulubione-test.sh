#!/usr/bin/env bash
# Test 20261267 (delete_my_account kasuje przepisy_ulubione) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# UKU_Z_MIGRACJA=1 dokłada niewdrożoną migrację; UKU_Z_WYCOFANIEM=1 (z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL K2).
# UKU_CYKL=1 (z UKU_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: ZIELONY.
# UKU_WYCOFANIE_DWA=1: migracja i wycofanie dwa razy, drugie ma ODMÓWIĆ. UKU_STRAZNIK=1: funkcja zmieniona przed migracją, migracja ma ODMÓWIĆ (md5).
# UKU_ROUNDTRIP=1: migracja i wycofanie dają funkcję o tym samym md5 co przed zmianą.
# UKU_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${UKU_MIGRACJA_PLIK:-supabase/migrations/20261267_usuwanie_konta_ulubione.sql}"
WYC="supabase/migrations/20261267_WYCOFANIE_usuwanie_konta_ulubione.sql"
SBQ() { supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true; }
if [ "${UKU_WYCOFANIE_DWA:-0}" = "1" ]; then
  { echo 'begin;'; wytnij "$MIG"; wytnij "$WYC"; wytnij "$WYC"; echo 'rollback;'; } > "$TMP"
  OUT="$(SBQ)"
  echo "$OUT" | grep -o 'wycofanie 20261267: w delete_my_account nie ma dokładnie jednej linii' | head -1
  echo "$OUT" | grep -q 'wycofanie 20261267: w delete_my_account nie ma dokładnie jednej linii' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
if [ "${UKU_STRAZNIK:-0}" = "1" ]; then
  { echo 'begin;'
    echo "do \$z\$ begin execute replace(pg_get_functiondef('public.delete_my_account()'::regprocedure), 'v_email      text;', 'v_email      text; v_x int;'); end \$z\$;"
    wytnij "$MIG"; echo 'rollback;'; } > "$TMP"
  OUT="$(SBQ)"
  echo "$OUT" | grep -o '20261267: definicja delete_my_account inna' | head -1
  echo "$OUT" | grep -q '20261267: definicja delete_my_account inna' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
if [ "${UKU_ROUNDTRIP:-0}" = "1" ]; then
  { echo 'begin;'; wytnij "$MIG"; wytnij "$WYC"
    echo "do \$z\$ begin if md5(pg_get_functiondef('public.delete_my_account()'::regprocedure)) = 'a72c401b22cbe5d5839084e4fe59474c' then raise exception 'ROUNDTRIP ZGODNY: md5 po wycofaniu = md5 przed migracja'; else raise exception 'ROUNDTRIP ROZNY'; end if; end \$z\$;"; echo 'rollback;'; } > "$TMP"
  OUT="$(SBQ)"; echo "$OUT" | grep -o 'ROUNDTRIP [A-Z]*' | head -1; echo "$OUT" | grep -q 'ROUNDTRIP ZGODNY'; exit $?
fi
{ echo 'begin;'
  if [ "${UKU_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${UKU_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; fi
  if [ "${UKU_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/usuwanie-ulubione-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(SBQ)"
echo "$OUT" | grep -o 'TESTY USUWANIE ULUBIONE ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY USUWANIE ULUBIONE ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
