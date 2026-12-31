import './offline.mjs'
import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {randomUUID,randomBytes} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir=process.argv[2],ttl=Number(process.argv[3])
assert.equal(process.version,'v24.12.0')
assert.ok(ttl>=10&&ttl<=3600)
const sha=readFileSync('RELEASE','utf8').trim()
const first=!existsSync(dir+'/accounts')
const moduleOne=name=>import(pathToFileURL(resolve('one',name)))
const {wydawcaProbny,nowySekret,totp}=await moduleOne('convergence/wydawca-probny.mjs')
const {gospodarz}=await moduleOne('hosting/gospodarz.mjs')
const osoby=first?['Filip','Kasia'].map(nazwa=>({id:randomUUID(),email:nazwa.toLowerCase()+'@example.test',nazwa,rola:'zawodnik',haslo:randomBytes(12).toString('hex')}))
:JSON.parse(readFileSync(dir+'/accounts'))
if(first)writeFileSync(dir+'/accounts',JSON.stringify(osoby),{mode:0o600,flag:'wx'})
let origin,app,closing=false
const w=wydawcaProbny(osoby,{dozwolone:o=>o===origin})
const wydawca=await w.start()
async function stop(code){
  if(closing)return
  closing=true
  setTimeout(()=>process.exit(2),4000).unref()
  await app?.stop()
  await w.zamknij()
  if(code===0)writeFileSync(dir+'/clean','ok',{flush:true})

  process.exit(code)
}
for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>stop(0))
try {
  app=await gospodarz({tryb:'proba',wieslaw:false,wylaczone:['czeslaw-rozmowa','czeslaw-next','czeslaw-prowadzenie','studio-os-silownia'],commit:sha,offline:false,katalog:dir+'/db',kopie:dir+'/kopie',logowanie:{wydawca,klucz:w.kluczPubliczny},pisz(){}})
  origin='http://127.0.0.1:'+app.port
  const post=(url,data)=>fetch(url,{method:'POST',headers:{origin,apikey:w.kluczPubliczny,'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(60000)})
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
    const a=await wejdz(first?'zarejestruj':'zaloguj')
    assert.ok(a.konto && (await wejdz('zaloguj')).zeton)
    konta.add(a.konto)
    again.push(async()=>{const v=await wejdz('zaloguj');assert.ok(v.zeton);assert.equal(v.konto,a.konto)})
  }
  assert.equal(konta.size,2)
  const [filip,kasia]=[...konta],org='pilot'
  if(first){
  app.g.zalozOrganizacje(filip,{id:org,nazwa:'Klub laboratoryjny',trener:true})
  for(const konto of konta)app.g.nadajRole(filip,{org,konto,rola:'zawodnik'})
  app.g.polaczZTrenerem(filip,{org,zawodnik:kasia,trener:filip})
  app.g.udzielZgody(kasia,{org,odbiorca:filip,zakresy:['plan','treningi','bol','odczucia'],tekst:'proba-zgody'})


  }
  assert.equal((await login('trzecia@example.test',osoby[0].haslo)).status,400)
  assert.equal((await post(wydawca+'/signup',{email:'trzecia@example.test',password:osoby[0].haslo})).status,422)
  assert.equal((await fetch(origin)).status,200)
  for(const typ of ['czeslawStart','czeslaw','czeslawPamiec'])assert.equal((await post(origin+'/v1',{typ,q:{}})).status,503)
  writeFileSync(dir+'/ready.tmp',JSON.stringify({pid:process.pid,origin,health:app.zdrowie,sha,ai:false,accounts:konta.size}),{mode:0o600})
  renameSync(dir+'/ready.tmp',dir+'/ready')
  setTimeout(()=>stop(0),ttl*1000)
}catch(e){console.error(e.name,e.code??'',e.stack?.split('\n').filter(l=>l.includes('run.mjs')).at(-1));await stop(1)}
