#!/usr/bin/env bash
# Jedzenie, kubełek przepisy-zdjecia: testy migracji 20261262 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# PZDJ_Z_MIGRACJA=1 dokłada niewdrożoną migrację (jeśli 20261261 nie jest jeszcze w bazie, dokłada ją przed nią: PZDJ_Z_261=1,
#   plik z PZDJ_261_PLIK albo z tego repo). PZDJ_Z_WYCOFANIEM=1 (razem z migracją) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL 0).
# PZDJ_CYKL=1 (razem z PZDJ_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: test ma być ZIELONY.
# PZDJ_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${PZDJ_MIGRACJA_PLIK:-supabase/migrations/20261262_przepisy_zdjecia_kubelek.sql}"
WYC=supabase/migrations/20261262_WYCOFANIE_przepisy_zdjecia_kubelek.sql
P261="${PZDJ_261_PLIK:-supabase/migrations/20261261_przepisy_reczne.sql}"
WYC="${PZDJ_WYC_PLIK:-$WYC}"
if [ "${PZDJ_WYCOFANIE_Z_PLIKAMI:-0}" = "1" ]; then
  # wycofanie przy niepustym kubełku ma ODMÓWIĆ (nic nie kasuje po cichu); kończy się wycofaną transakcją
  { echo 'begin;'; if [ "${PZDJ_Z_261:-0}" = "1" ]; then wytnij "$P261"; fi; wytnij "$MIG"
    echo "select set_config('storage.allow_delete_query', 'true', true);"
    echo "insert into storage.objects (bucket_id, name) values ('przepisy-zdjecia', 'test-a.jpg');"
    wytnij "$WYC"; echo 'rollback;'; } > "$TMP"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o 'wycofanie 20261262: w kubełku przepisy-zdjecia są pliki' | head -1
  echo "$OUT" | grep -q 'wycofanie 20261262: w kubełku przepisy-zdjecia są pliki' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
{ echo 'begin;'
  if [ "${PZDJ_Z_261:-0}" = "1" ]; then wytnij "$P261"; fi
  if [ "${PZDJ_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${PZDJ_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${PZDJ_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/przepisy-zdjecia-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ZDJEC PRZEPISOW ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ZDJEC PRZEPISOW ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
