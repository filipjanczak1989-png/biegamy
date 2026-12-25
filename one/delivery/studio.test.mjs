import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {centrum} from './centrum.mjs'
import {laboratorium,sprawdz,wspolneSha} from './rc2.mjs'
const profil=()=>mkdtempSync(join(tmpdir(),'bm-studio-'))
test('Niepełny checkout nie uruchamia serwera',async()=>{
  await assert.rejects(sprawdz(profil(),wspolneSha),{code:'NIEPELNE'})
})
test('Studio używa wspólnej blokady, sesji i rewizji',async t=>{
  const proby=[]
  const wspolne={dziala:()=>false,zegarek:()=>false,otworz:async cel=>{proby.push(cel);throw Error('próba')}}
  const c=await centrum({profil:profil(),wspolne})
  t.after(()=>c.zamknij())
  const token=(await (await fetch(c.adres)).text()).match(/name="sesja" content="(.*?)"/)[1]
  const start=(id,origin=c.adres,s=token,rev='0')=>fetch(c.adres+'/'+id,{method:'POST',headers:{Origin:origin,'X-Centrum':s,'X-Rev':rev}}).then(r=>r.status)
  assert.equal(await start('next','https://example.invalid'),403)
  assert.equal(await start('recepcja',c.adres,'x'),403)
  assert.equal(await start('stanowiska',c.adres,token,'99'),409)
  assert.equal(await start('podcast'),422)
  assert.equal(await start('next'),423)
  assert.equal(await start('wspolne'),423)
  assert.deepEqual(proby,['podcast'])
})
for(const cel of ['stanowiska','podcast','recepcja','next','lustro']){
  test('Chrome studio '+cel,{skip:process.env.BM_STUDIO!=='1'},async t=>{
    const dir=profil()
    const lab=laboratorium(dir,true,'wspolne')
    const w=await lab.otworz(cel)
    if(cel==='lustro')await w.cdp('Emulation.setDeviceMetricsOverride',{width:1080,height:1920,deviceScaleFactor:1,mobile:false})
    t.after(async()=>{await w.cdp('Browser.close',{},null);await lab.zamkniete()})
    assert.equal(await lab.otworz(),w)
    console.log(dir,await w.js("document.querySelector('main').innerText.slice(0,100)"))
    writeFileSync(join(dir,'studio.png'),Buffer.from((await w.cdp('Page.captureScreenshot')).data,'base64'))
  })
}
