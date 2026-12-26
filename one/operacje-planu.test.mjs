import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,SRODA} from './convergence/swiat-fit.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const ID=n=>String(n).padStart(32,'0')
const B={kroki:[{rodzaj:'Spokojny',metry:2000},{powtorz:4,kroki:[{rodzaj:'Interwał',metry:1000,cel:{miara:'tempo',od:240,do:245}}],przerwa:{rodzaj:'Trucht',sekundy:120}}]}
async function start(t){
  const x=await swiat(t,BETA)
  let teraz=SRODA
  x.piotr=await x.wejdz('piotr','trener')
  x.zlec=async(data,o={},cel='ania')=>{
    x.czas(teraz+=1000)
    const {wersje}=await x.s.ok('tydzienPlanu',{cel,od:data},x.piotr)
    return x.s.ok('zlecBieg',{cel,id:null,wersja:wersje.trener,data,typ:'Spokojny bieg',metry:8000,...o},x.piotr)
  }
  x.zrob=async(q,sesja=x.piotr)=>{const p=await x.s.ok('podgladZmian',q,sesja);return [p,await x.s.ok('zmienWiele',{...q,podpis:p.podpis},sesja)]}
  x.okres=(sesja=x.piotr,q={cel:'ania'},od='2026-12-21',koniec='2027-02-28')=>x.s.ok('kalendarzOkresu',{...q,od,do:koniec},sesja)
  x.zmiany=async()=>{const o=await x.okres();return {wersja:o.wersje.trener,zmiany:o.zmiany}}
  x.dni=async(...a)=>Object.entries((await x.okres(...a)).dni).filter(([,d])=>d.plan.length).map(([d,o])=>d+' '+o.plan.map(j=>j.typ+(j.metry?' '+j.metry:'')).join('+'))
  return x
}

test('trener przesuwa, kopiuje i skaluje wiele treningów naraz, a całość cofa jednym ruchem',async t=>{
  const x=await start(t),{ok}=x.s,l=[]
  for(const [d,o] of [['2026-12-24',{}],['2026-12-26',{typ:'Długi bieg',metry:20000}],['2026-12-28',{typ:'Interwały',metry:null,budowa:B,pora:'rano',odmiana:'Stadion'}]])l.push((await x.zlec(d,o)).id)
  const q={cel:'ania',wersja:3,id:l,co:'przesun',dni:2}
  const p=await ok('podgladZmian',q,x.piotr)
  assert.deepEqual([p.ile,p.pominietych,p.zmiany.map(w=>w.przed.data+'>'+w.data)],[3,0,['2026-12-24>2026-12-26','2026-12-26>2026-12-28','2026-12-28>2026-12-30']])
  assert.equal((await x.dni())[0],'2026-12-24 Spokojny bieg 8000','podgląd niczego nie zapisuje')
  assert.equal(await x.st('zmienWiele',{...q,podpis:'x'},x.piotr),409,'bez podglądu nie ma zapisu')
  const w=await ok('zmienWiele',{...q,podpis:p.podpis},x.piotr)
  assert.deepEqual([w.od,w.do,w.ile],[3,6,3])
  assert.equal(await x.st('zmienWiele',{...q,podpis:p.podpis},x.piotr),409,'drugie kliknięcie nie przesuwa drugi raz')
  let o=await x.okres()
  assert.deepEqual(o.dni['2026-12-30'].plan.map(j=>[j.typ,j.pora,j.odmiana,j.struktura,j.metry]),[['Interwały','rano','Stadion',true,6000]],'struktura i dopiski jadą z treningiem')
  // Kopia na dwa kolejne tygodnie: nowe jednostki, stare zostają.
  const [,k]=await x.zrob({cel:'ania',wersja:6,id:l.slice(0,2),co:'kopiuj',dni:7,razy:2})
  assert.equal(k.ile,4)
  assert.deepEqual((await x.dni()).map(d=>d.slice(0,10)),['2026-12-26','2026-12-28','2026-12-30','2027-01-02','2027-01-04','2027-01-09','2027-01-11'])
  // Objętość omija trening ze strukturą, a tempo omija resztę.
  const [ob]=await x.zrob({cel:'ania',wersja:10,id:l,co:'objetosc',procent:80})
  assert.deepEqual([ob.ile,ob.pominiete.map(z=>z.powod),ob.zmiany.map(z=>z.metry)],[2,['ma strukturę'],[6400,16000]])
  const [te]=await x.zrob({cel:'ania',wersja:12,id:l,co:'tempo',sekundy:-5})
  assert.deepEqual([te.ile,te.zmiany[0].budowa.kroki[1].kroki[0].cel],[1,{miara:'tempo',od:235,do:240}])
  const z=await x.zmiany()
  assert.deepEqual(z.zmiany.map(g=>g.ile),[2,4,3])
  // Cofnięcie objętości przywraca kilometry. Pojedyncza zmiana tempa zostaje, bo to inna operacja.
  const c=await ok('cofnijZmiany',{cel:'ania',czas:z.zmiany[0].czas,wersja:z.wersja},x.piotr)
  assert.deepEqual(c,{cofnieto:2,zostalo:0})
  assert.ok((await x.dni()).includes('2026-12-26 Spokojny bieg 8000'))
  // Cofnięcie kopii usuwa kopie i nic więcej.
  const z2=await x.zmiany()
  await ok('cofnijZmiany',{cel:'ania',czas:z.zmiany[1].czas,wersja:z2.wersja},x.piotr)
  assert.equal((await x.dni()).length,3)
  await x.restart()
  assert.equal((await x.dni(await x.wejdz('piotr','trener'))).length,3)
})

test('dokładny dystans i całkiem inny bieg: jeden trening naraz, zadane tempo zostaje, serii nikt nie skraca, a opis poprzedniego nie przechodzi na nowy',async t=>{
  const x=await start(t),{ok}=x.s,jeden={kroki:[{rodzaj:'Spokojny',metry:8000,cel:{miara:'tempo',od:330,do:350}}]}
  const zwykly=(await x.zlec('2026-12-24',{opis:'Luźno.',pora:'rano'})).id,tempo=(await x.zlec('2026-12-26',{metry:null,budowa:jeden})).id,seria=(await x.zlec('2026-12-28',{typ:'Interwały',metry:null,budowa:B,opis:'Równo.',pora:'wieczorem',odmiana:'Stadion'})).id
  const [a]=await x.zrob({cel:'ania',wersja:3,id:[zwykly],co:'dystans',metry:5300})
  assert.deepEqual([a.ile,a.zmiany[0].przed.metry,a.zmiany[0].metry,a.zmiany[0].opis,a.zmiany[0].pora],[1,8000,5300,'Luźno.','rano'])
  const [b]=await x.zrob({cel:'ania',wersja:4,id:[tempo],co:'dystans',metry:6000})
  assert.deepEqual([b.zmiany[0].metry,b.zmiany[0].budowa.kroki,b.zmiany[0].odcinki.map(o=>[o.metry,o.tempo])],[6000,[{...jeden.kroki[0],metry:6000}],[[6000,330]]])
  const c=await ok('podgladZmian',{cel:'ania',wersja:5,id:[seria],co:'dystans',metry:5000},x.piotr)
  assert.deepEqual([c.ile,c.pominiete.map(z=>z.powod)],[0,['ma strukturę']])
  const [d]=await x.zrob({cel:'ania',wersja:5,id:[seria],co:'podmien',typ:'Spokojny bieg',metry:7000})
  assert.deepEqual({...d.zmiany[0],przed:d.zmiany[0].przed.typ},{id:seria,data:'2026-12-28',typ:'Spokojny bieg',metry:7000,pora:'wieczorem',decyzja:'zapis',przed:'Interwały'})
  assert.deepEqual(await x.dni(),['2026-12-24 Spokojny bieg 5300','2026-12-26 Spokojny bieg 6000','2026-12-28 Spokojny bieg 7000'])
  for(const zly of [{co:'dystans',metry:499},{co:'dystans',metry:5000.5},{co:'dystans'},{co:'podmien',typ:'Rower',metry:9000},{co:'podmien',typ:'Dzień wolny',metry:9000},{co:'podmien',typ:'Tempo'}])assert.equal(await x.st('podgladZmian',{cel:'ania',wersja:6,id:[zwykly],...zly},x.piotr),400,JSON.stringify(zly))
  assert.equal(await x.st('podgladZmian',{cel:'ania',wersja:6,id:[zwykly,tempo],co:'dystans',metry:5000},x.piotr),400,'dokładny dystans to zawsze jeden trening')
  // Odcinki bez budowy, czyli jednostki z prostszego formularza. Jeden odcinek jedzie z dystansem, seria nie.
  const o=(metry,powtorzenia=1,tempo=null)=>({rodzaj:powtorzenia>1?'Interwał':'Bieg',metry,powtorzenia,tempo,przerwa:powtorzenia>1?200:0}),prosty=(await x.zlec('2026-12-30',{metry:9000,odcinki:[o(9000,1,330)]})).id,powtorki=(await x.zlec('2026-12-31',{typ:'Interwały',metry:4600,odcinki:[o(1000,4)]})).id
  const [e]=await x.zrob({cel:'ania',wersja:8,id:[prosty],co:'dystans',metry:7000})
  assert.deepEqual([e.zmiany[0].metry,e.zmiany[0].odcinki.map(o=>[o.metry,o.tempo])],[7000,[[7000,330]]])
  assert.deepEqual((await ok('podgladZmian',{cel:'ania',wersja:9,id:[powtorki],co:'dystans',metry:3000},x.piotr)).pominiete.map(z=>z.powod),['ma strukturę'])
})

test('zamiana dniami: oba treningi z całą treścią albo żaden, zawsze dokładnie dwa',async t=>{
  const x=await start(t),{ok}=x.s,a=(await x.zlec('2026-12-24',{opis:'Luźno.'})).id,b=(await x.zlec('2026-12-28',{typ:'Interwały',metry:null,budowa:B,pora:'rano'})).id,w=(await x.zlec('2026-12-30',{typ:'Dzień wolny',metry:null,minuty:null})).id
  const [p]=await x.zrob({cel:'ania',wersja:3,id:[a,b],co:'miejscami'})
  assert.deepEqual(p.zmiany.map(z=>[z.typ,z.przed.data,z.data,z.opis??z.pora]),[['Spokojny bieg','2026-12-24','2026-12-28','Luźno.'],['Interwały','2026-12-28','2026-12-24','rano']])
  assert.deepEqual(await x.dni(),['2026-12-24 Interwały 6000','2026-12-28 Spokojny bieg 8000','2026-12-30 Dzień wolny'])
  assert.deepEqual((await x.zmiany()).zmiany.map(g=>g.ile),[2],'zamianę cofa się jednym ruchem')
  // Zamiana z dniem wolnym przenosi także wolne. Dzień, na którym wolne już stoi obok innego treningu, nie istnieje.
  const [q]=await x.zrob({cel:'ania',wersja:5,id:[a,w],co:'miejscami'})
  assert.equal(q.ile,2)
  for(const id of [[a],[a,b,w]])assert.equal(await x.st('podgladZmian',{cel:'ania',wersja:7,id,co:'miejscami'},x.piotr),400)
  // Dzień wolny nie wejdzie na dzień, w którym zostaje jeszcze jeden trening. Wtedy nie rusza się nic, także ta połowa, która by pasowała.
  await x.zlec('2026-12-24',{typ:'Trening siłowy',metry:null,minuty:30})
  const pol=await ok('podgladZmian',{cel:'ania',wersja:8,id:[b,w],co:'miejscami'},x.piotr)
  assert.deepEqual([pol.ile,pol.pominiete.map(z=>z.powod)],[0,['zajęty dzień']])
  x.czas(Date.parse('2026-12-26T09:00:00Z'))
  const piotr=await x.wejdz('piotr','trener'),r=await ok('podgladZmian',{cel:'ania',wersja:8,id:[a,b],co:'miejscami'},piotr)
  assert.deepEqual([r.ile,r.pominiete.map(z=>z.powod)],[0,['dzień minął']],'jeden z dwóch już minął, więc nie rusza się żaden')
})

test('operacja nie rusza rozliczonych dni, dnia wolnego ani tego, co ktoś zmienił po niej',async t=>{
  const x=await start(t),{ok}=x.s,a=(await x.zlec('2026-12-23')).id,b=(await x.zlec('2026-12-27',{metry:9000})).id
  await x.zlec('2026-12-28',{typ:'Dzień wolny',metry:null,minuty:null})
  const ania=await x.wejdz('ania'),plan=await ok('tydzienPlanu',{},ania),j=plan.jednostki.find(w=>w.id===a)
  await ok('wykonanieTreningu',{id:a,wersja:j.wersja,nr:0,stan:'niewykonany',dostawca:null,wpis:null},ania)
  x.piotr=await x.wejdz('piotr','trener')
  const p=await ok('podgladZmian',{cel:'ania',wersja:3,id:[a,b],co:'przesun',dni:1},x.piotr)
  assert.deepEqual([p.ile,p.pominiete.map(z=>z.powod)],[0,['już rozliczony','zajęty dzień']])
  assert.equal(await x.st('zmienWiele',{cel:'ania',wersja:3,id:[a,b],co:'przesun',dni:1,podpis:p.podpis},x.piotr),409,'pusta zmiana się nie zapisuje')
  assert.deepEqual((await ok('podgladZmian',{cel:'ania',wersja:3,id:[b],co:'przesun',dni:-10},x.piotr)).pominiete.map(z=>z.powod),['dzień minął'])
  const c=(await x.zlec('2026-12-30')).id
  await x.zrob({cel:'ania',wersja:4,id:[b,c],co:'objetosc',procent:50})
  // Zawodnik przesuwa jeden z nich. Cofnięcie trenera go nie dotyka.
  const nowa=await x.wejdz('ania'),t2=await ok('tydzienPlanu',{od:'2026-12-28'},nowa)
  await ok('przesunTrening',{id:c,wersja:t2.wersje.trener,data:'2026-12-31'},nowa)
  x.piotr=await x.wejdz('piotr','trener')
  const z=await x.zmiany()
  assert.deepEqual(await ok('cofnijZmiany',{cel:'ania',czas:z.zmiany[0].czas,wersja:z.wersja},x.piotr),{cofnieto:1,zostalo:1})
  assert.deepEqual((await x.dni()).slice(-2),['2026-12-28 Dzień wolny','2026-12-31 Spokojny bieg 4000'])
})

test('równoczesna edycja: druga karta dostaje odmowę, a zawodnik zmienia wyłącznie własny plan',async t=>{
  const x=await start(t),{ok}=x.s,a=(await x.zlec('2026-12-28')).id,q={cel:'ania',wersja:1,id:[a],co:'usun'},p=await ok('podgladZmian',q,x.piotr)
  await x.zlec('2026-12-29')
  assert.equal(await x.st('zmienWiele',{...q,podpis:p.podpis},x.piotr),409,'w międzyczasie plan się zmienił')
  const ania=await x.wejdz('ania')
  for(const [n,typ] of [['2026-12-28','Rower'],['2026-12-29','Spacer']]){
    const {wersje}=await ok('tydzienPlanu',{},ania)
    await ok('wlasnyTrening',{id:null,wersja:wersje.wlasny,data:n,typ,metry:null,minuty:60,...(typ==='Spacer'?{odmiana:'Nordic walking'}:{pora:'wieczorem'})},ania)
  }
  const o=await x.okres(ania,{}),wl=Object.values(o.dni).flatMap(d=>d.plan).filter(j=>j.wlasny)
  assert.deepEqual([o.wersje.wlasny,wl.map(j=>[j.typ,j.pora,j.odmiana])],[2,[['Rower','wieczorem',undefined],['Spacer',undefined,'Nordic walking']]])
  assert.equal(await x.st('podgladZmian',{wersja:2,id:[a],co:'usun'},ania),409,'jednostki trenera nie ma na liście do zmiany')
  assert.equal(await x.st('podgladZmian',{cel:'ania',wersja:2,id:wl.map(j=>j.id),co:'usun'},ania),400)
  await x.zrob({wersja:2,id:wl.map(j=>j.id),co:'przesun',dni:7},ania)
  const po=await ok('tydzienPlanu',{od:'2027-01-04'},ania)
  assert.deepEqual(po.jednostki.map(j=>[j.typ,j.przesunieto??j.historia?.[0].zDnia]),[['Rower','2026-12-28'],['Spacer','2026-12-29']])
  // Trener widzi przesunięte własne treningi, bo zgoda trwa. Cudzy trener i trener bez zgody nie widzą niczego.
  x.piotr=await x.wejdz('piotr','trener')
  assert.equal(Object.values((await x.okres()).dni).flatMap(d=>d.plan).filter(j=>j.wlasny).length,2)
  const tola=await x.wejdz('tola','trener')
  for(const [typ,d] of [['kalendarzOkresu',{cel:'ania',od:'2026-12-21',do:'2027-01-31'}],['podgladZmian',q],['zmienWiele',{...q,podpis:p.podpis}],['cofnijZmiany',{cel:'ania',czas:1,wersja:1}]])assert.equal(await x.st(typ,d,tola),403,typ)
})

test('złe żądania dostają odmowę, a dopiski pilnują słownika',async t=>{
  const x=await start(t),a=(await x.zlec('2026-12-28')).id,q={cel:'ania',wersja:1,id:[a],co:'przesun',dni:1}
  for(const o of [{dni:0},{dni:400},{dni:'1'},{id:[]},{id:[a,a]},{co:'zniszcz'},{co:'kopiuj',razy:99},{co:'objetosc'},{procent:50},{wersja:-1}])assert.equal(await x.st('podgladZmian',{...q,...o},x.piotr),400,JSON.stringify(o))
  const zlec=o=>x.st('zlecBieg',{cel:'ania',id:null,wersja:1,data:'2026-12-29',typ:'Spokojny bieg',metry:5000,...o},x.piotr)
  for(const o of [{pora:'o świcie'},{odmiana:'Szosa'},{odmiana:'Basen'}])assert.equal(await zlec(o),400,JSON.stringify(o))
  assert.equal(await zlec({odmiana:'Trail'}),200)
  for(const [od,koniec] of [['2026-12-21','2028-01-21'],['2026-12-21','2026-12-20'],['2026-02-30','2026-03-01']])assert.equal(await x.st('kalendarzOkresu',{cel:'ania',od,do:koniec},x.piotr),400)
})
