// Laboratoryjny dubler odbiorcy i kontrola śladu zdarzeń. Bez kolejki i bez transportu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {audit} from './audit.mjs'
const auth={org:'lab',account:'NR02_PRIVATE'},other={org:'lab',account:'other'}
const base={v:1,sesja:randomUUID(),utc:Date.UTC(2026,11,22,6),metry:10000,czas:3000,szacowaneM:30,przerwyMs:20000}
function receiver(){
 const saved=new Map()
 return (session,owner,op,data)=>{
  if(session.account!==owner.account||session.org!==owner.org)throw Error('account')
  const {sesja}=data
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(sesja)||data.v!==1)throw Error('version')
  const k=JSON.stringify([session.org,session.account,sesja])
  const old=saved.get(k)
  if(op==='withdraw'){
   if(Object.keys(data).sort().join()!=='sesja,v')throw Error('shape')
   saved.set(k,{state:'withdrawn'})
   return {sesja,state:'withdrawn'}
  }
  if(op!=='finish'||Object.keys(data).filter(x=>x!=='ruch').sort().join()!=='czas,metry,przerwyMs,sesja,szacowaneM,utc,v')throw Error('shape')
  if(!['utc','metry','czas','szacowaneM','przerwyMs'].every(x=>Number.isSafeInteger(data[x])&&data[x]>=0)||
    data.czas===0||data.szacowaneM>data.metry||data.przerwyMs>data.czas*1000||
    ('ruch' in data&&(!Number.isSafeInteger(data.ruch)||data.ruch<=0||data.ruch>data.czas)))throw Error('measurement')
  if(old?.state==='withdrawn')return {sesja,state:'withdrawn'}
  if(old){
   if(Object.keys(data).length!==Object.keys(old).length||Object.keys(data).some(k=>data[k]!==old[k]))return {sesja,state:'review'}
  }else saved.set(k,{...data})
  return {sesja,state:'confirmed',revision:1}
 }
}
function trace(steps){
 let state='active'
 for(const [event,data] of steps){
  if(event==='finish'&&state==='active')state='local'
  else if(event==='consent'&&state==='local')state='pending'
  else if(event==='send'&&state==='pending')continue
  else if(event==='answer'&&state==='pending'&&data?.sesja===base.sesja&&data.state==='review')state='review'
  else if(event==='answer'&&state==='pending'&&data?.sesja===base.sesja&&data.state==='confirmed'&&data.revision===1)state='confirmed'
  else if(event==='cleanup'&&state==='confirmed')continue
  else if(event==='withdraw'&&state!=='withdrawn')state='withdrawn'
  else throw Error('invalid trace')
 }
 return state
}
const pending=[['finish'],['consent'],['send']]
test('Zakończenie, zgoda, utracona odpowiedź i potwierdzony zapis',()=>{
 const receive=receiver()
 const first=receive(auth,auth,'finish',base)
 const retry=receive(auth,auth,'finish',{...base})
 assert.deepEqual(first,retry)
 assert.equal(trace([...pending,['send'],['answer',retry],['cleanup']]),'confirmed')
 for(const steps of [[['send']],[['finish'],['send']],[...pending,['cleanup']],[...pending,['answer',{...first,sesja:randomUUID()}]],[...pending,['answer',{...first,revision:0}]]])assert.throws(()=>trace(steps))
})
test('Kolizja wersji i zmiana użytkownika, brak utraty lokalnego zapisu',()=>{
 const r=receiver()
 r(auth,auth,'finish',base)
 const review=r(auth,auth,'finish',{...base,metry:10500})
 assert.equal(trace([...pending,['answer',review]]),'review')
 assert.throws(()=>trace([...pending,['answer',review],['cleanup']]))
 for(const ctx of [other,{...auth,org:'other'}])assert.throws(()=>r(ctx,auth,'finish',base),/account/)
 assert.throws(()=>r(auth,auth,'finish',{...base,v:2}),/version/)
})
test('Wycofanie przed wysłaniem i po utracie odpowiedzi. Stare ponowienie nie wskrzesza',()=>{
 assert.equal(trace([['finish'],['withdraw']]),'withdrawn')
 assert.throws(()=>trace([['finish'],['withdraw'],['send']]))
 for(const sent of [true,false]){
  const r=receiver()
  if(sent)r(auth,auth,'finish',base)
  for(let i=0;i<2;i++)assert.equal(r(auth,auth,'withdraw',{sesja:base.sesja,v:1}).state,'withdrawn')
  assert.equal(r(auth,auth,'finish',base).state,'withdrawn')
 }
})
test('Zamknięte pola statystyk. Brak ruchu nie jest zerem',()=>{
 for(const bad of [{wlasciciel:'x'},{plan:{}},{lat:0},{punkty:[[0,0]]},{ruch:null},{ruch:0},{ruch:3001},{szacowaneM:10001},{przerwyMs:4000000}]){
  assert.throws(()=>receiver()(auth,auth,'finish',{...base,...bad}))
 }
 assert.equal(receiver()(auth,auth,'finish',{...base,ruch:2900}).state,'confirmed')
})
test('Kontrola salda odrzuca utratę, duplikat, niepełny zapis i podmianę przy równych sumach',()=>{
 const a={id:'a',metry:10000,czas:3100},b={...a,id:'b',czas:3200}
 const row=w=>({...w,dostawca:'telefon',zrodlo:'gps'})
 for(const set of [[a],[a,a],[a,b,b],[b,a].map(w=>({...w,czas:undefined})),[{...a,metry:10001},{...b,metry:9999}]]){
  assert.equal(audit([a,b],set.map(row)).ok,false)
 }
})
test('1000 sesji dublera · późna odpowiedź, cofnięcie, ponowienie i inny telefon',()=>{
 const receive=receiver()
 for(let n=0;n<1000;n++){
  const data={...base,sesja:'00000000-0000-4000-8000-'+String(n).padStart(12,'0')}
  const withdraw=()=>receive(auth,auth,'withdraw',{sesja:data.sesja,v:1})
  const send=()=>receive(auth,auth,'finish',data)
  if(n%4===0)withdraw()
  const response=send()
  if(n%4===1)withdraw()
  assert.throws(()=>receive(other,auth,'finish',data),/account/)
  const retry=send()
  if(n%4<2)assert.equal(retry.state,'withdrawn')
  else {
   assert.equal(response.state,'confirmed')
   assert.deepEqual(retry,response)
   assert.equal(receive(auth,auth,'finish',{...data,czas:4000}).state,'review')
  }
 }
})
