import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const PON='2026-12-21',SR='2026-12-23'
const wpis=(data,typ,wiecej={})=>({cel:'ania',id:null,data,typ,...(typ==='Spokojny bieg'?{metry:5000}:{metry:null,minuty:typ==='Dzień wolny'?null:15}),...wiecej})

test('przy prawdziwych kontach tydzień trenera, tydzień zawodnika i kalendarz to jeden plan',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  const ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  const pusty=await ok('wlasne',{},ania)
  assert.deepEqual([pusty.plan,pusty.jedenPlan],[Array(7).fill(''),true],'dzień bez planu nie udaje odpoczynku')
  await ok('zlecBieg',{...wpis(PON,'Spokojny bieg'),wersja:0},piotr)
  await ok('zlecBieg',{...wpis(SR,'Mobilność'),wersja:1},piotr)
  await ok('zlecBieg',{...wpis(SR,'Spokojny bieg'),wersja:2},piotr)
  const plan=['Spokojny bieg','','Mobilność','','','','']
  assert.deepEqual((await ok('wlasne',{},ania)).plan,plan)
  const pulpit=await ok('pulpit',{cel:'ania'},piotr)
  assert.deepEqual([pulpit.profil.plan,pulpit.jedenPlan],[plan,PON])
  assert.deepEqual((await ok('decyzjePlanu',{cel:'ania'},piotr)).plan,plan)
  const d=await ok('dzien',{},ania)
  assert.deepEqual([d.tydzien.plan,d.zaplanowane,d.tydzien.biegowy[2].map(w=>w.typ)],[plan,1,['Mobilność','Spokojny bieg']])
  // Drugiego planu nie da się już zapisać inną drogą.
  for(const [typ,q] of [['szkic',{cel:'ania',z:'ania',wersja:3,wersjaZ:3,dzien:1,trening:'Rytmy'}],['zatwierdz',{cel:'ania',wersja:3}],['odrzuc',{cel:'ania',wersja:3}]])
    assert.equal(await x.st(typ,q,piotr),403,typ)
  assert.equal(await x.st('zlecBieg',{...wpis(SR,'Mobilność'),wersja:3},piotr),409,'jedna mobilność dziennie')
  await ok('decyzjaBiegu',{cel:'ania',id:1,wersja:3,decyzja:'odwołano'},piotr)
  assert.equal((await ok('wlasne',{},ania)).plan[0],'')
  await x.restart()
  assert.deepEqual((await ok('wlasne',{},await x.wejdz('ania'))).plan,['','','Mobilność','','','',''])
})

test('mobilność z kalendarza prowadzi się do końca, a u nowego trenera zaczyna od zera',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  let ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await ok('zlecBieg',{...wpis(SR,'Mobilność'),wersja:0},piotr)
  const krok=async i=>ok('krok',{tydzien:PON,dzien:2,wersja:i,plan:(await ok('seria',{},ania)).wersja},ania)
  for(let i=0;i<16;i++)await krok(i)
  assert.equal(await x.st('krok',{tydzien:PON,dzien:1,wersja:0,plan:1},ania),409,'w dniu bez mobilności nie ma czego potwierdzać')
  assert.equal((await ok('seria',{},ania)).serie[2],16)
  await ok('zapisSerii',{dzien:2,wersja:1,tydzien:PON},ania)
  const h=await ok('historiaSerii',{},ania)
  assert.deepEqual([h.zaplanowane,h.cel,h.wykonanie],[1,1,[{dzien:2,kroki:16,zapis:true}]])
  assert.equal((await ok('raportSerii',{cel:'ania'},piotr)).serie[2],16)
  // Inny trener, ten sam dzień i ten sam numer biegu w jego kalendarzu.
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  ania=await x.wejdz('ania')
  assert.deepEqual((await ok('wlasne',{},ania)).plan,Array(7).fill(''))
  x.czas(Date.now()+1000)
  await ok('zlecBieg',{...wpis(SR,'Mobilność'),wersja:0},await x.wejdz('tola','trener'))
  assert.equal((await ok('seria',{},ania)).serie[2],0)
})

test('bez zgody na plan trener nie dostaje tygodnia żadną drogą',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  await ok('zlecBieg',{...wpis(SR,'Spokojny bieg'),wersja:0},await x.wejdz('piotr','trener'))
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  const piotr=await x.wejdz('piotr','trener'),{profil}=await ok('pulpit',{cel:'ania'},piotr)
  assert.deepEqual([profil.plan,profil.zlecenia,profil.historia],[null,null,[]])
  assert.doesNotMatch(JSON.stringify(await ok('pulpit',{cel:'ania'},piotr)),/"plan":\[|"raport":.*"zlecenia":\[/)
  for(const [typ,q] of [['decyzjePlanu',{cel:'ania'}],['historiaBiegow',{cel:'ania',kalendarz:true}]])assert.equal(await x.st(typ,q,piotr),403,typ)
})
