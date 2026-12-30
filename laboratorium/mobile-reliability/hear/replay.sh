#!/usr/bin/env bash
# Run from hear in a disposable clone, logs for technical UI are written locally.
set -eu
sha=871b44ffbeca7209ba9b59f69a99fa7d5c2b9c6f
t=$(mktemp -d)
echo "Temporary work directory $t"
git -C ../../.. archive "$sha" wieslaw-lab one js | tar xf - -C "$t"
node "$t/wieslaw-lab/wieslaw-4/pakiet.mjs" "$t/pkg"
d="$t/pkg/wieslaw-lab/wieslaw-4"
node soak.mjs "$t/pkg"
python3 audio.py "$sha" --iv
python3 check.py "$sha" || echo 'Review UI log'
python3 check.py "$sha" --voice || echo 'Review voice log'
python3 alive.py "$d" || echo 'Review Alive cases'
for test in flow combos extra gate; do python3 "$test.py" "$d"; done
for test in ttl boundary; do
  sed '/^if(process.argv/,$d' ../check146/iv/race.mjs | sed "s/account='filip')/account='filip',signal)/;s/method:'POST'/signal,method:'POST'/" >"$t/pkg/$test.mjs"
  cat "$test.mjs" >>"$t/pkg/$test.mjs"
  node "$t/pkg/$test.mjs"
done
