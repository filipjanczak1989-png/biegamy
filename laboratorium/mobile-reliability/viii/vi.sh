set -eu
for pair in stock joint;do
 core=$d/vi-alive/core
 if [ "$pair" = joint ];then core=$d/pkg;fi
 python3 alive6.py "$core/wieslaw-lab/wieslaw-4" iv "$d/vi-alive" positive solo two three five window isolated other offlineRevoke deleteAll uiDelete revoke forget online account close reload recover >logs/$pair-vi.jsonl 2>"$d/$pair-vi.err" &
done
wait
