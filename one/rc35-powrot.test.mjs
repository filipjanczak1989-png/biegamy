// RC XXXV (Wicedyrektor): trener wraca po zastępstwie. Jego dawne treningi nie wracają same, a formularz sprzed przerwy nie zapisuje.
// RC XXXIII-01: dzień wolny od trenera i własny trening tego samego dnia widzą obie strony.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat} from './convergence/swiat-fit.mjs'
import {plikiW} from './hosting/kopie.mjs'

const org='bm',cel='ania',DZIS='2026-07-06',WCZORAJ='2026-07-05',JUTRO='2026-07-07',zakresy=['plan','treningi','odczucia','bol']
async function scena(t){
  const x=await swiat(t,{teraz:Date.parse(DZIS+'T09:00:00Z'),zakresy,srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  const zmien=(z,na)=>{x.g.zmienTrenera('ewa',{org,zawodnik:cel,z,na});x.g.udzielZgody(cel,{org,odbiorca:na,zakresy,tekst:'proba-zgody'})}
  const bieg=(o={})=>({cel,id:null,data:DZIS,typ:'Interwały',metry:8000,wersja:0,...o})
  return {...x,ok,zmien,bieg,trener:id=>x.wejdz(id,'trener'),
    moj:async()=>{const w=await ok('tydzienPlanu',{},await x.wejdz(cel));return {plan:w.jednostki.map(j=>[j.typ,j.metry]),dawne:w.dawne.map(j=>[j.typ,j.metry]),przerwa:(w.sprzedPrzerwy??[]).map(j=>[j.typ,j.metry]),w}}}
}

test('XXXV-01: po powrocie trenera dzień wolny nie zmienia się w interwały. Trener przywraca swój trening świadomie',async t=>{
  const x=await scena(t),p=await x.trener('piotr')
  await x.ok('zlecBieg',x.bieg({data:WCZORAJ,metry:5000}),p)
  await x.ok('zlecBieg',x.bieg({wersja:1}),p)
  x.zmien('piotr','tola')
  await x.ok('zlecBieg',{cel,id:null,data:DZIS,typ:'Dzień wolny',metry:null,minuty:null,wersja:0},await x.trener('tola'))
  assert.deepEqual((await x.moj()).plan,[['Dzień wolny',null]])
  x.zmien('tola','piotr')
  for(const krok of ['po powrocie','po restarcie']){
    const m=await x.moj()
    assert.deepEqual([m.plan,m.dawne,m.przerwa],[[],[['Dzień wolny',null]],[['Interwały',8000]]],krok)
    assert.deepEqual((await x.ok('mojKalendarz',{},await x.wejdz(cel))).wpisy.filter(w=>w.co==='trening'),[],krok)
    await x.restart()
  }
  const s=await x.trener('piotr'),b=(await x.ok('historiaBiegow',{cel,kalendarz:true},s)).biegi
  assert.deepEqual([b.plan.map(w=>w.metry),b.odwolane.map(w=>[w.metry,w.sprzedPrzerwy])],[[5000],[[8000,true]]],'trening miniony zostaje, przyszły czeka na decyzję, a znak okresu nie udaje treningu')
  assert.deepEqual(b.historia.filter(w=>w.nowyOkres).length,1)
  await x.ok('decyzjaBiegu',{cel,id:b.odwolane[0].id,wersja:b.wersja,decyzja:'przywrócono'},s)
  const po=await x.moj()
  assert.deepEqual([po.plan,po.przerwa],[[['Interwały',8000]],[]])
  assert.deepEqual(po.w.jednostki[0].historia.map(h=>[h.decyzja,h.autor]),[['przywrócono','trener'],['odwołano','zmiana trenera'],['zapis','trener']])
})

test('XXXV-02: formularz sprzed przerwy nie dopisuje, nie zmienia, nie odwołuje i nie kopiuje, także gdy został tylko trening miniony',async t=>{
  for(const data of [JUTRO,WCZORAJ])await t.test(data,async t=>{
    const x=await scena(t)
    await x.ok('zlecBieg',x.bieg({data}),await x.trener('piotr'))
    x.zmien('piotr','tola');await x.moj();x.zmien('tola','piotr')
    const s=await x.trener('piotr')
    const stare=[['zlecBieg',x.bieg({data:JUTRO,metry:12000,wersja:1})],['zlecBieg',x.bieg({data:JUTRO,metry:12000,id:1,wersja:1})],['decyzjaBiegu',{cel,id:1,wersja:1,decyzja:'odwołano'}],['kopiujBiegi',{cel,wersja:1,id:[1],dni:7,doKogo:[{cel,wersja:1}]}]]
    for(const [typ,q] of stare)assert.equal(await x.st(typ,q,s),409,data+' '+typ)
    const {wersja}=(await x.ok('historiaBiegow',{cel,kalendarz:true},s)).biegi
    await x.ok('zlecBieg',x.bieg({data:JUTRO,metry:9000,wersja}),s)
    assert.ok((await x.moj()).plan.some(w=>w[1]===9000),'kontrola dodatnia: aktualny formularz zapisuje')
  })
})

test('wersja 0: formularz nowego treningu otwarty, zanim trener cokolwiek zapisał, nie przechodzi po zastępstwie i nowym logowaniu',async t=>{
  for(const restart of [false,true])await t.test(restart?'z restartem':'bez restartu',async t=>{
    const x=await scena(t),stary=await x.trener('piotr'),formularz=x.bieg({data:JUTRO,metry:12000}),tydzien={cel,wersja:0,tydzien:Array.from({length:7},(_,i)=>({data:'2026-07-'+(13+i),typ:'Spokojny bieg',metry:5000}))}
    assert.equal((await x.ok('historiaBiegow',{cel,kalendarz:true},stary)).biegi.wersja,0)
    x.zmien('piotr','tola')
    await x.ok('zlecBieg',x.bieg({data:JUTRO,metry:9000}),await x.trener('tola'))
    x.zmien('tola','piotr')
    if(restart)await x.restart()
    assert.equal(await x.st('zlecBieg',formularz,stary),401,'dawna sesja')
    const s=await x.trener('piotr')
    assert.deepEqual([await x.st('zlecBieg',formularz,s),await x.st('zlecBieg',tydzien,s)],[409,409])
    const m=await x.moj()
    assert.deepEqual([m.plan,m.dawne],[[],[['Interwały',9000]]])
    const b=(await x.ok('historiaBiegow',{cel,kalendarz:true},s)).biegi
    assert.deepEqual([b.plan,b.odwolane,b.historia.map(w=>!!w.nowyOkres)],[[],[],[true]],'znak okresu nie udaje treningu')
    await x.ok('zlecBieg',x.bieg({data:JUTRO,metry:7000,wersja:b.wersja}),s)
    assert.deepEqual((await x.moj()).plan,[['Interwały',7000]],'kontrola dodatnia: świeży formularz zapisuje')
  })
})

test('XXXV: cofnięcie i ponowne udzielenie zgody temu samemu trenerowi to nie jest nowy okres. Zastępca nie rusza niczyjego planu',async t=>{
  const x=await scena(t)
  await x.ok('zlecBieg',x.bieg({data:JUTRO}),await x.trener('piotr'))
  x.g.cofnijZgody(cel,{org,odbiorca:'piotr',zakresy:['plan']});await x.moj();x.g.udzielZgody(cel,{org,odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  assert.deepEqual((await x.moj()).plan,[['Interwały',8000]])
  assert.equal(await x.st('zlecBieg',x.bieg({data:JUTRO,typ:'Długi bieg',wersja:1}),await x.trener('piotr')),200)
  x.zmien('piotr','tola')
  assert.equal((await x.ok('historiaBiegow',{cel,kalendarz:true},await x.trener('tola'))).biegi.wersja,0)
  assert.equal((await x.moj()).dawne.length,2)
})

test('XXXV: pierwsze uruchomienie tego wydania niczego nie odwołuje trenerowi, który wrócił wcześniej i ułożył nowy plan',async t=>{
  const x=await scena(t)
  x.zmien('piotr','tola');await x.moj();x.zmien('tola','piotr')
  await x.ok('zlecBieg',x.bieg({data:JUTRO,wersja:1}),await x.trener('piotr'))
  await x.s.stop()
  const db=new DatabaseSync(plikiW(x.s.katalog).klub)
  assert.ok(db.prepare("DELETE FROM zdarzenia WHERE rodzaj='okresWspolpracy'").run().changes>0)
  db.close()
  await x.restart()
  assert.deepEqual((await x.moj()).plan,[['Interwały',8000]])
})

test('XXXIII-01: wolne od trenera i własny bieg to konflikt widoczny dla obu stron, w obu kolejnościach. Bez zgody na plan trener go nie widzi',async t=>{
  for(const pierwszy of ['trener','zawodnik'])await t.test(pierwszy,async t=>{
    const x=await scena(t)
    const wolne=async()=>x.ok('zlecBieg',{cel,id:null,data:DZIS,typ:'Dzień wolny',metry:null,minuty:null,wersja:0},await x.trener('piotr'))
    const wlasny=async()=>x.ok('wlasnyTrening',{id:null,wersja:0,data:DZIS,typ:'Spokojny bieg',metry:5000},await x.wejdz(cel))
    for(const f of pierwszy==='trener'?[wolne,wlasny]:[wlasny,wolne])await f()
    const k=await x.ok('mojKalendarz',{},await x.wejdz(cel))
    assert.deepEqual(k.kolizje.map(c=>[c.dzien,c.rodzaj,c.wpisy.map(i=>k.wpisy[i].nazwa)]),[[DZIS,'wolne',['Dzień wolny','Spokojny bieg']]])
    assert.deepEqual((await x.ok('tydzienPlanu',{cel},await x.trener('piotr'))).sprzeczne.map(s=>[s.data,s.rodzaj]),[[DZIS,'wolne']])
  })
  const x=await scena(t)
  await x.ok('zlecBieg',x.bieg({typ:'Spokojny bieg',metry:5000}),await x.trener('piotr'))
  await x.ok('wlasnyTrening',{id:null,wersja:0,data:DZIS,typ:'Interwały',metry:5000},await x.wejdz(cel))
  assert.deepEqual((await x.ok('mojKalendarz',{},await x.wejdz(cel))).kolizje,[],'dwa różne treningi jednego dnia to zwykły dzień')
  await x.ok('wlasnyTrening',{id:null,wersja:1,data:DZIS,typ:'Spokojny bieg',metry:5000},await x.wejdz(cel))
  assert.deepEqual((await x.ok('mojKalendarz',{},await x.wejdz(cel))).kolizje.map(c=>c.rodzaj),['powtórka'])
})
