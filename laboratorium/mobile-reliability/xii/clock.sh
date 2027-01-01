set -eu
cp clock.mjs "$d/qa/"
node --test --test-reporter=spec "$d/qa/clock.mjs" >logs/qa.log || tail -16 logs/qa.log
