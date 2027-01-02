#!/bin/bash
set -euo pipefail
dir=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp)
trap 'unlink "$tmp"' EXIT
[[ "$("$ESBUILD" --version)" == 0.25.12 ]]
(cd "$ONE" && "$ESBUILD" --bundle --platform=browser --minify --charset=utf8 <"$dir/offline.js" >"$tmp")
python3 - "$dir/offline.html" "$tmp" "$1" <<'PY'
from pathlib import Path
import sys
a,b,c=map(Path,sys.argv[1:])
assert '</script' not in b.read_text().lower()
c.write_text(a.read_text().replace('/*BUNDLE*/',b.read_text()))
PY
