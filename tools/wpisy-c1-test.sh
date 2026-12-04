#!/usr/bin/env bash
# Wpisy C1: testy migracji 20261250 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# WC_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261250 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# WC_Z_WYCOFANIEM=1 (razem z WC_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, funkcji i tabel nie ma).
# Zmiany testowe (treningi, daty kont, wpisy) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  echo "create temp table _wc_przed on commit drop as select md5(coalesce(string_agg(o.name, ',' order by o.name), '')) as h from storage.objects o where o.bucket_id = 'profile-posts';"
  if [ "${WC_Z_MIGRACJA:-0}" = "1" ]; then wytnij "${WC_MIGRACJA_PLIK:-supabase/migrations/20261250_wpisy_dane_i_bezpieczenstwo.sql}"; fi
  if [ "${WC_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261250_WYCOFANIE_wpisy_dane_i_bezpieczenstwo.sql; echo "select set_config('test.wycofane', '1', true);"; fi
  cat tools/wpisy-c1-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY WPISOW C1 ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY WPISOW C1 ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
