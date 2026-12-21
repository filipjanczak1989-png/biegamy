import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {laboratorium} from './heritage/serwer.mjs'
import {adres} from './port.mjs'
test('HTTP, jednorazowe kody, 16 równoległych powtórek, brak podszycia i odebranie sesji',async t=>{
  const {http,wydaj}=laboratorium()
  http.listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>http.close())
  const origin=adres(http)
  async function api(q,token='',skad=origin){
    const r=await fetch(origin+'/api',{method:'POST',headers:{origin:skad,authorization:token,
      'content-type':'application/json'},body:JSON.stringify(q)})
    return {status:r.status,...await r.json()}
  }
  const login={typ:'wejdz',kto:'demo',kod:wydaj('demo')}
  assert.equal((await api(login,'','null')).status,403)
  const {token}=await api(login)
  assert.equal((await api(login)).status,401)
  const post={typ:'post',widok:'publiczny',kto:'b2',org:'obcy',klucz:'w',tresc:'tekst'}
  const wyniki=await Promise.all(Array.from({length:16},()=>api(post,token)))
  assert.ok(wyniki.every(w=>w.wpisy.length===1&&w.wpisy[0].autor==='demo'))
  assert.equal((await api({typ:'medal',id:'pionier_biegamy',klucz:'m'},token)).status,400)
  const s=await api({typ:'sport'},token)
  assert.ok(s.historia.some(x=>x.id==='pierwszy_krok'))
  assert.ok(s.katalog.every(b=>!b.bez_reguly&&!b.hidden))
  await api({typ:'wyjdz'},token)
  assert.equal((await api({typ:'stan'},token)).status,401)
})
test('logo liczy czas serwera, dokładnie 5 s wypada z okna, pojedyncza historia',async t=>{
  let teraz=Date.parse('2026-10-12T10:00Z')
  const {http,wydaj}=laboratorium(':memory:',()=>teraz)
  http.listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>http.close())
  const origin=adres(http)
  let authorization=''
  const api=async q=>(await fetch(origin+'/api',{method:'POST',
    headers:{origin,authorization,'content-type':'application/json'},body:JSON.stringify(q)})).json()
  authorization=(await api({typ:'wejdz',kto:'solo',kod:wydaj('solo')})).token
  const klik=()=>api({typ:'logo',logo:true,kliki:7})
  await klik()
  teraz+=5000
  for(let i=0;i<6;i++)assert.deepEqual(await klik(),{})
  assert.equal((await klik()).odkryto,true)
  const s=await api({typ:'sport'})
  assert.deepEqual(s.historia.map(x=>x.id),['easter_egg'])
})
