#!/usr/bin/env bash
# Use a disposable checkout. Per-test logs, not the exit status, are the evidence.
set -eu
. ./refs
export d=$(mktemp -d)
echo "$d"
mkdir -p "$d/qa/laboratorium/mobile-reliability/v" fixtures logs
git -C ../../.. archive "$voice" wieslaw-lab one js | tar xf - -C "$d"
git -C ../../.. archive "$one" one js supabase '*.html' | tar xf - -C "$d/qa"
node "$d/wieslaw-lab/wieslaw-4/pakiet.mjs" "$d/pkg"
bash sports.sh inbound >logs/import-final.log 2>&1 || echo 'Review import'
bash sports.sh outbound >logs/push.log 2>&1 || echo 'Review export'
python3 fit.py "$d/qa"
export FIXTURES=$PWD/fixtures
(cd "$d/qa";node --test --test-reporter=spec laboratorium/mobile-reliability/v/fit.mjs)>logs/fit-final.log 2>&1 || echo 'Review FIT'
node analyze.mjs "$d" >logs/analysis.jsonl
bash voice.sh >logs/voice.log 2>&1
python3 typed.py "$d/pkg/wieslaw-lab/wieslaw-4" >logs/typed.jsonl
python3 peer.py "$d/pkg/wieslaw-lab/wieslaw-4" >logs/peer.jsonl
sed '/^if(process.argv/,$d' ../check146/iv/race.mjs | sed "s/account='filip')/account='filip',signal)/;s/method:'POST'/signal,method:'POST'/" >"$d/pkg/boundary.mjs"
cat ../hear/boundary.mjs >>"$d/pkg/boundary.mjs"
node "$d/pkg/boundary.mjs" >logs/boundary.jsonl
