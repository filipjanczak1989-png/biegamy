set -eu
out=$PWD/logs
sed 's/const body={plan/const body={...(slad.jakosc?.slad?{slad:true}:{}),plan/' ../xii/plan.mjs >"$Q/current.mjs"
cd "$Q"
node --test --test-reporter=spec one/sprzeczny-slad.test.mjs current.mjs one/trasa.test.mjs >"$out/fit.log" 2>&1
