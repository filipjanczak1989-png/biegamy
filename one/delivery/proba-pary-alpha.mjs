// Wyłącznie lokalny odbiór. Żaden kod, cookie ani treść logowania nie trafia do Centrum.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {request} from 'node:https'
import {strict as assert} from 'node:assert'
const id=process.argv.at(-1)
assert.ok(['filip','kasia'].includes(id))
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
            if(!c?.includes('Secure; HttpOnly; SameSite=Strict; Path=/'))return fail(Error('Sesja'))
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
  assert.equal(rel.sha,process.env.BM_PARA_SHA??'6dc69308bc083f9a7c6237d6fa47b196776a35fe')
  assert.equal(rel.api,1)
  await test('/one-sw.js',200,null,{'service-worker':'script'})
  await test('/v1',426,{}, {'x-one-api':'999'})
  const kto=JSON.parse(await test('/v1',200,{typ:'wejscie',q:{typ:'dostawcy'}}))
  assert.deepEqual(kto.osobyProbne.map(x=>x.nazwa.toLowerCase()),[id])
  assert.deepEqual(b.aktywne(),[id])
  b.wyloguj(id)
  await test('/',403)
  console.log('PARA OK',id,rel.sha)
}finally{await b.zamknij()}
