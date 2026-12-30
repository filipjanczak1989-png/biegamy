set -eu
. ./refs
dir="$d/qa/laboratorium/mobile-reliability/vi"
mkdir -p "$dir"
sed '/^for(const \[id,mode/,$d' ../check145/sync.test.mjs >"$dir/$1.mjs"
sed -i "s/const today=.*/const today='2026-01-03'/" "$dir/$1.mjs"
cat "$1.mjs" >>"$dir/$1.mjs"
(cd "$d/qa";node --test --test-reporter=spec "$dir/$1.mjs")
