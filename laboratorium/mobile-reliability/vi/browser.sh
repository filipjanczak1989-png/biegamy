set -eu
out=$PWD/logs
b=$d/pkg/wieslaw-lab/wieslaw-4
( cd ../hear;for t in alive combos extra;do python3 $t.py $b >$out/iii-$t.jsonl || :;done ) &
( cd ../v;python3 peer.py $b >$out/frozen.jsonl;python3 typed.py $b >$out/iii-typed.jsonl ) &
for t in alive combos extra;do python3 $t.py $d/iv >logs/iv-$t.jsonl || :;done
wait
