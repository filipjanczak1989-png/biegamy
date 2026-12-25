// Próba Astry Cloud (Universe 4, 614023d0), bez zmian w treści. Ulica organizatora od wpisu w dzienniku do archiwum.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {laboratoriumUniverse} from './universe-lab.mjs'
import {readFileSync} from 'node:fs'
test('Genesis → sesja zawodnika → ręczny wpis One → zgoda → licznik → usunięcie',async t=>{
  const e=JSON.parse(readFileSync(new URL('heritage/ulica-przyklad.json',import.meta.url)))
  e.org='bm'
  const utc=Date.now()-86400000
  e.okno.start=new Date(utc-86400000).toISOString().slice(0,10)
  e.okno.koniec=new Date(utc+3*86400000).toISOString().slice(0,10)
  const {http,usunProbne,suma}=laboratoriumUniverse([e])
  await new Promise(r=>http.listen(0,'127.0.0.1',r))
  t.after(()=>http.close())
  const origin='http://127.0.0.1:'+http.address().port
  let sesja,rewizja
  async function api(typ,q,status=200){
    const res=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
    assert.equal(res.status,status,typ+' '+res.status)
    return res.json()
  }
  sesja=await api('demo',{konto:'b2'})
  rewizja=(await api('kontekst',{})).rewizja
  await api('zapiszReczny',{utc,czas:1800,metry:3200,wersja:0,potwierdzam:true})
  const q={id:'szlak',op:'dolacz',zgoda:true,druzyna:'a',bieg:true}
  await api('udzialUlica',{...q,konto:'demo'},400)
  await api('udzialUlica',{...q,zgoda:false},400)
  await api('udzialUlica',q)
  assert.ok((await api('udzialUlica',{id:'szlak',op:'stan'})).uczestnicze)
  await api('udzialUlica',{id:'szlak',op:'wyjdz'})
  await api('udzialUlica',q)
  const r=await fetch(origin+'/wydarzenia/szlak')
  assert.equal(r.status,200)
  assert.doesNotMatch(await r.text(),/3200|b2/)
  usunProbne('b2')
  assert.equal(suma('bm','szlak').metry,3200)
  assert.throws(()=>usunProbne('b2'))
  assert.equal(suma('bm','szlak').metry,3200)
})
