#!/usr/bin/env bash
# Wpisy C2: testy migracji 20261251 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Kolejność: pomocniki i odczyt „przed” (stare funkcje) → migracja → test (porównanie odczytów, funkcje nowe).
# WC2_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261251 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# WC2_Z_WYCOFANIEM=1 (razem z WC2_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, nowych funkcji nie ma).
# WC2_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe (treningi, wpisy, blokady) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  cat tools/wpisy-c2-test-przed.sql
  if [ "${WC2_Z_MIGRACJA:-0}" = "1" ]; then wytnij "${WC2_MIGRACJA_PLIK:-supabase/migrations/20261251_wpisy_tablica_i_blokady.sql}"; fi
  if [ "${WC2_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261251_WYCOFANIE_wpisy_tablica_i_blokady.sql; echo "select set_config('test.wycofane', '1', true);"; fi
  cat tools/wpisy-c2-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY WPISOW C2 ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY WPISOW C2 ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
