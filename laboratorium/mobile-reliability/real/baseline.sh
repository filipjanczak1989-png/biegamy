set -eu
out=$PWD/logs
cp ../xii/{phones,interrupted,plan}.mjs "$Q/"
cd "$Q"
sed 's/\[24,1,0\]/[24,1,x===c.lapy.at(-1)?7:0]/' one/swiat-przebieg.mjs >closed.mjs
for pair in 'plan plan' 'utrata interrupted' 'native native-run/zgodnosc/*.test native-run/dane/*.test native-run/wzorzec/*.test native-run/android/app/nr04-lab/tests/*.test' 'formularz one/alpha/mobile/szkic.test one/niezawodnosc.test one/zawody.test';do
 set -- $pair;name=$1;shift
 files=()
 for f in "$@";do files+=( $f.mjs );done
 node --test --test-reporter=spec "${files[@]}" >"$out/$name.log" 2>&1 || echo "$name"
done
