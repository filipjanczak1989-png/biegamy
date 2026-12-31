set -eu
n=$1
dir="$d/$n/laboratorium/mobile-reliability/vii"
f="$dir/$2.mjs"
sed '/^for(const \[id,mode/,$d' ../check145/sync.test.mjs | sed "s/const today=.*/const today='2026-07-06'/" >"$f"
if [ "$2" = health ];then
 sed "s/docelowy:true,zegarek/docelowy:false,beta:'Zamknięta Beta',zegarek/;s|from '\./|from '../../../one/convergence/|g" "$d/$n/one/convergence/swiat-zegarka.mjs" >"$dir/fixture.mjs"
 sed -i "s|../../../one/convergence/swiat-zegarka.mjs|./fixture.mjs|" "$f"
fi
case "$2" in
 legacy) sed -n "44,84p" ../check145/sync.test.mjs >>"$f";;
 sync) cat ../vi/calendar.mjs ../v/outbound.mjs >>"$f"
 sed -n '26,$p' ../nothing/life.mjs >>"$f"
 sed -i 's/count:s.ile/status:s,count:s.ile/g;s/const s=await z.state(),before/const s=await z.state();record(id+"Status",{s});const before/' "$f";;
 *) cat "$2.mjs" >>"$f";;
esac
(cd "$d/$n";node --test --test-name-pattern="${filter:-.}" --test-reporter=spec "$f") >"$d/$n-$2.txt" 2>&1 || { tail -16 "$d/$n-$2.txt"; failed=1; }
sed -n 's/^OBS //p' "$d/$n-$2.txt" >logs/$n-$2${suffix:-}.jsonl
exit "${failed:-0}"
