#!/usr/bin/env bash
# GŁOS CZESŁAWA (blizna 616): testy po skutku migracji 20261278_czeslaw_glos_kubelek.sql i jej wycofania, w transakcjach na bazie połączonej, ZAWSZE wycofanych.
# Przed wdrożeniem: CZGLOS_Z_MIGRACJA=1 (migracja wchodzi w transakcji, dwa razy: sprawdza ponowne zastosowanie). Po wdrożeniu bez zmiennej.
# Plik próbny w kubełku powstaje tylko w transakcji. Test kończy się wyjątkiem z wynikiem (db query nie pokazuje notice), więc nic nie zostaje.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG="${CZGLOS_MIGRACJA_PLIK:-supabase/migrations/20261278_czeslaw_glos_kubelek.sql}"
WYC=supabase/migrations/20261278_WYCOFANIE_czeslaw_glos_kubelek.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d'; }
uruchom() {
  local ok="$1"
  OUT="$(${CZGLOS_PSQL:-supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f} "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o "$ok[^\"\\]*\|FAIL[^\"\\]*\|ERROR:[^\"\\]*" | head -3 || true
  echo "$OUT" | grep -q "$ok" || { echo "$OUT" | tail -5; exit 1; }
}
# A. po skutku migracji (także po drugim zastosowaniu)
{ echo 'begin;'
  if [ "${CZGLOS_Z_MIGRACJA:-0}" = 1 ]; then bez_tx "$MIG"; bez_tx "$MIG"; fi
  tr -d '\r' < tools/czeslaw-glos-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY GLOSU CZESLAWA ZIELONE'
# B. po wycofaniu pustego kubełka (migracja, wycofanie)
{ echo 'begin;'
  bez_tx "$MIG"
  bez_tx "$WYC"
  echo "select set_config('test.wycofane', '1', true);"
  tr -d '\r' < tools/czeslaw-glos-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY WYCOFANIA GLOSU CZESLAWA ZIELONE'
# C. wycofanie przy niepustym kubełku ODMAWIA
{ echo 'begin;'
  bez_tx "$MIG"
  echo "select set_config('storage.allow_delete_query', 'true', true);"
  echo "insert into storage.objects (bucket_id, name) values ('czeslaw-glos', 'elevenlabs/proba-616.mp3');"
  bez_tx "$WYC"
  echo 'rollback;'; } > "$TMP"
uruchom 'wycofanie 20261278: w kubełku czeslaw-glos są pliki'
echo "CZESLAW-GLOS: A, B, C zielone"
