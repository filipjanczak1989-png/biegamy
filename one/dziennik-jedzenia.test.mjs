import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat} from './convergence/swiat-fit.mjs'
import {kuchnia} from './posilki.mjs'
import {sprawdzMikro,wPorcji,sumaMikro,MIKRO} from './mikro.mjs'
import {PRODUKTY,PRZEPISY,ZRODLO} from './biblioteka-jedzenia.mjs'

const DZIS='2026-12-23',WCZORAJ='2026-12-22'
const K=n=>String(n).padStart(32,'0')
const skyr={gramy:200,kcal:60,bialko:11,tluszcz:0,wegle:4}
const wpis=(o={})=>({data:DZIS,klucz:K(1),wersja:null,pora:0,nazwa:'',kcal:null,etykieta:skyr,mikro:null,...o})

test('składniki: brak danych nie jest zerem w porcji, przepisie ani w sumie',()=>{
  assert.deepEqual(wPorcji({sol:.5,zelazo:1.25},150),{sol:.75,zelazo:1.875})
  assert.equal(wPorcji(null,150),null)
  assert.deepEqual(sumaMikro([{mikro:{sol:.5}},{mikro:{sol:0,wapn:120}},{}]),{sol:{suma:.5,znane:2},wapn:{suma:120,znane:1}})
  assert.equal(sprawdzMikro({},{tluszcz:0,wegle:0}),null)
  for(const m of [{cukry:5},{nasycone:3},{sol:-1},{sol:NaN},{sol:101},{obcy:1},[],null])assert.throws(()=>sprawdzMikro(m,{tluszcz:2,wegle:4}))
  let k=kuchnia(null,{})
  const zrob=q=>k=kuchnia(k,{data:DZIS,wersja:k.wersja,...q},DZIS)
  zrob({title:'Skyr',kcal:60,bialko:11,tluszcz:0,wegle:4,mikro:{sol:.1,wapn:150}})
  zrob({title:'Miód',kcal:304,bialko:.3,tluszcz:0,wegle:82,mikro:{sol:0}})
  zrob({title:'Skyr z miodem',instrukcja:'',ingredients:[{id:1,gramy:200},{id:2,gramy:50}]})
  assert.deepEqual(k.przepisy[0].mikro,{sol:.08},'wapń miodu jest nieznany, więc przepis go nie podaje')
  // Produkt używany w przepisie zostaje. Przepis znika razem z oznaczeniem ulubionego.
  assert.throws(()=>zrob({usun:1,rodzaj:'produkt'}),{kod:409})
  zrob({rodzaj:'reczny',przepis_id:3,ulubiony:true})
  zrob({title:'Skyr',kcal:60,bialko:11,tluszcz:0,wegle:4,produktId:1,mikro:{sol:.2}})
  assert.equal(k.przepisy[0].zmianaEtykiety,true)
  zrob({usun:3,rodzaj:'przepis'})
  assert.deepEqual([k.przepisy,k.ulubione],[[],[]])
  const q={data:DZIS,wersja:k.wersja,usun:1,rodzaj:'produkt'}
  k=kuchnia(k,q,DZIS)
  assert.equal(kuchnia(k,q,DZIS),k,'ponowienie')
  assert.deepEqual(k.produkty.map(p=>p.title),['Miód'])
  for(const u of [{usun:9,rodzaj:'produkt'},{usun:2,rodzaj:'cel'},{usun:2}])assert.throws(()=>zrob(u))
})

test('biblioteka: każdy produkt i przepis da się przyjąć do własnej kuchni, a źródło jest podane',()=>{
  assert.ok(PRODUKTY.length>=120&&PRZEPISY.length>=10&&/USDA.*TempoLife.*CC BY 4\.0/.test(ZRODLO))
  assert.equal(new Set(PRODUKTY.map(p=>p.title)).size,PRODUKTY.length)
  let k=kuchnia(null,{})
  for(const {zrodlo,...p} of PRODUKTY){
    assert.ok(zrodlo)
    k=kuchnia(k,{...p,data:DZIS,wersja:k.wersja},DZIS)
  }
  for(const p of PRZEPISY){
    k=kuchnia(k,{title:p.title,instrukcja:p.instrukcja,ingredients:p.ingredients.map(x=>({id:k.produkty.find(y=>y.title===x.item).id,gramy:x.gramy})),data:DZIS,wersja:k.wersja},DZIS)
    const w=k.przepisy.at(-1)
    for(const n of ['kcal','bialko','tluszcz','wegle'])assert.ok(Math.abs(w[n]-p[n])<.001,p.title+' '+n)
    // Energia przepisu zgadza się z makroskładnikami (4, 9, 4), z zapasem na błonnik i zaokrąglenia źródła.
    assert.ok(Math.abs(p.kcal-(4*p.bialko+9*p.tluszcz+4*p.wegle))/p.kcal<.16,p.title)
  }
  assert.ok(Object.keys(MIKRO).length>=10)
})

test('wpisy za dziś i wczoraj: zmiana, usunięcie, stary ekran, ponowienie i cele z danego dnia',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  let ania=await x.wejdz('ania')
  const dzien=async(data=DZIS)=>(await ok('zywienie',{data},ania)).dzien
  await ok('kuchnia',{celKcal:2000,data:DZIS,wersja:0},ania)
  await ok('wpisPosilku',wpis({data:WCZORAJ,nazwa:'Skyr',mikro:{sol:.1}}),ania)
  assert.deepEqual(await ok('wpisPosilku',wpis({data:WCZORAJ,nazwa:'Skyr',mikro:{sol:.1}}),ania),{wersja:1,ponowienie:true})
  await ok('wpisPosilku',wpis({data:WCZORAJ,klucz:K(2),pora:1,etykieta:null,kcal:650,nazwa:'Obiad u mamy'}),ania)
  let d=await dzien(WCZORAJ)
  assert.deepEqual([d.kcal,d.porcje,d.lista.map(w=>[w.pora,w.nazwa,w.kcal]),d.mikro],[770,1,[['Śniadanie','Skyr',120],['Obiad','Obiad u mamy',650]],{sol:{suma:.2,znane:1}}])
  assert.deepEqual(d.lista[0].na100,{kcal:60,bialko:11,tluszcz:0,wegle:4,mikro:{sol:.1}})
  // Istniejące ekrany czytają te same wpisy.
  assert.equal((await ok('posilkiDnia',{data:WCZORAJ},ania)).kcal,770)
  // Zmiana: inna masa, potem sama energia zamiast etykiety. Etykieta nie zostaje osierocona.
  await ok('wpisPosilku',wpis({data:WCZORAJ,wersja:1,nazwa:'Skyr',etykieta:{...skyr,gramy:300}}),ania)
  assert.equal(await x.st('wpisPosilku',wpis({data:WCZORAJ,wersja:1,nazwa:'Inny'}),ania),409,'stary ekran')
  assert.equal(await x.st('wpisPosilku',wpis({data:WCZORAJ,nazwa:'Inny'}),ania),409,'zajęty klucz')
  assert.equal(await x.st('wpisPosilku',wpis({data:DZIS,wersja:2}),ania),409,'wpis stoi w innym dniu')
  await ok('wpisPosilku',wpis({data:WCZORAJ,wersja:2,nazwa:'Skyr',etykieta:null,kcal:200}),ania)
  d=await dzien(WCZORAJ)
  assert.deepEqual([d.kcal,d.porcje,d.makro,d.lista[0].wersja],[850,0,null,3])
  // Wpis z dotychczasowego formularza też da się poprawić i usunąć.
  await ok('porcja',{data:DZIS,pora:2,klucz:K(5),gramy:100,kcal:60,bialko:11,tluszcz:0,wegle:4},ania)
  assert.equal((await dzien()).lista[0].wersja,0)
  await ok('wpisPosilku',wpis({klucz:K(5),wersja:0,pora:2,nazwa:'Skyr'}),ania)
  assert.equal(await x.st('usunPosilek',{klucz:K(5),wersja:0},ania),409)
  assert.deepEqual([await ok('usunPosilek',{klucz:K(5),wersja:1},ania),await ok('usunPosilek',{klucz:K(5),wersja:1},ania),(await dzien()).lista],[{usunieto:true},{usunieto:false},[]])
  const z=await ok('zywienie',{data:DZIS},ania)
  assert.deepEqual([z.tydzien.kcal,z.tydzien.wpisy,z.cel.kcal,z.tydzien.energia,z.dzien.kcal],[850,2,2000,{ile:0,puste:1,zapis:null,cel:null},0])
  assert.equal((await ok('zywienie',{data:WCZORAJ},ania)).cel.kcal,null,'cel obowiązuje od dnia, w którym powstał')
  for(const [q,k] of [[{data:'2026-12-24'},400],[{data:'2025-12-01'},400],[{etykieta:null},400],[{kcal:100},400],[{etykieta:null,kcal:100,mikro:{sol:1}},400],[{mikro:{cukry:50}},400],[{nazwa:'x'.repeat(81)},400],[{pora:9},400],[{klucz:'abc'},400]])assert.equal(await x.st('wpisPosilku',wpis({klucz:K(8),...q}),ania),k,JSON.stringify(q))
  // Izolacja: cudzy klucz nic nie daje.
  const ela=await x.wejdz('ela')
  assert.deepEqual(await ok('usunPosilek',{klucz:K(1),wersja:3},ela),{usunieto:false})
  assert.equal((await ok('zywienie',{data:WCZORAJ},ela)).dzien.lista.length,0)
  await x.restart()
  ania=await x.wejdz('ania')
  assert.equal((await dzien(WCZORAJ)).kcal,850)
})

test('trener widzi dietę wyłącznie z zakresem „żywienie”, bez kuchni i bez możliwości zmiany',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,ania=await x.wejdz('ania')
  await ok('wpisPosilku',wpis({nazwa:'Skyr'}),ania)
  await ok('kuchnia',{title:'TAJNY-PRODUKT',kcal:1,bialko:0,tluszcz:0,wegle:0,data:DZIS,wersja:0},ania)
  const q={cel:'ania',data:DZIS}
  assert.equal(await x.st('zywienie',q,await x.wejdz('piotr','trener')),403,'plan i treningi nie wystarczą')
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['zywienie'],tekst:'proba-zgody'})
  let piotr=await x.wejdz('piotr','trener')
  const z=await ok('zywienie',q,piotr)
  assert.deepEqual([z.podopieczny,z.dzien.kcal,z.dzien.lista[0].nazwa,z.dzien.lista[0].klucz,z.dzien.lista[0].na100],['Konto ania',120,'Skyr',undefined,undefined])
  assert.ok(!JSON.stringify(z).includes('TAJNY'))
  assert.equal(await x.st('zywienie',{data:DZIS},piotr),403)
  assert.equal(await x.st('zywienie',{...q,cel:'ela'},piotr),403)
  for(const [typ,w] of [['wpisPosilku',wpis({klucz:K(3)})],['usunPosilek',{klucz:K(1),wersja:1}]])assert.equal(await x.st(typ,w,piotr),403)
  assert.equal(await x.st('zywienie',q,await x.wejdz('ania')),403)
  assert.equal(await x.st('zywienie',q,await x.wejdz('tola','trener')),403)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['zywienie']})
  piotr=await x.wejdz('piotr','trener')
  assert.equal(await x.st('zywienie',q,piotr),403)
})

const MIN=60000,DOBA=86400000,CHWILA=Date.parse('2026-12-23T17:00:00Z')
const zgoda={org:'bm',odbiorca:'piotr',zakresy:['zywienie']}
const sam=(nr,nazwa,kcal,o={})=>wpis({klucz:K(nr),nazwa,kcal,etykieta:null,...o})
async function dietetyczny(t){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  x.zapisz=async(...a)=>ok('wpisPosilku',sam(...a),await x.wejdz('ania'))
  x.nadaj=()=>x.g.udzielZgody('ania',{...zgoda,tekst:'proba-zgody'})
  x.trener=async(data=DZIS)=>ok('zywienie',{cel:'ania',data},await x.wejdz('piotr','trener'))
  x.widzi=async data=>(await x.trener(data)).dzien.lista.map(w=>w.nazwa)
  return x
}
test('granica zgody co do chwili: pierwsze i ponowne nadanie, wpisy wsteczne, edycja i ponowienie',async t=>{
  const x=await dietetyczny(t),{ok}=x.s
  await x.zapisz(1,'Śniadanie sprzed zgody',300)
  await x.zapisz(2,'Wczoraj sprzed zgody',500,{data:WCZORAJ})
  await ok('kuchnia',{celKcal:2000,data:DZIS,wersja:0},await x.wejdz('ania'))
  x.czas(CHWILA+MIN)
  x.nadaj()
  assert.deepEqual([await x.widzi(),await x.widzi(WCZORAJ)],[[],[]],'pierwsze nadanie nie obejmuje posiłków z rana tego samego dnia')
  x.czas(CHWILA+2*MIN)
  await x.zapisz(3,'Obiad po zgodzie',700)
  await x.zapisz(4,'Wczoraj dopisane po zgodzie',400,{data:WCZORAJ})
  assert.deepEqual([await x.widzi(),await x.widzi(WCZORAJ)],[['Obiad po zgodzie'],['Wczoraj dopisane po zgodzie']])
  // Suma dnia, tydzień i porównania liczą tylko to, co trener widzi, a niepełnego dnia nie zestawiają z celem.
  let z=await x.trener()
  assert.deepEqual([z.dzien.kcal,z.tydzien.kcal,z.tydzien.wpisy,z.cel.kcal,z.tydzien.dni.map(d=>d.cel).filter(Boolean),z.tydzien.energia.ile+z.tydzien.energia.puste,z.widoczneOd],[700,1100,2,2000,[2000],0,{chwila:CHWILA+MIN,dzien:DZIS}])
  // Zwykła edycja dawnego wpisu, także zmiana rodzaju, nie jest zgodą na pokazanie go trenerowi. Ponowienie tym bardziej.
  await x.zapisz(1,'Śniadanie poprawione',310,{wersja:1})
  await ok('wpisPosilku',wpis({klucz:K(1),wersja:2,nazwa:'Śniadanie z etykietą'}),await x.wejdz('ania'))
  assert.equal((await ok('wpisPosilku',wpis({klucz:K(1),wersja:2,nazwa:'Śniadanie z etykietą'}),await x.wejdz('ania'))).ponowienie,true)
  assert.deepEqual(await x.widzi(),['Obiad po zgodzie'])
  // Edycja wpisu, który trener widzi, zostawia go widocznym.
  await x.zapisz(3,'Obiad poprawiony',720,{wersja:1})
  assert.deepEqual(await x.widzi(),['Obiad poprawiony'])
  // Ponowne nadanie: wszystko sprzed niego jest dawne, także zapisane w tej samej milisekundzie i poprawione później.
  x.g.cofnijZgody('ania',zgoda)
  x.czas(CHWILA+3*MIN)
  await x.zapisz(5,'W chwili ponownej zgody',100)
  x.nadaj()
  await x.zapisz(3,'Obiad znów poprawiony',730,{wersja:2})
  assert.deepEqual([await x.widzi(),await x.widzi(WCZORAJ)],[[],[]])
  x.czas(CHWILA+4*MIN)
  await x.zapisz(6,'Kolacja w nowym okresie',600)
  assert.deepEqual(await x.widzi(),['Kolacja w nowym okresie'],'posiłek z dnia ponownej zgody, zapisany po niej')
  await x.restart()
  assert.deepEqual(await x.widzi(),['Kolacja w nowym okresie'])
  // Następnego dnia trener zna już cały dzień, więc wraca porównanie z celem.
  x.czas(CHWILA+DOBA)
  await x.zapisz(7,'Jutro',2100,{data:'2026-12-24'})
  assert.equal((await x.trener('2026-12-24')).dzien.kcal,2100)
  // Zawodnik niczego nie traci.
  assert.equal((await ok('zywienie',{data:DZIS},await x.wejdz('ania'))).dzien.lista.length,4)
})
test('formularze ekranu Jedzenie też zapisują chwilę, a posiłki sprzed aktualizacji bazy pozostają zakryte mimo edycji',async t=>{
  const x=await dietetyczny(t),{ok}=x.s,baza=fn=>{const db=new DatabaseSync(x.s.pliki.klub);try{return fn(db)}finally{db.close()}}
  await x.zapisz(1,'Dawny',300)
  x.czas(CHWILA+MIN)
  x.nadaj()
  // Baza sprzed tej kolumny: wpis bez chwili zapisu, choć powstał po zgodzie.
  x.czas(CHWILA+2*MIN)
  await x.zapisz(2,'Bez chwili',400)
  await x.s.stop()
  baza(db=>db.exec('ALTER TABLE zdarzenia DROP COLUMN zapisano'))
  x.g=await x.s.start(x.zasiej)
  assert.deepEqual(await x.widzi(),[],'nieznana chwila zapisu nie jest zgodą')
  await x.zapisz(2,'Bez chwili, poprawiony',410,{wersja:1})
  assert.deepEqual(await x.widzi(),[])
  const ania=await x.wejdz('ania')
  await ok('posilek',{data:DZIS,pora:1,kcal:200,klucz:'a'.repeat(32)},ania)
  await ok('porcja',{data:DZIS,pora:2,klucz:'b'.repeat(32),...skyr},ania)
  assert.equal((await x.trener()).dzien.kcal,320)
  assert.equal((await ok('zywienie',{data:DZIS},ania)).dzien.lista.length,4)
  assert.deepEqual(baza(db=>db.prepare("SELECT rodzaj,zapisano IS NULL AS brak FROM zdarzenia WHERE rodzaj IN ('posilek','porcja') ORDER BY nr").all().map(w=>w.brak)),[1,1,0,0])
})
