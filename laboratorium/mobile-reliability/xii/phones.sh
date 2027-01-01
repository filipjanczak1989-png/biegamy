set -eu
cp phones.mjs "$q/"
PHONES=500 node --test --test-reporter=spec "$q/phones.mjs" >logs/phones.log 2>&1
