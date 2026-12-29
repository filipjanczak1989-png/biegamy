import test from 'node:test'
import assert from 'node:assert/strict'
import {okresy,trend,bloki,przerwy,obciazenieWobecSredniej,regularnoscOkien,planPunkty,granice} from './nauka-okresow.mjs'
import {zestaw,sezon,wynikMozliwy,DYSTANSE} from './rekordy.mjs'
import {ulozSezon} from './sezon.mjs'
const dodaj=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10)
const bieg=(dzien,km,min=km*6,rodzaj='Spokojny')=>({dzien,grupa:'bieg',rodzaj,metry:km*1000,czas:min*60})

test('Granice tygodnia, miesiąca i roku przez przełom roku i luty przestępny',()=>{
  assert.deepEqual([granice('tydzien','2027-01-01'),granice('miesiac','2028-02-10'),granice('miesiac','2026-12-31'),granice('rok','2026-05-05')],
    [['2026-12-28','2027-01-03'],['2028-02-01','2028-02-29'],['2026-12-01','2026-12-31'],['2026-01-01','2026-12-31']])
})
test('Okresy: suma zgadza się z dziennikiem, przed pierwszym wpisem nic nie ma, a pusty tydzień ma zero',()=>{
  const w=[bieg('2026-11-24',10),bieg('2026-12-08',8),bieg('2026-12-09',6),bieg('2026-12-11',7),{dzien:'2026-12-10',grupa:'rower',rodzaj:'Rower',metry:30000,czas:3600}]
  const l=okresy({wpisy:w,dzis:'2026-12-23',skala:'tydzien'})
  assert.deepEqual(l.map(t=>[t.od,t.bieg.metry,t.trwa,t.niepelny]),[['2026-11-23',10000,false,true],['2026-11-30',0,false,false],['2026-12-07',21000,false,false],['2026-12-14',0,false,false],['2026-12-21',0,true,false]])
  // 21 km w 126 min to 6:00/km. Trzy spokojne biegi wystarczają, jeden nie.
  assert.deepEqual(l.map(t=>t.tempoSpokojne),[null,null,{biegow:3,tempo:360,podstawa:'calosc'},null,null])
  assert.deepEqual([l[2].inne.ile,l[2].obciazenie.dni],[1,4])
  const m=okresy({wpisy:w,dzis:'2026-12-23',skala:'miesiac'}),r=okresy({wpisy:w,dzis:'2026-12-23',skala:'rok'})
  assert.deepEqual([m.map(t=>t.bieg.metry),r.map(t=>t.bieg.metry)],[[10000,21000],[31000]])
  assert.deepEqual(okresy({wpisy:[],dzis:'2026-12-23',skala:'rok'}),[])
})
test('Obciążenie planowane: czas razy waga, a jednostka bez czasu jest policzona osobno',()=>{
  const x=planPunkty([{typ:'Spokojny bieg',cel:{sekundy:3600}},{typ:'Spokojny bieg',cel:{metry:10000,sekundy:null}},{typ:'Dzień wolny',stan:'odpoczynek'}])
  assert.deepEqual([x.jednostek,x.bezCzasu],[2,1])
  assert.equal(x.punkty,okresy({wpisy:[bieg('2026-12-08',10,60)],dzis:'2026-12-23',skala:'tydzien'})[0].obciazenie.punkty)
})
test('Trend liczony ręcznie: 10, 12, 14, 16 rośnie o 2 na okres',()=>{
  const x=trend([10,12,null,16,18])
  assert.deepEqual([x.stan,Math.round(x.naOkres*1e6)/1e6,x.srednia],['policzone',2,14])
  assert.equal(trend([1,2,3]).stan,'za mało danych')
})
test('Bloki, przerwa i powrót, obciążenie wobec średniej, regularność',()=>{
  const t=l=>l.map((k,i)=>({od:dodaj('2026-08-03',7*i),do:dodaj('2026-08-09',7*i),trwa:false,niepelny:false,bieg:{metry:k*1000},obciazenie:{treningi:k?4:0,punkty:k*3,dni:k?Math.min(7,Math.round(k/10)):0,bezPunktow:0}}))
  assert.deepEqual(bloki(t([30,34,38,30,31,30,28,26])).map(b=>[b.rodzaj,b.tygodni,b.metry[0]]),[['budowanie',3,30000],['schodzenie',4,31000]])
  assert.deepEqual(bloki(t([0,30,34,38,20,10,0])).map(b=>[b.tygodni,b.metry.at(-1)]),[[3,38000],[3,10000]],'pusty tydzień nie jest częścią bloku')
  const p=przerwy(t([40,40,0,0,0,20,25]))
  assert.deepEqual([p.length,p[0].tygodni,p[0].przed,p[0].po],[1,3,40000,[20000,25000]])
  assert.deepEqual(przerwy(t([40,0,40,0,0])),[],'jeden tydzień i przerwa, która trwa, to nie powrót')
  const o=obciazenieWobecSredniej(t([20,20,20,20,30]))
  assert.deepEqual([o.punkty,o.srednia,Math.round(o.zmiana*100)],[90,60,50])
  assert.deepEqual([regularnoscOkien(t([20,20,20,20,40,40,40,40])).roznica,regularnoscOkien(t([20])).stan],[2,'za mało danych'])
})
test('Rekordy: zawody, trening, bieżnia i World nie mieszają się ze sobą',()=>{
  const w=(metry,s,dzien,zrodlo)=>({metry,setne:s*100,dzien,zrodlo})
  const l=zestaw([w(10000,2500,'2025-05-01','zawody'),w(10050,2450,'2026-10-20','zawody'),w(10000,2480,null,'wpisany'),w(10000,2300,'2026-06-01','bieżnia'),w(10000,2000,'2026-07-01','world'),w(10100,2440,'2026-11-10','trening'),w(12000,3000,'2026-11-11','trening')],'2026-12-23')
  assert.equal(l.length,1)
  const {zawody,trening,world}=l[0].klasy
  assert.deepEqual([zawody.zyciowy.setne,zawody.poprzedni.setne,zawody.rok.setne,zawody.sezon,zawody.sezony.map(x=>x.sezon)],[245000,250000,245000,null,['2024/2025','2025/2026']])
  assert.deepEqual([trening.zyciowy.setne,trening.sezon.setne,world.zyciowy.setne,l[0].klasy.bieżnia.zyciowy.setne],[244000,244000,200000,230000])
  assert.deepEqual([sezon('2026-10-31'),sezon('2026-11-01')],['2025/2026','2026/2027'])
  assert.deepEqual([wynikMozliwy(100,958),wynikMozliwy(100,700),wynikMozliwy(42195,719500),wynikMozliwy(5000,60000),wynikMozliwy(400,4303)],[true,false,true,false,true])
  assert.equal(new Set(DYSTANSE.map(x=>x[0])).size,DYSTANSE.length)
})
test('Sezon do maratonu: tygodnie bez dziur, wzrost do 10%, tydzień lżejszy co czwarty, zejście i powrót',()=>{
  const x=ulozSezon({dzis:'2026-12-23',start:{dzien:'2027-04-25',metry:42195,nazwa:'Maraton'},teraz:40000,szczyt:75000,treningow:5}),t=x.tygodnie
  assert.deepEqual([t[0].od,t.length,t.findIndex(y=>y.rodzaj==='Start')],['2026-12-28',20,16])
  const start=t.findIndex(y=>y.rodzaj==='Start')
  assert.ok(t[start].od<='2027-04-25'&&t[start].do>='2027-04-25')
  for(let i=1;i<t.length;i++)assert.equal(t[i].od,dodaj(t[i-1].do,1))
  let ost=null
  for(const y of t.slice(0,start-2).filter(y=>!y.lekki)){if(ost)assert.ok(y.metry<=ost*1.1+1000,y.nr+' '+y.metry+' '+ost);ost=y.metry}
  assert.deepEqual(t.slice(0,8).map(y=>!!y.lekki),[false,false,false,true,false,false,false,true])
  assert.equal(Math.max(...t.map(y=>y.metry)),75000)
  assert.deepEqual(t.slice(start-2,start).map(y=>[y.rodzaj,y.metry]),[['Zejście z obciążenia',56000],['Zejście z obciążenia',41000]])
  assert.deepEqual(t.slice(start+1).map(y=>y.rodzaj),['Regeneracja','Regeneracja','Regeneracja'])
  for(let i=1;i<x.bloki.length;i++)assert.equal(x.bloki[i].od,dodaj(x.bloki[i-1].do,1),'bloki stykają się')
  assert.ok(x.bloki.every(b=>b.nazwa.length<=60&&b.metryTygodnia>=1000))
  // Najwyżej 10% wzrostu między cięższymi tygodniami, a lżejszy ma 75% poprzedniego cięższego. Kilometry są zaokrąglone do pełnych.
  const sz=t.slice(0,start-2),sprawdz=l=>{let c=null;for(const y of l){if(y.lekki)assert.ok(Math.abs(y.metry-c*.75)<=1000,JSON.stringify(y));else{if(c)assert.ok(y.metry<=c*1.1+1000,JSON.stringify(y));c=y.metry}}}
  assert.ok(sz.some(y=>y.lekki))
  sprawdz(sz)
  const stromo=ulozSezon({dzis:'2026-12-23',start:{dzien:'2027-04-25',metry:10000,nazwa:'Dycha'},teraz:20000,szczyt:200000}).tygodnie
  sprawdz(stromo.filter(y=>['Baza','Budowa','Szczyt'].includes(y.rodzaj)))
})
test('Sezon: za mało czasu, nieosiągalny cel, wyjazd, start B i złe dane są nazwane',()=>{
  const start={dzien:'2027-02-07',metry:10000,nazwa:'Dycha'},x=ulozSezon({dzis:'2026-12-23',start,inne:[{dzien:'2027-01-17',nazwa:'Piątka',priorytet:'B'}],teraz:20000,szczyt:60000,przerwy:[{od:'2027-01-04',do:'2027-01-10',rodzaj:'Wyjazd'}]})
  assert.match(x.uwagi.join(' '),/mało czasu.*start B.*nie do 60 km/s)
  const wolny=x.tygodnie.find(t=>t.od==='2027-01-04')
  assert.deepEqual([wolny.metry,wolny.wolnych,wolny.treningow],[0,7,0])
  for(const zle of [{start:{...start,dzien:'2026-12-20'}},{teraz:0},{szczyt:10000},{start:{...start,dzien:'2026-12-27'}},{cykl:1}])assert.throws(()=>ulozSezon({dzis:'2026-12-23',start,teraz:20000,szczyt:30000,...zle}),{kod:400})
  // Każda data startu w dwóch latach daje spójny układ.
  for(let i=20;i<420;i+=3){
    const d=dodaj('2026-12-23',i),y=ulozSezon({dzis:'2026-12-23',start:{dzien:d,metry:[5000,21098,42195][i%3],nazwa:'x'},teraz:30000,szczyt:50000,cykl:3+i%3})
    assert.ok(y.tygodnie.find(t=>t.rodzaj==='Start').od<=d&&y.tygodnie.every(t=>t.metry>0&&t.metry<=50000),d)
  }
})

test('Okresy: tempo spokojne ma jedną podstawę w całej serii, więc włączenie pomiaru ruchu nie udaje poprawy formy',()=>{
  const x=(dzien,ruch)=>({dzien,grupa:'bieg',rodzaj:'Spokojny',metry:10000,czas:3300,ruch}),stare=['2026-12-08','2026-12-09','2026-12-11'],nowe=['2026-12-15','2026-12-16','2026-12-18']
  const l=w=>okresy({wpisy:w,dzis:'2026-12-23',skala:'tydzien'}).slice(0,2).map(t=>t.tempoSpokojne)
  assert.deepEqual(l([...stare.map(d=>x(d,null)),...nowe.map(d=>x(d,3000))]),[{biegow:3,tempo:330,podstawa:'calosc'},{biegow:3,tempo:330,podstawa:'calosc'}])
  assert.deepEqual(l([...stare,...nowe].map(d=>x(d,3000))),[{biegow:3,tempo:300,podstawa:'ruch'},{biegow:3,tempo:300,podstawa:'ruch'}])
})
