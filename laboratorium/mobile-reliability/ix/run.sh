set -eu
cases="positive solo two three five window isolated other offlineRevoke deleteAll uiDelete revoke forget online account close reload recover"
for mode in original joint package;do
 tool=../viii/alive6.py;ui=$d/vi-alive;core=$d/pkg;kind=iv
 case $mode in
 original) tool=../vii/multi.py;kind=iii;;
 joint) ui=${oldAlive:-/tmp/nr8/vi-alive};;
 package) tool=package.py;core=$ui/core;;
 esac
 python3 "$tool" "$core/wieslaw-lab/wieslaw-4" "$kind" "$ui" $cases >logs/$mode.jsonl 2>"$d/$mode.err" &
done
wait
