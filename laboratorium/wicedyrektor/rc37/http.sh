#!/bin/bash
set -eu
dir=$1
sed 's/const row={i,/const row={km:reply.match(\/[0-9]+,[0-9]+ km\/u)?.[0]===\x276,2 km\x27?6200:reply.includes(\x272,3 km\x27)?2300:0,i,/' "$dir/code/run.mjs" > "$dir/code/read.mjs"
node --no-warnings "$dir/code/read.mjs" after "$dir/restored" > "$dir/after.log" 2>&1
