set -eu
mkdir -p logs
cp {kolejka,sync,port.test,safety.test,pliki}.mjs "$Q/"
node --test --test-reporter=spec "$Q"/{port.test,sync,safety.test}.mjs >logs/final.log 2>&1
export OUT=$PWD/pliki
(cd "$Q";node pliki.mjs) >pliki.csv
python3 -u browser.py >logs/browser-final.log 2>&1
