// 500 osób × 10 lat: dziennik, rekordy, odznaki, klasyfikacje, akcje i statystyki trenera wobec prawdy, silnikami One.
// Uruchomienie: TZ=Europe/Warsaw [ONE=<katalog one>] node odbior/dziesiec-lat.mjs [ile=500] [ziarno=2027] [plik wyniku] [plik dla wzorca .jsonl]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {writeFileSync,openSync,writeSync,closeSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {biegacz,dzienW,los,LATA,TERAZ,DOBA} from './dziesiec-lat-dane.mjs'
import {dziennikOsoby,prawdomowny,doTrenera,doOdznak,doAkcji,podsumujImporty,rekordy,akcje,trendy,odznaki} from './dziesiec-lat-one.mjs'
import {pochodzenieOkresu} from '../pochodzenie-kilometra.mjs'
const TRYBY=[['dziś',{zegar:false}],['z łatką 03',{zegar:true}],['z łatkami 03 i 04',{zegar:true,podroz:true}]]
const suma=(l,f=x=>x)=>l.reduce((n,x)=>n+f(x),0),LATA10=Array.from({length:LATA},(_,i)=>String(2027+i)),MIES=LATA10.flatMap(r=>Array.from({length:12},(_,m)=>r+'-'+String(m+1).padStart(2,'0')))
const wPolsce=utc=>odznaki.dzienWarszawy(utc),DYST=[5000,10000,21097.5,42195]
const doRekordu=(metry,czas,dzien,nr)=>({metry,setne:czas*100,dzien,zrodlo:'trening',nr})
const zyciowe=l=>Object.fromEntries(rekordy.zestaw(l,'2036-12-31').filter(x=>DYST.includes(x.metry)).map(x=>[x.metry,x.klasy.trening.zyciowy]))
const idsOdznak=l=>new Map(odznaki.osiagniecia(l,{teraz:TERAZ}).map(x=>[x.id,x]))
// Stan wpisu w danej chwili: ostatnia wersja zapisana najpóźniej wtedy.
const wChwili=(wszystkie,t)=>wszystkie.flatMap(w=>{const v=w.wersje.findLast(v=>v.zapisano<=t);return v?.aktywny?[{...w,metry:v.metry,czas:v.czas}]:[]})
export const okno=m=>{const [r,n]=m.split('-').map(Number);return {start:m+'-01',koniec:new Date(Date.UTC(r,n,0)).toISOString().slice(0,10),limitM:100000,wystartowala:true,zamknieta:false}}
// Ostatnia minuta miesiąca w Polsce. Po niej rozlicz() zwraca archiwum.
export const koniecMiesiaca=m=>{let t=Date.parse(okno(m).koniec+'T23:59:59.999Z');return t-(dzienW(t,'Europe/Warsaw')>okno(m).koniec?36e5*(dzienW(t-36e5,'Europe/Warsaw')>okno(m).koniec?2:1):0)}
export function rozlicz500(nr,ziarno,{pelne=false}={}){
  const o=biegacz(nr,{ziarno}),P=new Map(o.prawda.map(w=>[w.nr,w])),bylo=o.prawda.filter(w=>!w.rower),w={nr,dwa:o.dwa,treningow:bylo.length,pomiarow:o.pomiary.length}
  const prRok=Object.fromEntries(LATA10.map(r=>[r,0]));for(const x of bylo)if(prRok[x.dzien.slice(0,4)]!==undefined)prRok[x.dzien.slice(0,4)]+=x.metry
  const prO=idsOdznak(bylo.map(x=>({id:'p'+x.nr,utc:x.utc,metry:x.metry,sekundy:x.czas,typ:x.typ})))
  // Ten sam zestaw prawdziwych biegów, ale z dobą miejsca biegu zamiast doby warszawskiej: ile odznak zależy od wyboru doby.
  const prM=idsOdznak(bylo.map((x,i)=>({id:'p'+x.nr,utc:Date.parse(x.dzien+'T10:00Z')+i%1000,metry:x.metry,sekundy:x.czas,typ:x.typ})));w.dobaMiejsca={tylkoWarszawska:[...prO.keys()].filter(i=>!prM.has(i)),tylkoMiejsca:[...prM.keys()].filter(i=>!prO.has(i)),wInnymOkresie:[...prM].filter(([i,x])=>prO.has(i)&&prO.get(i).od!==x.od).length}
  const prR=zyciowe(bylo.map(x=>doRekordu(x.metry,x.czas,x.dzien,x.nr)))
  for(const [tryb,op] of TRYBY){
    const d=dziennikOsoby(o.pomiary,op),t=w[tryb]={}
    // 1. Dziennik: suma roku i dokładny rozkład różnicy na przyczyny. Każdy metr różnicy ma jedną przyczynę.
    const grupy=new Map();for(const x of d.wpisy){const n=x.nr;(grupy.get(n)??grupy.set(n,[]).get(n)).push(x)}
    const przyczyny={},doloz=(k,m)=>{if(m){(przyczyny[k]??={plus:0,minus:0,ile:0})[m>0?'plus':'minus']+=Math.abs(m);przyczyny[k].ile++}}
    const skaza=new Map(o.pomiary.map(p=>[p.dostawca+'/'+p.id,p.skaza]))
    for(const [n,g] of grupy){const pr=P.get(n)
      if(pr.rower){doloz(d.jazdy.some(j=>j.nr===n)?'jazda jako bieg, choć zegarek zapisał jazdę':'jazda jako bieg, bez drugiego zapisu',suma(g,x=>x.metry));continue}
      const czesci=g.every(x=>skaza.get(x.dostawca+'/'+x.id)==='zapis w dwóch częściach')&&new Set(g.map(x=>x.id.replace(/b$/,''))).size===1
      let l=g;if(g.length>1&&!czesci){const naj=[...g].sort((a,b)=>Math.abs(a.metry-pr.metry)-Math.abs(b.metry-pr.metry))[0];const sk=g.filter(x=>x!==naj).map(x=>skaza.get(x.dostawca+'/'+x.id)??skaza.get(naj.dostawca+'/'+naj.id)??'inna');doloz('ten sam bieg dwa razy: '+(sk.some(s=>s.startsWith('zegar'))||[naj,...g].some(x=>skaza.get(x.dostawca+'/'+x.id)?.startsWith('zegar'))?[naj,...g].map(x=>skaza.get(x.dostawca+'/'+x.id)).find(s=>s?.startsWith('zegar')):sk[0]),suma(g,x=>x.metry)-naj.metry);l=[naj]}
      const m=suma(l,x=>x.metry)-pr.metry,x=l[0],czl=x.wersje.some(v=>v.typ==='dystans'&&!v.pomiarZ);doloz(czl?'poprawka osoby':skaza.get(x.dostawca+'/'+x.id)&&!x.pomiarZ?skaza.get(x.dostawca+'/'+x.id):'dokładność urządzenia',m)}
    for(const x of bylo)if(!grupy.has(x.nr))doloz(d.wszystkie.some(y=>y.nr===x.nr)?'ukryty przez osobę':'brak zapisu',-x.metry)
    t.przyczyny=przyczyny
    const rokD=Object.fromEntries(LATA10.map(r=>[r,podsumujImporty(d.wpisy.filter(x=>x.dzien.startsWith(r))).metry])),rokPl=Object.fromEntries(LATA10.map(r=>[r,0]));for(const x of d.wpisy){const r=wPolsce(x.utc).slice(0,4);if(rokPl[r]!==undefined)rokPl[r]+=x.metry}
    const wszyscy=suma(d.wpisy,x=>x.metry)-suma(bylo,x=>x.metry),zPrzyczyn=suma(Object.values(przyczyny),x=>x.plus-x.minus);if(wszyscy!==zPrzyczyn)throw Error('Rozkład różnicy się nie sumuje: '+nr+' '+wszyscy+' '+zPrzyczyn)
    t.lata=LATA10.map(r=>[prRok[r],rokD[r],rokPl[r]])
    // 2. Statystyki trenera: te same wpisy, silnik nauka-okresow.mjs. Suma lat, miesięcy i dni musi być równa dziennikowi.
    const wT=d.wpisy.map(doTrenera),ok=trendy.okresy({wpisy:wT,dzis:'2036-12-31',skala:'rok',ile:10});t.trenerRozne=ok.filter(x=>x.bieg.metry!==rokD[x.od.slice(0,4)]).length
    const mies=trendy.okresy({wpisy:wT,dzis:'2036-12-31',skala:'miesiac',ile:60}),mD=new Map();for(const x of d.wpisy)mD.set(x.dzien.slice(0,7),(mD.get(x.dzien.slice(0,7))??0)+x.metry);t.trenerRozne+=mies.filter(x=>x.bieg.metry!==(mD.get(x.od.slice(0,7))??0)).length
    // 3. Doba miejsca biegu wobec doby warszawskiej: dziennik i trener biorą pierwszą, odznaki i akcje drugą.
    const inny=d.wpisy.filter(x=>wPolsce(x.utc)!==x.dzien);t.doby={biegow:inny.length,miesiecy:inny.filter(x=>wPolsce(x.utc).slice(0,7)!==x.dzien.slice(0,7)).length,lat:inny.filter(x=>wPolsce(x.utc).slice(0,4)!==x.dzien.slice(0,4)).length,tygodni:inny.filter(x=>odznaki.poniedzialek(wPolsce(x.utc))!==odznaki.poniedzialek(x.dzien)).length,osobolat:LATA10.filter(r=>rokD[r]!==rokPl[r]).length}
    // 4. Rekordy.
    const maR=zyciowe(d.wpisy.map(x=>doRekordu(x.metry,x.czas,x.dzien,x.nr)));t.rekordy=DYST.map(m=>{const a=prR[m],b=maR[m];if(!b)return a?'brak':'nie ma i nie było';const pr=P.get(b.nr);if(pr.rower)return 'z jazdy';if(!rekordy.naDystansie(pr.metry,m))return pr.metry<Math.floor(m)?'bieg za krótki':'bieg za długi';return a.nr===b.nr?'zgodny':'inny bieg'})
    // 5. Odznaki.
    const maO=idsOdznak(doOdznak(d.wpisy,d.jazdy));t.odznak=maO.size;t.niezasluzone=[...maO.keys()].filter(i=>!prO.has(i));t.pominiete=[...prO.keys()].filter(i=>!maO.has(i))
    // Przyczyna: co trzeba zamienić na prawdę, żeby niesłuszna odznaka zniknęła albo pominięta wróciła. Pierwsza wystarczająca zamiana.
    const wpO=d.wpisy.map(x=>({...x,zr:x})),zam={'jazda jako bieg':wpO.filter(x=>!P.get(x.nr).rower),'ten sam bieg dwa razy':[...new Map(wpO.map(x=>[skaza.get(x.dostawca+'/'+x.id)==='zapis w dwóch częściach'?x.dostawca+x.id:x.nr,x])).values()],'dystans z urządzenia lub poprawki':wpO.map(x=>grupy.get(x.nr).length===1&&!P.get(x.nr).rower?{...x,metry:P.get(x.nr).metry}:x),'zapis w dwóch częściach':[...new Map(wpO.map(x=>[x.nr,x])).values()],'brak zapisu':[...wpO,...bylo.filter(x=>!grupy.has(x.nr)).map(x=>({...x,dostawca:'brak',id:'b'+x.nr,zrodlo:'recznie'}))]}
    t.powody=[];if(t.niezasluzone.length||t.pominiete.length){const S=Object.entries(zam).map(([k,l])=>[k,idsOdznak(doOdznak(l,d.jazdy))]);for(const [r,l,chce] of [['niesłuszna',t.niezasluzone,false],['pominięta',t.pominiete,true]])for(const i of l)t.powody.push(r+': '+(S.find(([,m])=>m.has(i)===chce)?.[0]??'kilka naraz'))}
    t.innyTydzien=[...maO].filter(([i,x])=>prO.has(i)&&prO.get(i).od!==x.od).length
    // 6. Akcje i klasyfikacje: sto dwadzieścia miesięcy. Ogłoszone: to, co One wiedziało na koniec miesiąca.
    t.akcje=MIES.map(m=>{const ok=okno(m),kon=koniecMiesiaca(m),blisko=d.wszystkie.filter(x=>Math.abs(x.utc-kon+15*DOBA)<19*DOBA),licz=l=>akcje.rozlicz(ok,doAkcji(l.filter(x=>x.utc<=kon)),kon).metry??0
      return [licz(wChwili(blisko,kon)),licz(blisko.filter(x=>x.aktywny))]})
    // 7. Pytania i odpowiedzi.
    const zb=d.pytania.filter(q=>!q.naprawdeTenSam);t.pytan=d.pytania.length;t.zbednych=zb.length;t.zbednychPara=zb.filter(q=>{const n=+q.id.replace(/\D/g,'');return P.get(n)?.para}).length;t.oZegar=[true,false].map(z=>d.pytania.filter(q=>q.zZegara&&q.naprawdeTenSam===z).length);t.najwiecejDnia=Math.max(0,...Object.values(d.pytania.reduce((m,q)=>{const k=Math.floor(q.kiedy/DOBA);m[k]=(m[k]??0)+1;return m},{})))
    // 8. Pochodzenie: każdy metr sumy rocznej ma wpis, pomiar i decyzję.
    const poch=LATA10.map(r=>pochodzenieOkresu({historia:d.wszystkie.map(x=>({dostawca:x.dostawca,id:x.id,zrodlo:x.zrodlo,dzien:x.dzien,wersje:x.wersje.map((v,i)=>({...v,utc:x.utc,strefa:x.strefa,urzadzenie:x.urzadzenie,zrodlo:x.zrodlo,...(x.decyzja&&!i?{decyzja:x.decyzja}:{})}))}))},r))
    t.pochodzenieRozne=poch.filter((p,i)=>p.metry!==rokD[LATA10[i]]||suma(p.pozycje,x=>x.metry)!==p.metry).length;t.skad={};for(const p of poch)for(const [k,x] of Object.entries(p.skad))t.skad[k]=(t.skad[k]??0)+x.metry
    if(pelne)w.dziennik=d
  }
  // 9. Dwa podobne treningi dziennie: co się dzieje z biegami, gdy osoba odpowiada prawdziwie i gdy myli się w co dwudziestym pytaniu.
  const pary=new Map();for(const x of bylo)if(x.para)(pary.get(x.para)??pary.set(x.para,[]).get(x.para)).push(x)
  const dwojki=[...pary.values()].filter(l=>l.length===2);w.pary=dwojki.length
  if(dwojki.length){const r=los(ziarno,nr,99),pomylka=(n,k,rada)=>{const p=prawdomowny(n,k,rada);return r.p(.05)?p==='osobny'?rada??'duplikat':'osobny':p}
    w.dwojki={};for(const [n,op] of [...TRYBY,['z łatkami, co 20. odpowiedź błędna',{zegar:true,podroz:true,odpowiedz:pomylka}]]){const d=dziennikOsoby(o.pomiary,op),ma=new Set(d.wszystkie.map(x=>x.nr)),mial=new Set(o.pomiary.map(p=>p.nr)),pyt=d.pytania.filter(q=>!q.naprawdeTenSam&&P.get(+q.id.replace(/\D/g,''))?.para)
      const stracone=dwojki.flat().filter(x=>mial.has(x.nr)&&!ma.has(x.nr));w.dwojki[n]={pytan:pyt.length,par:new Set(pyt.map(q=>P.get(+q.id.replace(/\D/g,'')).para)).size,parZwyklych:new Set(pyt.map(q=>P.get(+q.id.replace(/\D/g,''))).filter(x=>!x.rowno).map(x=>x.para)).size,straconych:stracone.length,metry:suma(stracone,x=>x.metry)}}
    w.odstepy=dwojki.map(([a,b])=>{const h=(b.utc-a.utc)/36e5;return a.rowno?'równo 1, 2 albo 3 h (złośliwe)':h<3.1?'do 3 h':h<6?'3–6 h':'ponad 6 h'}).reduce((m,k)=>(m[k]=(m[k]??0)+1,m),{})}
  w.prawdaAkcje=MIES.map(m=>{const s=new Map();for(const x of bylo)if(wPolsce(x.utc).startsWith(m))s.set(wPolsce(x.utc),(s.get(wPolsce(x.utc))??0)+x.metry);return suma([...s.values()],n=>Math.min(n,100000))})
  return w
}
if(!isMainThread){for(const nr of workerData.nry){const w=rozlicz500(nr,workerData.ziarno,{pelne:workerData.wzorzec});const d=w.dziennik;delete w.dziennik
    parentPort.postMessage({w,wz:workerData.wzorzec?JSON.stringify({nr,wpisy:d.wszystkie.map(x=>[x.dostawca+'/'+x.id,x.utc,x.strefa,x.zrodlo,x.wersje.map(v=>[v.typ,v.metry,v.czas,v.aktywny,v.zapisano])]),jazdy:d.jazdy.map(x=>[x.utc,x.czas]),lata:w[TRYBY.at(-1)[0]].lata.map(x=>x.slice(1)),akcje:w[TRYBY.at(-1)[0]].akcje,rekordy:zyciowe(d.wpisy.map(x=>doRekordu(x.metry,x.czas,x.dzien,x.nr)))}):null})}process.exit(0)}
else if(process.argv[1]===fileURLToPath(import.meta.url)){
  const ile=+(process.argv[2]??500),ziarno=+(process.argv[3]??2027),plikWz=process.argv[5],l=[],fd=plikWz?openSync(plikWz,'w'):null
  await Promise.all([0,1,2,3].map(k=>new Promise((ok,zle)=>{const x=new Worker(new URL(import.meta.url),{workerData:{ziarno,wzorzec:!!plikWz,nry:Array.from({length:ile},(_,i)=>i+1).filter(i=>i%4===k)}});x.on('message',({w,wz})=>{l.push(w);if(fd)writeSync(fd,wz+'\n')});x.on('error',zle);x.on('exit',ok)})))
  if(fd)closeSync(fd);if(l.length!==ile)throw Error('Brakuje osób: '+l.length);l.sort((a,b)=>a.nr-b.nr)
  console.log(JSON.stringify(zbierz(l,ziarno),null,1));if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(zbierz(l,ziarno),null,1)+'\n')
}
export function zbierz(l,ziarno){
  const licz=(x,f=y=>y)=>x.reduce((m,y)=>(m[f(y)]=(m[f(y)]??0)+1,m),{}),proc=(a,b)=>+(100*a/b).toFixed(2)
  const w={osob:l.length,ziarno,lat:LATA,treningow:suma(l,x=>x.treningow),pomiarow:suma(l,x=>x.pomiarow),kmPrawdziwych:Math.round(suma(l,x=>suma(x['dziś'].lata,y=>y[0]))/1000)}
  for(const [t] of TRYBY){
    const p={};for(const x of l)for(const [k,v] of Object.entries(x[t].przyczyny)){const y=p[k]??={ile:0,kmPlus:0,kmMinus:0};y.ile+=v.ile;y.kmPlus+=v.plus/1000;y.kmMinus+=v.minus/1000}
    for(const y of Object.values(p)){y.kmPlus=Math.round(y.kmPlus);y.kmMinus=Math.round(y.kmMinus)}
    const lata=l.flatMap(x=>x[t].lata).filter(y=>y[0]>0),odch=lata.map(y=>Math.abs(y[1]-y[0])/y[0]).sort((a,b)=>a-b)
    const top=(f,m)=>l.map(x=>({nr:x.nr,m:f(x,m)})).filter(x=>x.m>0).sort((a,b)=>b.m-a.m||a.nr-b.nr).slice(0,3).map(x=>x.nr),mies=MIES.map((_,m)=>[top((x,m)=>x.prawdaAkcje[m],m),top((x,m)=>x[t].akcje[m][0],m),top((x,m)=>x[t].akcje[m][1],m)]),zbior=a=>[...a].sort().join()
    w[t]={dziennik:{osobolat:lata.length,odchylenie:{mediana:proc(odch[odch.length>>1],1),p95:proc(odch[Math.floor(odch.length*.95)],1),najwieksze:proc(odch.at(-1),1)},ponad10proc:odch.filter(x=>x>.1).length,przyczyny:Object.fromEntries(Object.entries(p).sort((a,b)=>b[1].kmPlus+b[1].kmMinus-a[1].kmPlus-a[1].kmMinus))},
      trener:{sumRoznychOdDziennika:suma(l,x=>x[t].trenerRozne)},doby:Object.fromEntries(['biegow','tygodni','miesiecy','lat','osobolat'].map(k=>[k,suma(l,x=>x[t].doby[k])])),
      rekordy:licz(l.flatMap(x=>x[t].rekordy)),odznaki:{zdobytych:suma(l,x=>x[t].odznak),niezasluzonych:suma(l,x=>x[t].niezasluzone.length),ktore:licz(l.flatMap(x=>x[t].niezasluzone)),powody:licz(l.flatMap(x=>x[t].powody)),pominietych:suma(l,x=>x[t].pominiete.length),wInnymOkresie:suma(l,x=>x[t].innyTydzien)},
      akcje:{miesiecy:MIES.length,kmPrawdziwych:Math.round(suma(l,x=>suma(x.prawdaAkcje))/1000),kmOgloszonych:Math.round(suma(l,x=>suma(x[t].akcje,a=>a[0]))/1000),kmDoszloPozniej:Math.round(suma(l,x=>suma(x[t].akcje,a=>Math.max(0,a[1]-a[0])))/1000),kmUbyloPozniej:Math.round(suma(l,x=>suma(x[t].akcje,a=>Math.max(0,a[0]-a[1])))/1000)},
      klasyfikacje:{trojkaInnaNizPrawdziwa:mies.filter(m=>zbior(m[0])!==zbior(m[1])).length,trojkaInnaPoPozniejszychZapisach:mies.filter(m=>zbior(m[2])!==zbior(m[1])).length},
      pytania:{razem:suma(l,x=>x[t].pytan),zbednych:suma(l,x=>x[t].zbednych),zbednychODwaPodobne:suma(l,x=>x[t].zbednychPara),oPrzestawionyZegar:{slusznych:suma(l,x=>x[t].oZegar[0]),zbednych:suma(l,x=>x[t].oZegar[1])},osobMa50iWiecejJednegoDnia:l.filter(x=>x[t].najwiecejDnia>=50).length,najwiecejJednegoDnia:Math.max(...l.map(x=>x[t].najwiecejDnia))},
      pochodzenie:{latZRozniaca:suma(l,x=>x[t].pochodzenieRozne),kmSkad:Object.fromEntries(Object.entries(l.reduce((m,x)=>{for(const [k,v] of Object.entries(x[t].skad))m[k]=(m[k]??0)+v;return m},{})).map(([k,v])=>[k,Math.round(v/1000)]))}}
  }
  w.odznakiADoba={tylkoPrzyWarszawskiej:licz(l.flatMap(x=>x.dobaMiejsca.tylkoWarszawska)),tylkoPrzyDobieMiejsca:licz(l.flatMap(x=>x.dobaMiejsca.tylkoMiejsca)),wInnymOkresie:suma(l,x=>x.dobaMiejsca.wInnymOkresie)}
  const dw=l.filter(x=>x.dwojki);w.dwaPodobne={osob:dw.length,par:suma(dw,x=>x.pary),odstepy:dw.reduce((m,x)=>{for(const [k,v] of Object.entries(x.odstepy))m[k]=(m[k]??0)+v;return m},{}),...Object.fromEntries([...TRYBY.map(x=>x[0]),'z łatkami, co 20. odpowiedź błędna'].map(k=>[k,{pytan:suma(dw,x=>x.dwojki[k].pytan),parZPytaniem:suma(dw,x=>x.dwojki[k].par),wTymZwyklych:suma(dw,x=>x.dwojki[k].parZwyklych),straconychBiegow:suma(dw,x=>x.dwojki[k].straconych),straconychKm:Math.round(suma(dw,x=>x.dwojki[k].metry)/1000)}]))}
  return w
}
