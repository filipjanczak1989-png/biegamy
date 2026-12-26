import test from 'node:test'
import assert from 'node:assert/strict'
import {miasto} from './miasto/fabianka.mjs'
import {kopiaPlikow,pozostalosci} from './convergence/dane-osobowe.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
const typ='udzialUlica',plan={op:'plan'},moje={op:'moje'}
const dolacz=id=>({op:'dolacz',id,wersja:1,zgoda:true})
test('Soul • jeden bieg, jedna ulica, wybór jednorazowy i stały, korekta, rezygnacja i usunięcie',async t=>{
 const {s,ja,admin,g}=await miasto(t,5,null,null,true)
 const lista=async()=> (await s.ok(typ,plan,ja)).ulice.slice(0,2).map(u=>u.wklad)
 const id='trakt-1',wybor=async(op,id)=>s.ok(typ,{op,id,wersja:(await s.ok(typ,moje,ja)).wersja},ja)
 assert.deepEqual(await lista(),[64000,null])
 await s.ok(typ,dolacz(id),ja)
 assert.deepEqual(await lista(),[64000,0])
 await wybor('nastepna',id)
 const q={utc:Date.UTC(2026,11,20,7),metry:7000,czas:2200,wersja:8,potwierdzam:true}
 const w=await s.ok('zapiszReczny',q,ja)
 await s.ok('zapiszReczny',q,ja)
 assert.deepEqual(await lista(),[64000,7000])
 assert.equal((await s.ok(typ,moje,ja)).nastepna,null)
 await s.ok('koryguj',{dostawca:'reczny',id:w.id,operacja:'dystans',metry:6000,wersja:9},ja)
 assert.deepEqual(await lista(),[64000,6000])
 await wybor('domyslna',id)
 await s.ok('zapiszReczny',{...q,utc:q.utc+86400000,wersja:10},ja)
 assert.deepEqual(await lista(),[64000,13000])
 await s.ok(typ,{op:'wyjdz',id},ja)
 assert.deepEqual(await lista(),[64000,null])
 assert.ok(kopiaPlikow(s.pliki,'b2').some(w=>w.sekcja==='Przydział biegów do ulic'))
 g.usunKonto(SYSTEM,{konto:'b2',powod:'decyzja-operatora'})
 await s.ok(typ,plan,admin)
 assert.deepEqual(pozostalosci(s.pliki,'b2'),[])
})
test('Soul • redakcja jest wersjonowana i ograniczona do właściciela, treść na starcie pusta',async t=>{
 const {s,ja,admin}=await miasto(t,1,null,null,true)
 const u=async()=> (await s.ok(typ,plan,ja)).ulice[0]
 assert.deepEqual((await u()).redakcja.d,{})
 const q={op:'redakcja',id:'fabianka',wersja:0,d:{historia:'',cel:'',dedykacja:'',beneficjent:'',etapy:'',aktualnosci:'',podziekowanie:'',ilustracja:'park',otwarcie:''}}
 assert.equal((await s.post(typ,q,ja)).s,403)
 await s.ok(typ,q,admin)
 assert.equal((await s.post(typ,q,admin)).s,409)
 assert.equal((await u()).redakcja.d.ilustracja,'park')
})
test('Soul • 10 jednoczesnych grup, 30 uczestników i 500 ulic',async t=>{
 const {s,ja,admin}=await miasto(t,500,null,null,true,9)
 const start=performance.now()
 const wyniki=await Promise.all([ja,admin].map(k=>s.ok(typ,plan,k)))
 t.diagnostic('Dwa równoległe odczyty HTTP w ms '+Math.round(performance.now()-start))
 for(const w of wyniki){
  assert.equal(w.ulice.length,500)
  assert.equal(w.ulice[0].metry,86000)
  assert.equal(w.ulice.filter(x=>x.metry===12000).length,9)
  assert.equal(w.ulice.filter(x=>x.metry===null).length,490)
  assert.equal(w.ulice.filter(x=>x.wklad!==null).length,w.admin?0:1)
 }
})
