set -eu
python3 impact.py
out=$PWD/logs
cd "$d/qa"
node --test --test-reporter=spec --test-name-pattern='^F(00|15|16|20|21) ' laboratorium/mobile-reliability/v/impact.mjs >"$out/impact.log" 2>&1 || tail -9 "$out/impact.log"
node --test --test-reporter=spec --test-name-pattern='^F(00|07|12|15|16|17|18|20) ' laboratorium/mobile-reliability/v/corrected.mjs >"$out/replay.log" 2>&1 || tail -9 "$out/replay.log"
