import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {platforma} from './platforma.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'
import {dane} from './dane.mjs'

test('A26 • Warszawa, 250 pozycji, stare terminy po restarcie i ponowieniu',t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'one-a26-')),'serie.sqlite')
  let czas=Date.parse('2026-03-29T21:59:59Z'),baza,p,s
  function start(){
    baza=seriaSQLite(plik)
    p=platforma(dane,()=>czas,undefined,baza)
    s=p.otworz('demo','bm','wlasciciel')
  }
  start()
  t.after(()=>baza.zamknij())
  const lista=()=>p.wykonaj(s,'studio').zajecia
  const dodaj=i=>p.wykonaj(s,'noweZajecia',{miejsce:'a',nazwa:'Grupa '+i,godzina:String(i).padStart(2,'0')+':17',limit:4}).zajecia
  const cykl=wzor=>({wzor,od:'2026-03-29',tygodnie:12,wyjatki:[]})
  let wzor
  for(let i=0;i<19;i++){
    wzor=dodaj(i)
    p.wykonaj(s,'cyklGrafiku',cykl(wzor))
  }
  dodaj(19)
  assert.equal(lista().length,250)
  assert.throws(()=>dodaj(20),e=>e.kod===409)
  const q={...cykl(wzor),od:'2026-06-22'}
  assert.throws(()=>p.wykonaj(s,'cyklGrafiku',q),e=>e.kod===409)
  czas+=1000
  assert.equal(p.wykonaj(s,'cyklGrafiku',q).dodano,12)
  dodaj(20)
  const stan=lista()
  assert.equal(stan.filter(z=>z.archiwalny).length,19)
  assert.equal(stan.length,263)
  baza.zamknij()
  start()
  p.wykonaj(s,'cyklGrafiku',q)
  assert.deepEqual(lista(),stan)
  assert.throws(()=>p.wykonaj(p.otworz('demo','bm','zawodnik'),'studio'),e=>e.kod===403)
})
