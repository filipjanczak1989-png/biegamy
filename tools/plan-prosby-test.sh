#!/usr/bin/env bash
# Prośby o zmianę planu (20261274): testy w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# PP_Z_MIGRACJA=1 dokłada niewdrożoną migrację (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# PP_Z_WYCOFANIEM=1 (razem z PP_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE i sprawdza, że po prośbach nie zostało nic
# (wynik: „WYCOFANIE ZIELONE”). Treningi testowe, prośby i powiadomienia giną przy rollback; nic nie wychodzi na zewnątrz.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  echo "create temp table _pp_przed on commit drop as select (select md5(replace(prosrc, E'\\r\\n', E'\\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_edytuj') edytuj, (select md5(replace(prosrc, E'\\r\\n', E'\\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_odpusc') odpusc, (select md5(replace(prosrc, E'\\r\\n', E'\\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_cofnij') cofnij, (select md5(replace(prosrc, E'\\r\\n', E'\\n')) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'delete_my_account') konto;"
  if [ "${PP_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261274_plan_prosby.sql; fi
  if [ "${PP_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261274_WYCOFANIE_plan_prosby.sql; cat tools/plan-prosby-wycofanie-test.sql; else cat tools/plan-prosby-test.sql; fi
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY PROSB ZIELONE[^"\\]*\|WYCOFANIE ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY PROSB ZIELONE\|WYCOFANIE ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
