set -eu
dest=$PWD/logs
mkdir -p "$d/qa/laboratorium/mobile-reliability/vii"
cd "$d/lab/laboratorium/mobile-reliability"
run(){ local key=$1;shift;local code=0;"$@" >"$dest/$key.log" 2>&1 || code=$?;echo "$key $code" >>"$dest/exit.txt"; }
(cd nothing;run sport python3 sport.py "$sha";run more python3 more.py "$sha";cp logs/db578595-{legacy,sync,records,fit,life,extra}.log "$dest") &
(cd vii;run health bash run.sh qa health;run stale bash run.sh qa stale;run calendar bash run.sh qa sync;cp logs/qa-*.jsonl "$dest";cp "$d"/qa-*.txt "$dest") &
(cd v;run inbound bash sports.sh inbound;mkdir -p "$d/qa/laboratorium/mobile-reliability/v";python3 fit.py "$d/qa";cd "$d/qa";run extended node --test --test-reporter=spec --test-name-pattern='^F(1[5-9]|20)' laboratorium/mobile-reliability/v/fit.mjs;cd "$d/lab/laboratorium/mobile-reliability/vi";run bounds bash impact.sh) &
wait
