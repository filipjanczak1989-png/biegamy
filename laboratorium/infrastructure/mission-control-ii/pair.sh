#!/bin/bash
# Świeży duplikat fixture RC. Dwie aktywne sesje, bez raportów.
set -euo pipefail
h=$(realpath "$1")
out=$(realpath "$2")
cd "$(dirname "$0")"
mkdir "$h-pair"
cp "$h"/{server,team}.mjs "$h-pair/"
sed -i "s/length:500/length:2/;s/\['piotr','tola',...Array.from({length:8},(_,i)=>'coach'+i)\]/[]/" "$h-pair/team.mjs"
sed -e "s/for(const k of \['only','idle','mixed','backup'\])/for(const k of ['idle'])/" -e 's/z<5/z<1/;s/counter++%500/counter++%2/;s/(i+200)%500/1-i/;s/:2$/:50/' bench.mjs >"$h-pair/pair.mjs"
cp limit.py "$h-pair/"
node "$h-pair/pair.mjs" "$h-pair" seed N 1 "$out/pair"
node "$h-pair/pair.mjs" "$h-pair" "$(cat "$out/pair")" A 50 "$out/pair-"
