#!/usr/bin/env bash
# Wymaga odrębnych, lokalnych kopii i gotowych syntetycznych baz.
if [[ ${1:-} == rc2 ]];then shift;exec bash "$(dirname "$0")/rc2/run.sh" "$@";fi
if [[ ${1:-} == rc05 ]];then shift;exec bash "$(dirname "$0")/rc05/run.sh" "$@";fi
set -eu
cd "$(dirname "$0")"
: "${JANUSZ_IV_HOME:?nowy katalog z A4 B4 D4 C4 i seeds4}"
export PYTHONPATH="$PWD/..:${PYTHONPATH:-}" PYTHONDONTWRITEBYTECODE=1 BM_CHROMIUM=/usr/bin/chromium
unset JANUSZ_SEED
out="$JANUSZ_IV_HOME/wyniki"
mkdir "$out"
run() {
  local log="$1"
  shift
  python "$@" >"$out/$log.log" 2>&1 || echo "$log INCOMPLETE" >>"$out/przerwane.txt"
}
for t in A4 B4 D4 C4; do
  git -C "$JANUSZ_IV_HOME/$t" rev-parse HEAD >>"$out/heads"
  test -z "$(git -C "$JANUSZ_IV_HOME/$t" status --porcelain)"
done
run demo demo.py demo2
run klasyk original.py klasyk
for t in B4 D4 C4; do
  run "$t-b" compare4.py "$t" "$t-b"
  run "$t-s" stable.py "$t" "$t-s"
done
run format native.py format
run reg regression.py regresje.csv B4 D4 C4
run czas clock4.py C4 zegar
run tydzien weeks.py C4 tydzien
run marsz walk.py C4 marsz2
run rower walk.py C4 rower Rower Kasia
run sila walk.py C4 sila 'Trening siłowy' Filip
run role profiles.py C4 role
run pliki imports.py C4 import2
run kalibracja calibrate.py kalibracja2
run kopie clone.py C4 kopie
run tabele tables.py
if [[ -f "$out/przerwane.txt" ]]; then cat "$out/przerwane.txt"; exit 3; fi
if grep -q ',FAIL,' "$out/regresje.csv"; then echo FAIL; exit 2; fi
echo INCOMPLETE
exit 3
