import assert from 'node:assert/strict'
import {readFileSync, mkdtempSync, rmSync, statfsSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {randomBytes} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const sha='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
const test=process.argv[2]==='--autotest'
assert.equal(process.version,'v24.12.0')
assert.ok(process.cwd().endsWith('/'+sha))
if(!test){
  assert.ok(process.getuid()>0 && process.stdout.isTTY)
  assert.deepEqual(Object.keys(networkInterfaces()),['lo'])
  const cg=readFileSync('/proc/self/cgroup','utf8').trim().match(/^0::(\/.*)$/)[1]
  const limit=k=>readFileSync('/sys/fs/cgroup'+cg+'/'+k,'utf8').trim()
  const [quota,period]=limit('cpu.max').split(' ').map(Number)
  assert.ok(quota>0 && quota<=period/2)
  assert.ok(+limit('memory.max')<=2**30 && limit('memory.swap.max')==='0' && +limit('pids.max')<=64)
  const fs=statfsSync('/tmp')
  assert.ok(fs.type===0x01021994 && fs.blocks*fs.bsize<=256*2**20 && fs.files>0 && fs.files<=8192)
}
const dir=mkdtempSync('/tmp/one-vi-')
const moduleOne=name=>import(pathToFileURL(resolve('one',name)))
const {wydawcaProbny}=await moduleOne('convergence/wydawca-probny.mjs')
const {gospodarz}=await moduleOne('hosting/gospodarz.mjs')
const osoby=['Ala','Ola'].map(nazwa=>({email:nazwa.toLowerCase()+'@example.test',nazwa,rola:'zawodnik',haslo:randomBytes(12).toString('hex')}))
let origin,app,closing=false
const w=wydawcaProbny(osoby,{dozwolone:o=>o===origin})
const wydawca=await w.start()
async function stop(code){
  if(closing)return
  closing=true
  setTimeout(()=>process.exit(2),4000).unref()
  await app?.stop()
  await w.zamknij()
  rmSync(dir,{recursive:true})
  console.log('STOP • zamknięto One i wystawcę, usunięto dane')
  process.exit(code)
}
for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>stop(0))
try {
  app=await gospodarz({tryb:'proba',commit:sha,offline:false,katalog:dir+'/db',kopie:dir+'/kopie',logowanie:{wydawca,klucz:w.kluczPubliczny},pisz(){}})
  origin='http://127.0.0.1:'+app.port
  const post=(url,data)=>fetch(url,{method:'POST',headers:{origin,apikey:w.kluczPubliczny,'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(5000)})
  const login=(email,password)=>post(wydawca+'/token?grant_type=password',{email,password})
  const konta=new Set()
  for(const p of osoby){
    const wejdz=async typ=>{
      const dowod=(await (await login(p.email,p.haslo)).json()).access_token
      assert.ok(dowod)
      const r=await post(origin+'/v1',{typ:'wejscie',q:{typ,dostawca:'biegamy',dowod,...(typ==='zarejestruj'?{nazwa:p.nazwa}:{})}})
      assert.equal(r.status,200)
      return r.json()
    }
    const a=await wejdz('zarejestruj')
    assert.ok(a.konto && (await wejdz('zaloguj')).zeton)
    konta.add(a.konto)
  }
  assert.equal(konta.size,2)
  assert.equal((await login('trzecia@example.test',osoby[0].haslo)).status,400)
  assert.equal((await post(wydawca+'/signup',{email:'trzecia@example.test',password:osoby[0].haslo})).status,422)
  assert.equal((await fetch(origin)).status,200)
  console.log('PASS • strona, dwie tożsamości One, odmowa trzeciej i rejestracji u wystawcy')
  if(!test && process.argv[2]!=='--probe'){
    console.log(origin)
    for(const p of osoby)console.log(p.email,p.haslo)
  }
  setTimeout(()=>stop(0),test?1500:890000)
}catch(e){console.error(e.name,e.code??'',e.stack?.split('\n').filter(l=>l.includes('pilot.mjs')).at(-1));await stop(1)}
