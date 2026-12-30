#!/bin/bash
set -euo pipefail
h=$(realpath "$1")
r=$(realpath "$2")
cd "$(dirname "$0")"
# Te same uprawnienia, ten sam tydzień. Pierwsze wywołanie ogrzewa cache.
sed -e 's/j%2?/false?/' -e "s/\['only','idle','mixed','backup'\]/['only','mixed']/" bench.mjs >"$h/reuse.mjs"
node "$h/reuse.mjs" "$h" "$(cat "$r/annual")" N 5 "$r/reuse-"
