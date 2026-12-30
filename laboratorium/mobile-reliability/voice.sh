#!/bin/bash
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
git -C ../.. archive 5707a30dd4249753a1f60b72d7aa5884a372df53 wieslaw-lab one |tar -x -C "$d"
node --test "$d"/wieslaw-lab/instalacja/diagnoza.test.mjs >wyniki/m12.log
node --test "$d"/wieslaw-lab/egzamin/{voicepack,mowa}.test.mjs >wyniki/voice.log
node --input-type=module - "$d" >wyniki/cache.log <<'JS'
const {atrapaSilnika,odtwarzacz}=await import(process.argv[2]+'/wieslaw-lab/voicepack/tts.mjs')
const pamiec={wez:()=>null,zapisz(){throw Error('ENOSPC')}}
for(const options of [{silnik:atrapaSilnika({glosy:[]})},{silnik:atrapaSilnika(),pamiec},{silnik:atrapaSilnika(),paczka:new Set(['lab'])}]){
 try{console.log(await odtwarzacz(options).powiedz({plik:'lab',mowa:'test'}))}
 catch(e){console.log('błąd po syntezie',e.message,options.silnik.dziennik.length)}
}
JS
