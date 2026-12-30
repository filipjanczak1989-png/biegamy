#!/bin/bash
# Wymaga trzech obiektów Git i Node 24.22.3. Nie pobiera danych.
set -euo pipefail
repo=$(realpath "${1:?katalog repozytorium}")
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
runner=ced69355662e1ccd8e4a5c2ca33033fd6ef6773e
for rev in 37a9e98184e3e5138235915afaaab0a5eeb0c188 43db1d1b955964c495945271ef8777aa05f1949a; do
  dir="$tmp/$rev"
  mkdir "$dir"
  git -C "$repo" archive "$rev" wieslaw-lab one js |tar -xf - -C "$dir"
  git -C "$repo" archive "$runner" laboratorium/wicedyrektor/rc22 |tar -xf - -C "$dir"
  cd "$dir/laboratorium/wicedyrektor/rc22"
  node --no-warnings http.mjs > local-http.json
  node --no-warnings test.mjs > local-test.json
  node - "$rev" <<'JS'
const a=require('node:assert/strict'),http=require('./local-http.json'),{tests,race}=require('./local-test.json')
const old=process.argv[2].startsWith('37a9')
a.equal(http.length,4)
for(const row of http){
  a.equal(row.late,Number(old))
  a.equal(row.previousTextInNext,old)
  if(!old){ a.equal(row.answer.stale,true); a.equal(row.answer.text,undefined) }
}
a.equal(race.length,10)
for(const item of race){
  if(item.phase==='model'||!old)a.equal(item.after,0)
  if(item.action==='alert')a.equal(item.held,true)
}
console.log(process.argv[2],tests.filter(t=>t.ok).length,'/',tests.length,'późne wywołania HTTP',http.reduce((n,x)=>n+x.late,0))
JS
done
cd "$dir"
node --no-warnings --test --test-name-pattern='XXII-01|XXI-01' wieslaw-lab/lets-talk/lab.test.mjs
