// Wyłącznie lokalny odbiór. Żaden kod, cookie ani treść logowania nie trafia do Centrum.
import {bezpieczneWejscie} from './dom.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {request} from 'node:https'
import {strict as assert} from 'node:assert'
const id=process.argv.at(-1)
assert.ok(['filip','kasia'].includes(id))
// Osobna próba logiki czasu na publicznym interfejsie modułu. Bez zmiany zegara systemowego.
const {parowanie,URZADZENIE_MS}=await import(pathToFileURL(resolve('one/zywe/parowanie.mjs')))
{
 if(URZADZENIE_MS)throw Error("Brama wymaga osobnego studia diagnostycznego")
 let ms=0
 const p=parowanie(()=>ms)
 const stary=p.zapros(id)
 ms+=120000
 assert.throws(()=>p.potwierdz(stary,id))
 const token=p.potwierdz(p.zapros(id),id)
 assert.equal(p.wniosek(token,()=>true),true)
 ms+=3600000
 assert.throws(()=>p.wniosek(token,()=>true))
}
const {brama}=await import(pathToFileURL(resolve('one/zywe/brama.mjs')))
const b=await brama({dom:process.env.BM_TLS_HOST,dir:process.env.BM_ZYWE,tlsDir:process.env.BM_TLS_DIR})
try{
  assert.equal(b.opcje.host,'127.0.0.1')
  let cookie=''
  function test(path,status,body,extra={}){
    return new Promise((ok,fail)=>{
      const q=request({...b.opcje,path,method:body?'POST':'GET',headers:{...b.opcje.headers,origin:b.origin,'content-type':'application/json',cookie,...extra}},r=>{
        let s=''
        r.on('data',d=>s+=d)
        r.on('error',fail).on('end',()=>{
          if(r.statusCode!==status)return fail(Error('HTTP '+r.statusCode))
          if(status===204){
            const c=r.headers['set-cookie']?.[0]
            if(!/^__Host-OneLab=[a-zA-Z0-9_-]{43}; Max-Age=3600; Secure; HttpOnly; SameSite=Strict; Path=\/$/.test(c))return fail(Error('Sesja'))
            cookie=c.split(';')[0]
          }
          ok(s)
        })
      })
      q.setTimeout(15000,()=>q.destroy(Error('Czas')))
      q.on('error',fail).end(body&&JSON.stringify(body))
    })
  }
  await test('/',403)
  const zap={id,kod:b.zapros(id)}
  await test('/para',403,zap,{origin:'https://example.invalid'})
  await test('/para',204,zap)
  await test('/para',403,zap)
  const rel=JSON.parse(await test('/alpha/release',200))
  assert.equal(rel.sha,process.env.BM_PARA_SHA)
  assert.equal(rel.api,1)
  await test('/one-sw.js',200,null,{'service-worker':'script'})
  await test('/v1',426,{}, {'x-one-api':'999'})
  const kto=JSON.parse(await test('/v1',200,{typ:'wejscie',q:{typ:'dostawcy'}}))
  if(!bezpieczneWejscie(kto))console.log("LAN BLOCK")
  assert.deepEqual(kto.osobyProbne.map(x=>x.nazwa.toLowerCase()),[id])
  assert.deepEqual(b.aktywne(),[id])
  if(process.env.BM_PARA_BIEZACE==='1')await test('/fonty/bebas-neue.ttf',200)
  {
    const drugi=id==='filip'?'kasia':'filip'
    const pierwsza=cookie
    cookie=''
    await test('/v1',403,{typ:'wejscie',q:{typ:'dostawcy'}})
    await test('/para',204,{id:drugi,kod:b.zapros(drugi)})
    assert.ok(cookie!==pierwsza)
    const stan=async()=>JSON.parse(await test('/v1',200,{typ:'wejscie',q:{typ:'dostawcy'}})).osobyProbne.map(x=>x.nazwa.toLowerCase())
    assert.deepEqual(await stan(),[drugi])
    b.wyloguj(drugi)
    await test('/alpha/release',403)
    cookie=pierwsza
    assert.deepEqual(await stan(),[id])
  }
  b.wyloguj(id)
  await test('/',403)
  await test('/para',204,{id,kod:b.zapros(id)})
  assert.deepEqual(b.aktywne(),[id])
  b.wyloguj(id)
  await test('/alpha/release',403)
  console.log('PARA OK',id,rel.sha)
}finally{await b.zamknij()}
