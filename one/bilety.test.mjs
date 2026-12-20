import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {bilety} from './bilety.mjs'
import {serwer} from './serwer.mjs'

test('kod jest jednorazowy, przypisany i wygasa także po pięciu pomyłkach',()=>{
  let t=0
  const b=bilety(()=>t)
  const kod=b.wydaj('demo')
  assert.equal(b.sprawdz('b2',kod),false)
  for(let i=0;i<5;i++)assert.equal(b.sprawdz('demo',null),false)
  assert.equal(b.sprawdz('demo',kod),false)
  const stary=b.wydaj('demo')
  t=120000
  assert.equal(b.sprawdz('demo',stary),false)
  const a=b.wydaj('demo'),nowy=b.wydaj('demo')
  assert.equal(b.sprawdz('demo',a),false)
  assert.equal(b.sprawdz('demo',nowy),true)
  assert.equal(b.sprawdz('demo',nowy),false)
})
test('chroniony serwer nie dopuszcza wyboru konta bez potwierdzenia',async t=>{
  const b=bilety()
  const http=serwer(null,null,undefined,b).listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>http.close())
  const origin='http://127.0.0.1:'+http.address().port
  const post=(typ,q,sesja)=>fetch(origin+'/v1',{method:'POST',
    headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja})})
  assert.equal(await (await post('czyKod')).json(),true)
  assert.equal((await post('demo',{konto:'demo'})).status,401)
  const kod=b.wydaj('demo')
  const wyniki=await Promise.all([1,2].map(()=>post('demo',{konto:'demo',kod})))
  assert.deepEqual(wyniki.map(x=>x.status).sort(),[200,401])
  const s=await wyniki.find(x=>x.status===200).json()
  assert.equal((await post('pulpit',{},s)).status,200)
  assert.equal((await post('wyjdz',{},s)).status,200)
  assert.equal((await post('pulpit',{},s)).status,401)
})

test('różna wielkość liter nie tworzy osobnego limitu ani drugiej sesji',async t=>{
  let teraz=0
  const b=bilety(()=>teraz)
  const kod=b.wydaj(' DEMO ')
  for(const nazwa of ['dEmo','DEMO','demo','Demo',' demo '])assert.equal(b.sprawdz(nazwa,''),false)
  assert.equal(b.sprawdz('DEMO',kod),false)
  const nowy=b.wydaj('Demo')
  teraz=120000
  assert.equal(b.sprawdz('demo',nowy),false)
  const http=serwer(null,null,undefined,b).listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>http.close())
  const origin='http://127.0.0.1:'+http.address().port
  const aktualny=b.wydaj('demo')
  const login=konto=>fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},
    body:JSON.stringify({typ:'demo',q:{konto,kod:aktualny}})})
  for(const konto of [null,['demo'],'b2','dеmo'])assert.equal((await login(konto)).status,401)
  const r=await Promise.all([' DEMO ','deMo'].map(login))
  assert.deepEqual(r.map(w=>w.status).sort(),[200,401])
})
