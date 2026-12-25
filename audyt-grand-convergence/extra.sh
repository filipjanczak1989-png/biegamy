set -eu
d=$(realpath ../audit/logs)
for v in old previous;do
 node one/hosting/proba-wydan.mjs ../$v >"$d/zmiana-$v" 2>&1 || echo "blad $v"
done
node one/hosting/pomiar-organizacji.mjs 1 30 >"$d/organizacje" 2>&1 || echo blad
node --test --test-concurrency=1 one/zywe.test.mjs one/kalendarz-osoby.test.mjs one/zywienie.test.mjs one/czeslaw-http.test.mjs one/hosting-kopie.test.mjs one/convergence-usuwanie.test.mjs one/mutacje-dowod.test.mjs >"$d/izolacja" 2>&1 || echo blad
