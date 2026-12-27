import {brama} from './brama.mjs'
import {request} from 'node:https'
import assert from 'node:assert/strict'

const b=await brama({dom:process.env.BM_TLS_HOST,dir:process.env.BM_ZYWE,tlsDir:process.env.BM_TLS_DIR})
try{
 async function wyslij(path,data,cookie='',origin=b.origin,extra={}){
  return new Promise((ok,fail)=>{
   const q=request({...b.opcje,path,method:data?'POST':'GET',headers:{...b.opcje.headers,'content-type':'application/json',origin,cookie,...extra}},r=>{
    let s='';r.on('data',d=>s+=d);r.on('end',()=>ok({status:r.statusCode,cookie:r.headers['set-cookie']?.[0],s}))
   });q.on('error',fail);q.end(data&&JSON.stringify(data))
  })
 }
 assert.equal((await wyslij('/')).status,403)
 for(const id of ['filip','kasia']){
  const kod=b.zapros(id)
  assert.equal((await wyslij('/para',{id,kod},'','https://example.invalid')).status,403)
  const r=await wyslij('/para',{id,kod})
  assert.equal(r.status,204)
  assert.match(r.cookie,/Secure; HttpOnly; SameSite=Strict/)
  const c=r.cookie.split(';')[0]
  assert.equal((await wyslij('/para',{id,kod})).status,403)
  assert.equal((await wyslij('/',null,c)).status,200)
  assert.equal((await wyslij('/alpha/release',null,'')).status,403)
  const rel=await wyslij('/alpha/release',null,c)
  assert.equal(rel.status,200,'manifest')
  const wydanie=JSON.parse(rel.s)
  assert.equal(wydanie.channel,'personal-alpha')
  assert.equal((await wyslij('/one-sw.js',null,c,b.origin,{'service-worker':'script'})).status,200,'worker')
  assert.equal((await wyslij('/para.js',null,c,b.origin,{'service-worker':'script'})).status,403)
  assert.equal((await wyslij('/v1',{},c,b.origin,{'x-one-api':'9999999'})).status,426,'API')
  const v=await wyslij('/v1',{typ:'wejscie',q:{typ:'dostawcy'}},c)
  console.log(id,v.status,Object.keys(JSON.parse(v.s)))
  assert.equal(v.status,200)
  const d=JSON.parse(v.s)
  assert.deepEqual(d.osobyProbne.map(x=>x.nazwa.toLowerCase()),[id])
  const o=d.osobyProbne[0]
  assert.equal((await wyslij('/auth/v1/token?grant_type=password',{email:'obce'},c)).status,403)
  const d1=d.dostawcy.find(x=>x.publiczne)
  const {dowodBiegaMy}=await import('../convergence/logowanie.mjs')
  globalThis.location={protocol:'https:'}
  const orig=globalThis.fetch
  let dowod
  try{
   globalThis.fetch=async (url,options)=>{
    assert.match(url,/^\/auth\/v1\//)
    const resp=await wyslij(url,JSON.parse(options.body),c,b.origin,options.headers)
    if(resp.status!==200)console.log(url.split('?')[0],resp.status)
    return new Response(resp.s,{status:resp.status,headers:{'content-type':'application/json'}})
   }
   dowod=await dowodBiegaMy(d1.publiczne,o)
  }finally{globalThis.fetch=orig}
  const wynik=await wyslij('/v1',{typ:'wejscie',q:{typ:'zaloguj',dostawca:d1.nazwa,dowod:dowod.dowod}},c)
  assert.equal(wynik.status,200)
  console.log(id,'One 200',Object.keys(JSON.parse(wynik.s)))
  b.wyloguj(id)
  assert.equal((await wyslij('/',null,c)).status,403)
 }
}finally{await b.zamknij()}