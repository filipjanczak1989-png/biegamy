#!/bin/bash
set -eu
umask 077
here=$(pwd)
dir=$1
mkdir "$dir/base" "$dir/code"
cp ../rc36/{run,helpers,team}.mjs "$dir/code/"
cp source.mjs "$dir/code/"
sed -i "s|../../../one/|$(realpath ../../../one)/|g;s|../rc36/|./|g;s/2026-07-06/2026-12-23/g;s/T16:00:00Z/T17:00:00Z/" "$dir"/code/*.mjs
cd "$dir"
node --no-warnings code/run.mjs baza "$dir/base" >base.log 2>&1
cp -r base full
cp -r base sub
node --no-warnings code/source.mjs "$dir/sub" >sub.log 2>&1 &
first=$!
node --no-warnings code/run.mjs zmiany "$dir/full" >full.log 2>&1 || [ $? -eq 137 ]
wait "$first"
