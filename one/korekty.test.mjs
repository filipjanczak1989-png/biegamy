import test from 'node:test'
import assert from 'node:assert/strict'
import {dziennik} from './dziennik.mjs'

const bieg={id:'a',utc:Date.parse('2025-12-31T23:10:00Z'),strefa:'Europe/Warsaw',metry:5000,czas:1670,ruch:1500}

test('korekta i wycofanie przeliczają dzień, miesiąc i rok, historia pozostaje',()=>{
  const baza=dziennik()
  const a=baza.otworz('bm','demo')
  const dodaj=a.port('gps','telefon')
  dodaj(bieg)
  const zmiana=a.zmien('telefon','a',1,'dystans',6250)
  zmiana.metry=0
  for(const okres of ['2026','2026-01','2026-01-01']){
    const raport=a.raport(okres)
    assert.equal(raport.tempo,240)
    assert.equal(raport.kmh,15)
    assert.equal(raport.czas,1670)
  }
  assert.equal(dodaj(bieg),'powtorzenie')
  assert.equal(dodaj({...bieg,metry:6250}),'konflikt')
  assert.throws(()=>a.zmien('telefon','a',1,'wycofaj'))
  a.zmien('telefon','a',2,'wycofaj')
  assert.equal(dodaj(bieg),'powtorzenie')
  assert.equal(a.port('sprzet','zegarek')(bieg),'do sprawdzenia')
  const para=a.porownaj()[0].podobne[0]
  assert.equal(para.metry,5000)
  assert.equal(para.stan.metry,6250)
  assert.equal(para.stan.aktywny,false)
  para.stan.aktywny=true
  assert.equal(a.raport('2026').liczba,0)
  assert.equal(a.raport('2026').tempo,null)
  assert.throws(()=>a.zmien('telefon','a',3,'dystans',1111))
  const nowa=baza.otworz('bm','demo')
  nowa.zmien('telefon','a',3,'przywroc')
  assert.equal(a.raport('2026').metry,6250)
  assert.equal(a.raport('2025').liczba,0)
  nowa.historia('telefon','a')[0].metry=9999
  assert.deepEqual(a.historia('telefon','a').map(w=>w.metry),[5000,6250,6250,6250])
  for(const obcy of [baza.otworz('bm','b2'),baza.otworz('fit','demo')]){
    assert.throws(()=>obcy.historia('telefon','a'))
    assert.throws(()=>obcy.zmien('telefon','a',4,'wycofaj'))
  }
})
test('brak eskalacji wyników gry, błędna korekta nie przesuwa wersji',()=>{
  const a=dziennik().otworz('bm','demo')
  a.port('gra','swiat')(bieg)
  assert.throws(()=>a.zmien('swiat','a',1,'dystans',10))
  const dodaj=a.port('gps','tel')
  assert.throws(()=>dodaj({...bieg,utc:Date.parse('-002025-01-01T00:00:00Z')}))
  dodaj(bieg)
  for(const m of [-1,1.1,null,'3',Infinity,NaN,5000,10000001]){
    assert.throws(()=>a.zmien('tel','a',1,'dystans',m))
  }
  for(const typ of ['przywroc','zrodlo','odznaka'])assert.throws(()=>a.zmien('tel','a',1,typ))
  a.zmien('tel','a',1,'dystans',0)
  assert.equal(a.raport('2026').tempo,null)
  assert.equal(a.raport('2026').kmh,null)
  assert.equal(a.raport('2026').wirtualne,1)
})
test('ciąg korekt i wycofań zgadza się z sumą niezależnego modelu',()=>{
  const a=dziennik().otworz('bm','demo')
  const dodaj=a.port('gps','tel')
  const wpisy=Array.from({length:32},(_,i)=>{
    dodaj({...bieg,id:String(i),utc:bieg.utc+3600000*i})
    return {metry:5000,wersja:1,widac:true}
  })
  let z=47
  for(let i=0;i<500;i++){
    z=z*16807%2147483647
    const indeks=z%32
    const w=wpisy[indeks]
    const zmiana=(typ,m)=>a.zmien('tel',String(indeks),w.wersja++,typ,m)
    if(w.widac&&i%3){
      w.metry=100+i
      zmiana('dystans',w.metry)
    }else{
      zmiana(w.widac?'wycofaj':'przywroc')
      w.widac=!w.widac
    }
    const aktywne=wpisy.filter(x=>x.widac)
    const raport=a.raport('2026')
    assert.equal(raport.metry,aktywne.reduce((s,x)=>s+x.metry,0))
    assert.equal(raport.ruch,aktywne.length?1500*aktywne.length:null)
  }
})

test('Dwa biegi telefonu • korekta czasu i nazwy drugiego ma własną wersję',()=>{
  const d=dziennik().otworz('bm','demo')
  const dodaj=d.port('gps','telefon')
  const drugi={...bieg,id:'b',utc:bieg.utc+3600000}
  dodaj(bieg)
  dodaj(drugi)
  const pierwszy=d.wpisy()[0]
  const zmien=(dane,nr=1)=>d.zmien('telefon','b',nr,'opis',undefined,dane)
  const dane={nazwa:'Wieczorny',czas:1700,ruch:1560}
  for(const z of [{czas:0},{czas:100},{ruch:-1},{ruch:1.5},{nazwa:' '},{nazwa:'x'.repeat(81)},{zrodlo:'gra'},{id:'a'},{czas:NaN}]){
    assert.throws(()=>zmien({...dane,...z}))
  }
  assert.equal(d.historia('telefon','b').length,1)
  zmien(dane)
  assert.throws(()=>zmien({...dane,czas:1800}))
  assert.throws(()=>zmien(dane,2))
  assert.equal(dodaj(drugi),'powtorzenie')
  assert.deepEqual(d.wpisy()[0],pierwszy)
  assert.equal(d.historia('telefon','a').length,1)
  assert.equal(d.wpisy()[1].nazwa,'Wieczorny')
  assert.equal(d.raport('2026').czas,3370)
  assert.equal(d.raport('2026').tempo,306)
  zmien({...dane,ruch:null},2)
  assert.equal(d.raport('2026').tempo,null)
  assert.deepEqual(d.historia('telefon','b').map(z=>z.ruch),[1500,1560,null])
  d.zmien('telefon','b',3,'wycofaj')
  assert.throws(()=>zmien(dane,4))
  d.zmien('telefon','b',4,'przywroc')
  assert.equal(d.wpisy()[1].ruch,null)
  assert.equal(d.wpisy()[1].nazwa,'Wieczorny')
})
