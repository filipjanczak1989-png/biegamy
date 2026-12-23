import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {monitorEventLoopDelay} from 'node:perf_hooks'
import {setTimeout as wait} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
import {serwer} from './serwer.mjs'

test('dwie karty trenera bez pętli ponowień, obie tracą dostęp po cofnięciu zgody',async t=>{
  const http=serwer().listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>{http.close();http.closeAllConnections()})
  const origin='http://127.0.0.1:'+http.address().port
  const post=(typ,sesja,q={},karta)=>fetch(origin+'/v1',{method:'POST',
    signal:AbortSignal.timeout(6000),headers:{origin,'content-type':'application/json'},
    body:JSON.stringify({typ,sesja,q,rewizja:0,karta})})
  const login=konto=>post('demo',null,{konto}).then(r=>r.json())
  const a=await login('b2'),c=await login('demo')
  let liczba=0
  const petla=monitorEventLoopDelay({resolution:10})
  petla.enable()
  const karty=[randomUUID(),randomUUID()].map(async karta=>{
    while(liczba<500){
      liczba++
      const r=await post('obserwuj',c,{},karta)
      assert.equal(r.status,200)
      if(await r.json())return true
    }
    return false
  })
  await wait(400)
  const start=performance.now()
  assert.equal((await post('zgoda',a,{tak:false})).status,200)
  const odebrane=await Promise.all(karty)
  petla.disable()
  t.diagnostic(JSON.stringify({liczba,msDoObu:performance.now()-start,maxPetlaMs:petla.max/1e6}))
  assert.equal(liczba,2)
  assert.deepEqual(odebrane,[true,true])
  assert.equal((await post('obserwuj',c,{},'niepoprawny')).status,400)
  const b=await login('solo')
  const okna=await Promise.all(Array.from({length:4},()=>post('obserwuj',b,{},randomUUID())))
  const nadmiar=await post('obserwuj',b,{},randomUUID())
  assert.equal(nadmiar.status,429)
  assert.equal((await post('wyjdz',b)).status,200)
  assert.deepEqual(await Promise.all(okna.map(r=>r.text())),['true','true','true','true'])
})
