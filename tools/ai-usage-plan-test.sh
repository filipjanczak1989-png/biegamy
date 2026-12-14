#!/usr/bin/env bash
# ZUŻYCIE PLANU (14.12, blizna 604): testy po skutku migracji 20261272_ai_usage_log_plan.sql i jej wycofania, w transakcjach na bazie połączonej, ZAWSZE wycofanych.
# Przed wdrożeniem: AI_USAGE_PLAN_Z_MIGRACJA=1 (migracja wchodzi w transakcji). Po wdrożeniu bez zmiennej.
# Wiersze próbne powstają tylko w transakcji; nic nie jest wypisywane poza wynikiem testów.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG=supabase/migrations/20261272_ai_usage_log_plan.sql
WYC=supabase/migrations/20261272_WYCOFANIE_ai_usage_log_plan.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d'; }
uruchom() {
  local ok="$1"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o "$ok[^\"\\]*\|FAIL[^\"\\]*\|ERROR:[^\"\\]*" | head -3 || true
  echo "$OUT" | grep -q "$ok" || { echo "$OUT" | tail -5; exit 1; }
}
# A. po skutku migracji
{ echo 'begin;'
  echo 'create temp table _przed as select count(*)::bigint as n from public.ai_usage_log;'
  if [ "${AI_USAGE_PLAN_Z_MIGRACJA:-0}" = 1 ]; then bez_tx "$MIG"; fi
  tr -d '\r' < tools/ai-usage-plan-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY ZUZYCIA PLANU ZIELONE'
# B. po wycofaniu (migracja, wiersz próbny w trybie plan, wycofanie)
{ echo 'begin;'
  echo 'create temp table _przed as select count(*)::bigint as n from public.ai_usage_log;'
  bez_tx "$MIG"
  echo "insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out, model, rodzaj) select id, 'plan', 1, 1, 'm', 'weekly' from auth.users order by created_at limit 1;"
  bez_tx "$WYC"
  tr -d '\r' < tools/ai-usage-plan-wycofanie-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY WYCOFANIA ZUZYCIA PLANU ZIELONE'
