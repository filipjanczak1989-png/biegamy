#!/usr/bin/env bash
# Wpisy: raport zgłoszeń wpisów i komentarzy z ostatnich 7 dni (tylko odczyt; transakcja read only zakończona rollback). Bez id kont i e-maili.
#   bash tools/wpisy-zgloszenia-raport.sh
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$(pwd -W 2>/dev/null || pwd)/tools/wpisy-zgloszenia-raport.sql" 2>/dev/null)"
printf '%s' "$OUT" | node.exe tools/wpisy-zgloszenia-raport.cjs
