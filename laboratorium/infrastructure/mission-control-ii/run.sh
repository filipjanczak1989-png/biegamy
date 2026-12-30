#!/bin/bash
# Linux, Node 24.22.3, Python 3.11+. Osobne laboratorium, bez sieci poza loopback.
set -euo pipefail
umask 077
[[ ${LAB_OFFLINE:-} = YES && $(uname) = Linux && $(node -v) = v24.22.3 ]] || { echo 'Wymagane izolowane laboratorium i właściwy Node'; exit 2; }
src=$(realpath "$(dirname "$0")")
repo=$(realpath "${1:?kopia Git}")
r=$(mktemp -d)
export TMPDIR="$r/tmp"
mkdir "$TMPDIR" "$r/season"
echo "Prywatny katalog roboczy $r"
code=6a4315e289ae2a9e2dde44dfd549f31049bbfd1f
rc=567ec030d1c8d6cbd2d81593241dbcc6b559ab21
git -C "$repo" archive "$code" |tar xf - -C "$r"
git -C "$repo" archive "$rc" laboratorium/wicedyrektor/rc26|tar xf - -C "$r"
h=$r/laboratorium/wicedyrektor/rc26
cd "$h"
sha256sum --quiet -c SHA256SUMS
node verify.mjs
export RC24="$r/season" BASE="$r/annual"
cp ledger.csv orig.csv
node season.mjs
cmp ledger.csv orig.csv
node records.mjs
node clock.mjs
sed '/const dir=mkdtempSync/a writeFileSync(process.env.BASE,dir)' run.mjs >run-local.mjs
node run-local.mjs
node verify.mjs
cd "$src"
node bench.mjs "$h" seed N 1 "$r/fresh"
node bench.mjs "$h" "$(cat "$r/fresh")" NABCD 10 "$r/fresh-"
node bench.mjs "$h" "$(cat "$r/annual")" NABCD 10 "$r/year-"
bash pair.sh "$h" "$r"
bash reuse.sh "$h" "$r"
bash serial.sh "$h" "$r"
python3 -IB faults.py "$RC24/klub.sqlite"
python3 -IB stats.py "$r" >"$r/stats.csv"
python3 -IB growth.py >"$r/growth.csv"
echo "Tylko do użytku lokalnego. Po odbiorze zniszcz warstwę VM wraz z bazami. $r"
