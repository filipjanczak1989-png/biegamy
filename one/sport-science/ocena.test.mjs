// Próby oceny wykonania i porównywania wartości dokładnych (RC15-02, XIX-02).
import test from 'node:test'
import assert from 'node:assert/strict'
import {ocenaWykonania,porownajDokladnie,zapisProcentu,PRZYPADKI,GRANICE_WYKONANIA,KLASY} from './ocena.mjs'
import {CZESC} from '../rodzaje.mjs'
import {INNA} from '../zespol-trenera.mjs'
test('granice są te same co w One, a każdy przypadek brzegowy daje klasę i zapis policzone niezależnie',()=>{
  assert.deepEqual([GRANICE_WYKONANIA.czesciowo,GRANICE_WYKONANIA.ponadPlan],[CZESC,INNA[1]])
  for(const p of PRZYPADKI){
    const o=ocenaWykonania(p)
    assert.deepEqual([o.klasa,o.zapis?.procent??null],[p.klasa,p.procent],p.opis)
    assert.ok(Object.hasOwn(KLASY,o.klasa))
  }
})
test('XIX-02: klasa wynika z wartości dokładnej, a zapis procentu nigdy jej nie przeczy',()=>{
  // Każdy metr od 5500 do 5700 przy planie 8000 m: próg leży na 5600 m. Zapis „70%” wolno dać tylko samemu progowi.
  for(let w=5500;w<=5700;w++){
    const o=ocenaWykonania({plan:{metry:8000},wykonanie:{metry:w}}),liczba=Number(o.zapis.procent.replace('%','').replace(',','.'))
    assert.equal(o.klasa,w<=5600?'częściowo':'wykonany',String(w))
    assert.equal(Math.sign(liczba-70),Math.sign(w-5600),w+' → '+o.zapis.procent)
  }
  // To samo przy 100% i 130%.
  for(const [w,p] of [[9999,10000],[10001,10000],[12999,10000],[13001,10000],[299999,300000]]){
    const z=Number(zapisProcentu(w,p).replace('%','').replace(',','.'))
    for(const g of [100,130])assert.equal(Math.sign(z-g),Math.sign(w*100-g*p),w+'/'+p)
  }
  // Zaokrąglenie przed porównaniem dawało tu zły wynik: 70,04% → 70,0% → „częściowo”.
  assert.equal(Math.round(1000*5603/8000)/10<=70,true,'tak liczy zaokrąglony procent')
  assert.equal(ocenaWykonania({plan:{metry:8000},wykonanie:{metry:5603}}).klasa,'wykonany')
})
test('porównanie dokładne: znak z wartości, a nie z zapisu',()=>{
  const tempo=s=>{const x=Math.round(s);return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')+'/km'}
  // 279,6 i 280,4 s/km: oba zapisy to 4:40/km, a różnica wynosi 0,8 s/km.
  const p=porownajDokladnie(279.6,280.4,{zapis:tempo,jednostka:'s/km',mniejLepiej:true})
  assert.deepEqual([p.znak,p.rowneWZapisie,p.rowne,p.ktory,p.zapisRoznicy,!!p.uwaga],[-1,true,false,'a','−0,8 s/km',true])
  const r=porownajDokladnie(280,280,{zapis:tempo,mniejLepiej:true})
  assert.deepEqual([r.znak,r.rowne,r.ktory,r.zapisRoznicy,r.uwaga],[0,true,'równe','bez różnicy',null])
  // Różnica 0,04 nie może wyjść jako „0”.
  assert.equal(porownajDokladnie(10.04,10,{jednostka:'km'}).zapisRoznicy,'+0,04 km')
  assert.equal(porownajDokladnie(1,NaN),null)
})
test('realizacja jest monotoniczna: każdy dodatkowy metr zostawia klasę bez zmian albo przesuwa ją w górę, nigdy w dół',()=>{
  const stopien=['częściowo','wykonany','ponad plan']
  for(const plan of [333,4257,5000,8000,10000,21097,42195]){
    let byl=0,bylProcent=0
    const zmiany=[]
    for(let m=1;m<=2*plan;m++){
      const o=ocenaWykonania({plan:{metry:plan},wykonanie:{metry:m}}),s=stopien.indexOf(o.klasa)
      if(s<byl||o.procent<=bylProcent||!o.odbylSie)assert.fail(plan+' m, bieg '+m+' m: '+o.klasa)
      if(s!==byl)zmiany.push(m)
      byl=s
      bylProcent=o.procent
    }
    // Pierwszy metr ponad 70% i pierwszy metr co najmniej 130%, policzone na liczbach całkowitych.
    assert.deepEqual(zmiany,[Math.floor(plan*70/100)+1,Math.ceil(plan*130/100)],plan+' m')
  }
})
