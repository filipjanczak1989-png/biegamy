#!/usr/bin/env bash
# Test raportu moderacji zdjęć (tools/wpisy-moderacja-raport.sql) na znanych danych, w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Zapytanie raportu jest wycinane z pliku (od „with” do „as raport;”), więc test sprawdza dokładnie ten tekst, który czyta raport.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
ZAPYTANIE="$(sed -n '/^with$/,/^) as raport;$/p' "${RAPORT_PLIK:-tools/wpisy-moderacja-raport.sql}")"
[ -n "$ZAPYTANIE" ] || { echo "FAIL: nie znalazłem zapytania w pliku raportu"; exit 1; }
{ echo 'begin;'
  cat tools/wpisy-moderacja-raport-test.sql
  echo 'create temp table wynik_raportu on commit drop as'
  printf '%s\n' "$ZAPYTANIE"
  cat tools/wpisy-moderacja-raport-test-asercje.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY RAPORTU MODERACJI ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY RAPORTU MODERACJI ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
