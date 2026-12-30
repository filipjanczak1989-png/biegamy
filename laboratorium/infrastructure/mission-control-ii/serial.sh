#!/bin/bash
# Dziesięć grup po kolei, jedno aktywne zestawienie, bez modyfikacji aplikacji.
set -euo pipefail
h=$(realpath "$1")
r=$(realpath "$2")
cd "$(dirname "$0")"
python3 - "$h" <<'PY'
import sys,pathlib
s=pathlib.Path('bench.mjs').read_text()
s=s.replace("['only','idle','mixed','backup']","['mixed']").replace("Array.from({length:10},(_,k)=>call(500+k,", "Array.from({length:1},()=>call(500+j%10,").replace("j%2?","Math.floor(j/10)%2?")
pathlib.Path(sys.argv[1]+'/serial.mjs').write_text(s)
PY
node "$h/serial.mjs" "$h" "$(cat "$r/annual")" N 10 "$r/serial-"
