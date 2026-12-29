// Zapisuje wynik egzaminu: ETAP=before|after node one/esc/raport.mjs. Wynik: wyniki/<etap>.json i przypadki-<etap>.csv.
import {writeFileSync} from 'node:fs'
import {execSync} from 'node:child_process'
import {obliczenia} from './egzamin.mjs'
const etap=process.env.ETAP??'after',w=obliczenia(),tu=new URL('.',import.meta.url).pathname
const grupy={};for(const x of w){const g=grupy[x.warstwa]??={sprawdzen:0,zgodnych:0,przypadki:new Set,niezgodnePrzypadki:new Set};g.sprawdzen++;g.zgodnych+=x.zgodne;g.przypadki.add(x.nazwa);if(!x.zgodne)g.niezgodnePrzypadki.add(x.nazwa)}
const sha=execSync('git rev-parse HEAD',{cwd:tu}).toString().trim()
const skrot={etap,sha,sprawdzen:w.length,zgodnych:w.filter(x=>x.zgodne).length,warstwy:Object.fromEntries(Object.entries(grupy).map(([k,g])=>[k,{sprawdzen:g.sprawdzen,zgodnych:g.zgodnych,przypadkow:g.przypadki.size,przypadkowNiezgodnych:g.niezgodnePrzypadki.size}]))}
writeFileSync(tu+'wyniki/'+etap+'.json',JSON.stringify({...skrot,wiersze:w},null,1)+'\n')
const p=x=>'"'+String(x??'').replaceAll('"','""')+'"'
writeFileSync(tu+'przypadki-'+etap+'.csv','nr;warstwa;przypadek;miara;osiagalne;oczekiwane;wynik;zgodne\r\n'+w.map(x=>[x.nr,p(x.warstwa),p(x.nazwa),p(x.miara),x.osiagalne??'',p(x.oczekiwane),p(x.wynik),x.zgodne?'tak':'nie'].join(';')).join('\r\n')+'\r\n')
console.log(JSON.stringify(skrot,null,1))
