#!/bin/bash
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")"
app=$(realpath "$1")
out=$(realpath -m "$2")
sha=4a26efa24c374c6832dfd71c248f0777e93240ae
test "$(git -C "$app" rev-parse HEAD)" = "$sha"
git -C "$app" diff --quiet HEAD -- one
test "$(node -v)" = v24.12.0
mkdir "$out"
mkdir "$out/raw"
node --no-warnings restore.mjs "$app" "$out/restore.jsonl" >"$out/restore.log"
node --no-warnings --test "$app/one/kolejka-raportow.test.mjs" >"$out/queue.log"
python3 cold.py >"$out/cold.log"
(cd ../ready-viii; python3 faults.py "$app" "$(command -v node)") >"$out/vault.log"
python3 cost.py >"$out/cost.csv"
python3 cost.py --reader >"$out/reader.csv"
unset WITHOUT_COPY
for n in 1000 500 100 50 10 2;do
 for y in 5 2 1 0;do
  node --no-warnings bench.mjs "$app" "$out/raw/$n-$y.json" "$n" "$y" >"$out/raw/$n-$y.log"
 done
done
WITHOUT_COPY=1 node --no-warnings bench.mjs "$app" "$out/control500.json" 500 5 >"$out/control.log"
python3 panel.py "$out"
