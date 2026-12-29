#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${JANUSZ_IV_HOME:?katalog bezwzględny z kopią RC2, A4 i seeds4/RC2}"
export PYTHONPATH="$PWD/..:$PWD/../..:${PYTHONPATH:-}" PYTHONDONTWRITEBYTECODE=1
unset JANUSZ_SEED
export ONE="$JANUSZ_IV_HOME/RC2" OLD="$JANUSZ_IV_HOME/A4"
out="$JANUSZ_IV_HOME/${1:-Blink}"
export RESULTS="$out/cases"
mkdir "$out"
git -C "$ONE" rev-parse HEAD > "$out/one.sha"
git -C "$OLD" rev-parse HEAD > "$out/old.sha"
test -z "$(git -C "$ONE" status --porcelain -- one)"
test -z "$(git -C "$OLD" status --porcelain -- zawodnik.html)"
run(){
 local label=$1
 shift
 "$@" >"$out/$label.log" 2>&1 || { echo "$label nieukończony" | tee -a "$out/errors"; return 0; }
}
run idle python monitor.py RC2 "$out/idle" idle 905
run active python monitor.py RC2 "$out/active" active 150
run controls python controls.py "$out/controls"
run simulated python simulated.py RC2 "$out/simulated"
for dir in "$out"/{idle,active,simulated,controls/*/};do
 run "detect-$(basename "$dir")" python detect.py "$dir"
done
run cases node --test cases.mjs
run voice node voice.mjs
run history python voice.py
a=0;b=0
python judge.py "$RESULTS" || a=$?
python gate.py "$out" || b=$?
if [[ -f "$out/errors" || $a == 2 || $b == 2 ]];then exit 2;fi
exit $((a||b))
