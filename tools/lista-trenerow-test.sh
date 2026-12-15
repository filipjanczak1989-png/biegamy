#!/usr/bin/env bash
# LISTA TRENERÓW (14.12, blizna 609): testy po skutku migracji 20261275_lista_trenerow.sql i jej wycofania, w transakcjach na bazie połączonej, ZAWSZE wycofanych.
# Przed wdrożeniem: LISTA_TRENEROW_Z_MIGRACJA=1 (migracja wchodzi w transakcji). Po wdrożeniu bez zmiennej.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG=supabase/migrations/20261275_lista_trenerow.sql
WYC=supabase/migrations/20261275_WYCOFANIE_lista_trenerow.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d'; }
uruchom() {
  local ok="$1"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o "$ok[^\"\\]*\|FAIL[^\"\\]*\|ERROR:[^\"\\]*" | head -3 || true
  echo "$OUT" | grep -q "$ok" || { echo "$OUT" | tail -5; exit 1; }
}
# A. po skutku migracji (także po drugim zastosowaniu: create or replace)
{ echo 'begin;'
  if [ "${LISTA_TRENEROW_Z_MIGRACJA:-0}" = 1 ]; then bez_tx "$MIG"; bez_tx "$MIG"; fi
  tr -d '\r' < tools/lista-trenerow-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY LISTY TRENEROW ZIELONE'
# B. po wycofaniu
{ echo 'begin;'
  bez_tx "$MIG"
  bez_tx "$WYC"
  tr -d '\r' < tools/lista-trenerow-wycofanie-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY WYCOFANIA LISTY TRENEROW ZIELONE'
