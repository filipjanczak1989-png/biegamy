#!/usr/bin/env bash
# Test 20261268 (delete_my_account kasuje akcja_filmy_obejrzane, akcja_ukryte, dzis_nowe_konta) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Migracja 20261268 wymaga funkcji po 20261267: gdy w bazie jej jeszcze nie ma (md5 sprzed 20261267), runner dokłada ją sam w transakcji
# (UKR_MIG67 podmienia ścieżkę pliku 20261267, np. z innego worktree podczas prób przed wdrożeniem).
# UKR_Z_MIGRACJA=1 dokłada niewdrożoną migrację; UKR_Z_WYCOFANIEM=1 (z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL R1).
# UKR_CYKL=1 (z UKR_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: ZIELONY.
# UKR_WYCOFANIE_DWA=1: migracja i wycofanie dwa razy, drugie ma ODMÓWIĆ. UKR_STRAZNIK=1: funkcja zmieniona przed migracją, migracja ma ODMÓWIĆ (md5).
# UKR_ROUNDTRIP=1: migracja i wycofanie dają funkcję o tym samym md5 co przed zmianą (po 20261267).
# UKR_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${UKR_MIGRACJA_PLIK:-supabase/migrations/20261268_usuwanie_konta_reszta.sql}"
WYC="supabase/migrations/20261268_WYCOFANIE_usuwanie_konta_reszta.sql"
MIG67="${UKR_MIG67:-supabase/migrations/20261267_usuwanie_konta_ulubione.sql}"
MD5_PO67="8c87a6e02621f87d72e2a1571422b662"
MD5_PO68="2455c37286cda161ced778c04b7d7eca"
MD5_PRZED67="a72c401b22cbe5d5839084e4fe59474c"
SBQ() { supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true; }
echo "select md5(pg_get_functiondef('public.delete_my_account()'::regprocedure)) as md5;" > "$TMP"
MD5_ZYWA="$(SBQ | grep -a -o '"md5": *"[0-9a-f]*"' | grep -o '[0-9a-f]\{32\}' | head -1)"
PRZED67() { if [ "$MD5_ZYWA" = "$MD5_PRZED67" ]; then wytnij "$MIG67"; elif [ "$MD5_ZYWA" != "$MD5_PO67" ] && [ "$MD5_ZYWA" != "$MD5_PO68" ] && [ "${UKR_STRAZNIK:-0}" != "1" ]; then echo "select 'delete_my_account ma nieoczekiwany md5 $MD5_ZYWA' as blad;"; echo "do \$q\$ begin raise exception 'NIEOCZEKIWANY MD5'; end \$q\$;"; fi; }
if [ "${UKR_WYCOFANIE_DWA:-0}" = "1" ]; then
  { echo 'begin;'; PRZED67; wytnij "$MIG"; wytnij "$WYC"; wytnij "$WYC"; echo 'rollback;'; } > "$TMP"
  OUT="$(SBQ)"
  echo "$OUT" | grep -o 'wycofanie 20261268: w delete_my_account nie ma dokładnie jednego bloku' | head -1
  echo "$OUT" | grep -q 'wycofanie 20261268: w delete_my_account nie ma dokładnie jednego bloku' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
if [ "${UKR_STRAZNIK:-0}" = "1" ]; then
  { echo 'begin;'; PRZED67
    echo "do \$z\$ begin execute replace(pg_get_functiondef('public.delete_my_account()'::regprocedure), 'v_email      text;', 'v_email      text; v_x int;'); end \$z\$;"
    wytnij "$MIG"; echo 'rollback;'; } > "$TMP"
  OUT="$(SBQ)"
  echo "$OUT" | grep -o '20261268: definicja delete_my_account inna' | head -1
  echo "$OUT" | grep -q '20261268: definicja delete_my_account inna' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
if [ "${UKR_ROUNDTRIP:-0}" = "1" ]; then
  { echo 'begin;'; PRZED67; wytnij "$MIG"; wytnij "$WYC"
    echo "do \$z\$ begin if md5(pg_get_functiondef('public.delete_my_account()'::regprocedure)) = '$MD5_PO67' then raise exception 'ROUNDTRIP ZGODNY: md5 po wycofaniu = md5 po 20261267'; else raise exception 'ROUNDTRIP ROZNY'; end if; end \$z\$;"; echo 'rollback;'; } > "$TMP"
  OUT="$(SBQ)"; echo "$OUT" | grep -o 'ROUNDTRIP [A-Z]*' | head -1; echo "$OUT" | grep -q 'ROUNDTRIP ZGODNY'; exit $?
fi
{ echo 'begin;'; PRZED67
  if [ "${UKR_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${UKR_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; fi
  if [ "${UKR_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/usuwanie-reszta-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(SBQ)"
echo "$OUT" | grep -o 'TESTY USUWANIE RESZTA ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY USUWANIE RESZTA ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
