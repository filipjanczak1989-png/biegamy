set -eu
export ONE_147=${ONE_147:?podaj ścieżkę One}
export LAB=${LAB:-$(mktemp -d)}
echo "$LAB"
git -C "$(git rev-parse --show-toplevel)" archive 484fec870f8ee53ebd1bb358fa44abf848214d5f 'wieslaw-lab/*.mjs' 'wieslaw-lab/*.cjs' 'wieslaw-lab/*.js' 'wieslaw-lab/*.json' 'wieslaw-lab/*.html' 'wieslaw-lab/*.css' 'wieslaw-lab/*.svg' 'one/*.mjs' 'js/*.js' 'js/*.mjs' 'supabase/*.mjs' zawodnik.html ':!wieslaw-lab/wyniki'|tar xf - -C "$LAB"
