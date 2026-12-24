import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {PRODUKTY,PRZEPISY} from './biblioteka-jedzenia.mjs'

const DZIS='2026-12-23',JUTRO='2026-12-24'
const K=n=>String(n).padStart(32,'0')
const ryz={kcal:100,bialko:2,tluszcz:0,wegle:22}
const plan=(o={})=>({id:K(1),wersja:0,dzien:DZIS,pora:1,nazwa:'Ryż z kurczakiem',gramy:300,etykieta:ryz,skladniki:[{nazwa:'Ryż',gramy:200},{nazwa:'Kurczak',gramy:100}],...o})
const start=async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),ania=await x.wejdz('ania')
  return {x,ania,ok:(typ,q,id=ania)=>x.s.ok(typ,q,id),st:(typ,q,id=ania)=>x.st(typ,q,id)}
}

test('biblioteka: każdy produkt ma nazwę ze źródła i wartości, które mieszczą się w 100 g, a brak danych nie jest zerem',()=>{
  assert.ok(PRODUKTY.length>=300&&PRZEPISY.length>=30)
  for(const p of PRODUKTY){
    assert.ok(p.zrodlo&&p.title.length<=60,p.title)
    assert.ok(p.bialko+p.tluszcz+p.wegle<=101&&p.kcal<=1000,p.title)
    assert.ok(Object.values(p.mikro??{}).every(Number.isFinite),p.title)
  }
  assert.ok(PRODUKTY.some(p=>Object.keys(p.mikro??{}).length<4),'braki ze źródła zostają brakami')
  const nazwy=new Set(PRODUKTY.map(p=>p.title))
  for(const p of PRZEPISY)for(const i of p.ingredients)assert.ok(nazwy.has(i.item),p.title+' '+i.item)
})

test('plan nie jest dziennikiem: kalorie dnia rosną dopiero po zapisie wpisu pod tym samym kluczem',async t=>{
  const {ok,st}=await start(t)
  assert.deepEqual([await ok('zapiszWJadlospisie',plan()),await ok('zapiszWJadlospisie',plan())],[{wersja:1,ponowienie:false},{wersja:1,ponowienie:true}])
  await ok('zapiszWJadlospisie',plan({id:K(2),nazwa:'Obiad u mamy',gramy:null,etykieta:null,skladniki:[]}))
  let d=(await ok('planPosilkow',{od:DZIS})).dni[0]
  assert.deepEqual([d.kcal,d.makro,d.bezWartosci,d.lista.map(w=>w.zjedzony)],[300,[6,0,66],1,[false,false]])
  assert.equal((await ok('posilkiDnia',{data:DZIS})).lista.length,0)
  assert.equal((await ok('zywienie',{data:DZIS})).dzien.lista.length,0,'zaplanowany posiłek to jeszcze nie zjedzony')
  const wpis={data:DZIS,klucz:K(1),wersja:null,pora:1,nazwa:'Ryż z kurczakiem',kcal:null,etykieta:{gramy:300,...ryz},mikro:null}
  await ok('wpisPosilku',wpis)
  await ok('wpisPosilku',wpis)
  assert.equal((await ok('zywienie',{data:DZIS})).dzien.kcal,300,'dwa kliknięcia to jeden posiłek')
  d=(await ok('planPosilkow',{od:DZIS})).dni[0]
  assert.deepEqual(d.lista.map(w=>w.zjedzony),[true,false])
  assert.equal(await st('zapiszWJadlospisie',plan({wersja:1,nazwa:'Zmiana po fakcie'})),409)
  await ok('usunPosilek',{klucz:K(1),wersja:1})
  assert.equal((await ok('planPosilkow',{od:DZIS})).dni[0].lista[0].zjedzony,false,'usunięcie z dziennika oddaje plan')
})

test('dzień bez planu nie ma zera kalorii, a zakres dat i treść są sprawdzane',async t=>{
  const {ok,st}=await start(t),pusty=(await ok('planPosilkow',{od:JUTRO})).dni[0]
  assert.deepEqual([pusty.kcal,pusty.makro,pusty.lista],[null,null,[]])
  for(const q of [{dzien:'2026-12-15'},{dzien:'2027-02-22'},{dzien:'2026-12-32'},{pora:9},{nazwa:''},{nazwa:' x'},{nazwa:'x'.repeat(81)},{gramy:null},{gramy:0},{gramy:5001},{etykieta:null},{etykieta:{...ryz,kcal:-1}},{etykieta:{...ryz,wegle:99}},{etykieta:{...ryz,obce:1}},
    {etykieta:{...ryz,mikro:{sol:-1}}},{skladniki:null},{skladniki:[{nazwa:'Ryż'}]},{skladniki:[{nazwa:'Ryż',gramy:.5}]},{skladniki:Array(21).fill({nazwa:'Ryż',gramy:1})},{id:'x'},{wersja:-1},{obce:1}])assert.equal(await st('zapiszWJadlospisie',plan(q)),400,JSON.stringify(q))
  assert.equal(await st('zapiszWJadlospisie',plan({wersja:3})),409)
  assert.equal((await ok('planPosilkow',{od:DZIS})).dni[0].lista.length,0)
})

test('kopiowanie dnia i tygodnia nie dubluje, nie przenosi zjedzenia ani zakupów',async t=>{
  const {ok,st}=await start(t)
  assert.equal(await st('kopiujJadlospis',{z:DZIS,do:JUTRO,dni:1}),404)
  await ok('zapiszWJadlospisie',plan())
  await ok('wpisPosilku',{data:DZIS,klucz:K(1),wersja:null,pora:1,nazwa:'x',kcal:300,etykieta:null,mikro:null})
  await ok('odhaczZakup',{nazwa:'Ryż',posilki:[K(1)],kupione:true})
  assert.deepEqual([await ok('kopiujJadlospis',{z:DZIS,do:JUTRO,dni:1}),await ok('kopiujJadlospis',{z:DZIS,do:JUTRO,dni:1})],[{skopiowano:1,byly:0},{skopiowano:0,byly:1}])
  assert.deepEqual(await ok('kopiujJadlospis',{z:DZIS,do:'2026-12-30',dni:7}),{skopiowano:2,byly:0})
  const d=(await ok('planPosilkow',{od:'2026-12-30'})).dni
  assert.deepEqual([d[0].lista.length,d[1].lista.length,d[1].lista[0].zjedzony],[1,1,false])
  assert.equal((await ok('listaZakupow',{od:JUTRO,dni:1})).pozycje.every(p=>p.mam===0),true)
  for(const q of [{z:DZIS,do:DZIS,dni:1},{z:DZIS,do:JUTRO,dni:3},{z:DZIS,do:'2027-02-20',dni:7}])assert.equal(await st('kopiujJadlospis',q),400,JSON.stringify(q))
})

test('lista zakupów sumuje niezjedzone posiłki, a kupione trzyma się posiłku, nie okresu',async t=>{
  const {ok,st}=await start(t),lista=async(od=DZIS,dni=7)=>(await ok('listaZakupow',{od,dni})).pozycje.map(p=>[p.nazwa,p.gramy,p.mam])
  await ok('zapiszWJadlospisie',plan({dzien:JUTRO}))
  await ok('zapiszWJadlospisie',plan({id:K(2),dzien:JUTRO,nazwa:'Risotto',skladniki:[{nazwa:'ryż',gramy:150}]}))
  await ok('zapiszWJadlospisie',plan({id:K(3),nazwa:'U mamy',gramy:null,etykieta:null,skladniki:[]}))
  assert.deepEqual(await lista(),[['Kurczak',100,0],['Ryż',350,0]])
  assert.deepEqual((await ok('listaZakupow',{od:DZIS,dni:7})).bezSkladnikow,['U mamy'])
  await ok('odhaczZakup',{nazwa:'Ryż',posilki:[K(1),K(2)],kupione:true})
  assert.deepEqual(await lista(JUTRO,3),[['Kurczak',100,0],['Ryż',350,350]],'inny okres, te same zakupy')
  await ok('zapiszWJadlospisie',plan({id:K(4),dzien:'2026-12-25',skladniki:[{nazwa:'Ryż',gramy:50}]}))
  assert.deepEqual(await lista(),[['Kurczak',100,0],['Ryż',400,350]],'brakuje tylko różnicy')
  await ok('odhaczZakup',{nazwa:'Ryż',posilki:[K(2)],kupione:false})
  assert.deepEqual((await lista())[1],['Ryż',400,200])
  assert.equal(await st('odhaczZakup',{nazwa:'Ryż',posilki:[K(1),K(9)],kupione:false}),409)
  assert.deepEqual((await lista())[1],['Ryż',400,200],'odmowa nie zmienia części')
  assert.equal(await st('usunZJadlospisu',{id:K(2),wersja:7}),409,'stary ekran nie usuwa zmienionego posiłku')
  await ok('usunZJadlospisu',{id:K(2),wersja:1})
  assert.deepEqual([(await lista())[1],await ok('usunZJadlospisu',{id:K(2),wersja:1})],[['Ryż',250,200],{usunieto:false}])
  await ok('zapiszWJadlospisie',plan({id:K(6),skladniki:[{nazwa:'Ryż',gramy:70},{nazwa:'Szczypiorek',gramy:5}]}))
  assert.deepEqual((await lista()).slice(1),[['Ryż',320,200],['Szczypiorek',5,0]])
  await ok('wpisPosilku',{data:DZIS,klucz:K(6),wersja:null,pora:1,nazwa:'x',kcal:300,etykieta:null,mikro:null})
  assert.deepEqual((await lista()).slice(1),[['Ryż',250,200]],'na zjedzony posiłek nie trzeba już kupować')
  await ok('zapiszZakupy',{wersja:0,wlasne:[{nazwa:'Papier do pieczenia',kupione:false}]})
  assert.equal((await ok('zapiszZakupy',{wersja:0,wlasne:[{nazwa:'Papier do pieczenia',kupione:false}]})).ponowienie,true)
  assert.equal(await st('zapiszZakupy',{wersja:0,wlasne:[]}),409,'stary ekran nie kasuje dopisków')
  assert.equal((await ok('listaZakupow',{od:'2027-01-20',dni:1})).wlasne.length,1)
})

test('jadłospis jest prywatny: trener i inny zawodnik go nie zobaczą ani nie zmienią, a restart niczego nie gubi',async t=>{
  const {x,ania,ok,st}=await start(t)
  await ok('zapiszWJadlospisie',plan({nazwa:'TAJNY-PLAN'}))
  await ok('zapiszZakupy',{wersja:0,wlasne:[{nazwa:'TAJNY-ZAKUP',kupione:false}]})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['zywienie'],tekst:'proba-zgody'})
  const piotr=await x.wejdz('piotr','trener'),ela=await x.wejdz('ela')
  for(const [typ,q] of [['planPosilkow',{od:DZIS}],['listaZakupow',{od:DZIS,dni:7}],['zapiszWJadlospisie',plan({id:K(7)})],['usunZJadlospisu',{id:K(1),wersja:1}],['kopiujJadlospis',{z:DZIS,do:JUTRO,dni:1}],['odhaczZakup',{nazwa:'Ryż',posilki:[K(1)],kupione:true}],['zapiszZakupy',{wersja:0,wlasne:[]}]]){
    assert.equal(await st(typ,q,piotr),403,typ)
    assert.notEqual(await st(typ,{...q,cel:'ania'},piotr),200,typ+' z celem')
  }
  assert.ok(!JSON.stringify(await ok('zywienie',{cel:'ania',data:DZIS},piotr)).includes('TAJNY'),'dieta dla trenera nie zawiera planów ani zakupów')
  assert.deepEqual([await ok('usunZJadlospisu',{id:K(1),wersja:1},ela),await st('odhaczZakup',{nazwa:'Ryż',posilki:[K(1)],kupione:true},ela),(await ok('planPosilkow',{od:DZIS},ela)).dni[0].lista,(await ok('listaZakupow',{od:DZIS,dni:7},ela)).wlasne],[{usunieto:false},409,[],[]])
  await x.restart()
  const znowu=await x.wejdz('ania')
  assert.equal((await ok('planPosilkow',{od:DZIS},znowu)).dni[0].lista[0].nazwa,'TAJNY-PLAN')
})
