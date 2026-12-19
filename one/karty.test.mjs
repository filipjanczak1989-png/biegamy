import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {join} from 'node:path'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {serwer} from './serwer.mjs'
import {klub} from './klub.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

async function uruchom(dir){
  const stan=seriaSQLite(join(dir,'seria.db'))
  const s=serwer(null,stan,undefined,undefined,klub(join(dir,'klub.db'))).listen(0,'127.0.0.1')
  await once(s,'listening')
  const origin='http://127.0.0.1:'+s.address().port
  return {
    async api(typ,sesja,q={},rewizja=0,kod=200){
      const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},
        body:JSON.stringify({typ,sesja,q,rewizja})})
      assert.equal(r.status,kod,typ+' • '+r.status)
      return r.json()
    },
    async stop(){
      s.close()
      s.closeAllConnections()
      await once(s,'close')
      stan.zamknij()
    }
  }
}

test('niezależne karty po odwołaniu i odnowieniu zgody nie wykonują wcześniejszych zapisów',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-karty-'))
  let serwis=await uruchom(dir)
  t.after(async()=>{await serwis.stop();rmSync(dir,{recursive:true})})
  const {api}=serwis
  const a=await api('demo',null,{konto:'b2'})
  const b=await api('demo',null,{konto:'b2'})
  const trener=await api('demo',null,{konto:'demo'})
  const cel={cel:'b2'}
  const wpis={...cel,klucz:'a'.repeat(32),wybor:1}
  await api('wiadomosc',trener,wpis)
  await api('zgoda',a,{tak:false})
  assert.equal((await api('kontekst',b)).rewizja,1)
  await api('skrzynka',trener,cel,1,403)
  await api('zgoda',b,{tak:true},0,409)
  await api('zgoda',a,{tak:true},1)
  await api('wiadomosc',trener,{...wpis,klucz:'b'.repeat(32)},0,409)
  await api('przeczytano',b,{nr:1},0,409)
  await api('wiadomosc',trener,wpis,null,409)
  const lista=await api('skrzynka',b,{},2)
  assert.equal(lista.wiadomosci.length,1)
  assert.ok(lista.wiadomosci[0].nowa)
  const obca=await api('zmien',trener,{org:'fit',rola:'klub'})
  await api('skrzynka',trener,cel,2,401)
  await api('skrzynka',obca,cel,0,403)
  await api('zmien',obca,{org:'fit',rola:'wlasciciel'},0,403)
  await api('zgoda',a,{tak:false},2)
  await serwis.stop()
  serwis=await uruchom(dir)
  const nowa=serwis.api
  await nowa('kontekst',b,{},0,401)
  const c=await nowa('demo',null,{konto:'demo'})
  await nowa('skrzynka',c,cel,0,403)
  const d=await nowa('demo',null,{konto:'b2'})
  assert.equal((await nowa('wlasne',d)).zgoda,false)
  await nowa('zgoda',d,{tak:true})
  const historia=await nowa('skrzynka',c,cel,1)
  assert.equal(historia.wiadomosci.length,1)
  assert.equal(historia.wiadomosci[0].tekst,lista.wiadomosci[0].tekst)
})
