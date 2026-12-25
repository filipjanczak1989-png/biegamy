import test from 'node:test'
import assert from 'node:assert/strict'
import {SYSTEM} from './genesis/genesis.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
import {NIESIE} from './convergence/zdrowie.mjs'
import {DANE_O_ZDROWIU} from './convergence/mapa-danych.mjs'
import {sprzetZPrzebiegiem} from './sprzet.mjs'
import {miedzyczasy,porownanieStartu,odliczanie,godzinowy} from './wyscig.mjs'
import {objetosc,rekordy,szacunek1,progresja} from './silownia.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const ID=n=>String(n).padStart(32,'0')
const BUTY=(o={})=>({rodzaj:'Buty',nazwa:'Treningowe',od:'2026-12-01',poczatek:100000,limit:700000,domyslny:['*'],archiwum:null,korekta:0,...o})

test('przebieg butów idzie za dziennikiem: przypisanie, domyślna para, poprawka i usunięcie treningu',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania')
  const zapisz=(rodzaj,id,dane,wersja=0,s=ania)=>ok('zapiszTeczke',{rodzaj,id,wersja,dane},s),buty=async(s=ania,q={})=>(await ok('teczka',{rodzaj:'sprzet',...q},s)).wpisy
  await zapisz('sprzet',ID(1),BUTY())
  await zapisz('sprzet',ID(2),BUTY({nazwa:'Startowe',domyslny:['Start'],poczatek:0,limit:null}))
  await zapisz('sprzet',ID(3),BUTY({rodzaj:'Rower',nazwa:'Szosa',poczatek:0,limit:null}))
  const bieg=(n,dzien,km)=>ok('zapiszReczny',{klucz:ID(n),dzien,metry:km*1000,minuty:km*6,uwagi:''},ania).catch(()=>null)
  // Trening pozabiegowy zapisany w dzienniku: rower dostaje kilometry, buty nie.
  await ok('zapiszAktywnosc',{id:ID(9),wersja:0,rodzaj:'Rower',dzien:'2026-12-22',minuty:90,metry:40000},ania)
  await ok('zapiszAktywnosc',{id:ID(8),wersja:0,rodzaj:'Spacer',dzien:'2026-12-22',minuty:60,metry:5000},ania)
  let l=await buty()
  const w=n=>l.find(b=>b.id===ID(n))
  assert.deepEqual([w(3).razem,w(1).razem,w(2).razem,w(1).stan],[40000,105000,0,'w porządku'],'spacer liczy się do butów domyślnych, rower do roweru')
  await zapisz('szczegoly','aktywnosc/'+ID(8),{sprzet:[ID(2)],teren:'Las i ścieżki',pogoda:['Deszcz'],temperatura:-2})
  l=await buty()
  assert.deepEqual([w(1).razem,w(2).razem],[100000,5000],'ręczne przypisanie wygrywa z domyślnym')
  await ok('zapiszAktywnosc',{id:ID(8),wersja:1,rodzaj:'Spacer',dzien:'2026-12-22',minuty:60,metry:7000},ania)
  l=await buty()
  assert.equal(w(2).razem,7000,'poprawiony dystans zmienia przebieg')
  await ok('wycofajAktywnosc',{id:ID(8),wersja:2,aktywna:false},ania)
  l=await buty()
  assert.equal(w(2).razem,0,'usunięty trening schodzi z przebiegu')
  assert.equal(await x.st('zapiszTeczke',{rodzaj:'szczegoly',id:'aktywnosc/'+ID(7),wersja:0,dane:{teren:'Ulica'}},ania),404,'nie ma szczegółów do treningu, którego nie ma')
  assert.equal(await x.st('zapiszTeczke',{rodzaj:'szczegoly',id:'aktywnosc/'+ID(9),wersja:0,dane:{sprzet:[ID(6)]}},ania),404,'nieznany sprzęt')
  // Równoczesna edycja i ponowienie.
  assert.equal((await zapisz('sprzet',ID(1),BUTY({nazwa:'Nowa nazwa'}),1)).wersja,2)
  assert.equal((await zapisz('sprzet',ID(1),BUTY({nazwa:'Nowa nazwa'}),1)).ponowienie,true)
  assert.equal(await x.st('zapiszTeczke',{rodzaj:'sprzet',id:ID(1),wersja:1,dane:BUTY({nazwa:'Druga karta'})},ania),409)
  assert.equal(await x.st('zapiszTeczke',{rodzaj:'sprzet',id:ID(1),wersja:1,dane:null},ania),409)
  // Trener widzi sprzęt z obecnej zgody. Obcy trener i drugi zawodnik nie widzą nic.
  const piotr=await x.wejdz('piotr','trener')
  assert.equal((await buty(piotr,{cel:'ania'})).length,3)
  assert.equal(await x.st('teczka',{rodzaj:'sprzet',cel:'ania'},await x.wejdz('tola','trener')),403)
  assert.equal(await x.st('teczka',{rodzaj:'sprzet',cel:'ania'},await x.wejdz('ela')),403)
  assert.deepEqual(await buty(await x.wejdz('ela')),[])
  for(const q of [{rodzaj:'uklad',cel:'ania'},{rodzaj:'nawodnienie',cel:'ania'},{rodzaj:'odpowiedz',cel:'ania'}])assert.equal(await x.st('teczka',q,piotr),403,q.rodzaj)
  assert.equal(await x.st('zapiszTeczke',{rodzaj:'sprzet',id:ID(1),wersja:2,dane:null},piotr),403,'trener nie zmienia rzeczy zawodnika')
  await x.restart()
  assert.equal((await buty(await x.wejdz('ania'))).length,3)
})

test('zgoda: wpis sprzed ponownego nadania nie wraca do trenera, a nawodnienie wymaga zgody na żywienie',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,przerwa=n=>({rodzaj:'Wyjazd',od:'2027-01-05',do:'2027-01-09',nazwa:n})
  await ok('zapiszTeczke',{rodzaj:'przerwa',id:ID(1),wersja:0,dane:przerwa('pierwszy')},await x.wejdz('ania'))
  const widzi=async()=>x.s.post('teczka',{rodzaj:'przerwa',cel:'ania'},await x.wejdz('piotr','trener'))
  assert.deepEqual((await widzi()).j.wpisy.map(w=>w.nazwa),['pierwszy'])
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  assert.notEqual((await widzi()).s,200)
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody-2'})
  assert.deepEqual((await widzi()).j.wpisy,[],'ponowna zgoda nie odsłania dawnych wpisów')
  const ania=await x.wejdz('ania')
  assert.equal((await ok('teczka',{rodzaj:'przerwa'},ania)).wpisy.length,1,'zawodnik zachowuje swoje')
  const nawodnienie={rodzaj:'nawodnienie',id:'2026-12-23',wersja:0,dane:{ml:500,cel:null}}
  assert.deepEqual([NIESIE.zapiszTeczke(nawodnienie),NIESIE.zapiszTeczke({...nawodnienie,dane:null}),NIESIE.zapiszTeczke({rodzaj:'przerwa',dane:{}})],['zywienie',null,null],'zapis wymaga zgody, usunięcie nie')
  assert.ok(DANE_O_ZDROWIU.zywienie.klub.some(w=>w.tabela==='teczka_osoby'&&/nawodnienie/.test(w.gdzie)),'cofnięcie zgody usuwa nawodnienie')
  assert.equal(await x.st('zapiszTeczke',{rodzaj:'odpowiedz',id:ID(5),wersja:0,dane:{nazwa:'a',tekst:'b'}},ania),403,'szablony są trenera')
  for(const [rodzaj,id,dane] of [['przerwa',ID(2),{...przerwa('x'),do:'2027-01-04'}],['przerwa',ID(2),{...przerwa('x'),rodzaj:'Choroba'}],['przerwa','x',przerwa('x')],['sprzet',ID(2),BUTY({limit:5})],['sprzet',ID(2),{...BUTY(),dodatek:1}],
    ['uklad','dzien',{kolejnosc:['plan'],ukryte:[]}],['nieznany',ID(1),{}],['__proto__',ID(1),{}],['zestaw',ID(1),{nazwa:'x',cwiczenia:[]}]])assert.equal(await x.st('zapiszTeczke',{rodzaj,id,wersja:0,dane},ania),400,rodzaj)
})

test('przebieg: dwie pary domyślne to brak odpowiedzi, a brak dystansu nie jest zerem',()=>{
  const b=(id,o)=>({id,...BUTY({poczatek:0,limit:10000,...o})}),bieg=(o={})=>({dostawca:'fit',id:'1',dzien:'2026-12-10',grupa:'bieg',rodzaj:'Tempo',metry:9500,czas:3000,...o})
  let [a,c]=sprzetZPrzebiegiem([b('a'),b('c')],[bieg()])
  assert.deepEqual([a.razem,c.razem],[0,0])
  ;[a,c]=sprzetZPrzebiegiem([b('a',{domyslny:['Tempo']}),b('c')],[bieg(),bieg({id:'2',rodzaj:null,metry:null})])
  assert.deepEqual([a.razem,a.stan,c.razem,c.zDziennika.bezDystansu,c.zDziennika.treningow],[9500,'blisko limitu',0,1,1])
  ;[a]=sprzetZPrzebiegiem([b('a',{od:'2026-12-11'})],[bieg()])
  assert.equal(a.razem,0,'bieg sprzed zakupu się nie liczy')
  ;[a]=sprzetZPrzebiegiem([b('a',{korekta:-2000})],[bieg()])
  assert.equal(a.razem,7500)
})

test('start: międzyczasy sumują się do celu, strategia i postoje działają na ręcznie policzonych przykładach',()=>{
  // 10 km w 40:00: co kilometr 4:00.
  const r=miedzyczasy({metry:10000,cel:2400})
  assert.deepEqual([r.odcinki.length,r.odcinki[4].narastajaco,r.tempo],[10,1200,240])
  const m=miedzyczasy({metry:42195,cel:10800,strategia:'negatywny',rozrzut:4})
  assert.ok(Math.abs(m.odcinki.at(-1).narastajaco-10800)<1e-6)
  assert.ok(m.odcinki[0].tempo>m.odcinki.at(-1).tempo)
  const polowa=m.odcinki.filter(o=>o.do<=21000).at(-1).narastajaco
  assert.ok(polowa>10800*21000/42195,'pierwsza połowa wolniej')
  // 50 km, 6 h, dwa postoje po 5 min: biegu jest 5:50. Punkt na 25 km wypada w połowie biegu.
  const u=miedzyczasy({metry:50000,cel:21600,krok:5000,punkty:[{metr:25000,postoj:300,wGore:0},{metr:40000,postoj:300,wGore:0}]})
  const p=u.odcinki.find(o=>o.do===25000)
  assert.deepEqual([p.narastajaco,p.wyjscie,u.odcinki.at(-1).narastajaco,u.postoje],[10500,10800,21600,600].map(n=>n))
  // Odcinek z 500 m w górę liczy się jak 10 km zamiast 5 km.
  const g=miedzyczasy({metry:10000,cel:5400,krok:5000,punkty:[{metr:5000,postoj:0,wGore:500}]})
  assert.deepEqual(g.odcinki.map(o=>Math.round(o.sekundy)),[3600,1800])
  assert.throws(()=>miedzyczasy({metry:10000,cel:600,punkty:[{metr:5000,postoj:600}]}),/Postoje/)
  assert.deepEqual(godzinowy({godzin:6,metry:60000,przerwa:600})[5],{godzina:6,metry:60000,tempo:300})
  assert.deepEqual([odliczanie('2026-10-24','2026-10-26').dni,odliczanie('2026-12-30','2027-01-02').dni,odliczanie('2026-03-28','2026-03-30').dni,odliczanie('2026-12-25','2026-12-24').tygodni],[2,3,2,null],'zmiana czasu i przełom roku')
  const plan={strategia:'rowno',rozrzut:0,punkty:[],raport:{dobrze:'',inaczej:'',punkty:[{metr:5000,czas:1190},{metr:7300,czas:1800}]}}
  assert.deepEqual(porownanieStartu({metry:10000,cel:2400,wynik:2430,plan}),{cel:2400,wynik:2430,roznica:30,punkty:[{metr:5000,czas:1190,zalozony:1200,roznica:-10},{metr:7300,czas:1800,zalozony:null,roznica:null}]})
})

test('siła: objętość, rekordy i propozycja ciężaru na ręcznie policzonych seriach',()=>{
  const s=(dzien,serie,nazwa='Przysiad')=>({dzien,cwiczenia:[{nazwa,uwagi:'',serie}]})
  assert.deepEqual(objetosc(s('2026-12-01',[[5,100,null,2],[5,100,null,1],[12,null,null,null],[null,null,60,null]])),{serii:4,powtorzen:22,kg:1000,sekund:60,bezCiezaru:1})
  assert.deepEqual([szacunek1(100,1),szacunek1(100,5),szacunek1(100,12),szacunek1(0,5)],[100,116.7,null,null])
  const [r]=rekordy([s('2026-12-10',[[3,110,null,0]]),s('2026-12-01',[[5,105,null,1]])])
  assert.deepEqual([r.ciezar,r.szacunek.wartosc,r.szacunek.dzien],[{wartosc:110,dzien:'2026-12-10',powt:3},122.5,'2026-12-01'])
  const plan={nazwa:'Przysiad',serie:2,powt:5,kg:100,rir:1}
  assert.deepEqual(progresja(plan,s('2026-12-01',[[5,100,null,2],[5,100,null,2]])),{co:'dołóż',kg:102.5})
  assert.deepEqual(progresja(plan,s('2026-12-01',[[5,100,null,2],[4,100,null,0]])),{co:'powtórz',kg:100})
  assert.deepEqual(progresja(plan,s('2026-12-01',[[5,100,null,null],[5,100,null,null]])),{co:'powtórz',kg:100},'bez zapasu nie zgadujemy')
  assert.equal(progresja(plan,undefined),null)
})
