import test from 'node:test'
import assert from 'node:assert/strict'
import {kolejka} from './kolejka.mjs'
const make=async()=>{
 const state={kopie:{}}
 let now=10000000000,enabled=true
 const c={owner:JSON.stringify(['one-szkic-1-','test','filip','zawodnik']),kod:'12'.repeat(16),aktywny:()=>enabled,teraz:()=>now,transakcjaKopii:async fn=>fn(state)}
 const open=()=>kolejka(c)
 const a=await open(),b=await open()
 return {a,b,c,state,tick:n=>now+=n,revoke:()=>{enabled=false}}
}
test('inne terminy, CAS, integralność szyfrogramu',async()=>{
 const {a,b,state,tick}=await make()
 const r=await a.szkic({km:'7,31'})
 const edits=await Promise.allSettled([a.szkic({km:'5'},r.op,1),b.szkic({km:'6'},r.op,1)])
 assert.equal(edits.filter(x=>x.status==='fulfilled').length,1)
 tick(47000*3600)
 const later=await b.szkic({km:'19'})
 tick(1000*3600)
 assert.deepEqual(await a.lista(),[later])
 const slot=Object.keys(state.kopie).find(x=>x.endsWith(later.op.slice(0,8)))
 const row=JSON.parse(state.kopie[slot]);row.doKiedy++
 state.kopie[slot]=JSON.stringify(row)
 await assert.rejects(a.lista())
})
for(const kind of ['revoke','delete','logout','wrong','lost']){
 test('podczas operacji '+kind,async()=>{
  const {a,b,c,revoke}=await make()
  const {op}=await a.szkic({km:'5'})
  const q={metry:5000,utc:1797958800000,czas:1500,wersja:0,potwierdzam:true}
  await a.zlec(op,1,q)
  let reads=0
  const result=await a.wyslij(op,{...c,zapisz:async()=>{
   if(kind==='revoke')revoke()
   if(kind==='delete')await b.wyczysc()
   if(kind==='logout')throw Error('401')
   if(kind==='lost')throw Error('Timeout')
   return {id:'x'}
  },dziennik:async()=>{reads++;return {wpisy:[{...q,dostawca:'reczny',id:'x',metry:kind==='wrong'?19000:5000}]}}})
  assert.notEqual(result.stan,'potwierdzony')
  if(kind==='wrong')assert.equal(result.stan,'konflikt')
  if(kind==='logout')assert.equal(result.stan,'zaloguj')
  if(kind==='delete')assert.deepEqual(await a.lista(),[])
  if(kind==='revoke')assert.equal(reads,0)
 })
}
