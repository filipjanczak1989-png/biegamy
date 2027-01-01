set -eu
out=$PWD
cd ../x
ui=$d/laboratorium/bring-to-life/real-viii
for name in memory posthistory;do
 python3 "$out/voice4.py" "$out/$name" "$d/voice/wieslaw-lab/wieslaw-4" iii none hibernate modelHibernate >"$out/logs/$name.jsonl" 2>"$d/$name.err" &
done
python3 extra.py "$ui/core/wieslaw-lab/wieslaw-4" iv "$ui" modelRestart modelRevoke modelStop >"$out/logs/extra8.jsonl" 2>"$d/extra8.err" &
wait
