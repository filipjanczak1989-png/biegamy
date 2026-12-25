import {dokumentSerii} from './seria-sqlite.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {okrazenia,zlecenie,plik} from './convergence/fit-probny.mjs'

// Okres zgody: bieżący trener i numer ostatniej decyzji zawodnika wobec niego. Rozmowa o biegu, importy
// i szkice należą do okresu, w którym powstały. Nowy okres zaczyna się także wtedy, gdy zmiana zaszła
// przy wyłączonym One albo poza routerem.
const ORG='bm',TEKST='proba-zgody'
async function swiat(t){
  const s=srodowisko(t)
  const zasiej=g=>{
    if(g.spis(SYSTEM).konta.length)return
    for(const id of ['ewa','piotr','tola','igor','kuba'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.utworzOrganizacje(SYSTEM,{id:ORG,nazwa:'Organizacja syntetyczna',wlasciciel:'ewa'})
    for(const [konto,rola] of [['piotr','trener'],['tola','trener'],['igor','zawodnik'],['kuba','zawodnik']])g.nadajRole('ewa',{org:ORG,konto,rola})
    for(const zawodnik of ['igor','kuba']){
      g.polaczZTrenerem('ewa',{org:ORG,zawodnik,trener:'piotr'})
      g.udzielZgody(zawodnik,{org:ORG,odbiorca:'piotr',zakresy:['plan','treningi','odczucia'],tekst:TEKST})
    }
  }
  const x={s,g:await s.start(zasiej)}
  x.wejdz=(konto,rola='zawodnik')=>s.zaloguj(konto,ORG,rola)
  x.restart=async(zmien=()=>{},plikami=()=>{})=>{
    await s.stop()
    plikami()
    x.g=await s.start(zmien)
  }
  // Cofnięcie i ponowne udzielenie wprost w Genesis, bez żądania do One pomiędzy.
  x.ponow=(zakres,konto='igor')=>g=>{
    g.cofnijZgody(konto,{org:ORG,odbiorca:'piotr',zakresy:[zakres]})
    g.udzielZgody(konto,{org:ORG,odbiorca:'piotr',zakresy:[zakres],tekst:TEKST})
  }
  // Zawodnik udostępnia ocenę biegu, trener odpowiada.
  x.rozmowa=async(wersja,nr=13)=>{
    const igor=await x.wejdz('igor')
    await s.ok('ocenaBiegu',{plan:1,nr,wersja,feel:'great',comment:'Ocena '+wersja,dlaTrenera:true},igor)
    const piotr=await x.wejdz('piotr','trener')
    const {znacznik}=await s.ok('pomiary',{cel:'igor',plan:1},piotr)
    await s.ok('uwagaBiegu',{cel:'igor',plan:1,znacznik,tekst:'Uwaga '+wersja},piotr)
  }
  x.widac=async()=>{
    const p=await s.ok('pomiary',{cel:'igor',plan:1},await x.wejdz('piotr','trener'))
    return [p.ocena?.comment??null,p.uwagi.map(u=>u.tekst),(await s.ok('sygnaly',{},await x.wejdz('igor'))).ile]
  }
  x.osoby=async()=>Object.fromEntries((await s.ok('plan',{},await x.wejdz('piotr','trener'))).osoby.map(a=>[a.id,a]))
  // Szkic dla Igora oparty na planie Kuby.
  x.szkic=async()=>{
    const piotr=await x.wejdz('piotr','trener')
    let o=await x.osoby()
    if(!o.kuba.plan.includes('Rytmy')){
      await s.ok('szkic',{cel:'kuba',z:'kuba',wersja:o.kuba.wersja,wersjaZ:o.kuba.wersja,dzien:0,trening:'Rytmy'},piotr)
      await s.ok('zatwierdz',{cel:'kuba',wersja:(await x.osoby()).kuba.wersja},piotr)
      o=await x.osoby()
    }
    await s.ok('szkic',{cel:'igor',z:'kuba',wersja:o.igor.wersja,wersjaZ:o.kuba.wersja,caly:true},piotr)
    assert.equal(await x.zrodlo(),'kuba')
  }
  x.zrodlo=async()=>(await x.osoby()).igor.szkic?.z??null
  await s.ok('zlecBieg',zlecenie('igor','2026-03-03'),await x.wejdz('piotr','trener'))
  await s.ok('importFit',plik(okrazenia(Date.parse('2026-03-03T08:00:00Z'))),await x.wejdz('igor'))
  return x
}
const PUSTO=[null,[],0]
// Zapis poprzedniego checkpointu: te same dane bez pól okresu albo, gdy One nie zapisał żadnej decyzji, brak migawki.
const postarz=(x,bezMigawki=false)=>()=>{
  const db=new DatabaseSync(join(x.s.katalog,'serie.sqlite'))
  const m=dokumentSerii(db)
  let pola=0
  for(const w of m.profile)for(const k of Object.keys(w))if(/^okres(Planu|Treningow)$/.test(k)){delete w[k];pola++}
  assert.equal(pola,2*m.profile.length,'jest co usuwać')
  db.prepare('UPDATE migawka SET dane=?').run(JSON.stringify(bezMigawki?null:m))
  db.close()
}

test('rozmowa o biegu: zostaje po restarcie, a ponowna zgoda na treningi nie odsłania poprzedniej',async t=>{
  const x=await swiat(t),{s}=x
  await x.rozmowa(0)
  const pelna=['Ocena 0',['Uwaga 0'],1]
  assert.deepEqual(await x.widac(),pelna)
  await x.restart()
  assert.deepEqual(await x.widac(),pelna,'zwykły restart niczego nie zamyka')
  // Zmiana zgody na sam plan nie dotyczy rozmowy o wykonaniu.
  x.ponow('plan')(x.g)
  assert.deepEqual(await x.widac(),pelna)
  // Przez HTTP.
  for(const typ of ['cofnij','udziel'])await s.ok('genesis',{typ,odbiorca:'piotr',zakresy:['treningi'],klucz:typ},await x.wejdz('igor'))
  assert.deepEqual(await x.widac(),PUSTO)
  await x.rozmowa(1)
  assert.deepEqual(await x.widac(),['Ocena 1',['Uwaga 1'],1],'nowa rozmowa w nowym okresie')
  await x.restart()
  assert.deepEqual(await x.widac(),['Ocena 1',['Uwaga 1'],1])
  // Wprost w Genesis, bez żądania pomiędzy.
  x.ponow('treningi')(x.g)
  assert.deepEqual(await x.widac(),PUSTO)
  // Własne notatki zawodnika nie znikają nigdy.
  assert.equal((await s.ok('pomiary',{plan:1},await x.wejdz('igor'))).ocena.comment,'Ocena 1')
  // Pełne cofnięcie i zgoda w One. Późniejsze, niezwiązane zdarzenie w Genesis nie zaczyna okresu od nowa.
  for(const tak of [false,true])await s.ok('zgoda',{tak},await x.wejdz('igor'))
  assert.deepEqual(await x.widac(),PUSTO)
  // Przycisk zgody w One oddaje plan i treningi. Odczucia są osobnym zakresem i po pełnym cofnięciu nie wracają same.
  x.g.udzielZgody('igor',{org:ORG,odbiorca:'piotr',zakresy:['odczucia'],tekst:TEKST})
  await x.rozmowa(2)
  x.g.utworzKonto(SYSTEM,{id:'ktos',nazwa:'Ktoś'})
  const po=['Ocena 2',['Uwaga 2'],1]
  assert.deepEqual(await x.widac(),po)
  await x.restart()
  assert.deepEqual(await x.widac(),po)
  // Odejście i powrót do tego samego trenera to nowa współpraca.
  x.g.odbierzRole('ewa',{org:ORG,konto:'igor',rola:'zawodnik',powod:'odejście'})
  await x.wejdz('piotr','trener')
  x.g.nadajRole('ewa',{org:ORG,konto:'igor',rola:'zawodnik'})
  x.g.polaczZTrenerem('ewa',{org:ORG,zawodnik:'igor',trener:'piotr'})
  x.g.udzielZgody('igor',{org:ORG,odbiorca:'piotr',zakresy:['plan','treningi'],tekst:TEKST})
  assert.deepEqual(await x.widac(),PUSTO)
})

test('rozmowa o biegu: dwie kolejne zmiany zgody przy wyłączonym One to dwa różne okresy',async t=>{
  const x=await swiat(t)
  await x.rozmowa(0)
  await x.restart(x.ponow('treningi'))
  assert.deepEqual(await x.widac(),PUSTO)
  await x.rozmowa(1)
  // Pomiędzy zmianami One nie zapisał żadnej decyzji o planie ani zgodzie.
  await x.restart(x.ponow('treningi'))
  assert.deepEqual(await x.widac(),PUSTO,'okres po drugiej zmianie nie może dostać numeru pierwszego')
  await x.restart()
  assert.deepEqual(await x.widac(),PUSTO)
})

test('migawka sprzed numerów okresów: nieprzerwana zgoda trwa, zgoda kiedykolwiek cofnięta zaczyna od nowa',async t=>{
  const x=await swiat(t)
  await x.rozmowa(0)
  await x.szkic()
  await x.restart(undefined,postarz(x))
  assert.deepEqual([await x.widac(),await x.zrodlo()],[['Ocena 0',['Uwaga 0'],1],'kuba'],'aktualizacja niczego nie gubi')
  await x.restart(g=>{x.ponow('treningi')(g);x.ponow('plan','kuba')(g)},postarz(x))
  assert.deepEqual([await x.widac(),await x.zrodlo()],[PUSTO,null],'poprzedni zapis nie zna okresu, więc niejednoznaczność zamyka')
  // Serwer, który nie zapisał jeszcze migawki, też mógł przechować rozmowę.
  const y=await swiat(t)
  await y.rozmowa(0)
  await y.restart(undefined,postarz(y,true))
  assert.deepEqual(await y.widac(),['Ocena 0',['Uwaga 0'],1])
  await y.restart(y.ponow('treningi'),postarz(y,true))
  assert.deepEqual(await y.widac(),PUSTO)
})

test('szkic traci podstawę, gdy zawodnik źródłowy zmieni trenera, także poza działającym One i z nową zgodą',async t=>{
  const zmien=g=>{
    g.zmienTrenera('ewa',{org:ORG,zawodnik:'kuba',z:'piotr',na:'tola'})
    g.udzielZgody('kuba',{org:ORG,odbiorca:'tola',zakresy:['plan','treningi'],tekst:TEKST})
  }
  // Pierwsza zgoda wobec nowej trenerki ma ten sam numer co pierwsza wobec poprzedniego trenera.
  for(const [kiedy,fn] of [['na żywo',x=>zmien(x.g)],['przy starcie',x=>x.restart(zmien)],['przy starcie ze starej migawki',x=>x.restart(zmien,postarz(x))]]){
    const x=await swiat(t)
    await x.szkic()
    await fn(x)
    const {igor}=await x.osoby()
    assert.equal(igor.szkic,null,kiedy)
    // Niewidoczny szkic nie może też blokować następnego.
    const {wersja}=igor
    assert.equal((await x.s.post('szkic',{cel:'igor',z:'igor',wersja,wersjaZ:wersja,dzien:1,trening:'Rytmy'},await x.wejdz('piotr','trener'))).s,200,kiedy)
  }
})

test('odejście z organizacji od razu gasi zgodę w zapisanym profilu, bez czekania na następny pełny zapis',async t=>{
  const x=await swiat(t)
  await x.rozmowa(0)
  const profile=()=>{
    const db=new DatabaseSync(join(x.s.katalog,'serie.sqlite'),{readOnly:true})
    try{return db.prepare('SELECT dane FROM profile ORDER BY zakres').all().map(w=>JSON.parse(w.dane))}finally{db.close()}
  }
  const przed=profile(),nr=przed.filter(p=>p.zgoda).map(p=>p.zakres)
  assert.ok(nr.length>0)
  x.g.odbierzRole('ewa',{org:ORG,konto:'igor',rola:'zawodnik',powod:'odejście'})
  await x.wejdz('piotr','trener')
  const po=profile()
  assert.equal(po.length,przed.length)
  assert.equal(po.filter(p=>p.zgoda).length,nr.length-1)
  assert.ok(po.every(p=>p.zgoda||p.szkic===null))
})
