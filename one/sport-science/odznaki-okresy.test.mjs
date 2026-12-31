process.env.TZ='Europe/Warsaw'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {jedenWysilek,osiagniecia,dopisz,polacz,zestawienie,ODZNAKI}=await import('./odznaki-okresy.mjs')
const {policz,propozycje,WLACZONE,WARIANTY}=await import('./odznaki-z-biegow.mjs')
const {PROBY}=await import('./odbior/audyt-odznak.mjs')
const {kontrakt,tabela}=await import('./odbior/generuj-sb6.mjs')
const {wzorzec,log}=await import('./odbior/wzorzec-okresow.mjs')
const {osobaPieciuLat}=await import('./odbior/piec-lat-dane.mjs')
const T=Date.parse('2028-01-01T12:00:00Z'),plik=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const b=(id,czas,km,o={})=>({id,utc:Date.parse(czas),metry:Math.round(km*1000),sekundy:Math.round(km*360),typ:'Spokojny',...o}),ma=(l,t=T)=>new Map(osiagniecia(l,{teraz:t}).map(x=>[x.id,x]))
const D=(d,h,m)=>{const [r,mi,q]=d.split('-').map(Number);return new Date(r,mi-1,q,h,m).getTime()}

test('26 odznak: próg daje odznakę, tuż pod progiem nie daje',()=>{
  assert.equal(ODZNAKI.length,26)
  const l=h=>h.map((x,i)=>({id:'a'+String(i).padStart(3,'0'),utc:D(x.dzien,x.h,x.m),metry:Math.round(x.km*1000),sekundy:Math.round(x.km*x.tempo)||null,typ:x.typ}))
  for(const id of ODZNAKI)assert.deepEqual(PROBY[id].slice(0,2).map(h=>ma(l(h)).has(id)),[true,false],id)
})
test('ta sama odznaka i ten sam dzień co w oryginalnej funkcji pytanej po każdej aktywności',async()=>{
  for(const nr of [3,8]){
    const l=osobaPieciuLat(nr).pomiary.filter(p=>p.dyscyplina==='bieg').slice(0,260).map(p=>({id:p.id,utc:p.utc,metry:p.metry,sekundy:p.czas,typ:p.typ})).sort((a,b)=>a.utc-b.utc||(a.id<b.id?-1:1)),logi=l.map(log),m=new Map()
    for(let i=0;i<l.length;i++)if(l[i+1]?.utc!==l[i].utc)for(const id of await wzorzec(logi.slice(0,i+1),l[i].utc+1))if(!m.has(id))m.set(id,l[i].utc)
    assert.deepEqual([...ma(l)].map(([id,x])=>[id,x.utc]).sort(),[...m].sort());assert.ok(m.size>5)
  }
})
test('przełom roku, doba warszawska i zmiana czasu',()=>{
  const rok=ma([b('a','2026-12-28T10:00Z',30),b('b','2027-01-03T22:30Z',30)]);assert.equal(rok.get('60km_tydzien').dzien,'2027-01-03');assert.equal(rok.get('60km_tydzien').od,'2026-12-28')
  assert.ok(!ma([b('a','2026-12-28T10:00Z',30),b('b','2027-01-03T23:30Z',30)]).has('60km_tydzien'),'w Warszawie to już poniedziałek')
  assert.ok(!ma([b('a','2026-12-30T10:00Z',30),b('b','2027-01-01T10:00Z',25)]).has('50km_miesiaca'),'miesiące się nie łączą')
  assert.ok(ma([b('a','2027-03-22T10:00Z',10),b('b','2027-03-28T21:30Z',10)]).has('20km_tydzien'));assert.ok(!ma([b('a','2027-03-22T10:00Z',10),b('b','2027-03-28T22:30Z',10)]).has('20km_tydzien'),'po zmianie na czas letni doba kończy się o 22:00 UTC')
})
test('późny import, otwarcie po końcu miesiąca, praca offline i zmiana telefonu dają ten sam wynik',()=>{
  const l=Array.from({length:16},(_,i)=>b('x'+i,`2026-11-${String(i+3).padStart(2,'0')}T17:00Z`,8,{typ:['Spokojny','Tempo','Interwały'][i%3]})),wzor=osiagniecia(l,{teraz:T})
  assert.ok(wzor.some(x=>x.id==='15_treningow'&&x.dzien==='2026-11-17'))
  assert.deepEqual(osiagniecia([...l].reverse(),{teraz:T}),wzor)
  let k=[];for(let i=l.length;i>=0;i-=3)k=dopisz(k,osiagniecia(l.slice(i),{teraz:T}),{zapisano:T-i}).ksiega
  k=dopisz(k,wzor,{zapisano:T}).ksiega;assert.deepEqual(k.map(x=>x.id).sort(),wzor.map(x=>x.id).sort())
  assert.deepEqual(dopisz(k,wzor,{zapisano:T+1}),{ksiega:k,nowe:[]})
  const [a,c]=[l.slice(0,8),l.slice(8)].map((x,i)=>dopisz([],osiagniecia(x,{teraz:T}),{zapisano:T+i}).ksiega);assert.deepEqual(polacz(a,c),polacz(c,a));assert.deepEqual(polacz(a,a),polacz(a))
})
test('korekta zmienia kilometry, a zdobyta odznaka zostaje; późniejszy i podwójny zapis nie przechodzi',()=>{
  const l=[b('a','2026-11-03T10:00Z',30),b('b','2026-11-05T10:00Z',30)],k=dopisz([],osiagniecia(l,{teraz:T}),{zapisano:T}).ksiega,po=osiagniecia([l[0],{...l[1],metry:3000}],{teraz:T})
  const d=dopisz(k,po,{zapisano:T+1}).ksiega;assert.ok(d.some(x=>x.id==='60km_tydzien'));assert.equal(zestawienie(d,po).find(x=>x.id==='60km_tydzien').teraz,'zostaje po korekcie')
  assert.equal(osiagniecia(l,{teraz:l[0].utc}).some(x=>x.id==='60km_tydzien'),false);assert.throws(()=>osiagniecia([l[0],l[0]],{teraz:T}),RangeError)
  assert.ok(!osiagniecia(l,{teraz:T,od:'2026-11-03'}).some(x=>x.id==='60km_tydzien'),'okres zaczęty przed datą startu się nie liczy')
})
test('jeden wysiłek liczy się raz: trzy urządzenia, kawałki, jazda zapisana jako bieg; dwa treningi dziennie zostają dwoma',()=>{
  const z=(id,czas,km,o={})=>b(id,czas,km,{zrodlo:'sprzet',...o}),D='2026-11-03T',suma=l=>[l.length,l.reduce((n,a)=>n+a.metry,0)]
  assert.deepEqual(suma(jedenWysilek([z('a',D+'10:00Z',10),z('b',D+'10:00:20Z',10.1,{zrodlo:'gps'}),z('c',D+'10:00:10Z',9.9)])),[1,10000])
  // Telefon nagrał całość z długą przerwą w środku, zegarek dwa kawałki: to nadal jeden trening.
  const kaw=jedenWysilek([z('a',D+'10:00Z',5),z('b',D+'10:28Z',5,{zrodlo:'gps'}),z('c',D+'10:55Z',5)]);assert.equal(kaw.length,1);assert.equal(kaw[0].metry,10000)
  assert.equal(jedenWysilek([z('a',D+'07:00Z',10),z('b',D+'19:00Z',10)]).length,2)
  const t=Date.parse(D+'10:00Z'),bieg=[z('a',D+'10:00Z',10)];assert.equal(jedenWysilek(bieg,[{utc:t,czas:3600}]).length,0)
  assert.equal(jedenWysilek(bieg,[{utc:t,czas:1800}]).length,0);assert.equal(jedenWysilek(bieg,[{utc:t,czas:1799}]).length,1);assert.equal(jedenWysilek(bieg,[{utc:t-3600e3,czas:3660}]).length,1,'zakładka: rower, potem bieg')
  assert.equal(jedenWysilek([z('a',D+'10:00Z',10,{bezGodziny:true}),z('b',D+'10:00Z',10)]).length,2,'wpis bez godziny z niczym się nie łączy')
  const l=[z('a',D+'10:00Z',10),z('b',D+'10:01Z',10.2,{zrodlo:'gps'}),z('d',D+'18:00Z',4)];assert.deepEqual(jedenWysilek([...l].reverse()).map(a=>a.id).sort(),jedenWysilek(l).map(a=>a.id).sort())
})
test('cztery propozycje są wyłączone; warianty mają pilnowane progi',()=>{
  assert.deepEqual(WLACZONE,[]);const w=(id,k,l)=>policz(l,{teraz:T,warianty:{[id]:k}}).length
  const m=[b('m','2026-10-11T07:00Z',42.1)];assert.deepEqual(propozycje(m,{teraz:T}),[]);assert.deepEqual([w('maratonczyk','A',m),w('maratonczyk','B',m)],[1,0])
  const rano=Array.from({length:5},(_,i)=>b('r'+i,`2026-11-0${i+1}T04:00Z`,5));assert.deepEqual([w('poranek_5','A',rano),w('poranek_5','A',rano.slice(1)),w('poranek_5','A',rano.map(x=>({...x,bezGodziny:true}))),w('poranek_5','A',rano.map(x=>({...x,zrodlo:'recznie'})))],[1,0,0,0])
  const noc=Array.from({length:10},(_,i)=>b('n'+i,`2026-11-${10+i}T${i?'21:30':'00:30'}Z`,5));assert.deepEqual([w('noc_marathon','A',noc),w('noc_marathon','B',noc)],[1,0])
  assert.deepEqual([w('ultra_mindset','A',[b('u','2026-06-06T04:00Z',50,{sekundy:21599})]),w('ultra_mindset','B',[b('u','2026-06-06T04:00Z',50,{sekundy:21599})]),w('ultra_mindset','A',[b('u','2026-06-06T04:00Z',40,{sekundy:21600})])],[0,1,1]);assert.equal(Object.keys(WARIANTY).length,4)
})
test('kontrakt, tabela i łatki są zgodne z kodem, a symulacja jest czysta',()=>{
  assert.equal(plik('./kontrakt-odznaki.json'),JSON.stringify(kontrakt(),null,1)+'\n');assert.equal(plik('./ODZNAKI-OKRESOWE.md'),tabela())
  const l=plik('./dostawa-odznaki/02-odznaki-okresowe.patch').replaceAll('\r',''),i=l.indexOf('+++ b/one/sport-science/odznaki-okresy.mjs'),cz=l.slice(i).split('\ndiff --git')[0]
  assert.equal(cz.split('\n').filter(x=>x.startsWith('+')&&!x.startsWith('+++')).map(x=>x.slice(1)).join('\n')+'\n',plik('./odznaki-okresy.mjs').replaceAll('\r',''))
  const s=JSON.parse(plik('./dostawa-odznaki/piec-lat.json'));assert.deepEqual([s.osob,s.lat,s.roznicWobecOryginalu,s.bledy],[500,5,0,{}])
  const g=JSON.parse(plik('./dostawa-odznaki/badanie-progu.json'));assert.deepEqual([g['pełne dane'].niezasłużona.razem,g['pełne dane'].pominięta.razem],[32,23]);assert.ok(g['po poprawce'].niezasłużona.razem<=16)
})
