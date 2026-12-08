#!/usr/bin/env bash
# Wpisy E1b: testy migracji 20261255 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Kolejność: pomocniki i odczyt „przed” (stare odczyty) → migracja → test (porównanie odczytów, pole zdjęcia).
# WE1B_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261255 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# WE1B_Z_WYCOFANIEM=1 (razem z WE1B_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, odczyty bez zmiany 20261255).
# WE1B_CYKL=1 (razem z WE1B_Z_MIGRACJA=1) dokłada po migracji wycofanie i ponownie migrację: test ma być ZIELONY (wycofanie przywraca stan sprzed E1b bez reszt).
# WE1B_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe (treningi, wpisy, blokady, trener, pliki w storage.objects) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  cat tools/wpisy-e1b-test-przed.sql
  if [ "${WE1B_Z_MIGRACJA:-0}" = "1" ]; then wytnij "${WE1B_MIGRACJA_PLIK:-supabase/migrations/20261255_wpisy_zdjecia_odczyt.sql}"; fi
  if [ "${WE1B_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261255_WYCOFANIE_wpisy_zdjecia_odczyt.sql; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${WE1B_CYKL:-0}" = "1" ]; then wytnij supabase/migrations/20261255_WYCOFANIE_wpisy_zdjecia_odczyt.sql; wytnij supabase/migrations/20261255_wpisy_zdjecia_odczyt.sql; fi
  cat tools/wpisy-e1b-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY WPISOW E1B ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY WPISOW E1B ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
