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
import {scena,wspomnienia} from './miasto/kronika.mjs'
import {progi} from './miasto/soul-city.mjs'
test('Kronika • tylko potwierdzone progi, rok według Warszawy i remis regularności',()=>{
 const b={id:'a',metry:5000,utc:Date.UTC(2025,11,31,23,15)}
 const wpisy=wspomnienia({maksimum:5000,biegi:[b,{...b,id:'b',metry:4900,utc:Date.UTC(2026,1,1)}]})
 assert.equal(wpisy.find(w=>w.id==='2026').v,'9,9 km')
 assert.equal(wpisy.find(w=>w.id==='regularny').k,'2026-01')
 assert.ok(!wpisy.some(w=>w.id==='polowa'))
 assert.deepEqual([21096,21097].map(metry=>wspomnienia({maksimum:metry,biegi:[{...b,metry}]}).some(w=>w.id==='polowa')),[false,true],'ten sam próg co rekordy i prognozy')
 assert.ok(wpisy.some(w=>w.id==='powrot'))
 assert.equal(scena(b,[]),1)
 for(const [m,i] of [[5000,2],[10000,3],[21097,4],[21098,4],[42195,5],[4200,6]])assert.equal(scena({...b,metry:m},[{...b,metry:4000}]),i)
 assert.equal(scena(b,[b],true),7)
 assert.equal(scena(b,[b],false,true),13)
 assert.equal(scena(b,[b]),0)
 assert.equal(scena({...b,utc:b.utc+15*86400000},[b]),8)
})
test('Dziesięć ceremonii • brak wyniku, rocznica i granice',()=>{
 assert.deepEqual(progi(null,100000,'','2026-12-23'),[])
 assert.deepEqual(progi(999,100000,'','2026-12-23'),[])
 assert.equal(progi(25000,100000,'','2026-12-23').length,3)
 assert.equal(progi(100000,100000,'','2026-12-23').length,8)
 assert.equal(progi(100000,100000,'2025-12-23','2026-12-23').length,10)
})
