set -eu
for pair in ${pairs:-stock latest joint};do
 core=$d/pkg/wieslaw-lab/wieslaw-4
 ui=iv
 if [ "$pair" = stock ];then core=$d/alive/core/wieslaw-lab/wieslaw-4;fi
 if [ "$pair" = latest ];then ui=iii;fi
 python3 multi.py "$core" "$ui" "$d/alive" ${trials:-positive solo two three five window isolated other offlineRevoke deleteAll revoke forget online account close reload recover} >logs/$pair-${out:-final}.jsonl 2>"$d/$pair.err" &
done
wait
