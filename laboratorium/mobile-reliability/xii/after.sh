#!/usr/bin/env bash
# Wyłącznie nowa kopia laboratorium. Potrzebne lokalne obiekty git i cache npm.
set -eu
cd "$(dirname "$0")"
test ! -e logs/qa.log || { echo 'Użyj nowego katalogu obok xii, bez logs i CSV';exit 2; }
export rev=4a26efa24c374c6832dfd71c248f0777e93240ae nr=9ff22dfc83342cc5f27809fb4989ec464fb867cd
export d=$(mktemp -d)
export q=$d/qa BM_CHROMIUM=/usr/bin/chromium
echo "$d"
mkdir -p logs
python3 source.py "$rev" qa
python3 source.py 9ed3b0cbcf952614b4c6026b0c611b89d56666ab A
python3 source.py db5785954e252a2d7feb81374f271eba37c54613 B
for tree in "$d/A" "$d/B" "$q";do
 npm ci --offline --prefix "$tree/one/world" --ignore-scripts --no-audit --no-fund
 GIT_DIR="$(git rev-parse --absolute-git-dir)" node "$tree/one/przygotuj.mjs"
done
mkdir -p "$q/laboratorium/mobile-reliability/v"
(cd ../v;python3 fit.py "$q")
python3 ../viii/correct.py
for job in fit-plus clock choice journey mobile health sync fit impact native native-file phones routes xml plan more days frozen labels pwa;do
 bash "$job.sh" qa || echo "Sprawdź log $job"
done
cp kit.mjs interrupted.mjs "$q/"
for pair in 'kit kit' 'cut interrupted' 'three one/jeden-bieg.test';do
 set -- $pair
 node --test --test-reporter=spec "$q/$2.mjs" >"logs/$1.log" 2>&1 || echo "$1"
done
(cd "$q";python3 -u one/alpha/mobile/proba-szkicu.py) >logs/form.log 2>&1
(cd "$q";node --test --test-concurrency=1 --test-reporter=spec one/{niezalezne-one,ochrona-trwala,alarm-trwaly,ochrona-urzadzenia,convergence-intervals}.test.mjs) >logs/protect.log 2>&1
(cd "$q";TMPDIR=/dev/shm node --test --test-reporter=spec native-run/podpis/podpis.test.mjs) >logs/sign-control.log 2>&1
d=$d/voice bash voice.sh
d=$d/voice bash browser.sh
for job in alive morevoice profile awake confirmation compare official;do bash "$job.sh"; done
if test -n "${ZIP_DIR:-}";then cp "$ZIP_DIR"/{a,old,walk,old-apk,emu,emu-old}.zip "$d/";python3 artifacts.py >logs/artifacts.log;else echo "Brak 6 archiwów ZIP_DIR. Bez weryfikacji APK.";exit 3;fi
python3 verify.py
