#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
: "${JANUSZ_IV_HOME:?absolute root with A4 and synthetic target}"
export PYTHONPATH="$PWD/../..:$PWD/..:${PYTHONPATH:-}" PYTHONDONTWRITEBYTECODE=1 BM_CHROMIUM=/usr/bin/chromium
unset JANUSZ_SEED
tag=${1:-RC5}
name=${2:-RC05-new}
[[ "$tag" =~ ^[a-zA-Z0-9_-]+$ && "$name" =~ ^[a-zA-Z0-9_-]+$ ]]
root="$JANUSZ_IV_HOME/$tag"
out="$JANUSZ_IV_HOME/$name"
mkdir "$out"
for d in "$JANUSZ_IV_HOME/A4" "$root";do
  git -C "$d" rev-parse HEAD >> "$out/heads"
  test -z "$(git -C "$d" status --porcelain)"
done
run() {
  local key="$1"
  shift
  "$@" >"$out/$key.log" 2>&1 || echo "$key INCOMPLETE" >>"$out/incomplete"
}
run legacy2 python legacy.py "$name/legacy2"
for t in state form pace pwa;do
  key=$t
  if [[ $t != pace ]]; then key=${t}3;fi
  run "$key" python browser.py "$tag" "$name/$key" "$t"
done
run app2 python standalone.py "$tag" "$name/app2"
run control node migration.mjs "$root" "$out/control" single
run full node migration.mjs "$root" "$out/full"
run balance node migration.mjs "$root" "$out/balance"
run kontrola node --test "$root/one/migracja-one.test.mjs"
test -z "$(git -C "$root" status --porcelain)"
python verdict.py "$out"
test ! -f "$out/incomplete" || exit 3
if grep -q ',FAIL,' "$out/tests.csv";then exit 2;fi
exit 3
