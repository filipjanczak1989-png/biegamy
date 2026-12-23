import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {centrum} from './centrum.mjs'
import {laboratorium,sprawdz,sha,atletaSha,atleta2Sha,atleta3Sha,tydzienSha} from './rc2.mjs'
test('RC2 • tylko czysta nominacja',async()=>{
  await assert.rejects(sprawdz(process.cwd()))
  await sprawdz()
})
for(const wersja of ['rc2','atleta','atleta2','atleta3','tydzien'])test(wersja+' • Centrum, autoryzacja jednorazowa i konteksty konta demo',{timeout:90000},async t=>{
  const profil=mkdtempSync(join(tmpdir(),'one-rc2-'))
  console.log(profil)
  const lab=laboratorium(profil,true,['atleta2','atleta3','tydzien'].includes(wersja)?wersja:wersja==='atleta')
  const c=await centrum(wersja==='rc2'?{profil,lab}:{profil,[wersja]:lab})
  t.after(()=>c.zamknij())
  const html=await (await fetch(c.adres)).text()
  assert.ok(html.includes('id="'+wersja+'"'))
  const token=html.match(/name="sesja" content="(.*?)"/)[1]
  function start(origin){
    return fetch(c.adres+'/'+wersja,{method:'POST',headers:{Origin:origin,'X-Centrum':token,'X-Rev':'0'}})
  }
  assert.equal((await start('https://example.invalid')).status,403)
  for(const [kod,t,rev] of [[403,'zly','0'],[409,token,'1']]){
    const odp=await fetch(c.adres+'/'+wersja,{method:'POST',headers:{Origin:c.adres,'X-Centrum':t,'X-Rev':rev}})
    assert.equal(odp.status,kod)
    assert.equal(lab.dziala(),false)
  }
  const r=await start(c.adres)
  assert.equal(r.status,200)
  const okno=await lab.otworz()
  const {cdp,js}=okno
  t.after(()=>cdp('Browser.close',{},null))
  const s=await r.json()
  assert.equal(s[wersja].sha,wersja==='tydzien'?tydzienSha:wersja==='atleta3'?atleta3Sha:wersja==='atleta2'?atleta2Sha:wersja==='atleta'?atletaSha:sha)
  assert.ok(s[wersja].dziala)
  if(wersja==='tydzien'){
    assert.equal(s.tydzien.sha,'827e8972903b868a3112d0ba1c2743fa49c2d5d1')
    assert.equal(s.atleta3.sha,'f93149603160838ddf00e5c086bc0d44db98e6d4')
    assert.equal(s.world2.dziala,false)
    assert.equal(lab.zegarek(),false)
  }
  if(wersja==='atleta3'){
    assert.equal(lab.zegarek(),false)
    assert.equal(s.atleta2.sha,'f25ef11e8588801380e1c3efa0e6d0565962db58')
    assert.equal(s.world2.dziala,false)
  }
  for(const id of ['rc2','atleta','atleta2','atleta3','tydzien'])if(id!==wersja)assert.equal(s[id].dziala,false)
  assert.equal(await lab.otworz(),okno)
  for(const [i,nazwa] of ['Trener','Właściciel','Zawodnik'].entries()){
    if(i)await js("(()=>{const e=document.querySelector('header select');e.selectedIndex="+i+";e.dispatchEvent(new Event('change'))})()")
    let tekst=''
    for(let j=0;j<60;j++){
      await wait(200)
      tekst=await js("document.querySelector('main').innerText")
      if(tekst.toLowerCase().includes(nazwa.toLowerCase())&&tekst.length>70)break
    }
    console.log(tekst.slice(0,100))
    assert.ok(tekst.toLowerCase().includes(nazwa.toLowerCase()))
    assert.ok(tekst.length>70)
    writeFileSync(join(profil,i+'.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))
  }
})
