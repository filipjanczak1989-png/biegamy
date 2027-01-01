set -eu
dir=$q/laboratorium/mobile-reliability/v
git show 802c4da9:one/sport-science/zasady-wysilku.mjs >"$d/rules.mjs"
cp fair.mjs "$d/"
node "$d/fair.mjs" >logs/fair.log
sed "s/const today=.*/const today='2026-07-06'/" ../check145/sync.test.mjs >"$dir/sync.mjs"
sed '/^for(const \[id,mode/,$d' "$dir/sync.mjs" >"$dir/stale.mjs"
cat ../vii/stale.mjs >>"$dir/stale.mjs"
sed '/^for(const \[id,mode/,$d;s|../../../one/convergence/swiat-zegarka.mjs|../ix/fixture.mjs|' "$dir/sync.mjs" >"$dir/health.mjs"
sed 's|one/czeslaw/straz|one/ochrona/straz|' ../vii/health.mjs >>"$dir/health.mjs"
for name in stale sync health;do
 node --test --test-reporter=spec "$dir/$name.mjs" >"logs/$name.log" 2>&1 &
done
wait
