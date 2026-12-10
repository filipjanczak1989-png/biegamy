#!/usr/bin/env bash
# Jedzenie, przepisy ręczne: testy migracji 20261261 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# JPRZ_Z_MIGRACJA=1 dokłada niewdrożoną migrację; JPRZ_Z_WYCOFANIEM=1 (razem z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL 0, tabeli nie ma).
# JPRZ_CYKL=1 (razem z JPRZ_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: test ma być ZIELONY.
# JPRZ_MIGRACJA_PLIK i JPRZ_WYC_PLIK podmieniają plik migracji i wycofania (narzędzie mutacji). JPRZ_WYCOFANIE_Z_DANYMI=1: wycofanie przy niepustej tabeli ma odmówić.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${JPRZ_MIGRACJA_PLIK:-supabase/migrations/20261261_przepisy_reczne.sql}"
WYC="${JPRZ_WYC_PLIK:-supabase/migrations/20261261_WYCOFANIE_przepisy_reczne.sql}"
if [ "${JPRZ_WYCOFANIE_Z_DANYMI:-0}" = "1" ]; then
  # wycofanie przy niepustej tabeli ma ODMÓWIĆ (nic nie kasuje po cichu); kończy się wycofaną transakcją
  { echo 'begin;'; wytnij "$MIG"; echo "insert into public.przepisy_reczne (tytul) values ('dane');"; wytnij "$WYC"; echo 'rollback;'; } > "$TMP"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o 'wycofanie 20261261: w tabeli przepisy_reczne są przepisy' | head -1
  echo "$OUT" | grep -q 'wycofanie 20261261: w tabeli przepisy_reczne są przepisy' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
{ echo 'begin;'
  if [ "${JPRZ_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${JPRZ_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${JPRZ_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/przepisy-reczne-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY PRZEPISOW ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY PRZEPISOW ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
