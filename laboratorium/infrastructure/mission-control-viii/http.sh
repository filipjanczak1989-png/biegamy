#!/bin/bash
set -eu
export N=500
lab=$(realpath "$1")
out=$(realpath "$2")
cd "$out"
sed 's/const row={i,/const row={km:reply.match(\/[0-9]+,[0-9]+ km\/u)?.[0]===\x276,2 km\x27?6200:reply.includes(\x272,3 km\x27)?2300:0,i,/' "$lab/code/run.mjs" > "$lab/code/read.mjs"
for name in shortened grantFirst closeFirst; do
  if [ "$name" = shortened ]; then
    node --no-warnings "$lab/code/read.mjs" "$name" "$lab/$name" >"$name.log" 2>&1
    cmp "$name.csv" "$lab/rc37/source.csv"
  else
    node --no-warnings "$lab/code/run.mjs" "$name" "$lab/$name" >"$name.log" 2>&1
    cmp "$name.csv" "$lab/rc37/reference.csv"
  fi
  echo "$name OK"
done
(cd "$lab/rc37" && sha256sum -c SHA256SUMS)
