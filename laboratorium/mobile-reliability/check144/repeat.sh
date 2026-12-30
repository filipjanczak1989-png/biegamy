#!/bin/bash
# Run from the QA branch with the release commits available locally.
set -euo pipefail
cd "$(dirname "$0")"
sha=e770292384c13fb8a69a72b2d4702ec649bf8480
root=$(git rev-parse --show-toplevel)
here=$PWD
out=$(mktemp -d)
echo "Laboratorium $out"
export BM_CHROMIUM=${BM_CHROMIUM:-/usr/bin/chromium}
test "$(node -v)" = v24.12.0
git -C "$root" worktree add --detach "$out/build" "$sha"
mkdir "$out/archive"
git -C "$root" archive "$sha" one js supabase '*.html' | tar x -C "$out/archive"
git -C "$root" show 78f10a9b1174bb8fb49e7f22825a3837f06f1814:laboratorium/mobile-reliability/rc14/plan.test.mjs >"$out/plan.test.mjs"
python3 extend.py "$out/archive" "$out/plan.test.mjs"
cd "$out/build"
test "$(git rev-parse HEAD)" = "$sha"
node one/instaluj.mjs >"$out/build.log" 2>&1
node --test --test-concurrency=2 one/{plan-na-zegarek,pwa,lapy,alpha/mobile/*}.test.mjs >"$out/product.log" 2>&1
for test in rc3-plan rc3-odcinki proba-szkicu; do
  python3 -u "one/alpha/mobile/$test.py" >"$out/$test.log" 2>&1
done
python3 -u "$here/crash.py" >"$out/crash.log" 2>&1
python3 -u one/alpha/mobile/proba-wydan.py 8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7 65bf4e3e3309e6ba68e909195a30f262e6966ba7 "$sha" >"$out/pwa.log" 2>&1
git diff --exit-code "$sha"
cd "$here"
python3 demo_test.py >"$out/demo.log" 2>&1
cd "$out/archive"
node --test laboratorium/mobile-reliability/check144/accept.test.mjs >"$out/check.log" 2>&1
