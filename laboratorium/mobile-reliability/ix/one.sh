set -eu
qa=${qa:-/tmp/nr8/qa}
test "$(git -C "$qa" rev-parse HEAD)" = db5785954e252a2d7feb81374f271eba37c54613
dir=$qa/laboratorium/mobile-reliability/ix
mkdir -p "$dir"
sed "s/docelowy:true,zegarek/docelowy:false,beta:'Zamknięta Beta',zegarek/;s|from '\./|from '../../../one/convergence/|g" "$qa/one/convergence/swiat-zegarka.mjs" >"$dir/fixture.mjs"
sed '/^for(const \[id,mode/,$d' ../check145/sync.test.mjs | sed "s/const today=.*/const today='2026-07-06'/;s|../../../one/convergence/swiat-zegarka.mjs|./fixture.mjs|" >"$dir/j17.mjs"
cat j17.mjs >>"$dir/j17.mjs"
(cd "$qa";node --test --test-reporter=spec "$dir/j17.mjs") >logs/j17.log 2>&1
