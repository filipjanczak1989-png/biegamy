set -eu
cases="link bothClocks wallOnly"
python3 wake.py "$d/vi-alive/core/wieslaw-lab/wieslaw-4" iv "$d/vi-alive" $cases >logs/wake-package.jsonl 2>"$d/wakeP.err" &
python3 wake.py "$d/pkg/wieslaw-lab/wieslaw-4" iii "$d/vi-alive" $cases >logs/wake-core.jsonl 2>"$d/wakeC.err" &
wait
