set -eu
cases="sleep windowClose profile5 restart modelRestart modelRevoke modelDelete modelStop"
python3 extra.py "$d/vi-alive/core/wieslaw-lab/wieslaw-4" iv "$d/vi-alive" $cases >logs/extended-package.jsonl 2>"$d/exP.err" &
python3 extra.py "$d/pkg/wieslaw-lab/wieslaw-4" iii "$d/vi-alive" $cases >logs/extended-core.jsonl 2>"$d/exC.err" &
wait
