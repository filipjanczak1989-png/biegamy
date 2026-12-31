set -eu
python3 long.py "$d/vi-alive/core/wieslaw-lab/wieslaw-4" iv "$d/vi-alive" frozenDelete modelFrozenDelete hibernate modelHibernate profileWait modelProfileWait disconnect modelDisconnect rollback both8h >logs/long.jsonl 2>"$d/long.err"
