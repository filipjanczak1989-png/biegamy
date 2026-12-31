set -eu
sed '/^test(/,$d;s|from '\''\./|from '\''./one/|g' "$d/qa/one/convergence-bieg-z-telefonu.test.mjs" >"$d/qa/journey.mjs"
cat journey.mjs >>"$d/qa/journey.mjs"
node --test --test-reporter=spec "$d/qa/journey.mjs" >logs/journey.log 2>&1 || tail -16 logs/journey.log
