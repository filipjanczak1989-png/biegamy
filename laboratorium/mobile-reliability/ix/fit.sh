set -eu
out=$PWD/logs/fit.log
cd "${qa:-/tmp/nr8/qa}"
for test in fit correction;do
 node --test --test-reporter=spec --test-name-pattern='^F(16|20) ' laboratorium/mobile-reliability/v/$test.mjs || echo "$test failed"
done >"$out" 2>&1
