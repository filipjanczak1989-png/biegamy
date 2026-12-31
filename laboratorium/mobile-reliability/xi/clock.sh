set -eu
cp clock.mjs "$d/qa/"
node --test --test-reporter=spec "$d/qa/clock.mjs" >logs/qa.log || tail -16 logs/qa.log
if [ "${1:-}" = patch ];then
 mkdir "$d/after"
 git -C ../../.. archive "$(cat "$d/qa/BASE")" zawodnik.html one js supabase ':!one/world' ':!one/skan' |tar xf - -C "$d/after"
 git -C ../../.. archive "$(cat "$d/qa/BASE")" "one/world/*.mjs" "one/skan/*.mjs" |tar xf - -C "$d/after"
 python3 assets.py "$d/after" "$(cat "$d/qa/BASE")"
 cp clock.mjs "$d/after/"
 (cd "$d/after";git apply --check "$d/03.patch";git apply "$d/03.patch")
 node --test --test-reporter=spec "$d/after/clock.mjs" >logs/after.log || tail -16 logs/after.log
fi
