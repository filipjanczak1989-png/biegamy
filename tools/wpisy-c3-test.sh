#!/usr/bin/env bash
# Wpisy C3: testy migracji 20261252 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Kolejność: pomocniki i odczyt „przed” (stare funkcje) → migracja → test (porównanie odczytów, funkcje nowe).
# WC3_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261252 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# WC3_Z_WYCOFANIEM=1 (razem z WC3_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, nowych funkcji nie ma).
# WC3_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe (treningi, wpisy, blokady) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  cat tools/wpisy-c3-test-przed.sql
  if [ "${WC3_Z_MIGRACJA:-0}" = "1" ]; then wytnij "${WC3_MIGRACJA_PLIK:-supabase/migrations/20261252_blokada_poza_tablica.sql}"; fi
  if [ "${WC3_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261252_WYCOFANIE_blokada_poza_tablica.sql; echo "select set_config('test.wycofane', '1', true);"; fi
  cat tools/wpisy-c3-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY WPISOW C3 ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY WPISOW C3 ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
