#!/usr/bin/env bash
# DZIENNIK KOSZTÓW (15.12, blizna 613): testy po skutku migracji 20261277_ai_usage_log_tryby.sql i jej wycofania, w transakcjach na bazie połączonej, ZAWSZE wycofanych.
# Przed wdrożeniem: AI_USAGE_TRYBY_Z_MIGRACJA=1 (migracja wchodzi w transakcji, dwa razy: sprawdza ponowne zastosowanie). Po wdrożeniu bez zmiennej.
# Wiersze próbne powstają tylko w transakcji; nic nie jest wypisywane poza wynikiem testów.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG=supabase/migrations/20261277_ai_usage_log_tryby.sql
WYC=supabase/migrations/20261277_WYCOFANIE_ai_usage_log_tryby.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d'; }
uruchom() {
  local ok="$1"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o "$ok[^\"\\]*\|FAIL[^\"\\]*\|ERROR:[^\"\\]*" | head -3 || true
  echo "$OUT" | grep -q "$ok" || { echo "$OUT" | tail -5; exit 1; }
}
# A. po skutku migracji (także po drugim zastosowaniu)
{ echo 'begin;'
  echo 'create temp table _przed as select count(*)::bigint as n from public.ai_usage_log;'
  if [ "${AI_USAGE_TRYBY_Z_MIGRACJA:-0}" = 1 ]; then bez_tx "$MIG"; bez_tx "$MIG"; fi
  tr -d '\r' < tools/ai-usage-tryby-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY DZIENNIKA KOSZTOW ZIELONE'
# B. po wycofaniu (migracja, wiersze próbne w nowych trybach, wycofanie)
{ echo 'begin;'
  echo 'create temp table _przed as select count(*)::bigint as n from public.ai_usage_log;'
  bez_tx "$MIG"
  echo "insert into public.ai_usage_log (athlete_id, mode, tokens_in, tokens_out, model, rodzaj) select u.id, t.m, 1, 1, 'm', case when t.m = 'plan' then 'weekly' end from (select id from auth.users order by created_at limit 1) u, unnest(array['plan','coach_brief','report','czeslaw']) t(m);"
  bez_tx "$WYC"
  tr -d '\r' < tools/ai-usage-tryby-wycofanie-test.sql
  echo 'rollback;'; } > "$TMP"
uruchom 'TESTY WYCOFANIA DZIENNIKA KOSZTOW ZIELONE'
