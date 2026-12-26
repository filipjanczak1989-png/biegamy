// szczegoly.mjs <katalog logów>: końcówki logów bramek, które nie przeszły, a z prób w Chromium tylko te próby, które nie przeszły.
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
const katalog=process.argv[2],stan=join(katalog,'stan.json')
if(!existsSync(stan))throw Error('Brak '+stan)
const czysta=/^PROBA .+ kod 0 · nieoczekiwane brak/
for(const b of JSON.parse(readFileSync(stan,'utf8')).bramki.filter(b=>!b.ok)){
  const log=readFileSync(join(katalog,b.nazwa.replace(/[^\p{L}\d]+/gu,'-')+'.log'),'utf8').split('\n')
  console.log('\n════ '+b.nazwa+' · '+b.wynik+' · '+b.powod)
  const proby=log.flatMap((w,i)=>w.startsWith('PROBA ')?[i]:[])
  if(!proby.length){console.log(log.slice(-80).join('\n').slice(-12000));continue}
  proby.forEach((i,n)=>{
    if(czysta.test(log[i]))return
    console.log('\n── '+log[i]+'\n'+log.slice(Math.max(n?proby[n-1]+1:0,i-70),i).join('\n').slice(-9000))
  })
  // Opis błędu idzie osobnym strumieniem, który kandydat.mjs dopisuje na końcu, już bez nazw prób.
  console.log('\n── Strumień błędów\n'+log.slice(proby.at(-1)+1).filter(w=>!/site-packages|^\s+[~^]+$/.test(w)).join('\n').slice(-16000))
}
