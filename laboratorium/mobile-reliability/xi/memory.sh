set -eu
out=$PWD
cd ../x
ui=$d/laboratorium/bring-to-life/real-vii
python3 "$out/memory.py" "$d/wieslaw-lab/wieslaw-4" iv "$ui" hibernate modelHibernate >"$out/logs/memory.jsonl" 2>"$d/memory.err"
