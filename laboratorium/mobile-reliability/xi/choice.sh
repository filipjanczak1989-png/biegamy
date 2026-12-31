set -eu
for n in "$@"; do
 cp choice.mjs "$d/$n/"
 node --test --test-reporter=spec "$d/$n/choice.mjs" >"logs/choice-$n.log" 2>&1 || tail -9 "logs/choice-$n.log"
done
dir=$d/qa/laboratorium/mobile-reliability/v
sed '/^for(const \[id,mode/,$d' ../check145/sync.test.mjs | sed "s/const today=.*/const today='2026-01-03'/" >"$dir/coach.mjs"
cat coach.mjs >>"$dir/coach.mjs"
node --test --test-reporter=spec "$dir/coach.mjs" >logs/coach.log 2>&1 || tail -10 logs/coach.log
