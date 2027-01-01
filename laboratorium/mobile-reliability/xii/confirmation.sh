set -eu
out=$PWD
cd ../x
ui=$d/laboratorium/bring-to-life/real-viii
python3 "$out/posthistory.py" "$ui/core/wieslaw-lab/wieslaw-4" iv "$ui" hibernate modelHibernate >"$out/logs/posthistory8.jsonl" 2>"$d/post8.err" &
sed -e '/if not a.is_visible(.*#account/d' -e 's/.*a.wait_for_function(.*;observe(a)/            a.wait_for_timeout(900)/' lifecycle.py > "$d/profile2.py"
python3 "$out/voice4.py" "$d/profile2" "$d/voice/wieslaw-lab/wieslaw-4" iii none profileWait modelProfileWait >"$out/logs/profile2.jsonl" 2>"$d/profile2.err" &
wait
