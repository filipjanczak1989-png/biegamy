set -eu
dir=$d/qa/laboratorium/mobile-reliability/v
for part in outbound inbound calendar;do
 sed '/^for(const \[id,mode/,$d' ../check145/sync.test.mjs | sed "s/const today=.*/const today='2026-01-03'/" >"$dir/$part.mjs"
 if [ "$part" = calendar ];then cat ../vi/calendar.mjs;else cat ../v/"$part".mjs;fi >>"$dir/$part.mjs"
 (cd "$d/qa";node --test --test-reporter=spec "$dir/$part.mjs") >"logs/$part.log" 2>&1 || tail -6 "logs/$part.log"
done
