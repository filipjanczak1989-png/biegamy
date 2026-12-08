#!/usr/bin/env bash
# Forma: testy migracji 20261258 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# Kolejność: zapis ciała suma_biegowa sprzed zmian → migracja (z flagą) → test (pomocniki, konta, asercje) w tej samej transakcji.
# FORMA_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261258 (przed wdrożeniem); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# FORMA_Z_WYCOFANIEM=1 (razem z FORMA_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma być CZERWONY na FAIL 0 i podać, czy
#   suma_biegowa wróciła do ciała sprzed migracji (oczekiwane: „suma_biegowa jak przed: tak”; porównanie bez znaków CR, bo produkcja
#   ma ciało zapisane z końcami linii CRLF).
# FORMA_CYKL=1 (razem z FORMA_Z_MIGRACJA=1) dokłada po migracji wycofanie i ponownie migrację: test ma być ZIELONY.
# FORMA_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji). Zmiany testowe (treningi, profile, blokady) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${FORMA_MIGRACJA_PLIK:-supabase/migrations/20261258_forma_statystyki.sql}"
WYC=supabase/migrations/20261258_WYCOFANIE_forma_statystyki.sql
{ echo 'begin;'
  echo "select set_config('test.suma_przed', md5(replace((select p.prosrc from pg_proc p where p.oid = 'public.suma_biegowa(uuid,timestamptz,timestamptz)'::regprocedure), chr(13), '')), true);"
  if [ "${FORMA_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${FORMA_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${FORMA_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/forma-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY FORMY ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY FORMY ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
