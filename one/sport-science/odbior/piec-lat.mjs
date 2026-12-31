// Symulacja: 500 osób przez pięć lat. Porównuje silnik okresów z oryginalną funkcją reguł, dzisiejsze „tylko gdy otworzysz aplikację” z liczeniem według daty
// aktywności oraz sprawdza księgę przy późnym imporcie, pracy offline, zmianie telefonu, korektach, powtórzonym imporcie i przejściu ze starej aplikacji.
// Uruchomienie: TZ=Europe/Warsaw node odbior/piec-lat.mjs [ile=500] [ziarno=2026] [plik wyniku]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {jedenWysilek,osiagniecia,dopisz,polacz,zestawienie,ODZNAKI,poniedzialek,dzienWarszawy} from '../odznaki-okresy.mjs'
import {policz,WARIANTY} from '../odznaki-z-biegow.mjs'
import {stanPomiaru} from '../zasady-wysilku.mjs'
import {losuj} from '../symulator-sezonu.mjs'
import {osobaPieciuLat,DOBA,KONIEC} from './piec-lat-dane.mjs'
import {wzorzec,log} from './wzorzec-okresow.mjs'

const biegPomiaru=p=>({id:p.id,utc:p.utc,metry:p.metry,sekundy:p.czas,typ:p.typ,zrodlo:p.zrodlo})
// To samo scalanie, które dostaje One: wpisy dziennika z poprawkami, bez śladu i bez przerw w zapisie, a obok jazdy.
const zWysilkow=(pomiary,chwila)=>{const l=pomiary.map(p=>stanPomiaru(p,chwila)).filter(p=>p?.aktywny);return jedenWysilek(l.filter(p=>p.dyscyplina==='bieg').map(biegPomiaru),l.filter(p=>p.dyscyplina==='rower'))}
const naiwnie=(pomiary,chwila)=>pomiary.filter(p=>p.zapisano<=chwila&&p.dyscyplina==='bieg').map(biegPomiaru)
const ids=l=>l.map(x=>x.id).sort().join()
const obraz=l=>JSON.stringify([...l].sort((a,b)=>a.id<b.id?-1:1).map(x=>[x.id,x.dzien,x.utc]))
// Okno, którego potrzebują reguły okresowe: bieżący miesiąc, bieżący i poprzedni tydzień.
const poczatekOkna=utc=>Math.min(Date.parse(poniedzialek(dzienWarszawy(utc)))-8*DOBA,Date.parse(dzienWarszawy(utc).slice(0,7)+'-01')-DOBA)
async function sprawdzOsobe(nr,ziarno){
  const o=osobaPieciuLat(nr,{ziarno}),r=losuj(nr*31+ziarno),w={nr,pomiarow:o.pomiary.length,wysilkow:o.prawda.length,bledy:[]}
  const pokaz=(co,ok)=>{if(!ok)w.bledy.push(co)}
  // 1. Silnik wobec oryginału: po każdej aktywności pytamy oryginalną funkcję, co by teraz przyznała.
  const dziennik=zWysilkow(o.pomiary,KONIEC,o).sort((a,b)=>a.utc-b.utc||(a.id<b.id?-1:1)),wynik=osiagniecia(dziennik,{teraz:KONIEC})
  const logi=dziennik.map(log),pierwszy=new Map();let od=0
  for(let i=0;i<logi.length;i++){
    if(logi[i+1]?.utc===logi[i].utc)continue
    const pocz=poczatekOkna(logi[i].utc);while(logi[od].utc<pocz)od++
    for(const id of await wzorzec(logi.slice(od,i+1),logi[i].utc+1))if(!pierwszy.has(id))pierwszy.set(id,logi[i].utc)
    w.pytan=(w.pytan??0)+1
  }
  w.roznic=[...ODZNAKI].filter(id=>(pierwszy.get(id)??null)!==(wynik.find(x=>x.id===id)?.utc??null)).length;pokaz('wzorzec',!w.roznic)
  // Czy okno wystarcza: ta sama chwila z całą historią daje to samo.
  for(let k=0;k<3&&logi.length;k++){const i=Math.floor(r.u()*logi.length),p=poczatekOkna(logi[i].utc),T=logi[i].utc+1,a=await wzorzec(logi.filter(l=>l.utc<T),T),b=await wzorzec(logi.filter(l=>l.utc<T&&l.utc>=p),T);pokaz('okno',[...a].sort().join()===[...b].sort().join())}
  // 2. Kolejność dostarczenia nie ma znaczenia.
  for(let k=0;k<3;k++){const t=dziennik.map(x=>[r.u(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);pokaz('kolejność',obraz(osiagniecia(t,{teraz:KONIEC}))===obraz(wynik))}
  // 3. Życie konta. Serwer przelicza co dwa tygodnie i przy każdym zdarzeniu z listy: koniec offline, nowy telefon, przejście. Powtórzone pliki wchodzą drugi raz.
  const przyjete=new Map(),kolejka=[...o.pomiary].map(p=>o.migracja&&p.utc<o.migracja?{...p,zapisano:Math.max(p.zapisano,o.migracja)}:p).sort((a,b)=>a.zapisano-b.zapisano)
  const chwile=new Set(o.migracja?[o.migracja]:[]);for(let t=o.migracja??Date.UTC(2025,0,14);t<KONIEC;t+=14*DOBA)chwile.add(t);for(const t of [...o.zmianyTelefonu,...o.offline.map(x=>Math.round(x[1]))])if(!o.migracja||t>o.migracja)chwile.add(t);chwile.add(KONIEC)
  // Stara aplikacja do przejścia i dzisiejsze One po nim: odznaka tylko przy otwarciu, z tego, co wtedy było w dzienniku.
  let dzis=[];const dzisMa=new Set(),otw=[]
  for(const t of o.otwarcia){
    const p=poczatekOkna(t),okno=zWysilkow(o.pomiary.filter(x=>x.utc>=p-DOBA&&x.utc<=t&&x.zapisano<=t),t,o).filter(a=>a.utc<=t).map(log)
    if(!okno.length)continue
    otw.push(t);for(const id of await wzorzec(okno,t))if(!dzisMa.has(id)){dzisMa.add(id);dzis.push({id,dzien:dzienWarszawy(t),utc:t,aktywnosc:null,zapisano:t})}
  }
  w.dzis=dzis.length;w.otwarc=otw.length;w.nawyk=o.nawyk
  let ksiega=o.migracja?dzis.filter(x=>x.zapisano<o.migracja):[],j=0;const start=ksiega.length;w.migracja=!!o.migracja;w.powtorzen=0;w.poKorekcie=0;let najdluzej=0
  for(const t of [...chwile].sort((a,b)=>a-b)){
    while(j<kolejka.length&&kolejka[j].zapisano<=t){przyjete.set(kolejka[j].id,kolejka[j]);j++}
    if(o.zmianyTelefonu.includes(t)||t===o.migracja)for(const p of [...przyjete.values()].slice(-60)){przyjete.set(p.id,p);w.powtorzen++}   // nowy telefon wysyła ostatnie pliki jeszcze raz
    const l=zWysilkow([...przyjete.values()],t,o),q=performance.now(),s=osiagniecia(l,{teraz:t}),d=dopisz(ksiega,s,{zapisano:t});najdluzej=Math.max(najdluzej,performance.now()-q)
    pokaz('utrata',ksiega.every((x,i)=>d.ksiega[i]===x));pokaz('duplikat',new Set(d.ksiega.map(x=>x.id)).size===d.ksiega.length)
    pokaz('powtórka',dopisz(d.ksiega,osiagniecia(l,{teraz:t}),{zapisano:t+1}).nowe.length===0)
    ksiega=d.ksiega
  }
  w.ms=najdluzej;w.ksiega=ksiega.length;w.zStarej=start
  const koncowe=osiagniecia(zWysilkow([...przyjete.values()],KONIEC,o),{teraz:KONIEC});pokaz('dziennik końcowy',ids(koncowe)===ids(wynik))
  pokaz('komplet',koncowe.every(x=>ksiega.some(k=>k.id===x.id)));pokaz('data z przyszłości',ksiega.every(x=>x.utc<=x.zapisano))
  w.poKorekcie=zestawienie(ksiega,koncowe).filter(x=>x.teraz!=='warunek spełniony').length
  // 4. Dwa telefony offline, każdy zna część biegów: połączone księgi to ten sam zbiór niezależnie od kolejności i nic ponad to, co jest na serwerze.
  const cz=[0,1].map(k=>dziennik.filter((_,i)=>i%2===k)),[a,b]=cz.map(l=>dopisz([],osiagniecia(l,{teraz:KONIEC}),{zapisano:KONIEC}).ksiega)
  pokaz('łączenie',obraz(polacz(a,b))===obraz(polacz(b,a))&&obraz(polacz(a,a))===obraz(polacz(a)))
  // 5. Prawda i podwójne liczenie.
  const bylo=o.prawda.filter(x=>!x.rower),prawda=osiagniecia(bylo.map(x=>({id:'p'+x.nr,utc:x.utc,metry:x.metry,sekundy:x.czas,typ:o.typ.get(x.nr)})),{teraz:KONIEC}),pr=new Set(prawda.map(x=>x.id))
  const n=osiagniecia(naiwnie(o.pomiary,KONIEC),{teraz:KONIEC}).map(x=>x.id)
  w.prawda=pr.size;w.ponadPrawde=wynik.filter(x=>!pr.has(x.id)).length;w.bezWysilkow=n.filter(id=>!pr.has(id)).length;w.brakWobecPrawdy=[...pr].filter(id=>!wynik.some(x=>x.id===id)).length
  w.stracone=wynik.filter(x=>!dzisMa.has(x.id)).map(x=>x.id);w.dzisPonad=[...dzisMa].filter(id=>!wynik.some(x=>x.id===id)).length
  w.spoznione=wynik.flatMap(x=>{const d=dzis.find(y=>y.id===x.id);return d?[Math.round((Date.parse(d.dzien)-Date.parse(x.dzien))/DOBA)]:[]})
  w.przelomRoku=wynik.filter(x=>x.okres==='tydzien'&&x.od.slice(0,4)!==new Date(Date.parse(x.od)+6*DOBA).toISOString().slice(0,4)).length
  w.propozycje=Object.entries(WARIANTY).flatMap(([id,v])=>Object.keys(v).filter(k=>policz(dziennik,{teraz:KONIEC,warianty:{[id]:k}}).length).map(k=>id+'/'+k))
  return w
}
if(!isMainThread){for(const nr of workerData.nry)parentPort.postMessage(await sprawdzOsobe(nr,workerData.ziarno));process.exit(0)}
else if(process.argv[1]===fileURLToPath(import.meta.url)){
  const ile=+(process.argv[2]??500),ziarno=+(process.argv[3]??2026),W=4,t0=Date.now(),l=[]
  await Promise.all(Array.from({length:W},(_,k)=>new Promise((ok,zle)=>{const x=new Worker(new URL(import.meta.url),{workerData:{ziarno,nry:Array.from({length:ile},(_,i)=>i+1).filter(i=>i%W===k)}});x.on('message',m=>l.push(m));x.on('error',zle);x.on('exit',ok)})))
  if(l.length!==ile)throw Error('Brakuje osób: '+l.length)
  l.sort((a,b)=>a.nr-b.nr);const s=k=>l.reduce((n,x)=>n+(+x[k]||0),0),licz=(t,f)=>{const m={};for(const x of t)m[f(x)]=(m[f(x)]??0)+1;return m},czasy=l.map(x=>x.ms).sort((a,b)=>a-b),bl=l.flatMap(x=>x.bledy)
  const w={osob:ile,ziarno,lat:5,pomiarow:s('pomiarow'),wysilkow:s('wysilkow'),pytanDoOryginalu:s('pytan'),roznicWobecOryginalu:s('roznic'),bledy:licz(bl,x=>x),
    dzisZdobyte:s('dzis'),wedlugDaty:s('ksiega'),stracone:l.reduce((n,x)=>n+x.stracone.length,0),osobZeStrata:l.filter(x=>x.stracone.length).length,straconePoOdznakach:licz(l.flatMap(x=>x.stracone),x=>x),
    straconePoNawyku:Object.fromEntries(Object.entries(Object.groupBy(l,x=>x.nawyk)).map(([k,x])=>[k,{osob:x.length,naOsobe:+(x.reduce((n,y)=>n+y.stracone.length,0)/x.length).toFixed(1)}])),
    dzisPonadWynik:s('dzisPonad'),spoznionePonadTydzien:l.reduce((n,x)=>n+x.spoznione.filter(d=>d>7).length,0),najwiecejNaRaz:Math.max(...l.map(x=>x.stracone.length)),osobPoMigracji:l.filter(x=>x.migracja).length,zostajePoKorekcie:s('poKorekcie'),powtorzonychPlikow:s('powtorzen'),naPrzelomieRoku:s('przelomRoku'),
    ponadPrawde:{jedenWysilek:s('ponadPrawde'),kazdyPomiarOsobno:s('bezWysilkow')},brakWobecPrawdy:s('brakWobecPrawdy'),propozycje:licz(l.flatMap(x=>x.propozycje),x=>x)}
  const czas={najdluzszePrzeliczenieMs:+czasy.at(-1).toFixed(2),mediananajdluzszychMs:+czasy[czasy.length>>1].toFixed(2),calaSymulacjaS:Math.round((Date.now()-t0)/1000)}
  if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(w,null,1)+'\n')
  console.log(JSON.stringify({...w,czas},null,1))
}
