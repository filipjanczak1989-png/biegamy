// Uruchomić z katalogu głównego zamrożonej kopii Genesis.
import {pathToFileURL} from 'node:url'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import {dostepGenesis} from './genesis-port.mjs'
import {most} from './most.mjs'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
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
    return {p,port,id,s:{id,rewizja:p.kontekst(id).rewizja}}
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
  assert.throws(()=>a.port.zgoda(a.id,'demo','treningi','one-zgoda-trener-v1',1))
  g.cofnijZgody('b2',q)
  await assert.rejects(api(a.s,{typ:'stan'}))
  assert.throws(()=>b.port.kontekst(b.id))
  g.udzielZgody('b2',{...q,tekst:'indywidualna-v2'})
  const c=sesja()
  assert.throws(()=>c.port.zgoda(c.id,'demo','treningi','indywidualna-v2',1))
  assert.equal(c.port.zgoda(c.id,'demo','treningi','indywidualna-v2',3).wersja,3)
  assert.equal((await most(db,c.port)(c.s,{typ:'stan'})).osoby[0].nazwa,'Anna')
  const r={org:'bm',zawodnik:'b2',trener:'demo'}
  g.rozlaczZTrenerem('b2',{...r,powod:'koniec'})
  g.polaczZTrenerem('demo',r)
  assert.throws(()=>c.port.kontekst(c.id))
  assert.equal(g.moze({konto:'demo',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false)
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
    g.moze({konto:'demo',org:'bm',cel:'b2',akcja:'podopieczny.czytaj',zakres}).ok)
  console.log('Zakresy po migracji',zakresy)
  assert.deepEqual(zakresy.filter(z=>['tetno','zywienie'].includes(z)),[])
})
