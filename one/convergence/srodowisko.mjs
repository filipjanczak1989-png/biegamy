import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {serwer} from '../serwer.mjs'
import {klub} from '../klub.mjs'
import {archiwum} from '../archiwum.mjs'
import {seriaSQLite} from '../seria-sqlite.mjs'
import {dane} from '../dane.mjs'
import {genesis} from '../genesis/genesis.mjs'
import {tozsamosc} from './tozsamosc.mjs'
import {przydzialProfili} from './profile.mjs'
import {wygaszanie} from './wygaszanie.mjs'

// Jeden proces HTTP z rzeczywistymi modułami i plikami SQLite w katalogu tymczasowym.
export function srodowisko(t,{tryby}={}){
  const dir=mkdtempSync(join(tmpdir(),'convergence-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  let http,origin,g
  async function start(przygotuj){
    g=genesis(join(dir,'genesis.sqlite'))
    przygotuj?.(g)
    const heritage=new DatabaseSync(join(dir,'heritage.sqlite'))
    const uslugi=klub(join(dir,'klub.sqlite'))
    const zapis=archiwum(join(dir,'proba.sqlite')),serie=seriaSQLite(join(dir,'serie.sqlite'))
    http=serwer(zapis,serie,undefined,undefined,uslugi,null,heritage,tozsamosc(g,dane,{numer:przydzialProfili(heritage),wygaszanie:wygaszanie(tryby)}))
    http.once('close',()=>{heritage.close();serie.zamknij();zapis.zamknij();g.zamknij()})
    http.listen(0,'127.0.0.1')
    await once(http,'listening')
    origin='http://127.0.0.1:'+http.address().port
    return g
  }
  async function stop(){
    http.closeAllConnections()
    http.close()
    await once(http,'close')
  }
  t.after(()=>http?.listening&&stop())
  async function surowe(typ,q,sesja,rewizja){
    const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
    let j=null
    try{j=await r.json()}catch{}
    return {s:r.status,j}
  }
  async function post(typ,q,sesja){
    const k=sesja?await surowe('kontekst',{},sesja):null
    return surowe(typ,q,sesja,k?.j?.rewizja)
  }
  const ok=async(...a)=>{
    const r=await post(...a)
    assert.equal(r.s,200,a[0]+' '+JSON.stringify(a[1])+' → '+r.s)
    return r.j
  }
  const her=(sesja,q)=>ok('heritage',q,sesja)
  const zaloguj=async(konto,org,rola)=>{
    const id=await ok('demo',{konto})
    const k=await ok('kontekst',{},id)
    return k.org===org&&k.rola===rola?id:ok('zmien',{org,rola},id)
  }
  return {start,stop,post,ok,her,zaloguj,surowe,katalog:dir,adres:()=>origin}
}

