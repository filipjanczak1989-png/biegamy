// Strona One: 90 zmyślonych osób, sezon 2026/2027 i pięć pełnych lat (2027–2031, z przestępnym 2028 i latami ISO o 53 tygodniach: 2026 i 2032).
// Skrypt tylko pyta prawdziwe moduły One i zapisuje pytanie z odpowiedzią. Prawdę liczy osobno wzorzec-sezonu.py, bez kodu One.
// TZ=Europe/Warsaw ONE=<katalog one> node odbior/wzorzec-sezonu.mjs plik.jsonl [osób] ; python3 -I odbior/wzorzec-sezonu.py plik.jsonl
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
const ONE=process.env.ONE??fileURLToPath(new URL('../../',import.meta.url)),z=n=>import(pathToFileURL(join(ONE,n)).href)
const DOBA=864e5,iso=t=>new Date(t).toISOString().slice(0,10),OD=Date.UTC(2026,10,1),DO=Date.UTC(2031,11,31)
const los=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/2**32
const RODZ=['Spokojny','Spokojny','Spokojny','Długi','Tempo','Interwały','Progresja','Regeneracja']
export function osoba(nr){
  const r=los(nr*104729+7),wpisy=[],plan=[],ile=.25+r()*.55,tempo=255+r()*160;let przerwa=0,fala=0,pid=0
  for(let t=OD;t<=DO;t+=DOBA){
    if(przerwa-->0)continue
    if(r()<.004){przerwa=5+Math.floor(r()*40);continue}
    fala=.75+.25*Math.sin(t/DOBA/23);const d=iso(t)
    if(r()<.06){const m=5000+Math.round(r()*9000);if(r()<.5){plan.push({id:++pid,data:d,plan:m,wykonanie:null,naCzas:false});continue}}
    if(r()>ile*fala+.1)continue
    for(let n=r()<.07?2:1;n--;){
      const rodzaj=RODZ[Math.floor(r()*RODZ.length)],wynik=r()<.05?[5000,10000,21098,42195][Math.floor(r()*4)]+Math.floor(r()*60):null
      const metry=wynik??(rodzaj==='Długi'?14000+Math.round(r()*16000):3000+Math.round(r()*11000)),ruch=Math.round(metry/1000*(tempo*(rodzaj==='Tempo'?.86:rodzaj==='Interwały'?.9:1)+r()*30)),czas=ruch+(r()<.4?Math.round(r()*400):0)
      // Godzina miejscowa 5–22, w tym biegi tuż przy północy.
      // Drugi bieg dnia zaczyna się po południu: zapisy nakładające się w czasie to jeden wysiłek i mają osobne testy.
      const h=n?4+r()*3:r()<.03?23.9:13+r()*8,utc=t+Math.round(h*3600)*1000-3600e3
      wpisy.push({dostawca:'intervals',id:'i'+wpisy.length,dzien:null,utc,metry,czas,ruch:nr%2||r()<.9?ruch:null,rodzaj,typ:rodzaj,grupa:'bieg',zrodlo:'sprzet'})
      if(r()<.35)plan.push({id:++pid,data:d,plan:Math.max(1000,Math.round(metry*(.8+r()*.4)/100)*100),wykonanie:{metry},naCzas:false})
    }
  }
  return {nr,wpisy,plan,sprzety:[{id:'a',rodzaj:'Buty',od:'2026-11-01',archiwum:'2028-02-29',poczatek:12000,korekta:0,limit:700000,domyslny:['*']},{id:'b',rodzaj:'Buty',od:'2028-03-01',archiwum:null,poczatek:0,korekta:-1500,limit:900000,domyslny:['*']},{id:'c',rodzaj:'Buty',od:'2029-01-01',archiwum:null,poczatek:0,korekta:0,limit:null,domyslny:['Tempo','Interwały']}]}
}
// Ślad z dystansem urządzenia, postojem i falującą trasą. Prędkość zmienia się skokami co kilka minut.
function slad(nr){
  const r=los(nr*31337+3),p=[];let d=0,v=2.8,wys=120,t=0,kier=1;const n=2400+Math.floor(r()*2400),stop=900+Math.floor(r()*600),ile=40+Math.floor(r()*120),faza=r()*6,amp=3+r()*22
  for(;t<=n;t++){if(t%180===0)v=2.3+r()*1.8;const stoi=t>stop&&t<=stop+ile;if(t&&!stoi)d+=v;wys=120+amp*Math.sin(d/700+faza)+.6*Math.sin(d/9);p.push({t,d:Math.round(d*100)/100,wys:Math.round(wys*10)/10})}
  return {probki:p,stop:[stop,stop+ile]}
}
async function licz({numery}){
  const [dz,okres,rek,nauka,forma,sprz,prze,hist,przel]=await Promise.all(['dziennik.mjs','okres.mjs','rekordy.mjs','nauka-okresow.mjs','forma.mjs','sprzet.mjs','przebieg.mjs','heritage/historia.mjs','heritage/przeliczenie.mjs'].map(z)),kat=mkdtempSync(join(tmpdir(),'sezon-')),w=[]
  try{for(const nr of numery){
    const o=osoba(nr);for(const x of o.wpisy)x.dzien=dz.dataLokalna(x.utc,'Europe/Warsaw')
    const S=l=>{const s=dz.podsumujImporty(l);return [s.metry,s.czas,s.ruch,s.tempo===null?null:Math.round(s.tempo*1e6)/1e6,s.liczba]},odp={dni:o.wpisy.map(x=>x.dzien)}
    odp.lata=Object.fromEntries([2026,2027,2028,2029,2030,2031].map(r=>[r,S(o.wpisy.filter(x=>x.dzien.startsWith(String(r))))]))
    odp.sezony={};for(const x of o.wpisy)(odp.sezony[rek.sezon(x.dzien)]??=[]).push(x);for(const k in odp.sezony)odp.sezony[k]=S(odp.sezony[k])
    for(const skala of ['tydzien','miesiac','rok'])odp[skala]=nauka.okresy({wpisy:o.wpisy,dzis:'2031-12-31',skala,ile:nauka.SKALE[skala].max}).map(x=>[x.od,x.do,x.bieg.metry,x.bieg.ile,x.bieg.czas])
    // Realizacja planu w miesiącach i tygodniach, na różnych dniach odniesienia.
    odp.plan=[];for(let t=OD+nr%7*DOBA;t<=DO;t+=29*DOBA)for(const k of ['tydzien','miesiac','rok']){const q=okres.raport(o.plan,iso(t),k);odp.plan.push([iso(t),k,q.od,q.doDnia,q.planMetry,q.powiazanyPlanMetry,q.wykonanoMetry,q.procent])}
    odp.rekordy=Object.fromEntries(rek.zestaw(o.wpisy.map((x,i)=>({metry:x.metry,setne:x.czas*100,dzien:x.dzien,zrodlo:'trening',nr:i})),'2031-12-31').filter(x=>[5000,10000,21097.5,42195].includes(x.metry)).map(x=>{const y=x.klasy.trening;return [x.metry,[y.zyciowy.setne/100,y.zyciowy.dzien,y.rok?.setne/100||null,y.sezony.map(s=>[s.sezon,s.wynik.setne/100]).sort()]]}))
    odp.forma=[];for(let t=OD+(80+nr%30)*DOBA;t<=DO;t+=61*DOBA){const d=iso(t),f=forma.forma(o.wpisy,[],d);odp.forma.push([d,f.stan,f.monotonia_7d??null,f.strain_7d??null])}
    odp.sprzet=sprz.sprzetZPrzebiegiem(o.sprzety,o.wpisy).map(x=>[x.id,x.razem,x.zuzycie,x.stan,x.zDziennika.treningow])
    // Przerwa przed każdą oceną: bez niej środowisko reguł nie zwalnia pamięci.
    // Odznaki okresowe: ta sama osoba otwiera aplikację na koniec, co tydzień albo dwa razy w roku.
    odp.odznaki={};const zm=o.wpisy.map((x,i)=>({id:'o'+i,wersja:1,aktywna:true,metry:x.metry,sekundy:x.ruch??x.czas,typ:x.rodzaj,utc:x.utc,zrodlo:'sprzet'}))
    for(const [co,krok] of [['na koniec',null],...(nr%4===0?[['dwa razy w roku',183]]:[]),...(nr===0?[['co tydzień',7]]:[])]){
      const plik=join(kat,nr+co.replaceAll(' ','')+'.db'),db=new DatabaseSync(plik);db.exec('PRAGMA synchronous=OFF;PRAGMA journal_mode=MEMORY');przel.wlacz(db,OD)
      const h=hist.historia(db,{org:'bm',konto:'z'}),otw=async t=>(await new Promise(r=>setImmediate(r)),h.ocenMigawke({org:'bm',konto:'z',zakres:'sport',zmiany:zm.filter(x=>x.utc<=t),sprawdzAktualnosc(){}},t,{}))
      if(krok)for(let t=OD+krok*DOBA;t<DO;t+=krok*DOBA)await otw(t)
      const {lista}=await otw(DO+DOBA);odp.odznaki[co]=Object.fromEntries(lista.map(x=>[x.id,x.czas]));db.close();rmSync(plik)
    }
    const s=slad(nr),p=prze.przebieg({format:'FIT',nazwa:'',surowe:{utc:OD,probki:s.probki.map(x=>({...x})),czesci:[{od:0,do:s.probki.at(-1).t,dyscyplina:'bieg'}],stopy:[s.stop],lapy:[]}}),m=prze.miary(p)
    odp.slad={metry:p.metry,czas:m.czas,ruch:m.ruch,wGore:m.wGore,wDol:m.wDol,km:prze.kilometry(p).map(x=>[x.czas,x.ruch,x.metry,x.tempo])}
    w.push(JSON.stringify({nr,wpisy:o.wpisy.map(x=>[x.utc,x.metry,x.czas,x.ruch,x.rodzaj]),plan:o.plan,sprzety:o.sprzety,slad:{p:s.probki.map(x=>[x.t,x.d,x.wys]),stop:s.stop},odp}))
  }}finally{rmSync(kat,{recursive:true,force:true})}
  return w
}
if(!isMainThread)parentPort.postMessage(await licz(workerData))
else{
  // Małe porcje w osobnych wątkach: koniec wątku zwalnia pamięć, a całość mieści się w zwykłym komputerze.
  const ile=Number(process.argv[3]??90),porcje=Array.from({length:Math.ceil(ile/5)},(_,n)=>Array.from({length:Math.min(5,ile-5*n)},(_,i)=>5*n+i)),w=[]
  const watek=async()=>{for(let n;n=porcje.shift();)w.push(...await new Promise((ok,zle)=>{const x=new Worker(new URL(import.meta.url),{workerData:{numery:n}});x.on('message',ok);x.on('error',zle)}))}
  await Promise.all([watek(),watek(),watek()]);writeFileSync(process.argv[2],w.join('\n')+'\n');console.log('osób',w.length)
}
