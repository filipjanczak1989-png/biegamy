// Uruchamiaj z katalogu izolowanej integracji One. Wyłącznie próbki.
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
const m=(root,n)=>import(pathToFileURL(root+'/one/'+n+'.mjs'))
import {most} from './most.mjs'
function start(){
  const db=new DatabaseSync(':memory:')
  return {db}
}
async function system(root){
  const {klub}=await m(root,'klub'),{dane}=await m(root,'dane'),{platforma}=await m(root,'platforma')
  const k=klub(),p=platforma(dane,Date.now,undefined,null,k.korekty)
  const id=p.otworz('b2','bm','zawodnik')
  const s={id,rewizja:p.kontekst(id).rewizja}
  p.wykonaj(id,'importuj')
  p.wykonaj(id,'rozstrzygnij',{decyzja:'duplikat',wersja:1})
  return {s,k,p}
}

test('APP-003 i HER-002 • pełna projekcja po zmianie czasu i cofnięciu, jeden wynik',async t=>{
  const {db}=start()
  const {s,k,p}=await system(process.cwd())
  t.after(()=>{db.close();k.zamknij()})
  const api=most(db,p)
  const sport=async()=>{
    const r=await api(s,{typ:'sport'})
    const lista=await api(s,{typ:'strona',lista:'treningi',po:null})
    assert.equal(lista.wersja,r.wersja)
    assert.deepEqual(lista.biegi,[...r.biegi].reverse().slice(0,10))
    return r
  }
  const startowy=await sport()
  assert.equal(startowy.biegi[0].sekundy,1670)
  const q={id:'proba',dostawca:'telefon',wersja:2,operacja:'opis',opis:{nazwa:'Tempo',czas:1800,ruch:1600}}
  await k.koryguj(p,s.id,q)
  await assert.rejects(k.koryguj(p,s.id,q),{kod:409})
  const wynik=await sport()
  assert.equal(wynik.biegi[0].sekundy,1800)
  assert.equal(wynik.celImportu.suma,5000)
  assert.equal(wynik.biegi[0].id,startowy.biegi[0].id)
  const zmien=(operacja,wersja)=>k.koryguj(p,s.id,{id:q.id,dostawca:q.dostawca,operacja,wersja})
  await zmien('wycofaj',3)
  assert.equal((await sport()).biegi.length,0)
  await zmien('przywroc',4)
  const r=await sport()
  assert.equal(r.biegi.length,1)
  assert.equal(r.biegi[0].sekundy,1800)
  assert.equal(r.historia.filter(x=>x.id==='pierwsza_5tka').length,1)
  assert.equal(r.celImportu.suma,5000)
})
