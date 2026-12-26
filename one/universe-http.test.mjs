// Próba Astry Cloud (Universe 4, 614023d0), bez zmian w treści. Atlas i Arena przez HTTP, z opóźnieniem i utratą połączenia.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {serwer} from './serwer.mjs'
import {dane} from './dane.mjs'
import {setTimeout as czekaj} from 'node:timers/promises'

for(const n of [2,5,10,20,50])test('Loopback One • '+n+' sesji HTTP • opóźnienie i utrata połączenia',async t=>{
  const d=structuredClone(dane),bm=d.organizacje[0]
  const ids=Array.from({length:n},(_,i)=>'gracz'+i)
  for(const id of ids){
    d.konta.push({...d.konta[1],id})
    bm.osoby.push({...bm.osoby[1],id,nazwa:id})
    bm.klienci.push({...bm.klienci[1],id,nazwa:id})
  }
  const db=new DatabaseSync(':memory:')
  const s=serwer(null,null,d,null,undefined,null,db).listen(0,'127.0.0.1')
  t.after(()=>{s.close();s.closeAllConnections();db.close()})
  await once(s,'listening')
  const origin='http://127.0.0.1:'+s.address().port
  async function post(typ,q,sesja){
    const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json',connection:'close'},body:JSON.stringify({typ,q,sesja,rewizja:0})})
    assert.equal(r.status,200,typ+' '+q.op)
    return r.json()
  }
  const host=await post('demo',{konto:'demo'})
  const {kod}=await post('arena',{op:'otworz'},host)
  const osoby=await Promise.all(ids.map(konto=>post('demo',{konto})))
  const sala=(op,k,m)=>post('arena',{op,kod,m,zgoda:true},k)
  await Promise.all(osoby.map(k=>sala('startuje',k)))
  assert.equal((await sala('start',host)).tor.length,n)
  await czekaj(5400)
  const poczatek=performance.now()
  await Promise.all(osoby.map(async(k,i)=>{
    if(!i)return
    await czekaj(i%4*25)
    await sala('ruch',k,4)
  }))
  assert.deepEqual((await sala('widok',host)).studia,[(n-1)*4])
  assert.equal((await sala('widok',osoby[0])).metry,0)
  await sala('ruch',osoby[0],4)
  assert.deepEqual((await sala('widok',host)).studia,[n*4])
  console.log({uczestnicy:n,msSeriiZPauzami:Math.round(performance.now()-poczatek)})
  await sala('zamknij',host)
})
