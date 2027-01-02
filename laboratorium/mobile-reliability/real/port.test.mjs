import test from 'node:test'
import assert from 'node:assert/strict'
import {podlacz} from './kolejka.mjs'
import {swiat} from './one/convergence/swiat-fit.mjs'
import {kluczSzkicu} from './one/alpha/mobile/klucz.mjs'
test('hook panelu, odmowa i spóźniona odpowiedź',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wieslaw:false}}),{s}=x
 const a=await x.wejdz('ania'),b=await x.wejdz('ela')
 let who=a,yes=false,swap=true
 const db={kopie:{}},tx=async fn=>fn(db)
 const api=async(typ,q={})=>{
  if(typ==='kluczSzkicu'){
   const k=await s.ok('kontekst',{},who)
   return kluczSzkicu(k,k.rewizja)
  }
  const r=await s.ok(typ,q,who)
  if(typ==='zapiszReczny'&&swap){who=b;swap=false}
  return r
 }
 api.kto=()=>who
 const open=()=>podlacz(api,()=>yes,tx)
 await assert.rejects(open());yes=true
 const f=await open()
 await assert.rejects(f.szkic({gps:'51'}));await assert.rejects(f.szkic({tetno:'140'}))
 const r=await f.szkic({km:'5',min:'25'})
 await assert.rejects(f.szkic({km:'8'},r.op,2))
 await f.zlec(r.op,1,{utc:Date.now()-86400000,metry:5000,czas:1500,wersja:0,potwierdzam:true})
 assert.equal((await f.wyslij(r.op)).stan,'niepewny')
 await assert.rejects(f.lista())
 assert.deepEqual(await (await open()).lista(),[])
 assert.equal((await x.dziennik(b)).wpisy.length,0)
 f.zamknij();who=a
 const g=await open()
 const j=await x.dziennik(a),w=j.wpisy[0]
 await s.ok('koryguj',{id:w.id,dostawca:w.dostawca,operacja:'dystans',metry:5020,wersja:j.wersja},await x.wejdz('ania'))
 const conflict=await g.wyslij(r.op)
 assert.equal(conflict.stan,'konflikt')
 assert.equal((await g.lista()).length,1)
 await g.usun(r.op,2)
 assert.equal((await x.dziennik(a)).wpisy[0].metry,5020)
 assert.deepEqual(await g.lista(),[])
 console.log('CONTROL 1 run 5000 -> 5020, peer 0')
})
