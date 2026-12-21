import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

// Mutacje spoiwa Convergence. Testy routera i scenariusz odbiorowy muszą wykryć każdą.
// Poza listą: kontrola roli w otworz i przelacz oraz usunięcie starego uchwytu. Są to
// zabezpieczenia powielające odmowę samej platformy One, więc ich usunięcie nie zmienia wyniku.
const lista=[
  ['tozsamosc.mjs',"if(!rola(u.konto,u.org,u.rola)||g.kontekst(u.konto).rewizja!==u.rewizja){","if(!rola(u.konto,u.org,u.rola)){"],
  ['tozsamosc.mjs',"        wymagaj(d.ok,403,d.powod)\n",""],
  ['tozsamosc.mjs',"      wymagaj(typ!=='przywrocDemo',403,'Role przywraca wyłącznie Genesis')\n",""],
  ['tozsamosc.mjs',"if(dane.length)g.cofnijZgody(u.konto","if(false)g.cofnijZgody(u.konto"],
  ['tozsamosc.mjs',"if(brak.length)g.udzielZgody(u.konto","if(false)g.udzielZgody(u.konto"],
  ['tozsamosc.mjs',"        g.odbierzRole(u.konto,{org:u.org,konto:q.konto,rola:r.rola,powod:'odwołanie dostępu w One'})\n",""],
  ['tozsamosc.mjs',"    wymagaj(Object.keys(q).every(k=>dozwolone.has(k)),400)\n",""],
  ['tozsamosc.mjs',"    if(przed!==po)p.genesis.surowa.wykonaj(id,'zgoda',{tak:po})\n",""],
  ['tozsamosc.mjs',"    wymagaj(u.rola==='zawodnik',403)\n",""],
  ['../serwer.mjs',"const p=tozsamosc?tozsamosc.oslona(surowa):surowa","const p=surowa"],
  ['../serwer.mjs',"platforma(tozsamosc?tozsamosc.dane():dane,","platforma(dane,"],
  ['../genesis/most-heritage.mjs',"if(k.stan!=='aktywne'||k.rewizja!==s.rewizja)return null","if(k.stan!=='aktywne')return null"],
  ['../genesis/most-heritage.mjs',"if(!k.role.some(r=>r.org===s.org&&r.rola==='zawodnik'))return null",""],
  ['../genesis/most-heritage.mjs',"if(!s||!(s.wygasa>zegar()))return null","if(!s)return null"]
]
const testy=['convergence-router.test.mjs','convergence-odbior.test.mjs','convergence-migracja.test.mjs'].map(n=>fileURLToPath(new URL('../'+n,import.meta.url)))
let przezyly=0
for(const [plik,z,na] of lista){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,50))
  writeFileSync(adres,oryginal.replace(z,na))
  let wynik
  try{wynik=spawnSync(process.execPath,['--no-warnings','--test','--test-timeout=60000',...testy],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}})}
  finally{writeFileSync(adres,oryginal)}
  const wykryta=wynik.status!==0
  if(!wykryta)przezyly++
  console.log(wykryta?'wykryta ':'PRZEŻYŁA',plik,z.slice(0,70).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+lista.length)
process.exitCode=przezyly?1:0
