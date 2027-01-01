set -eu
out=$PWD/logs
cd "$q"
node --test --test-concurrency=2 --test-reporter=spec one/{fit-calosc,fit-wiarygodnosc,rc19-fit,bramka-fit,convergence-fit,convergence-fit-kontrakt}.test.mjs >"$out/fit-plus.log" 2>&1
