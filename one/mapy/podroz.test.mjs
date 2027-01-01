import test from 'node:test'
import assert from 'node:assert/strict'
import {doFit,doTcx,doGpx} from '../swiat-przebieg.mjs'
import {trasaProbna,KSZTALTY,doNativeRun,doIntervals} from './trasy-probne.mjs'
import {zPliku,zNativeRun,zIntervals} from './zrodla.mjs'
import {przygotuj,rysunek} from './przestrzen.mjs'
import {indeks} from './zbior.mjs'
import {podobne,historia,odpowiedz,wybierz} from './historia.mjs'
import {odtwarzacz} from './zegar-replay.mjs'
import {ukryj} from './prywatnosc.mjs'
import {klasy,BARWIENIE} from './geometria.mjs'
const s=(n=1200,o={})=>trasaProbna([{s:n,v:3}],{szumTempa:0,...o})
const fit=x=>zPliku(doFit(x),'a.fit')
const p=fit(s()),m=przygotuj(p)
for(const [format,parse] of Object.entries({FIT:fit,GPX:x=>zPliku(doGpx(x),'a.gpx'),TCX:x=>zPliku(doTcx(x),'a.tcx'),Intervals:x=>zIntervals(doIntervals(x))})){
  test(format,()=>{
    const r=przygotuj(parse(s()))
    assert.ok(Math.abs(r.dystanse.gps-3600)<10)
    assert.equal(r.w(18).probka,18)
    assert.equal(r.w(18).rola,null)
  })
}
test('native-run-v1 · wzorzec zewnętrzny',{skip:!process.env.SILNIK},async()=>{
  const silnik=await import(process.env.SILNIK)
  const r=przygotuj(zNativeRun(doNativeRun(s()),{silnik}))
  assert.equal(r.p.format,'native-run-v1')
  assert.ok(Math.abs(r.dystanse.urzadzenie-3600)<20)
  assert.equal(r.w(30).tetno,null)
})
test('warstwy, stopnie i źródła',()=>{
  const q=fit(s(1200,{gora:d=>100+d*.04}))
  const r=przygotuj(q,{recznie:3604,zawody:3605,etapy:['rozgrzewka','praca','przerwa','schłodzenie'].map((rola,i)=>({od:i*300,do:i*300+300,rola,zrodlo:'lap'}))})
  assert.equal(r.dystanse.recznie,3604);assert.equal(r.dystanse.zawody,3605)
  assert.equal(r.dystanse.urzadzenie,3600)
  assert.equal(r.w(300).rola,'praca');assert.ok(r.w(300).tempoOdcinka>300)
  assert.ok(r.w(600).podbieg>50)
  for(const k in BARWIENIE)assert.ok(klasy(r.p,k).pokrycie>.5,k)
  assert.throws(()=>przygotuj(q,{etapy:[{od:0,do:30,rola:'praca'}]}))
})
for(const [name,n] of [['most',1],['las',7],['tunel',250],['wyłączenie',550]]){
  test(name+' · utrata i powrót pozycji',()=>{
    const q=structuredClone(p)
    for(const x of q.probki.slice(50,50+n))delete x.lat
    const a=przygotuj(q)
    assert.ok(a.w(50).luka);assert.equal(a.w(50+n).luka,false)
    assert.equal(indeks(a).length,2)
    assert.equal(podobne(a,m).stan,'brak danych')
  })
}
test('postój, pauza, brak zapisu',()=>{
  const a=przygotuj(fit(trasaProbna([{s:60,v:3},{s:30,postoj:true},{s:60,v:3},{s:60,stop:true},{s:50,v:3}])))
  assert.equal(a.w(75).tempo,null);assert.equal(a.w(170).pauza,'stoper')
  assert.equal(a.w(170).probka,null)
  const q=structuredClone(p);q.probki.splice(100,300)
  assert.equal(przygotuj(q).w(200).metry,null)
})
test('zabudowa, skok, zastój, kadencja i rozbieżny licznik',()=>{
  const q=structuredClone(p);q.probki[10].lat+=1;q.probki[35].dokl=70
  for(const x of q.probki){x.kad=496;if(x.t>300){x.lat=q.probki[300].lat;x.lon=q.probki[300].lon}}
  const a=przygotuj(q)
  assert.equal(a.w(10).luka,true);assert.equal(a.w(35).luka,true)
  assert.equal(a.w(35).kad,null);assert.equal(a.dystanse.urzadzenie,3600)
  for(const i of ['stoi','przeskoczyły','różnią'])assert.ok(a.uwagi.join().includes(i),i)
  assert.ok(q.probki[35].lat)
})
test('północ i różne offsety',()=>{
  for(const u of ['2025-12-31T23:59:50+01:00','2025-10-26T02:10:00+02:00','2025-10-26T02:10:00+01:00']){
    const a=przygotuj(fit(s(240,{utc:Date.parse(u)})))
    assert.equal(a.p.utc,Date.parse(u));assert.equal(a.w(60).probka,60)
  }
  const q=structuredClone(p);q.probki[3].t=2;assert.throws(()=>przygotuj(q))
})
test('bez pozycji i czujników',()=>{
  const a=przygotuj(fit(s(200,{gps:false,kadencja:false,tetno:false,wysokosc:false})))
  assert.equal(a.dystanse.gps,null);assert.equal(a.w(20).tetno,null);assert.equal(a.w(20).podbieg,null)
})
test('zawracanie, stadion, serpentyny, miasto',()=>{
  for(const k of ['wahadlo','stadion','serpentyny','miasto']){
    const a=przygotuj(fit(s(800,{ksztalt:KSZTALTY[k]()})))
    assert.equal(podobne(a,a).stan,'podobne')
    assert.ok(indeks(a).flat().length<800)
  }
})
test('odwrócenie, inny początek, dodatkowa pętla, alejka i częściowe pokrycie',()=>{
  const a=przygotuj(fit(s(800,{ksztalt:KSZTALTY.petla(2400)})))
  const shift=(i,k)=>przygotuj({...a.p,probki:a.p.probki.map(x=>{
    const y=a.p.probki[(i+k*x.t+800)%800];return {...x,lat:y.lat+.00001,lon:y.lon}
  })})
  assert.equal(podobne(a,shift(200,1)).stan,'podobne')
  assert.equal(podobne(a,shift(0,-1)).kierunek,-1)
  assert.equal(podobne(a,shift(0,-1)).fragmenty,null)
  assert.equal(podobne(a,przygotuj(fit(s(1600,{ksztalt:KSZTALTY.petla(2400)})))).stan,'różne długości')
  for(const cut of [0,400]){
    const b=przygotuj({...a.p,probki:a.p.probki.map(x=>({...x,lat:x.lat+(x.t>=cut?.0005:0)}))})
    assert.notEqual(podobne(a,b).stan,'podobne')
  }
})
test('prywatność wielokrotnych powrotów i brak pól bocznych',()=>{
  const a=przygotuj(fit(s(3000,{ksztalt:KSZTALTY.petla(3000)})))
  a.p.opis='DOM';a.p.miniatura='EXIF'
  const z={...a.p.probki[0],promien:400,sol:17}
  const out=ukryj(a.p,[z])
  for(const i of [0,1000,2000,3000])assert.equal(out.probki[i].lat,undefined)
  assert.equal(rysunek(a),null)
  const r=rysunek(a,{zgoda:true})
  assert.ok(r.linie.length>=3)
  assert.deepEqual(Object.keys(r),['linie'])
  assert.ok(r.linie.flat().every(v=>v.length===2&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=256)))
})
test('zegar zachowuje pauzy i skale',()=>{
  for(const n of [1,2,5,10,20,50]){
    const o=odtwarzacz(p);o.predkosc(n);o.graj();assert.equal(o.krok(500),n/2)
    o.stoj();assert.equal(o.krok(600),n/2);o.idz(1199);o.graj();assert.equal(o.krok(1000),1200)
  }
})
test('historia i dostęp',()=>{
  const a=[5000,10000,21097,42195].map((metry,i)=>({metry,osoba:'A',typ:'bieg',zatwierdzona:true,id:i+1,dzien:(2022+i)+'-12-01',miejsceTyp:'stadion',trasaId:'x',tempo:360-i,jakoscOK:true}))
  const b=[...a,{...a[0],id:5,wycofana:true},{...a[0],id:6,wirtualna:true}]
  assert.equal(historia(b).progi[2].bieg.id,3)
  assert.equal(historia(b).najdluzszy.id,4)
  assert.equal(wybierz(b,{rok:2022}).length,1)
  assert.throws(()=>wybierz([...a,a[1]]))
  assert.equal(odpowiedz(b,'10km'),null)
  assert.equal(odpowiedz(b,'10km',{osoba:"A",pozwol:()=>true}),'2023-12-01')
  assert.equal(odpowiedz(b,'porownaj',{osoba:"A",pozwol:()=>true,trasaId:'x',rok:2025})[1].tempo,357)
})
test('zgoda jednego właściciela, niedozwolone mieszanie historii',()=>{
  const r={osoba:'A',id:'1',typ:'bieg',metry:12000,dzien:'2026-03-01',zatwierdzona:true}
  const opcje={osoba:'A',pozwol:k=>k==='10km'}
  assert.equal(odpowiedz([r],'10km',opcje),r.dzien)
  assert.equal(odpowiedz([r,{...r,id:'2',osoba:'B'}],'10km',opcje),null)
  assert.equal(odpowiedz([{...r,dzien:'2026-02-31'}],'10km',opcje),null)
  assert.equal(odpowiedz([{...r,miejsceTyp:'stadion'}],'stadion',opcje),null)
})
test('Intervals: etapy z jawnych oznaczeń, czas bez strefy nie jest UTC',()=>{
  const x=doIntervals(trasaProbna([{s:60,v:2},{s:120,v:4,praca:true},{s:60,v:2}]),{interwaly:true})
  x.aktywnosc.start_date='2026-01-01T10:00:00'
  const a=przygotuj(zIntervals(x))
  assert.equal(a.p.utc,null)
  assert.equal(a.w(100).rola,'praca')
  assert.equal(a.w(200).rola,'schłodzenie')
})
test('odwrotny kierunek poza pętlą i końcówka',()=>{
  const q=fit(s(1600,{ksztalt:KSZTALTY.wahadlo(6000)}))
  const b={...q,probki:q.probki.map((x,i)=>({...x,lat:q.probki.at(-1-i).lat,lon:q.probki.at(-1-i).lon}))}
  const a=przygotuj(q),r=podobne(a,przygotuj(b))
  assert.equal(r.stan,'podobne');assert.equal(r.kierunek,-1)
  assert.equal(podobne(a,przygotuj(fit(s(1700,{ksztalt:KSZTALTY.wahadlo(6000)})))).stan,'różne długości')
})
test('słaba jakość telefonu wyłącza porównanie i tempo chwilowe',()=>{
  const a=przygotuj({...p,natywny:{jakosc:{ocena:'słaba'}}})
  assert.equal(a.w(15).tempo,null)
  assert.equal(podobne(a,m).stan,'brak danych')
  assert.ok(a.uwagi.join().includes('słaba'))
})
