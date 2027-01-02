import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {odczucia,zmiana} from './odczucia.mjs'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

test('Kody i teksty formularza oryginalnego zawodnika',()=>{
  const html=readFileSync(new URL('../zawodnik.html',import.meta.url),'utf8')
  const pola=[...html.matchAll(/selFeel\(this,'([a-z]+)'\).*?class="feel-lbl">([^<]+)</g)]
  assert.deepEqual(Object.entries(odczucia),pola.map(x=>x.slice(1)))
  assert.equal(pola.length,4)
})
const wpis={feel:'good',comment:'Po serii',wersja:0,dlaTrenera:false}
test('Odrzucone nieznane wartości, brak zgody, starsza wersja i za długa notatka',()=>{
  for(const z of [{feel:'constructor'},{feel:'ok'},{comment:'x'.repeat(501)},{wersja:0.1},{dlaTrenera:1}])
    assert.throws(()=>zmiana(null,{...wpis,...z},false),{kod:400})
  assert.throws(()=>zmiana(null,{...wpis,dlaTrenera:true},false),{kod:403})
  const w=zmiana(null,wpis,false)
  assert.equal(zmiana(w,wpis,false),null)
  assert.throws(()=>zmiana(w,{...wpis,comment:''},false),{kod:409})
})
test('Po restarcie i zmianie konta tylko własny wpis, udostępnienie i wycofanie',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'one-odczucia-'))
  let nr
  for(const etap of [0,1,2]){
    const baza=seriaSQLite(join(dir,'seria.sqlite'))
    const k=klub(join(dir,'klub.sqlite'))
    try{
      const p=platforma(dane,Date.now,undefined,baza)
      const a=p.otworz('demo','bm','zawodnik')
      const b=p.otworz('b2','bm','zawodnik')
      const c=p.otworz('demo','bm','trener')
      const o=p.otworz('solo','klub','trener')
      const historia=(id,cel)=>k.sesje(p,id,'historiaSerii',cel?{cel}:{})
      const dodaj=(id,q)=>k.sesje(p,id,'ocenaSerii',{...wpis,nr,...q})
      if(!etap){
        const {tydzien,wersja}=p.wykonaj(a,'seria')
        for(let i=0;i<16;i++)p.wykonaj(a,'krok',{tydzien,dzien:1,plan:wersja,wersja:i})
        await k.sesje(p,a,'zapisSerii',{tydzien,dzien:1,wersja})
        nr=(await historia(a)).wyniki[0].nr
        await assert.rejects(dodaj(b),{kod:403})
        await assert.rejects(dodaj(a,{nr:[nr]}),{kod:400})
        await assert.rejects(dodaj(c,{cel:'demo'}),{kod:403})
        const r=await Promise.all([dodaj(a),dodaj(a)])
        assert.deepEqual(r.map(w=>w.nowy),[true,false])
        await assert.rejects(dodaj(a,{feel:'mid'}),{kod:409})
      }
      const w=(await historia(a)).wyniki[0].ocena
      assert.equal(w.wersja,etap===2?3:1)
      assert.equal((await historia(c,'demo')).wyniki[0].ocena,null)
      await assert.rejects(historia(o,'demo'),{kod:403})
      if(etap===1){
        await dodaj(a,{wersja:1,dlaTrenera:true,feel:'great'})
        assert.equal((await historia(c,'demo')).wyniki[0].ocena.feel,'great')
        const trener=p.kontekst(c).rewizja
        const obcy=p.kontekst(o).rewizja
        await dodaj(a,{wersja:2,comment:'',feel:'bad'})
        assert.equal(p.kontekst(c).rewizja,trener+1)
        assert.equal(p.kontekst(o).rewizja,obcy)
        assert.equal((await historia(c,'demo')).wyniki[0].ocena,null)
        p.wykonaj(a,'zgoda',{tak:false})
        await assert.rejects(dodaj(a,{wersja:3,dlaTrenera:true}),{kod:403})
        await assert.rejects(historia(c,'demo'),{kod:403})
        p.wykonaj(a,'zgoda',{tak:true})
      }
      if(etap===2)assert.equal(w.comment,'')
    }finally{
      k.zamknij()
      baza.zamknij()
    }
  }
})

test('Powrót do współpracy po restarcie wymaga ponownego udostępnienia notatki',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'one-ponowna-zgoda-'))
  let nr
  for(const etap of [0,1,2]){
    const baza=seriaSQLite(join(dir,'seria.sqlite'))
    const k=klub(join(dir,'klub.sqlite'))
    try{
      const p=platforma(dane,Date.now,undefined,baza)
      const a=p.otworz('demo','bm','zawodnik')
      const c=p.otworz('demo','bm','trener')
      const trener=async()=>(await k.sesje(p,c,'historiaSerii',{cel:'demo'})).wyniki[0].ocena
      const pokaz=wersja=>k.sesje(p,a,'ocenaSerii',{...wpis,nr,wersja,dlaTrenera:true})
      if(!etap){
        const {tydzien,wersja}=p.wykonaj(a,'seria')
        for(let i=0;i<16;i++)p.wykonaj(a,'krok',{tydzien,dzien:1,plan:wersja,wersja:i})
        await k.sesje(p,a,'zapisSerii',{tydzien,dzien:1,wersja})
        nr=(await k.sesje(p,a,'historiaSerii',{})).wyniki[0].nr
        await pokaz(0)
        assert.equal((await trener()).comment,wpis.comment)
        p.wykonaj(a,'zgoda',{tak:false})
      }else if(etap===1){
        await assert.rejects(trener(),{kod:403})
        p.wykonaj(a,'zgoda',{tak:true})
        assert.equal(await trener(),null)
        const prywatna=(await k.sesje(p,a,'historiaSerii',{})).wyniki[0].ocena
        assert.equal(prywatna.comment,wpis.comment)
        assert.equal(prywatna.dlaTrenera,false)
        await assert.rejects(pokaz(0),{kod:409})
        await pokaz(1)
      }else assert.equal((await trener()).wersja,2)
    }finally{
      k.zamknij()
      baza.zamknij()
    }
  }
})
