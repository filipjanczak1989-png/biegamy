// Uruchomić z katalogu głównego zamrożonej kopii Genesis.
import {pathToFileURL} from 'node:url'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {dostepGenesis}=await modul('heritage/genesis-port')
const {most}=await modul('heritage/most')
const {genesis}=await modul('genesis/genesis')
const {zOne,wykonaj}=await modul('genesis/migracja')
const {straz,daneOne}=await modul('genesis/most-one')
const {dane}=await modul('dane')
const {platforma}=await modul('platforma')
const paczka=()=>({...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
const q={org:'bm',odbiorca:'demo',zakresy:['treningi']}
function lab(t){
  const f=mkdtempSync(tmpdir()+'/gen-v-')+'/test.db'
  let g=genesis(f)
  wykonaj(g,paczka())
  t.after(()=>g.zamknij())
  function sesja(){
    const p=platforma(daneOne(g,dane)),st=straz(g,p)
    const port=dostepGenesis(g,st,p),id=st.otworz('b2','bm','zawodnik')
    return {p,port,id,trener:st.otworz('demo','bm','trener'),drugaRola:st.otworz('demo','bm','zawodnik'),s:{id,rewizja:p.kontekst(id).rewizja}}
  }
  return {g,sesja,restart:()=>{g.zamknij();return g=genesis(f)}}
}
test('G1 • rola dotyczy jednej organizacji, ostatni właściciel chroniony, restart i dziennik',t=>{
  const {g,restart}=lab(t)
  const rola={org:'fit',konto:'b2',rola:'zawodnik'}
  assert.throws(()=>g.nadajRole('demo',rola))
  assert.throws(()=>g.odbierzRole('demo',{org:'bm',konto:'demo',rola:'wlasciciel',powod:'test'}))
  g.nadajRole('fit',rola)
  assert.deepEqual(g.kontekst('b2').role.map(r=>r.org).sort(),['bm','fit'])
  const stan=g.stan()
  wykonaj(g,paczka())
  assert.deepEqual(g.stan(),stan)
  const h=restart()
  assert.deepEqual(h.stan(),stan)
  h.sprawdz()
  assert.equal(h.odtworz().zdarzenia,stan.nr)
  assert.equal(h.zdarzenia().length,stan.nr)
})
test('G2 • po wycofaniu obie karty tracą dostęp, ponowienie wymaga nowej sesji i wersji tekstu',async t=>{
  const {g,sesja}=lab(t),a=sesja(),b=sesja()
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const api=most(db,a.port)
  await api(a.s,{typ:'profil',klucz:'raz',nazwa:'Anna',widok:'publiczny'})
  assert.ok(a.port.zmiany(a.id).length>0)
  assert.throws(()=>a.port.zgoda(a.id,a.trener,'treningi','one-zgoda-trener-v1',1))
  g.cofnijZgody('b2',q)
  await assert.rejects(api(a.s,{typ:'stan'}))
  assert.throws(()=>b.port.kontekst(b.id))
  g.udzielZgody('b2',{...q,tekst:'indywidualna-v2'})
  const c=sesja()
  assert.throws(()=>c.port.zgoda(c.id,c.trener,'treningi','indywidualna-v2',1))
  assert.throws(()=>c.port.zgoda(c.id,c.drugaRola,'treningi','indywidualna-v2',3))
  assert.equal(c.port.zgoda(c.id,c.trener,'treningi','indywidualna-v2',3).wersja,3)
  assert.equal((await most(db,c.port)(c.s,{typ:'stan'})).osoby[0].nazwa,'Anna')
  const r={org:'bm',zawodnik:'b2',trener:'demo'}
  g.rozlaczZTrenerem('b2',{...r,powod:'koniec'})
  g.polaczZTrenerem('demo',r)
  assert.throws(()=>c.port.kontekst(c.id))
  assert.equal(g.moze({konto:'demo',org:'bm',rola:'trener',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false)
})
test('G3 • zmiana aktywnej organizacji nie przenosi sesji',t=>{
  const {g}=lab(t),p=platforma(daneOne(g,dane)),st=straz(g,p),port=dostepGenesis(g,st,p)
  const id=st.otworz('demo','bm','zawodnik')
  const nowy=p.przelacz(id,'fit','klub')
  assert.throws(()=>port.kontekst(id))
  assert.throws(()=>port.kontekst(nowy))
})
test('G4 • stara zgoda bez dowodu nie może otwierać tętna i żywienia',t=>{
  const {g}=lab(t)
  const zakresy=['plan','treningi','tetno','odczucia','zywienie','wizyty'].filter(zakres=>
    g.moze({konto:'demo',org:'bm',rola:'trener',cel:'b2',akcja:'podopieczny.czytaj',zakres}).ok)
  console.log('Zakresy po migracji',zakresy)
  assert.deepEqual(zakresy.filter(z=>['tetno','zywienie'].includes(z)),[])
})
test('G5 • konto wieloról, dwa uchwyty, oba porty wymagają aktywnej roli',async t=>{
  const {autoryzacjaHeritage}=await modul('genesis/most-heritage')
  const {g}=lab(t),p=platforma(daneOne(g,dane)),st=straz(g,p)
  const trener=st.otworz('demo','bm','trener'),zawodnik=st.otworz('demo','bm','zawodnik')
  const auth=autoryzacjaHeritage(g,{sesja:id=>({...st.sprawdz(id),wygasa:p.kontekst(id).wygasa})})
  const port=dostepGenesis(g,st,p)
  assert.throws(()=>port.kontekst(trener))
  assert.equal(port.kontekst(zawodnik).konto,'demo')
  for(const fn of [auth.spolecznosc,auth.aktywnosci]){
    assert.equal(fn(trener),null)
    assert.equal(fn(zawodnik).konto,'demo')
  }
})
test('G6 • korekta migracji, zachowanie decyzji, unieważnienie obu sesji i restart',async t=>{
  const f=mkdtempSync(tmpdir()+'/g6-')+'/d.db'
  const stare=async n=>process.env.GENESIS_V1?import(pathToFileURL(process.env.GENESIS_V1+'/one/genesis/'+n+'.mjs')):modul('genesis/'+n)
  const a=await stare('genesis'),m=await stare('migracja')
  const b=a.genesis(f)
  const stara={...m.zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true}
  if(!process.env.GENESIS_V1){
    stara.decyzje=[]
    for(const z of stara.rekordy)if(z.rodzaj==='zgoda')z.zakresy=['plan','treningi','tetno','odczucia','zywienie','wizyty']
  }
  m.wykonaj(b,stara)
  b.zamknij()
  let g=genesis(f)
  t.after(()=>g.zamknij())
  const nadmiar=()=>['tetno','odczucia','zywienie','wizyty'].filter(zakres=>
    g.moze({konto:'demo',org:'bm',rola:'trener',akcja:'podopieczny.czytaj',cel:'b2',zakres}).ok)
  const historia=()=>g.zgody('b2',{org:'bm',zawodnik:'b2'})
  assert.equal(nadmiar().length,4)
  const zg={...q,zakresy:['wizyty']}
  g.cofnijZgody('b2',zg)
  g.udzielZgody('b2',{...zg,tekst:'osobna-decyzja-v2'})
  const przed=historia(),st=straz(g,platforma(daneOne(g,dane)))
  const sesje=[st.otworz('demo','bm','trener'),st.otworz('b2','bm','zawodnik')]
  sesje.forEach(id=>assert.ok(st.sprawdz(id)))
  wykonaj(g,paczka())
  assert.deepEqual(nadmiar(),['wizyty'])
  for(const z of przed)assert.ok(historia().some(w=>JSON.stringify(w)===JSON.stringify(z)))
  for(const id of sesje)assert.throws(()=>st.sprawdz(id),{kod:401})
  const stan=g.stan()
  g.zamknij()
  g=genesis(f)
  wykonaj(g,paczka())
  assert.deepEqual(g.stan(),stan)
  assert.deepEqual(nadmiar(),['wizyty'])
  g.sprawdz()
})
