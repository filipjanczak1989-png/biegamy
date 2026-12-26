import test from 'node:test'
import assert from 'node:assert/strict'
import {miasto} from './miasto/laboratorium.mjs'
import {faza,etap} from './miasto/diorama.mjs'
import {definicje} from './heritage/reguly.mjs'
import {medal,stempel} from './miasto/medal.mjs'
import {slowa,podsumuj,ocena} from './miasto/gablota.mjs'
test('Matryce rozróżniają wszystkie ID. Żaden opis nie trafia do SVG',()=>{
 assert.equal(definicje.length,144)
 assert.deepEqual([...new Set(definicje.map(b=>stempel(b).typ))].sort(),[1,2,3,4,5,6])
 for(const b of definicje)assert.equal(stempel(b).typ===6,b.rarity==='legendary')
 for(const styl of ['A','B','C']){
  const obrazy=definicje.map(b=>medal(b,styl))
  assert.equal(new Set(obrazy).size,144)
  for(const s of obrazy)assert.doesNotMatch(s,/undefined|NaN|<script/)
 }
 assert.equal(new Set(definicje.map(b=>stempel(b).nr)).size,144)
 assert.doesNotMatch(medal({id:'<script>',name:'<script>'}),/<script>/)
 assert.match(slowa('dystans_1000',{zarty:true}),/paszport/)
 assert.doesNotMatch(slowa('dystans_1000',{zarty:true,krotko:true}),/paszport/)
})
test('Fazy w granicach ośmiu działek oraz niejawny agregat',()=>{
 for(let i=0;i<8;i++){
  assert.equal(faza(null,i),null)
  assert.equal(etap(faza(null,i)),'Suma chroniona')
  for(const k of [0,.1,.25,.5,.75,1])assert.ok(Math.abs(faza((i+k)/8,i)-k)<1e-8)
 }
})
test('Ręczny półmaraton → gablota → ulica. Ponowienie i restart zostawiają jedno przyznanie i jeden wkład',async t=>{
 const {s,ja}=await miasto(t)
 const api=(typ,q)=>s.ok(typ,q,ja)
 const przed=await ocena(api)
 assert.equal(przed.m.ulica.metry,86000)
 const dane={utc:Date.UTC(2026,11,21,8),metry:21100,czas:7400,wersja:8,potwierdzam:true}
 const w=await api('zapiszReczny',dane)
 const po=await ocena(api)
 assert.equal(w.powtorzenie,false)
 assert.equal(po.m.ulica.metry,107100)
 assert.equal(po.m.wklad.metry,85100)
 const powtorz=await api('zapiszReczny',{...dane,wersja:9})
 assert.ok(powtorz.powtorzenie)
 const odczyt=await ocena(api)
 assert.deepEqual(odczyt.sport.historia,po.sport.historia)
 assert.equal(odczyt.m.wklad.metry,85100)
 await s.stop();await s.start()
 const ja2=await s.zaloguj('b2','bm','zawodnik')
 const poRestarcie=await ocena((typ,q)=>s.ok(typ,q,ja2))
 assert.deepEqual(poRestarcie.sport.historia,po.sport.historia)
 assert.equal(poRestarcie.m.ulica.metry,107100)
 assert.equal(poRestarcie.sport.historia.filter(o=>o.id==='half_marathon').length,1)
 const raport=await podsumuj(async(_,q)=>q.typ==='sport'?po.sport:po.m,przed,dane,'21,1 km')
 assert.match(raport.wk,/21,1 km/)
 assert.ok(raport.koniec)
})
