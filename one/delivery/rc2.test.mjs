import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {centrum} from './centrum.mjs'
import {laboratorium,sprawdz,sha,atletaSha,atleta2Sha,atleta3Sha,tydzienSha,rc3Sha,wyborSha,wspolneSha,poprzednieSha} from './rc2.mjs'
test('RC2 • tylko czysta nominacja',async()=>{
  await assert.rejects(sprawdz(process.cwd()))
  await sprawdz()
})
for(const wersja of ['rc2','atleta','atleta2','atleta3','tydzien','rc3','wybor','wspolne'])test(wersja+' • Centrum, autoryzacja jednorazowa i konteksty konta demo',{timeout:wersja==='wspolne'?400000:90000},async t=>{
  const profil=mkdtempSync(join(tmpdir(),'one-rc2-'))
  console.log(profil)
  const lab=laboratorium(profil,true,['atleta2','atleta3','tydzien','rc3','wybor','wspolne'].includes(wersja)?wersja:wersja==='atleta')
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
  assert.equal(s[wersja].sha,wersja==='wspolne'?wspolneSha:wersja==='wybor'?wyborSha:wersja==='rc3'?rc3Sha:wersja==='tydzien'?tydzienSha:wersja==='atleta3'?atleta3Sha:wersja==='atleta2'?atleta2Sha:wersja==='atleta'?atletaSha:sha)
  assert.ok(s[wersja].dziala)
  if(['wybor','rc3'].includes(wersja)){
    assert.equal(s.rc3.sha,'30755e3e196acd20b1cb3954a8e95dbf554c2ff0')
    assert.equal(s.wybor.sha,'2792ae535ddd858514b2d6165668df8f2da09552')
    assert.equal(s.tydzien.sha,'827e8972903b868a3112d0ba1c2743fa49c2d5d1')
    assert.equal(s.world2.dziala,false)
    assert.equal(lab.zegarek(),false)
  }
  // Wspólne wydanie otwiera się pytaniem o osobę, bez kodu i hasła, i pokazuje ekrany Bety, a nie starsze ekrany laboratorium.
  if(wersja==='wspolne'){
    assert.match(await js("document.body.innerText"),/Kim dziś jesteś\?/i)
    await okno.osoba('Filip','Trener')
  }
  if(wersja==='wspolne')assert.deepEqual(await js("[document.documentElement.hasAttribute('data-beta'),document.querySelector('header').innerText.toLowerCase().includes('laboratorium')]"),[true,true])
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
  for(const id of ['rc2','atleta','atleta2','atleta3','tydzien','rc3','wybor','wspolne'])if(id!==wersja)assert.equal(s[id].dziala,false)
  assert.equal(await lab.otworz(),okno)
  for(const [i,nazwa] of ['Trener','Właściciel','Zawodnik'].entries()){
    const gotowy="!!document.querySelector('nav:not([inert])')&&!!document.querySelector('main:not([inert])')&&!document.querySelector('header select')?.closest('[inert]')"
    for(let j=0;j<100&&!await js(gotowy);j++)await wait(150)
    assert.ok(await js(gotowy),'Gotowość przed zmianą roli na '+nazwa)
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
// To, co Dyrektor klika naprawdę: jeden główny przycisk, duże studio i powrót. Każde ma własną bazę i własne okno, więc mogą stać otwarte obok siebie.
test('trzy przyciski • BiegaMy One, duże studio i poprzednie wydanie działają naraz i nie mieszają ludzi',{timeout:900000},async t=>{
  const profil=mkdtempSync(join(tmpdir(),'one-trzy-')),laby=Object.fromEntries(['wspolne','flagship','poprzednie'].map(w=>[w,laboratorium(profil,true,w)]))
  const c=await centrum({profil,...laby})
  t.after(()=>c.zamknij())
  const html=await (await fetch(c.adres)).text(),token=html.match(/name="sesja" content="(.*?)"/)[1]
  // Najpierw to, co widzi człowiek: jeden wielki przycisk, a pod nim reszta.
  assert.match(html,/<button class="glowny wielki" id="wspolne">BiegaMy One — URUCHOM<\/button>/)
  assert.equal(html.match(/class="glowny wielki"/g).length,1)
  const klik=w=>fetch(c.adres+'/'+w,{method:'POST',headers:{Origin:c.adres,'X-Centrum':token,'X-Rev':'0'}}),okna={},wejscie={}
  for(const w of ['wspolne','flagship','poprzednie']){
    const r=await klik(w)
    assert.equal(r.status,200,w)
    assert.equal((await r.json())[w].dziala,true,w)
    okna[w]=await laby[w].otworz()
    t.after(()=>okna[w].cdp('Browser.close',{},null).catch(()=>{}))
    for(let i=0;i<60&&!/kim dziś jesteś/i.test(wejscie[w]??'');i++){await wait(250);wejscie[w]=await okna[w].js('document.body.innerText')}
  }
  for(const w of ['wspolne','poprzednie'])assert.match(wejscie[w],/filip/i,w)
  assert.match(wejscie.flagship,/flora świetlik/i)
  assert.doesNotMatch(wejscie.flagship,/filip/i)
  const adresy=await Promise.all(Object.values(okna).map(o=>o.js('location.origin')))
  assert.equal(new Set(adresy).size,3,'trzy osobne serwery')
  const s=await (await klik('wspolne')).json()
  assert.deepEqual([s.wspolne.dziala,s.flagship.dziala,s.poprzednie.dziala],[true,true,true])
  assert.deepEqual([s.wspolne.sha,s.poprzednie.sha],[wspolneSha,poprzednieSha])
  // Zegarek ma jeden port, więc dostaje go to wydanie, które stanęło pierwsze.
  assert.deepEqual([s.wspolne.zegarek,s.poprzednie.zegarek],[true,false])
  for(const w of Object.keys(okna))writeFileSync(join(profil,w+'.png'),Buffer.from((await okna[w].cdp('Page.captureScreenshot')).data,'base64'))
  // Paczka diagnostyczna: wersje i błędy, bez ludzi.
  const p=(await (await klik('paczka')).json()).paczka
  assert.match(p.nazwa,/\.json$/)
  assert.doesNotMatch(p.tresc,/filip|jarzębina|flora|świetlik|haslo|token/i)
})
