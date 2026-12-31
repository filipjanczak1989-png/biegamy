set -eu
for k in hibernate modelHibernate;do
 python3 timeout.py "$d/vi-alive/core/wieslaw-lab/wieslaw-4" iv "$d/vi-alive" "$k" >"logs/timeout-$k.jsonl" 2>"$d/$k.err" &
done
wait
