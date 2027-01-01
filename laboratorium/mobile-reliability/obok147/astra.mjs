import test from 'node:test'
import assert from 'node:assert/strict'
import {obok,modelProbny,az} from './swiat.mjs'
const allowed=['kontekst','ochrona','treningi','tydzienPlanu','analiza','mojeStarty']
for(const event of ['normal','offline','stopOffline','offOn','erase','withdraw','switch','nap']){
 test(event,{timeout:30000},async t=>{
  let down=false,jump=0
  const gate=Promise.withResolvers(),seen=[]
  t.after(()=>gate.resolve())
  const m=modelProbny((b,s,n)=>event!=='offline'&&n===1?gate.promise.then(()=> 'ODPOWIEDŹ_KOBALT'):'Nowy temat.')
  const w=await obok(t,{model:m,osoby:['ania','ela'],opcje:{zegar:()=>Date.now()+jump},pobierz:(url,init)=>{
   const {typ}=JSON.parse(init.body);seen.push(typ)
   if(down)return Promise.reject(Error('offline'))
   return fetch(url,init)
  }})
  const a=w.pokoj('ania'),b=w.pokoj('ania')
  down=event==='offline'
  const p=w.pyta('Widziałam w kinie film pod tytułem Szmaragd.',{kto:'ania'})
  if(!down)await az(()=>m.zadania.length===1)
  if(event==='stopOffline'){down=true;b.cancel()}
  if(event==='offOn'){await b.obok.wylacz();await b.obok.wlacz()}
  if(event==='erase')await b.obok.usunWszystko()
  if(event==='withdraw')b.obok.ustawDane(false)
  if(event==='switch'){a.cancel();w.pokoj('ela')}
  if(event==='nap')jump=91000
  gate.resolve()
  const r=await p,calls=m.zadania.length
  down=false
  if(event==='erase'){w.stop();await w.start();await w.pokoj().obok.wlacz()}
  const who=event==='switch'?'ela':'ania'
  const response=await w.pyta('Czy podoba ci się muzyka jazzowa?',{kto:who})
  const out={event,calls,operations:[...new Set(seen)],late:JSON.stringify(r).includes('KOBALT'),next:m.zadania.length>calls,marker:/szmaragd|kobalt/i.test(JSON.stringify([m.zadania.slice(calls),response]))}
  console.log('OBS',JSON.stringify(out))
  assert.ok(seen.length&&seen.every(x=>allowed.includes(x)))
  assert.equal(calls,event==='offline'?0:1)
  assert.equal(out.late,event==='normal')
  assert.ok(out.next)
  assert.equal(out.marker,event==='normal')
 })
}
