#!/usr/bin/env bash
# BÓL DLA TRENERA (14.12, blizna 605): testy po skutku migracji 20261273_bol_powiadomienie_trenera.sql i jej wycofania, w transakcjach na bazie połączonej, ZAWSZE wycofanych.
# Przed wdrożeniem: BOL_TRENER_Z_MIGRACJA=1 (migracja wchodzi w transakcji). Po wdrożeniu bez zmiennej.
# Wiersze próbne i powiadomienia powstają tylko w transakcji (trigger wysyłki pusha wyłączony w niej); nic nie jest wypisywane poza wynikiem testów.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG=supabase/migrations/20261273_bol_powiadomienie_trenera.sql
WYC=supabase/migrations/20261273_WYCOFANIE_bol_powiadomienie_trenera.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d'; }
uruchom() {
  local ok="$1"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o "$ok[^\"\\]*\|FAIL[^\"\\]*\|ERROR:[^\"\\]*" | head -3 || true
  echo "$OUT" | grep -q "$ok" || { echo "$OUT" | tail -5; exit 1; }
}
# A. po skutku migracji
{ echo 'begin;'
  if [ "${BOL_TRENER_Z_MIGRACJA:-0}" = 1 ]; then bez_tx "$MIG"; fi
  tr -d '\r' < tools/bol-trener-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY BOLU DLA TRENERA ZIELONE'
# B. po wycofaniu (migracja, wycofanie)
{ echo 'begin;'
  bez_tx "$MIG"
  bez_tx "$WYC"
  tr -d '\r' < tools/bol-trener-wycofanie-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY WYCOFANIA BOLU DLA TRENERA ZIELONE'
