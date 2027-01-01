set -eu
out=$PWD
v=$d/voice/wieslaw-lab
cd ../x
node --test --test-reporter=spec "$v"/one-button/{lacze,czytnik,sterownik,tryby}.test.mjs >"$out/logs/controller.log" 2>&1 &
sed -e 's/if not a.is_visible(.*:a.click(.*$/pass/' -e 's/;observe(a)//' -e '/a.wait_for_function/d' lifecycle.py > "$d/profile.py"
python3 "$out/voice4.py" "$d/profile" "$v/wieslaw-4" iii none profileWait modelProfileWait >"$out/logs/account4.jsonl" 2>"$d/profile4.err"
wait
