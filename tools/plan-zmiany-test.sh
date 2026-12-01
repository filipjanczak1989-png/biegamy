#!/usr/bin/env bash
# Zmiany planu ze śladem (20261239): testy w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# PZ_Z_MIGRACJA=1 dokłada niewdrożoną migrację (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# PZ_Z_WYCOFANIEM=1 (razem z PZ_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE i sprawdza, że zabezpieczenia wróciły do stanu sprzed migracji
# (wynik: „WYCOFANIE ZIELONE”). Treningi testowe, historia i powiadomienia giną przy rollback; nic nie wychodzi na zewnątrz (pushe też nie:
# wywołania sieciowe z wycofanej transakcji nie są wysyłane).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  echo "create temp table _pz_przed on commit drop as select (select qual from pg_policies where schemaname = 'public' and tablename = 'trainings' and policyname = 'trainings_athlete_delete') polityka, (select md5(replace(prosrc, E'\\r\\n', E'\\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'trainings_guard_coach_plan') straznik;"
  if [ "${PZ_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261239_plan_zmiany.sql; fi
  if [ "${PZ_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261239_WYCOFANIE_plan_zmiany.sql; cat tools/plan-zmiany-wycofanie-test.sql; else cat tools/plan-zmiany-test.sql; fi
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ZMIAN PLANU ZIELONE[^"\\]*\|WYCOFANIE ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ZMIAN PLANU ZIELONE\|WYCOFANIE ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
