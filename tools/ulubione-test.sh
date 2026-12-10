#!/usr/bin/env bash
# Test 20261265 (przepisy_ulubione) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# ULU_Z_MIGRACJA=1 dokłada niewdrożoną migrację; ULU_Z_WYCOFANIEM=1 (z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL U1).
# ULU_CYKL=1 (z ULU_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: ZIELONY.
# ULU_WYCOFANIE_Z_DANYMI=1 (z ULU_Z_MIGRACJA=1): jedna pozycja, potem wycofanie: ma ODMÓWIĆ.
# ULU_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${ULU_MIGRACJA_PLIK:-supabase/migrations/20261265_przepisy_ulubione.sql}"
WYC="supabase/migrations/20261265_WYCOFANIE_przepisy_ulubione.sql"
if [ "${ULU_WYCOFANIE_Z_DANYMI:-0}" = "1" ]; then
  { echo 'begin;'; wytnij "$MIG"
    echo "insert into public.przepisy_ulubione (user_id, rodzaj, przepis_id) select id, 'biblioteka', gen_random_uuid() from auth.users order by created_at limit 1;"
    wytnij "$WYC"; echo 'rollback;'; } > "$TMP"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o 'wycofanie 20261265: w przepisy_ulubione jest [0-9]* pozycji' | head -1
  echo "$OUT" | grep -q 'wycofanie 20261265: w przepisy_ulubione jest' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
{ echo 'begin;'
  if [ "${ULU_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${ULU_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; fi
  if [ "${ULU_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/ulubione-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ULUBIONE ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ULUBIONE ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
