#!/usr/bin/env bash
# Wizytówka relacji (blizna-642): test migracji 20261285 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# WWR_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261285 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# WWR_Z_WYCOFANIEM=1 (razem z WWR_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, funkcji nie ma).
# WWR_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Dane testowe (friendships, blokady) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${WWR_Z_MIGRACJA:-0}" = "1" ]; then wytnij "${WWR_MIGRACJA_PLIK:-supabase/migrations/20261285_wizytowka_relacji.sql}"; fi
  if [ "${WWR_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261285_WYCOFANIE_wizytowka_relacji.sql; fi
  cat tools/wizytowka-relacji-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
grep -o 'TESTY WIZYTOWKI RELACJI ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' <<<"$OUT" | head -3 || true
grep -q 'TESTY WIZYTOWKI RELACJI ZIELONE' <<<"$OUT" || { echo "$OUT" | tail -5; exit 1; }
