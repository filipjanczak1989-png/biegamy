#!/usr/bin/env bash
# K2: ile treningów mogło zniknąć przy imporcie z zegarka (tylko odczyt; transakcja read only zakończona rollback). Same liczby, bez kont i dat.
#   bash tools/k2-skala.sh
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$(pwd -W 2>/dev/null || pwd)/tools/k2-skala.sql" 2>&1)" || true
printf '%s' "$OUT" | "$(command -v node.exe || command -v node)" tools/k2-skala.cjs   # przy błędzie: sam powód i kod 1, bez treści odpowiedzi
