set -eu
out=$PWD/logs
cd "$d/qa/one"
node --test --test-reporter=spec alpha/mobile/{szkic,plan-offline,rc3-odcinki,powrot}.test.mjs convergence-bieg-z-telefonu.test.mjs >"$out/mobile.log" 2>&1
