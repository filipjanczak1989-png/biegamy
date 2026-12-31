set -eu
out=$PWD
cd ../x
ui=$d/laboratorium/bring-to-life/real-vii
python3 "$out/posthistory.py" "$d/wieslaw-lab/wieslaw-4" iv "$ui" hibernate modelHibernate >"$out/logs/posthistory.jsonl" 2>"$d/posthistory.err"
