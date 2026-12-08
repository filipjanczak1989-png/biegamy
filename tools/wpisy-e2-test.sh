#!/usr/bin/env bash
# Wpisy E2: testy migracji 20261256 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Kolejność: migracja (z flagą) → test (pomocniki, konta, asercje) w tej samej transakcji.
# WE2_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261256 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# WE2_Z_WYCOFANIEM=1 (razem z WE2_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, funkcji wpis_zdjecie_zdejmij nie ma).
# WE2_CYKL=1 (razem z WE2_Z_MIGRACJA=1) dokłada po migracji wycofanie i ponownie migrację: test ma być ZIELONY (wycofanie przywraca stan sprzed E2 bez reszt).
# WE2_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe (treningi, wpisy, pliki w storage.objects, kolejka, cron) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${WE2_Z_MIGRACJA:-0}" = "1" ]; then wytnij "${WE2_MIGRACJA_PLIK:-supabase/migrations/20261256_wpisy_zdjecia_e2.sql}"; fi
  if [ "${WE2_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261256_WYCOFANIE_wpisy_zdjecia_e2.sql; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${WE2_CYKL:-0}" = "1" ]; then wytnij supabase/migrations/20261256_WYCOFANIE_wpisy_zdjecia_e2.sql; wytnij supabase/migrations/20261256_wpisy_zdjecia_e2.sql; fi
  cat tools/wpisy-e2-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY WPISOW E2 ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY WPISOW E2 ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
