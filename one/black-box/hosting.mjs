import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync,mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {gospodarz}=await modul('hosting/gospodarz')
const {wydawcaProbny}=await modul('convergence/wydawca-probny')
test('Izolacja dwóch gniazd usługi oraz uprawnienia plików pod maską jednostki',async()=>{
  const unit=readFileSync('one/hosting/biegamy-one.service','utf8').split('\n')
  for(const linia of ['User=biegamy-one','UMask=0077','NoNewPrivileges=yes','CapabilityBoundingSet=','StateDirectoryMode=0700','ProtectSystem=strict'])assert.ok(unit.includes(linia),linia)
  const dir=mkdtempSync(join(tmpdir(),'black-host-')),katalog=join(dir,'bazy'),kopie=join(dir,'kopie')
  const idp=wydawcaProbny([],{dozwolone:()=>false})
  const log=[],maska=process.umask(0o077)
  let s
  try{
    const logowanie={wydawca:await idp.start(),klucz:idp.kluczPubliczny}
    s=await gospodarz({tryb:'proba',katalog,kopie,logowanie,commit:'a'.repeat(40),pisz:x=>log.push(x)})
    const nasluch=['tcp','tcp6'].flatMap(n=>readFileSync('/proc/net/'+n,'utf8').trim().split('\n').slice(1)
      .map(x=>x.trim().split(/\s+/)).filter(x=>x[3]==='0A').map(x=>x[1]))
    for(const port of [s.port,s.zdrowie]){
      const p=port.toString(16).toUpperCase().padStart(4,'0')
      assert.deepEqual(nasluch.filter(x=>x.endsWith(':'+p)),['0100007F:'+p])
    }
    await s.kopia()
    for(const folder of [katalog,kopie]){
      const files=readdirSync(folder,{recursive:true})
      assert.ok(files.length)
      for(const f of ['',...files])assert.equal(statSync(join(folder,f)).mode&0o077,0,f)
    }
    assert.ok(!JSON.stringify(log).includes(logowanie.klucz))
  }finally{
    await s?.stop()
    await idp.zamknij()
    process.umask(maska)
    rmSync(dir,{recursive:true,force:true})
  }
})
