set -eu
: "${d:?set d to a fresh absolute temporary directory}"
test ! -e "$d/base"
test ! -e logs/one-health.jsonl || { echo 'Run in a disposable copy with empty logs/'; exit 2; }
mkdir -p logs
bash prep.sh
for n in before int one;do
 bash run.sh "$n" legacy
 if ! bash run.sh "$n" sync;then test "$n" = before || exit 2;fi
 if [ "$n" != before ];then bash run.sh "$n" stale;fi
done
filter='112/coach/create|112/own/create' bash run.sh int health
short=1 bash run.sh rcbase health
bash run.sh one health
for n in rcbase one;do injury=1 suffix=-injury filter='112/coach/create' bash run.sh "$n" health;done
retry=1 suffix=-retry filter='^112/' bash run.sh one health
node seasons.mjs
bash voice.sh
trials=uiDelete out=ui bash voice.sh
python3 judge.py
