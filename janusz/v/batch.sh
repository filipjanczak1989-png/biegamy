#!/bin/bash
set -u
r(){
 local id=$1;shift
 echo "$(date +%s) start $id" >>"$OUT/batch-$1-$group"
 timeout 1100 "$@" >"$OUT/$id.log" 2>&1
 code=$?;echo "$(date +%s) $id $code" >>"$OUT/exit-$group"
}
group=$1
case "$group" in
pa)
 cd "$J"
 r jan python pa3/jan003.py "$ONE" "$OUT/jan"
 r auto python pa3/update.py "$ONE" "$OUT/auto" "$W/j324"
 r restart python iii/restart.py "$ONE" "$OUT/restart"
 r desktop python pa3/desktop.py "$ONE" "$OUT/desktop"
 r chaos python iii/chaos.py "$ONE" "$OUT/chaos" 27 21 22 9 2 6 4 14 28 23 1 3 5 7 10 11 12 13 17 18 19 20 24 25 26
 ;;
talk)
 cd "$ONE"
 r newtalk node "$J/iii/rozmowy.mjs" "$OUT/newtalk.jsonl" new "$OUT/bank.json"
 r alarm node "$J/iii/rozmowy.mjs" "$OUT/alarm.jsonl"
 r talk python "$J/pa3/gate.py" "$ONE" "$OUT/talk" talk
 ;;
sport)
 cd "$ONE"
 r discoveries node "$J/v/discoveries.mjs" "$OUT/new.jsonl"
 r week node "$J/pa3/week.mjs" "$OUT/week.json"
 r tests python "$J/pa3/gate.py" "$ONE" "$OUT/tests" tests
 r more node --test --test-concurrency=1 one/{akcje,beta-prawda,heritage-akcje,heritage-universe,heritage-vii,convergence-beta23,czeslaw-egzamin,integralnosc-sportowa,migracja-porownanie,alpha/mobile/plan-offline,wymowa,glos,czeslaw-glos,sport-rachunek}.test.mjs one/skan/*test.mjs
 ;;
rc)
 cd "$J/iv/rc2";export RESULTS=$OUT/cases OLD=$W/A4
 r cases node --test cases.mjs
 r voice node voice.mjs
 r render python voice.py
 r judge python judge.py "$RESULTS"
 cd "$J/v";r mutations python controls.py
 ;;
browser)
 cd "$J/iv"
 for t in clock4 profiles imports weeks walk stable compare4;do r "$t" python "$t.py" T133 "$OUT/$t";done
 r rc05 bash rc05/run.sh T133 Vrc05
 ;;
esac
