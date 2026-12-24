#!/usr/bin/env bash
# Treningi: raport kandydatów na duble (tylko odczyt; zapytanie w transakcji read only zakończonej rollback). Bez id kont i treningów, same liczby.
#   bash tools/treningi-duble-raport.sh
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$(pwd -W 2>/dev/null || pwd)/tools/treningi-duble-raport.sql" 2>&1)" || true
printf '%s' "$OUT" | node.exe tools/treningi-duble-raport.cjs
