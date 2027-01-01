set -eu
out=$PWD
cd ../x
ui=$d/laboratorium/bring-to-life/real-viii
for ms in 0 91000; do
 sed "s@^exec(src)@src=src.replace('jump(8*3600000,False)','jump($ms,False)')\nexec(src)@" "$out/posthistory.py" > "$d/clock-$ms.py"
 python3 "$out/voice4.py" "$d/clock-$ms" "$d/voice/wieslaw-lab/wieslaw-4" iii none hibernate modelHibernate >"$out/logs/clock-$ms.jsonl" 2>"$d/clock-$ms.err" &
 python3 "$d/clock-$ms.py" "$ui/core/wieslaw-lab/wieslaw-4" iv "$ui" hibernate modelHibernate >"$out/logs/alive8-$ms.jsonl" 2>"$d/clock8-$ms.err" &
 wait
done
