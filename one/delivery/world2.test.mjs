import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {centrum} from './centrum.mjs'
import {laboratorium,worldSha,sha,atletaSha,atleta2Sha,sprawdz} from './rc2.mjs'
test('World 2.0 • własna kopia, logowanie i gra w Centrum',{timeout:90000},async t=>{
  const profil=mkdtempSync(join(tmpdir(),'one-world2-'))
  console.log(profil)
  const world2=laboratorium(profil,true,false,true)
  const c=await centrum({profil,world2,refs:async()=>[]})
  t.after(()=>c.zamknij())
  const html=await (await fetch(c.adres)).text()
  assert.match(html,/id="world2"/)
  const token=html.match(/name="sesja" content="(.*?)"/)[1]
  function start(origin){
    return fetch(c.adres+'/world2',{method:'POST',headers:{Origin:origin,'X-Centrum':token,'X-Rev':'0'}})
  }
  assert.equal((await start('https://example.invalid')).status,403)
  assert.equal(atleta2Sha,'f25ef11e8588801380e1c3efa0e6d0565962db58')
  assert.equal(worldSha,'c00d8326e68544cc50f4811eabca2ad1615c21a9')
  await assert.rejects(sprawdz(process.cwd(),worldSha),/Zmieniona kopia/)
  for(const [kod,t,rev] of [[403,'zly','0'],[409,token,'1']]){
    const odp=await fetch(c.adres+'/world2',{method:'POST',headers:{Origin:c.adres,'X-Centrum':t,'X-Rev':rev}})
    assert.equal(odp.status,kod)
    assert.equal(world2.dziala(),false)
  }
  const r=await start(c.adres)
  assert.equal(r.status,200)
  const okno=await world2.otworz()
  const {cdp}=okno
  t.after(()=>cdp('Browser.close',{},null))
  const s=await r.json()
  assert.equal(s.world2.sha,worldSha)
  assert.ok(s.world2.dziala)
  assert.equal(s.rc2.sha,sha)
  assert.equal(s.atleta.sha,atletaSha)
  assert.equal(s.atleta2.sha,atleta2Sha)
  assert.equal(s.atleta2.dziala,false)
  assert.equal(world2.zegarek(),false)
  assert.equal((await start(c.adres)).status,200)
  assert.ok(!s.rc2.dziala&&!s.atleta.dziala)
  assert.equal(await world2.otworz(),okno)
  let gotowa=false,ramka
  for(let i=0;i<60&&!gotowa;i++){
    await wait(300)
    if(!ramka){
      const cel=(await cdp('Target.getTargets',{},null)).targetInfos.find(t=>t.type==='iframe'&&t.url.includes('/world/'))
      if(cel)ramka=(await cdp('Target.attachToTarget',{targetId:cel.targetId,flatten:true},null)).sessionId
    }
    if(ramka){
      const {result}=await cdp('Runtime.evaluate',{expression:"!!document.querySelector('#start:enabled')",returnByValue:true},ramka)
      gotowa=result.value
      continue
    }
    const {frameTree}=await cdp('Page.getFrameTree')
    const gra=frameTree.childFrames?.find(f=>f.frame.url.includes('/world/'))
    if(!gra)continue
    const {executionContextId:contextId}=await cdp('Page.createIsolatedWorld',{frameId:gra.frame.id,worldName:'kontrola'})
    const {result}=await cdp('Runtime.evaluate',{contextId,expression:"!!document.querySelector('#start:enabled')",returnByValue:true})
    gotowa=result.value
  }
  writeFileSync(join(profil,'Centrum-World.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))
  assert.ok(gotowa)
})
