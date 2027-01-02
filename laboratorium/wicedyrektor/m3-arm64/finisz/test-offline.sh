#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'python3 -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$tmp"' EXIT
(cd "$ONE" && node --input-type=module - "$tmp") <finisz/fixtures.mjs
python3 finisz/test-offline.py "$1" "$tmp"/sample.{fit,tcx,gpx}
