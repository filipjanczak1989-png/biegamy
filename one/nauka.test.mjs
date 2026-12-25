import test from 'node:test'
import assert from 'node:assert/strict'
import * as n from './nauka.mjs'

const lapy=(...l)=>l.map(([metry,sekundy,tetno],i)=>({raz:i+1,metry,sekundy,tetno}))
test('zmiana między okresami i bieg na tle podobnych: rachunek ręczny, a brak odniesienia nie jest zerem',()=>{
  assert.deepEqual([n.zmianaProcent(55,50),n.zmianaProcent(0,50),n.zmianaProcent(50,0),n.zmianaProcent(undefined,50),n.zmianaProcent(NaN,5)],[10,-100,null,null,null])
  const b=(dzien,metry,czas,rodzaj='Spokojny')=>({dzien,metry,czas,rodzaj}),o=b('2026-12-20',10000,3100)
  // (1500+3060) s na 15 km to 304 s/km. Średnia temp (300 i 306) dałaby 303, dlatego ważymy dystansem.
  const w=n.wobecPodobnych(o,[o,b('2026-12-18',5000,1500),b('2026-12-16',10000,3060),b('2026-12-17',10000,2000,'Interwały'),b('2026-12-21',5000,900)])
  assert.deepEqual([w.stan,w.tempo,w.srednie,w.biegow,w.roznica],['policzone',310,304,2,6])
  assert.deepEqual(n.wobecPodobnych({...o,rodzaj:null},[b('2026-12-18',5000,1500,null)]),{stan:'za mało danych',jest:0,trzeba:2,czego:'wcześniejszych biegów tego rodzaju'})
})
test('seria: rozrzut i trend, a kolejność wyznacza numer powtórzenia',()=>{
  const s=n.seria([{raz:3,tempo:210},{raz:1,tempo:200},{raz:2,tempo:190},{raz:4,tempo:null}])
  assert.deepEqual([s.powtorzen,s.srednie,s.rozrzut,s.trend,s.najszybsze.raz],[3,200,.1,.05,2])
  assert.equal(n.seria([{raz:1,tempo:200}]).stan,'za mało danych')
})
test('połowy, stabilność i dryf: znane przykłady, okrążenie na granicy i odmowa przy słabym pomiarze',()=>{
  assert.deepEqual(n.polowy(lapy([1000,300],[1000,300],[1000,285],[1000,285])),{stan:'policzone',pierwsza:300,druga:285,roznica:-5,rodzaj:'negative split'})
  // Pięć okrążeń: połowa wypada w środku trzeciego.
  assert.deepEqual([n.polowy(lapy([1000,300],[1000,300],[1000,310],[1000,320],[1000,320])).pierwsza,n.polowy(lapy([1000,300],[1000,300],[1000,310],[1000,320],[1000,320])).druga],[302,318])
  assert.equal(n.polowy(lapy([1000,300],[1000,300],[1000,300],[1000,300])).rodzaj,'równy')
  assert.equal(n.polowy(lapy([1000,300],[1000,300],[1000,300],[5000,1500])).stan,'za długie okrążenia')
  assert.equal(n.stabilnosc(lapy([1000,300],[1000,300],[1000,300],[1000,300])).zmiennosc,0)
  assert.equal(n.stabilnosc(lapy([1000,290],[1000,310],[1000,290],[1000,310])).zmiennosc,3.3)
  // To samo tempo, tętno 150 i 156: 1 − 150/156 = 3,8%.
  assert.deepEqual(n.dryf(lapy([1000,300,150],[1000,300,150],[1000,300,156],[1000,300,156])),{stan:'policzone',dryf:3.8,tetno:[150,156]})
  assert.equal(n.dryf(lapy([1000,300,150],[1000,300,null],[1000,300,156],[1000,300,156],[1000,300,156])).stan,'za mało danych','luka w tętnie zatrzymuje wynik')
  assert.equal(n.dryf(lapy([500,150,150],[500,150,150],[500,150,150],[500,150,150])).czego,'sekund biegu')
  assert.equal(n.ekonomia(lapy([1000,300,150],[1000,300,150])).metryNaUderzenie,1.333)
  assert.equal(n.przebieg(lapy([1000,300,150]),'Interwały'),null)
})
test('tempo progowe i strefy: wynik na godzinę wraca bez zmian, stary i przyszły nie wchodzi',()=>{
  const p=n.progowe([{dystans:'10 km',czas:3600,dzien:'2026-12-01',skad:'zawody'}],'2026-12-25')
  assert.deepEqual([p.od,p.do,p.tempo],[360,360,360])
  // 10 km w 40:00: 10000×1,5^(1/1,06)=14 659 m, czyli 245,6 s/km; przy 1,091 to 248,2.
  const q=n.progowe([{dystans:'10 km',czas:2400,dzien:'2026-12-01',skad:'dziennik'},{dystans:'5 km',czas:1100,dzien:'2026-12-20',skad:'dziennik'}],'2026-12-25')
  assert.deepEqual([q.od,q.do,q.zrodlo.dystans],[246,248,'10 km'])
  for(const dzien of ['2026-01-01','2026-12-26',null])assert.equal(n.progowe([{dystans:'10 km',czas:2400,dzien}],'2026-12-25').stan,'za mało danych')
  assert.deepEqual(n.strefy(200),[{strefa:1,szybciej:258,wolniej:null},{strefa:2,szybciej:228,wolniej:258},{strefa:3,szybciej:212,wolniej:228},{strefa:4,szybciej:198,wolniej:212},{strefa:5,szybciej:null,wolniej:198}])
  assert.equal(n.strefy(null),null)
})
test('rozkład intensywności i regularność: rodzaj zamiast tętna, bieg bez rodzaju jest policzony osobno',()=>{
  const w=(i,rodzaj,czas=3600,grupa='bieg')=>({dzien:'2026-12-'+String(i).padStart(2,'0'),rodzaj,czas,grupa})
  const l=[...[1,2,3,4,5,6].map(i=>w(i,'Spokojny')),w(7,'Tempo',1800),w(8,'Interwały',1800),w(9,null),w(9,'Rower',9999,'rower')]
  const r=n.rozklad(l,'2026-12-01','2026-12-31')
  assert.deepEqual([r.procent,r.biegow,r.bezRodzaju],[{lekko:86,srednio:7,mocno:7},8,1])
  assert.equal(n.rozklad(l.slice(0,7),'2026-12-01','2026-12-31').stan,'za mało danych')
  const t=[{od:'2026-11-23',do:'2026-11-29',treningi:0},{od:'2026-11-30',do:'2026-12-06',treningi:6},{od:'2026-12-07',do:'2026-12-13',treningi:4},{od:'2026-12-14',do:'2026-12-20',treningi:0,trwa:true}]
  assert.deepEqual(n.regularnosc(t,l),{stan:'policzone',tygodni:2,aktywnych:2,dniTygodnia:4.5,przerwa:0})
})
