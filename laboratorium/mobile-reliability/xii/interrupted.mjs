import test from 'node:test'
import {request} from 'node:http'
import assert from 'node:assert/strict'
import {swiat} from './one/convergence/swiat-fit.mjs'
import {options} from './phones.mjs'
for(const k of ['timeout','logout','cut','lost'])test(k,async t=>{
 const x=await swiat(t,options),{s}=x
 const sesja=await x.wejdz('ania'),{rewizja,wygasa}=await s.ok('kontekst',{},sesja)
 const q={utc:Date.UTC(2026,11,20,6),metry:7315,czas:2580,wersja:0,potwierdzam:true},typ='zapiszReczny'
 const origin=s.adres(),data=JSON.stringify({sesja,typ,q,rewizja}),done=Promise.withResolvers()
 const r=request(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json','content-length':Buffer.byteLength(data)}},res=>{
  res.destroy();done.resolve(k==='lost'?'discarded':res.statusCode)
 })
 r.on('error',e=>done.resolve(e.code))
 await new Promise(resolve=>r.write(data.slice(0,-1),resolve))
 if(k==='timeout')t.mock.timers.setTime(wygasa+1)
 if(k==='logout')await s.ok('wyjdz',{},sesja)
 if(k==='cut')r.destroy()
 else r.end('}')
 const status=await done.promise
 const user=await x.wejdz('ania'),initial=(await x.dziennik(user)).wpisy.length
 const codes=[]
 for(let i=0;i<4;i++)codes.push((await s.post(typ,q,user)).s)
 await x.restart()
 const final=(await x.dziennik(await x.wejdz('ania'))).wpisy
 console.log('CUT',JSON.stringify({k,status,initial,codes,final:final.map(w=>w.metry)}))
 assert.equal(initial,k==='lost'?1:0)
 if(['timeout','logout'].includes(k))assert.equal(status,401)
 assert.deepEqual(final.map(w=>w.metry),[7315])
})
