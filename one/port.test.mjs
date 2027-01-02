import {once} from 'node:events'
import {serwer} from './serwer.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {startLokalny,adres} from './port.mjs'

test('Dwie kopie mają niezależne adresy, odmawiają obcego pochodzenia i sesji drugiej kopii',async t=>{
  const kopie=[]
  for(let n=0;n<2;n++){
    const s=serwer()
    t.after(()=>s.close())
    const gotowy=once(s,'listening')
    startLokalny(s)
    await gotowy
    assert.equal(s.address().address,'127.0.0.1')
    kopie.push(adres(s))
  }
  const [a,b]=kopie
  assert.notEqual(a,b)
  const wyslij=(adres,origin,typ,q={},sesja)=>fetch(adres+'/v1',{
    method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({typ,q,sesja})
  })
  assert.equal((await wyslij(a,b,'konta')).status,403)
  const sesja=await (await wyslij(a,a,'demo',{konto:'demo'})).json()
  assert.equal((await wyslij(a,a,'kontekst',{},sesja)).status,200)
  assert.equal((await wyslij(b,b,'kontekst',{},sesja)).status,401)
})
