#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
app=$(realpath "$1")
out=$(realpath -m "$2")
mkdir "$out"
lab=$(mktemp -d)
trap 'rm -rf -- "$lab"' EXIT
bash prepare.sh "$app" "$lab" >"$out/setup.log" 2>&1
cp "$lab/check.log" "$out/frozen-check.log"
node --no-warnings restore.mjs "$app" "$lab" batch >"$out/batch.log" 2>&1
node --no-warnings watch.mjs "$app" "$lab" >"$out/watch.log" 2>&1
node --no-warnings watch.mjs "$app" "$lab" existing >"$out/existing.log" 2>&1
bash http.sh "$lab" "$out" >"$out/http.log" 2>&1
python3 verify.py "$out" "$lab/rc37"
