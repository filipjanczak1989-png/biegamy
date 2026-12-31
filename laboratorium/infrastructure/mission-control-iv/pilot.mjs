import {cpSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync, mkdtempSync, rmSync, statfsSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {randomBytes} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const sha='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
const guest=process.argv[2]==='--guest',test=process.argv[2]==='--autotest'||guest
assert.equal(process.version,'v24.12.0')
assert.ok(process.cwd().endsWith('/'+sha))
if(!test||guest){
  assert.ok(process.getuid()>0 && (guest||process.stdout.isTTY))
  assert.deepEqual(Object.keys(networkInterfaces()),['lo'])
  const cg=readFileSync('/proc/self/cgroup','utf8').trim().match(/^0::(\/.*)$/)[1]
  const limit=k=>readFileSync('/sys/fs/cgroup'+cg+'/'+k,'utf8').trim()
  const [quota,period]=limit('cpu.max').split(' ').map(Number)
  assert.ok(quota>0 && quota<=period/2)
  assert.ok(+limit('memory.max')<=2**30 && limit('memory.swap.max')==='0' && +limit('pids.max')<=64)
  const fs=statfsSync('/tmp')
  assert.ok(fs.type===0x01021994 && fs.blocks*fs.bsize<=256*2**20 && fs.files>0 && fs.files<=8192)
}
const dir=mkdtempSync('/tmp/one-mc4-')
const moduleOne=name=>import(pathToFileURL(resolve('one',name)))
const {wydawcaProbny,nowySekret,totp}=await moduleOne('convergence/wydawca-probny.mjs')
const {gospodarz}=await moduleOne('hosting/gospodarz.mjs')
const osoby=['Filip','Kasia'].map(nazwa=>({email:nazwa.toLowerCase()+'@example.test',nazwa,rola:'zawodnik',haslo:randomBytes(12).toString('hex')}))
osoby[0].totp=nowySekret()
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
  const post=(url,data)=>fetch(url,{method:'POST',headers:{origin,apikey:w.kluczPubliczny,'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(guest?30000:5000)})
  const login=(email,password)=>post(wydawca+'/token?grant_type=password',{email,password})
  const konta=new Set(),again=[]
  for(const p of osoby){
    const wejdz=async typ=>{
      const session=await (await login(p.email,p.haslo)).json()
      let dowod=session.access_token
      if(p.totp){
        const f=session.user.factors[0].id
        const send=async(path,data)=> (await fetch(wydawca+'/factors/'+f+'/'+path,{method:'POST',headers:{apikey:w.kluczPubliczny,authorization:'Bearer '+dowod,'content-type':'application/json'},body:JSON.stringify(data)})).json()
        const challenge=await send('challenge',{})
        dowod=(await send('verify',{challenge_id:challenge.id,code:totp(p.totp,Date.now())})).access_token
      }
      assert.ok(dowod)
      const r=await post(origin+'/v1',{typ:'wejscie',q:{typ,dostawca:'biegamy',dowod,...(typ==='zarejestruj'?{nazwa:p.nazwa}:{})}})
      assert.equal(r.status,200)
      return r.json()
    }
    const a=await wejdz('zarejestruj')
    assert.ok(a.konto && (await wejdz('zaloguj')).zeton)
    konta.add(a.konto)
    again.push(async()=>{const v=await wejdz('zaloguj');assert.ok(v.zeton);assert.equal(v.konto,a.konto)})
  }
  assert.equal(konta.size,2)
  const [filip,kasia]=[...konta],org='pilot'
  app.g.zalozOrganizacje(filip,{id:org,nazwa:'Klub laboratoryjny',trener:true})
  for(const konto of konta)app.g.nadajRole(filip,{org,konto,rola:'zawodnik'})
  app.g.polaczZTrenerem(filip,{org,zawodnik:kasia,trener:filip})
  app.g.udzielZgody(kasia,{org,odbiorca:filip,zakresy:['plan','treningi','bol','odczucia'],tekst:'proba-zgody'})

  // Zimna kopia utworzona przed pierwszym dostępem, bez importu starszej sesji.
  await app.stop()
  const src=dir+'/db',dst=dir+'/restored'
  cpSync(src,dst,{recursive:true})
  const files=readdirSync(dst).filter(f=>f.endsWith('.sqlite'))
  assert.ok(files.length>=5)
  for(const name of files){
    const sha256=d=>createHash('sha256').update(readFileSync(d+'/'+name)).digest('hex')
    assert.equal(sha256(src),sha256(dst))
    const db=new DatabaseSync(dst+'/'+name,{readOnly:true})
    assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok')
    db.close()
  }
  app=await gospodarz({tryb:'proba',commit:sha,offline:false,katalog:dst,kopie:dir+'/kopie',logowanie:{wydawca,klucz:w.kluczPubliczny},pisz(){}})
  origin='http://127.0.0.1:'+app.port
  for(const signin of again)await signin()
  rmSync(src,{recursive:true})
  console.log('PASS • odtworzenie i ponowne logowanie, bazy',files.length)
  assert.equal((await login('trzecia@example.test',osoby[0].haslo)).status,400)
  assert.equal((await post(wydawca+'/signup',{email:'trzecia@example.test',password:osoby[0].haslo})).status,422)
  assert.equal((await fetch(origin)).status,200)
  console.log('PASS • strona, dwie tożsamości One, odmowa trzeciej i rejestracji u wystawcy')
  if(!test && process.argv[2]!=='--probe'){
    console.log(origin)
    for(const p of osoby)console.log(p.email,p.haslo)
    let last
    const code=()=>{const v=totp(osoby[0].totp,Date.now());if(last!==v){last=v;console.log('Kod Filipa',v)}}
    code();setInterval(code,1000).unref()
  }
  const watch=setInterval(()=>{
    const fs=statfsSync('/tmp')
    if(fs.bavail*fs.bsize<32*2**20||fs.ffree<256){
      console.error('STOP • mało miejsca lub inodów')
      stop(1)
    }
  },2000)
  watch.unref()
  setTimeout(()=>stop(0),test||process.argv[2]==='--probe'?1500:890000)
}catch(e){console.error(e.name,e.code??'',e.stack?.split('\n').filter(l=>l.includes('pilot.mjs')).at(-1));await stop(1)}
