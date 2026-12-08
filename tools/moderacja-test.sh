#!/usr/bin/env bash
# Moderacja Społeczności: testy migracji 20261257 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Kolejność: migracja (z flagą) → test (pomocniki, konta, asercje) w tej samej transakcji.
# MOD_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261256 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# MOD_Z_WYCOFANIEM=1 (razem z MOD_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (FAIL 0, funkcji wpis_usun(uuid, text) nie ma).
# MOD_CYKL=1 (razem z MOD_Z_MIGRACJA=1) dokłada po migracji wycofanie i ponownie migrację: test ma być ZIELONY (wycofanie przywraca stan sprzed 20261257 bez reszt).
# MOD_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe (moderatorzy, wpisy, komentarze, dziennik, kolejka, treningi) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin;'
  if [ "${MOD_Z_MIGRACJA:-0}" = "1" ]; then wytnij "${MOD_MIGRACJA_PLIK:-supabase/migrations/20261257_moderacja_spolecznosci.sql}"; fi
  if [ "${MOD_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261257_WYCOFANIE_moderacja_spolecznosci.sql; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${MOD_CYKL:-0}" = "1" ]; then wytnij supabase/migrations/20261257_WYCOFANIE_moderacja_spolecznosci.sql; wytnij supabase/migrations/20261257_moderacja_spolecznosci.sql; fi
  cat tools/moderacja-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY MODERACJI ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY MODERACJI ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
