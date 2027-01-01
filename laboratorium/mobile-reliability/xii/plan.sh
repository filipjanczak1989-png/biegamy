set -eu
sed 's/\[24,1,0\]/[24,1,x===c.lapy.at(-1)?7:0]/' "$q/one/swiat-przebieg.mjs" > "$q/closed.mjs"
cp plan.mjs "$q/"
node --test --test-reporter=spec "$q/plan.mjs" >logs/plan.log 2>&1
