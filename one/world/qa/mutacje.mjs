import '../../bramka-mutacji.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {samWzorce} from '../../wzorce-usterek.mjs'

// Celowe usterki, których nie widać bez przeglądarki. World i Arena: wznowienie, brama, licznik, układ na telefonie i wspólny pokój.
// Reszta One: powrót po nowym starcie serwera, formularz, któremu zginęła odpowiedź, i portret, któremu obrazy dochodzą nie po kolei.
// Każdą musi wykryć próba na prawdziwej stronie. Awaria samej próby (brak Chrome, błąd składni) nie liczy się jako wykrycie.
//   BM_CHROMIUM=<chrome> node one/world/qa/mutacje.mjs [od-do]
const W='world/qa/wyprawa.py',A='convergence/proba-areny.py',O='hosting/proba-offline.py',P='convergence/proba-przebiegu.py',L='convergence/proba-paczki-postaci.py'
const lista=[
  ['world/start.mjs',"  if(z?.punkt){g.s.m=z.punkt.m;g.s.t=z.punkt.t}\n","",W],
  ['world/start.mjs',"    if(sam&&!przycisk('bieg').hidden)biegSam(true)\n","",W],
  ['world/start.mjs',"wyprawa.naped!=='studio'&&g.s.m<800&&g.s.t>0)","false)",W],
  ['world/start.mjs',"punkt:{m:g.s.m,t:g.s.t},kursor:pilot?.stan()}","punkt:{m:g.s.m,t:g.s.t}}",W],
  ['world/start.mjs',"classList.contains('gra')?(wyprawa.droga.length-1)*800:0","classList.contains('gra')?0:0",W],
  ['world/start.mjs',"if(kierunek!==null&&!document.hidden&&!brakObrazu){","if(false){",W],
  ['world/start.mjs',"const z={...wyprawa,punkt:undefined,kursor","const z={...wyprawa,kursor",W],
  ['world/start.mjs',"      if(wyprawa.naped!=='studio')wyslij('etap',{z})\n","",W],
  ['world/start.mjs',"    if(n===wyprawa.cel?.[nr])kierunek=n\n","",W],
  ['world/start.mjs',"if(!trasa(d))return napis('kronika','Kolejne sektory muszą sąsiadować na mapie, na przykład 12321.')","if(!trasa(d))return",W],
  ['world/start.mjs',"const detail=Object.freeze({typ,","const detail=Object.freeze({plan,typ,",W],
  ['world/gra.mjs',"naTrasie:i=>({...naTrasie(i)})","naTrasie",W],
  ['world/swiat.mjs',"    for(const z of zasoby)z?.dispose()\n","",W],
  ['world/styl.css'," #rozwidlenie{top:auto;bottom:112px;width:max-content;max-width:88vw;white-space:normal;text-align:center}\n","",W],
  ['panel.mjs',"try{obrazAreny(await api('arena',{op:'ruch',kod:startAreny.kod,m:w.m}),numer)}","try{}",A],
  ['panel.mjs',"      return 'Nie ma teraz takiego pokoju. Sprawdź kod.'\n","      throw e\n",A],
  ['panel.mjs',"return void el(Object.assign(tab,{textContent:''}),'p','Ten pokój jest już zamknięty. Poproś o nowy kod.')","return",A],
  ['arena.mjs',"brak:!!p.start&&!czas&&teraz-(ostatni??p.start)>20000","brak:false",A],
  ['arena.mjs',"{pokoje.delete(kod);return {zamkniete:true}}","{return {zamkniete:true}}",A],
  ['arena.mjs',"      u.kiedy=teraz\n","",A],
  ['panel.mjs',"      else if(e.message==='401')dispatchEvent(new Event('one-wygasla'))\n","",O],
  ['widok-przebiegu.mjs',"if(!gotowe){b.remove();d.open=false}","",P],
  ['widok-paczki.mjs',"of l.slice(0,Math.max(0,l.findLastIndex(x=>x.complete&&x.naturalWidth))))","of l.filter(x=>x!==o))",L]
]
const adres=p=>fileURLToPath(new URL('../../'+p,import.meta.url))
samWzorce(lista.map(([plik,z])=>[adres(plik),z]))
// Serwer nie wydaje pliku World, którego suma nie zgadza się z wersje.json. Bez nowej sumy każda usterka byłaby „wykryta” przez pustą stronę.
const WERSJE=adres('wersje.json'),wersje=readFileSync(WERSJE,'utf8')
function zapisz(plik,tresc){
  writeFileSync(adres(plik),tresc)
  const w=JSON.parse(wersje)
  if(Object.hasOwn(w,plik))writeFileSync(WERSJE,wersje.replace(w[plik],createHash('sha256').update(tresc.replace(/\r/g,'')).digest('hex')))
}
const proba=p=>{
  const r=spawnSync('python3',['-B',adres(p)],{encoding:'utf8',timeout:400000,env:{...process.env,TZ:'Europe/Warsaw'}}),log=r.stdout+'\n'+r.stderr
  // Próba kończy się wynikiem albo asercją. Limit czasu Playwrighta znaczy, że element, na który człowiek czekał, nie przyszedł, ale na
  // zajętym komputerze przychodzi też późno. Dlatego sam limit wymaga kontroli na kodzie bez usterki (GC-03).
  // Asercje umowy z obrazem rzuca sama strona, więc dochodzą jako błąd z „Page.evaluate”.
  return r.status===0?'czysta':/^(AssertionError|playwright\._impl\._errors\.Error: Page\.evaluate: Error)/m.test(log)?'wykryta':/^playwright\._impl\._errors\.TimeoutError/m.test(log)?'limit':'awaria: '+log.trim().split('\n').slice(-3).join(' | ').slice(0,300)
}
const zakres=/^\d+-\d+$/.test(process.argv[2]??'')?process.argv[2].split('-').map(Number):[1,lista.length],wybrane=lista.slice(zakres[0]-1,zakres[1])
for(const p of new Set(wybrane.map(m=>m[3]))){
  const w=proba(p)
  if(w!=='czysta')throw Error('Próba nie przechodzi na kodzie bez mutacji: '+p+' '+w)
}
let przezyly=0
for(const [i,[plik,z,na,p]] of wybrane.entries()){
  const a=adres(plik),oryginal=readFileSync(a,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,60))
  zapisz(plik,oryginal.replace(z,()=>na))
  let w
  try{
    w=proba(p)
    if(w==='limit'){
      writeFileSync(a,oryginal);writeFileSync(WERSJE,wersje)
      const bez=proba(p)
      zapisz(plik,oryginal.replace(z,()=>na))
      w=bez==='czysta'&&['limit','wykryta'].includes(proba(p))?'wykryta':'NIEROZSTRZYGNIĘTA (limit czasu, bez usterki: '+bez+')'
    }
  }finally{writeFileSync(a,oryginal);writeFileSync(WERSJE,wersje)}
  if(w!=='wykryta')przezyly++
  console.log(zakres[0]+i,w==='czysta'?'PRZEŻYŁA':w,plik,z.trim().slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length+(wybrane.length<lista.length?' z wybranych (całość: '+lista.length+')':''))
process.exitCode=przezyly?1:0
