import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,generateKeyPairSync,sign} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {dostawcaBiegaMy,zrodloKluczy}=await modul('genesis/dostawca-biegamy')
const {sesje}=await modul('genesis/uwierzytelnienie')
const {genesis}=await modul('genesis/genesis')
const {srodowisko}=await modul('convergence/srodowisko')
function proba(){
  let czas=Date.UTC(2026,11,22),awaria=false
  const zegar=()=>czas,iss='http://127.0.0.1:19876/auth/v1',sub=randomUUID()
  const para=kid=>{
    const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'})
    const kod=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
    return {jwk:{...publicKey.export({format:'jwk'}),kid,alg:'ES256'},jwt:(zmiany={})=>{
      const t=czas/1000
      const msg=kod({alg:'ES256',kid})+'.'+kod({iss,sub,aud:'authenticated',role:'authenticated',aal:'aal1',iat:t,exp:t+600,jti:randomUUID(),...zmiany})
      return msg+'.'+sign('sha256',Buffer.from(msg),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')
    }}
  }
  const a=para('a'),b=para('b')
  let keys=[a.jwk]
  const zrodlo=zrodloKluczy({zegar,co:2000,odstep:1000,maksWiek:5000,pobierz:async()=>{
    if(awaria)throw Error('offline')
    return {keys}
  }})
  const d=dostawcaBiegaMy({wydawca:iss,laboratorium:true,zrodlo,zegar})
  return {a,b,zegar,d,zrodlo,para,tick:n=>czas+=n,zmien:k=>keys=k,offline:()=>awaria=true}
}
test('JWT • podpis, ważność, wydawca, odbiorca, rotacja i niedostępność JWKS',async()=>{
  const {a,b,zegar,d,zrodlo,para,tick,zmien,offline}=proba()
  await zrodlo.odswiez()
  assert.ok(d.sprawdz(a.jwt()))
  for(const jwt of [para('a').jwt(),a.jwt({exp:zegar()/1000}),a.jwt({iss:'http://127.0.0.1:1/auth/v1'}),a.jwt({aud:'inne'}),b.jwt()])assert.equal(d.sprawdz(jwt),null)
  zmien([a.jwk,b.jwk]);await zrodlo.odswiez()
  assert.ok(d.sprawdz(a.jwt())&&d.sprawdz(b.jwt()))
  zmien([b.jwk]);await zrodlo.odswiez()
  assert.equal(d.sprawdz(a.jwt()),null)
  offline()
  assert.equal(await zrodlo.odswiez(),false)
  assert.ok(d.sprawdz(b.jwt()))
  tick(6000)
  assert.equal(d.sprawdz(b.jwt()),null)
})
test('Genesis • ponowienie dowodu, wylogowanie, druga rola i ograniczenie jednego konta',async t=>{
  const {a,zegar,d,zrodlo}=proba()
  await zrodlo.odswiez()
  const g=genesis(':memory:')
  t.after(()=>g.zamknij())
  const s=sesje(g,{zegar,dostawcy:[d],limit:12}),q=(dane={})=>({dostawca:'biegamy',dowod:a.jwt(dane)})
  const p=q(),r=s.zarejestruj({...p,nazwa:'QA Filip'})
  assert.throws(()=>s.zaloguj(p),{kod:401})
  assert.equal(s.dopuszczaRole(r.sesja,'trener'),false)
  assert.equal(s.dopuszczaRole(r.sesja,'zawodnik'),true)
  const silna=s.zaloguj(q({aal:'aal2'})).sesja
  assert.ok(s.dopuszczaRole(silna,'trener'))
  s.wyloguj(silna)
  assert.throws(()=>s.sprawdz(silna),{kod:401})
  for(let i=0;i<15;i++)s.zaloguj(q())
  assert.throws(()=>s.sprawdz(r.sesja),{kod:401})
  const inny=s.zarejestruj({...q({sub:randomUUID()}),nazwa:'QA Druga'})
  assert.notEqual(s.sprawdz(inny.sesja).konto,r.konto)
})
test('HTTP • numer z serwera, równoległe logowania, ponowienie i niezależność kont',async t=>{
  const s=srodowisko(t,{docelowy:true});await s.start()
  const p={typ:'zarejestruj',dostawca:'test',nazwa:'QA Nowa',dowod:s.dowod('nowa')}
  assert.equal((await s.wejscie({...p,id:'narzucony'})).s,400)
  const r=await s.wejscie(p)
  assert.equal(r.s,200)
  assert.match(r.j.konto,/^k[a-z0-9]{12}$/)
  const wspolny={typ:'zaloguj',dostawca:'test',dowod:s.dowod('nowa')}
  assert.deepEqual((await Promise.all([s.wejscie(wspolny),s.wejscie(wspolny)])).map(x=>x.s).sort(),[200,401])
  const karty=await Promise.all(Array.from({length:14},()=>s.zetonDla('nowa')))
  const stany=await Promise.all(karty.map(zeton=>s.wejscie({typ:'ja',zeton})))
  assert.equal(stany.filter(x=>x.s===200).length,10)
  assert.equal(stany.filter(x=>x.s===401).length,4)
  assert.equal((await s.wejscie({...p,dowod:s.dowod('inna')})).s,200)
})
