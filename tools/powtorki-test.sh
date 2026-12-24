#!/usr/bin/env bash
# POWTÓRKI (blizna 641): testy po skutku migracji 20261285 w JEDNEJ transakcji na bazie połączonej, ZAWSZE wycofanej.
# POWTORKI_Z_MIGRACJA=1 dokłada niewdrożoną migrację, dwa razy (sprawdza ponowne zastosowanie); po wdrożeniu test idzie bez zmiennej.
# POWTORKI_Z_WYCOFANIEM=1 (razem z POWTORKI_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma być CZERWONY na FAIL 0.
# Dodaje dwóm kontom próbne treningi tylko w transakcji. Prawdziwych nie czyta i nie wypisuje.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
MIG=supabase/migrations/20261285_powtorki_treningow.sql
WYC=supabase/migrations/20261285_WYCOFANIE_powtorki_treningow.sql
bez_tx() { tr -d '\r' < "$1" | sed -e '/^begin;$/d' -e '/^commit;$/d'; }
{ echo 'begin;'
  if [ "${POWTORKI_Z_MIGRACJA:-0}" = 1 ]; then bez_tx "$MIG"; bez_tx "$MIG"; fi
  if [ "${POWTORKI_Z_WYCOFANIEM:-0}" = 1 ]; then bez_tx "$WYC"; fi
  tr -d '\r' < tools/powtorki-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
WYNIK="$(grep -o 'TESTY POWTOREK ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' <<< "$OUT" || true)"
[ -z "$WYNIK" ] || sed -n '1,3p' <<< "$WYNIK"
case "$OUT" in *"TESTY POWTOREK ZIELONE"*) exit 0 ;; esac
[ -n "$WYNIK" ] || echo "Baza nie podała wyniku testu (${#OUT} znaków odpowiedzi). Treści nie pokazujemy, bo mogą w niej być dane zawodników."
exit 1
