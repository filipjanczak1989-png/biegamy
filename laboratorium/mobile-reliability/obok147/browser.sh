set -eu
out=$PWD
cd "$LAB/wieslaw-lab"
node --test --test-reporter=spec --test-name-pattern='kod połączenia' obok/granica.test.mjs >"$out/static.log"
sed "s@chromium.launch()@chromium.launch({executablePath:'/usr/bin/chromium'})@" obok/proba-przegladarka.cjs >obok/astra.cjs
timeout 75 node obok/astra.cjs >"$out/chromium.log" 2>&1
