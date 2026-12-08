#!/usr/bin/env bash
# Wpisy: raport moderacji zdjęć (tylko odczyt; zapytanie w transakcji read only zakończonej rollback). Bez id kont, same liczby.
# Budżet: pierwszy argument albo zmienna MODERACJA_BUDZET_USD (sekret EF nie jest czytelny z bazy ani z CLI, więc podaje się go tu).
#   bash tools/wpisy-moderacja-raport.sh 5
set -euo pipefail
cd "$(dirname "$0")/.."
BUDZET="${1:-${MODERACJA_BUDZET_USD:-}}"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$(pwd -W 2>/dev/null || pwd)/tools/wpisy-moderacja-raport.sql" 2>/dev/null)"
printf '%s' "$OUT" | node.exe tools/wpisy-moderacja-raport.cjs "$BUDZET"
