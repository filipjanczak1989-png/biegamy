set -eu
out=$PWD
v=$d/voice/wieslaw-lab
cd ../x
node --test --test-reporter=spec "$v/lets-talk/lab.test.mjs" >"$out/logs/adapter.log" 2>&1 &
for spec in 'extra positive three five offlineRevoke deleteAll modelRestart modelRevoke modelStop' 'long profileWait modelProfileWait disconnect modelDisconnect' 'paused hibernate modelHibernate';do
 set -- $spec
 tool=$1;shift
 python3 "$out/voice4.py" "$tool" "$v/wieslaw-4" iii none "$@" >"$out/logs/port4-$tool.jsonl" 2>"$d/$tool-4.err" &
done
wait
