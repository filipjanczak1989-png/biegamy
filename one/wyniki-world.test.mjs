import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {klub} from './klub.mjs'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'

for(const trwale of [false,true])test('World zachowuje kolejność i deduplikację poza oknem 30 wpisów '+(trwale?'po restarcie':'w pamięci'),t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-world-'))
  let k,p,s
  function start(){
    if(trwale)k=klub(join(dir,'klub.db'))
    p=platforma(dane,Date.now,null,null,undefined,k?.wyniki)
    s=p.otworz('demo','bm','zawodnik')
  }
  t.after(()=>{k?.zamknij();rmSync(dir,{recursive:true})})
  start()
  const zapisz=(i,nr=1,punkty=i)=>p.wykonaj(s,'wynikGry',{
    kanal:i.toString(16).padStart(32,'0'),nr,punkty,metry:26,zrodlo:'symulacja'
  })
  const lista=()=>p.wykonaj(s,'historiaGry')
  for(let i=1;i<=31;i++)zapisz(i)
  if(trwale){
    k.zamknij()
    start()
  }
  assert.equal(lista().length,30)
  assert.equal(zapisz(1).doAkcji,false)
  assert.equal(lista().at(-1).punkty,31)
  assert.throws(()=>zapisz(1,1,7),{kod:409})
  assert.throws(()=>zapisz(1,3),{kod:409})
  assert.equal(zapisz(1,2).doSportu,false)
  assert.equal(lista().length,30)
  assert.equal(lista()[0].punkty,3)
  assert.deepEqual(lista().at(-1),{punkty:1,metry:26,zrodlo:'symulacja'})
  assert.deepEqual(p.wykonaj(p.otworz('b2','bm','zawodnik'),'historiaGry'),[])
  assert.deepEqual(p.wykonaj(p.otworz('f1','fit','zawodnik'),'historiaGry'),[])
  assert.throws(()=>p.wykonaj(p.otworz('demo','bm','trener'),'historiaGry'),{kod:403})
})
