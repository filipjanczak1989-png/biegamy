set -eu
out=$PWD/logs
cd ../x
ui=$d/laboratorium/bring-to-life/real-vii
for spec in 'extra positive modelRestart modelRevoke modelStop profile5' 'lifecycle profileWait modelProfileWait frozenDelete modelFrozenDelete hibernate modelHibernate' 'wake link bothClocks wallOnly';do
 set -- $spec
 tool=$1;shift
 python3 "$tool.py" "$d/wieslaw-lab/wieslaw-4" iv "$ui" "$@" >"$out/$tool.jsonl" 2>"$d/$tool.err" &
done
wait
for k in hibernate modelHibernate;do
 python3 paused.py "$d/wieslaw-lab/wieslaw-4" iv "$ui" "$k" >"$out/paused-$k.jsonl" 2>"$d/$k.err" &
done
wait
