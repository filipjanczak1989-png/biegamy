import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {serwer} from './serwer.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'

test('otwarty kanał unieważnia wyłącznie powiązane sesje i nie przesyła danych',async t=>{
  const http=serwer().listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>{http.close();http.closeAllConnections()})
  const origin='http://127.0.0.1:'+http.address().port
  const post=(typ,sesja,q={},rewizja=0)=>fetch(origin+'/v1',{method:'POST',
    signal:AbortSignal.timeout(6000),headers:{origin,'content-type':'application/json'},
    body:JSON.stringify({typ,sesja,q,rewizja})})
  const login=konto=>post('demo',null,{konto}).then(r=>r.json())
  const [a,c,b]=await Promise.all(['b2','demo','solo'].map(login))
  const [x,y,z]=await Promise.all([a,c,b].map(id=>post('obserwuj',id)))
  const poczatek=performance.now()
  await post('zgoda',a,{tak:false})
  assert.deepEqual(await Promise.all([x.text(),y.text()]),['true','true'])
  t.diagnostic('Od żądania do obu odpowiedzi w ms: '+(performance.now()-poczatek).toFixed(1))
  assert.equal(await (await post('obserwuj',c)).text(),'true')
  const kolejny=await post('obserwuj',b)
  assert.equal(await z.text(),'false')
  await post('wyjdz',b)
  assert.equal(await kolejny.text(),'true')
  assert.equal((await post('obserwuj',b)).status,401)
  const rola=await post('obserwuj',c,{},1)
  await post('zmien',c,{org:'fit',rola:'klub'})
  assert.equal(await rola.text(),'true')
})
test('ostatnia milisekunda ważności nie przedłuża sesji',()=>{
  let t=1000
  const p=platforma(dane,()=>t)
  const id=p.otworz('demo','bm','trener')
  t=p.kontekst(id).wygasa-1
  assert.ok(p.wykonaj(id,'pulpit'))
  t++
  assert.throws(()=>p.wykonaj(id,'pulpit'),{kod:401})
  assert.throws(()=>p.przelacz(id,'bm','zawodnik'),{kod:401})
})

test('Cofnięcie zgody na odcinek przerywa drugą kartę realizatora bez zmiany roli zawodnika',async t=>{
  const http=serwer().listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>{http.close();http.closeAllConnections()})
  const origin='http://127.0.0.1:'+http.address().port
  const post=(typ,sesja,q={},rewizja=0)=>fetch(origin+'/v1',{method:'POST',
    signal:AbortSignal.timeout(6000),headers:{origin,'content-type':'application/json'},
    body:JSON.stringify({typ,sesja,q,rewizja})})
  async function karta(rola){
    const id=await (await post('demo',null,{konto:'demo'})).json()
    return (await post('zmien',id,{org:'bm',rola})).json()
  }
  const a=await karta('wlasciciel')
  const b=await karta('wlasciciel')
  const c=await karta('zawodnik')
  const ustaw=(tak,wersja)=>post('odcinek',a,{akcja:'zgoda',tak,wersja})
  assert.equal((await ustaw(true,0)).status,200)
  const wersja=async s=>(await (await post('kontekst',s)).json()).rewizja
  const nr=await wersja(b)
  assert.equal((await (await post('odcinek',b,{},nr)).json()).zgoda,true)
  const kanal=await post('obserwuj',b,{},nr)
  assert.equal((await ustaw(false,0)).status,409)
  assert.equal(await wersja(b),nr)
  assert.equal((await ustaw(false,1)).status,200)
  assert.equal(await wersja(b),nr+1)
  assert.equal(await kanal.text(),'true')
  assert.equal((await post('odcinek',b,{},nr)).status,409)
  assert.equal((await (await post('odcinek',b,{},nr+1)).json()).zgoda,false)
  assert.equal(await wersja(c),0)
  assert.equal(await wersja(a),0)
})
