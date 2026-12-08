#!/usr/bin/env bash
# Wpisy E1: testy migracji 20261254 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Kolejność: pomocniki i odczyt „przed” (stare funkcje) → migracja → test (porównanie odczytów, funkcje nowe).
# WE1_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261254 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# WE1_Z_WYCOFANIEM=1 (razem z WE1_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, funkcji wpis_dodaj_ze_zdjeciem nie ma).
# WE1_CYKL=1 (razem z WE1_Z_MIGRACJA=1) dokłada po migracji wycofanie i ponownie migrację: test ma być ZIELONY (wycofanie przywraca stan sprzed E1 bez reszt).
# WE1_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe (treningi, wpisy, blokady, pliki w storage.objects, log) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  cat tools/wpisy-e1-test-przed.sql
  if [ "${WE1_Z_MIGRACJA:-0}" = "1" ]; then wytnij "${WE1_MIGRACJA_PLIK:-supabase/migrations/20261254_wpisy_zdjecia_baza.sql}"; fi
  if [ "${WE1_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261254_WYCOFANIE_wpisy_zdjecia_baza.sql; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${WE1_CYKL:-0}" = "1" ]; then wytnij supabase/migrations/20261254_WYCOFANIE_wpisy_zdjecia_baza.sql; wytnij supabase/migrations/20261254_wpisy_zdjecia_baza.sql; fi
  cat tools/wpisy-e1-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY WPISOW E1 ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY WPISOW E1 ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
