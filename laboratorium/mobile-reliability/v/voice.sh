set -eu
. ./refs
out=$PWD/logs
b=$d/pkg/wieslaw-lab/wieslaw-4
python3 audio.py $voice --iv || :
python3 check.py $voice & python3 check.py $voice --voice &
node ../hear/soak.mjs $d/pkg >logs/soak.log &
cd ../hear
for t in flow combos extra alive;do python3 $t.py $b >$out/$t.jsonl 2>$out/$t.err || :;done &
python3 gate.py $b lost-stop lost >$out/offline.jsonl &
python3 gate.py $b stop revoke interrupt profile >$out/online.jsonl &
wait
