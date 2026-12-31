set -eu
out=$PWD/logs
cd "$d/qa"
for name in fit;do
 args=()
 node --test --test-reporter=spec "${args[@]}" laboratorium/mobile-reliability/v/$name.mjs >"$out/$name.log" 2>&1 || tail -8 "$out/$name.log"
done
