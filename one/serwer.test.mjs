import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {serwer} from './serwer.mjs'

test('lokalny kontrakt od wyboru roli do utraty dostępu',async t=>{
  const http=serwer().listen(0,'127.0.0.1')
  t.after(()=>{http.close();http.closeAllConnections()})
  await once(http,'listening')
  const origin='http://127.0.0.1:'+http.address().port
  const post=async(typ,q,sesja,z=origin)=>fetch(origin+'/v1',{method:'POST',
    headers:{origin:z,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja})})
  const stan=async(...a)=>{
    const w=await post(...a)
    assert.equal(w.status,200)
    assert.equal(w.headers.get('cache-control'),'no-store')
    return w.json()
  }
  assert.equal((await fetch(origin+'/dane.mjs')).status,403)
  assert.equal((await post('demo',{konto:'demo'},null,'https://example.org')).status,403)
  assert.equal((await post('plan',{},'brak')).status,401)
  const trener=await stan('demo',{konto:'demo'})
  const u=await stan('demo',{konto:'b2'})
  const szkic={cel:'b2',z:'demo',wersja:1,wersjaZ:1,caly:true}
  const odpowiedzi=await Promise.all([post('szkic',szkic,trener),post('szkic',szkic,trener)])
  assert.deepEqual(odpowiedzi.map(r=>r.status).sort(),[200,409])
  assert.equal((await stan('wlasne',{},u)).plan[2],'Spokojny bieg')
  await stan('zgoda',{tak:false},u)
  assert.equal((await post('zatwierdz',{cel:'b2',wersja:2},trener)).status,403)
  const w=await stan('zmien',{org:'bm',rola:'wlasciciel'},trener)
  assert.equal((await post('plan',{},trener)).status,401)
  assert.equal((await post('studio',{org:'fit'},w)).status,403)
  assert.equal((await post('platforma',{},w)).status,403)
  assert.equal((await stan('studio',{},w)).sprzet.length,3)
  await stan('wyjdz',{},w)
  assert.equal((await post('studio',{},w)).status,401)
})
