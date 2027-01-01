set -eu
out=$PWD/logs
git -C ../../.. archive "$nr" native-run|tar xf - -C "$q"
cd "$q"
node native-run/zgodnosc/one.mjs >"$out/pin.log" 2>&1 || cat "$out/pin.log"
node --test --test-reporter=spec native-run/*/*.test.mjs native-run/android/app/nr04-lab/tests/*.test.mjs one/convergence-bieg-z-telefonu.test.mjs >"$out/native.log" 2>&1
