#!/usr/bin/env bash
# TESTER CZESŁAWA I „ZŁA ODPOWIEDŹ” (blizna 630): testy po skutku migracji 20261279 w JEDNEJ transakcji na bazie połączonej, ZAWSZE wycofanej.
# Przed wdrożeniem: CZTESTER_Z_MIGRACJA=1 (migracja wchodzi w transakcji, dwa razy: sprawdza ponowne zastosowanie). Po wdrożeniu bez zmiennej.
# Wiersze próbne powstają tylko w transakcji; nic nie jest wypisywane poza wynikiem testów.
# PIPEFAIL: wynik polecenia najpierw do zmiennej, dopasowanie ze zmiennej (żadnego "polecenie | grep -q").
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG=supabase/migrations/20261279_czeslaw_tester_zgloszenia.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d'; }
{ echo 'begin;'
  if [ "${CZTESTER_Z_MIGRACJA:-0}" = 1 ]; then bez_tx "$MIG"; bez_tx "$MIG"; fi
  tr -d '\r' < tools/czeslaw-tester-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
WYNIK="$(grep -o 'TESTY TESTERA CZESLAWA ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' <<< "$OUT" || true)"
sed -n '1,3p' <<< "$WYNIK"
case "$OUT" in *"TESTY TESTERA CZESLAWA ZIELONE"*) exit 0 ;; esac
tail -5 <<< "$OUT"
exit 1
