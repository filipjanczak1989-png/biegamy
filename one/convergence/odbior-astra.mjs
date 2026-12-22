import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {swiat} from './swiat-fit.mjs'
import {dane} from '../dane.mjs'

test('A25 A30 A26 • Chrome, zakres danych, powrót do profilu i archiwum',{timeout:100000},async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wzorzec:dane}})
  const {s}=x
  const wl=await x.wejdz('ewa','wlasciciel')
  await s.termin(wl,[],{nazwa:'Poranny trening',za:1})
  x.czas(Date.parse('2026-12-26T17:00:00Z'))
  const id=await x.wejdz('ania')
  assert.equal(await x.st('importuj',{},id),403)
  assert.deepEqual((await x.dziennik(id)).wpisy,[])
  const dir=mkdtempSync(join(tmpdir(),'one-odbior-'))
  console.log(dir)
  const chrome=spawn(process.env.BM_CHROMIUM||join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'),
    ['--headless=new','--remote-debugging-pipe','--no-first-run','--disable-sync','--disable-background-networking',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--user-data-dir='+dir,'about:blank'],
    {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']})
  let nr=0,buf='',sesja
  const w=new Map()
  chrome.stdio[4].setEncoding('utf8').on('data',d=>{
    buf+=d
    let i
    while((i=buf.indexOf('\0'))>=0){
      const r=JSON.parse(buf.slice(0,i))
      buf=buf.slice(i+1)
      w.get(r.id)?.(r)
    }
  })
  function cdp(method,params={},sessionId=sesja){
    return new Promise((ok,fail)=>{
      const id=++nr
      const timer=setTimeout(()=>{w.delete(id);fail(Error(method))},18000)
      w.set(id,r=>{w.delete(id);clearTimeout(timer);r.error?fail(Error(method)):ok(r.result)})
      chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId:sessionId??undefined})+'\0')
    })
  }
  t.after(()=>cdp('Browser.close',{},null))
  let targetInfos=[]
  for(let i=0;i<30&&!targetInfos.some(t=>t.type==='page');i++){
    await wait(100)
    targetInfos=(await cdp('Target.getTargets')).targetInfos
  }
  sesja=(await cdp('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true})).sessionId
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1})
  async function js(expression){
    const r=await cdp('Runtime.evaluate',{expression,returnByValue:true})
    if(r.exceptionDetails)throw Error('Błąd skryptu strony')
    return r.result.value
  }
  async function czekaj(expr){
    console.log(expr.slice(0,55))
    for(let i=0;i<80;i++){await wait(150);if(await js(expr))return}
    throw Error(expr+' • '+await js('document.body.innerText.slice(0,120)'))
  }
  async function otworz(token){
    await cdp('Page.navigate',{url:s.adres()+'/odbior'})
    await czekaj("location.pathname==='/odbior' && document.readyState==='complete'")
    await js("sessionStorage.setItem('one-wejscie',"+JSON.stringify(token)+")")
    await cdp('Page.navigate',{url:s.adres()+'/'})
    await czekaj("document.querySelector('main h1') && document.querySelector('main').ariaBusy==='false'")
  }
  const foto=async nazwa=>writeFileSync(join(dir,nazwa+'.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))
  await otworz(id)
  assert.equal(await js("document.documentElement.hasAttribute('data-beta')&&!/Dane testowe|Panel testowy/.test(document.body.innerText)"),true)
  await js("[...document.querySelectorAll('button')].find(x=>x.textContent==='Profil').click()")
  await czekaj("[...document.querySelectorAll('label')].some(l=>l.textContent.includes('Moja nazwa'))")
  await js(`window.pole=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Moja nazwa')).querySelector('input')
    pole.value='Niezapisana próba'
    window.zaslon=x=>{Object.defineProperty(document,'hidden',{value:x,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}
    zaslon(true)`)
  const widac="getComputedStyle(document.querySelector('main')).visibility==='visible'"
  assert.equal(await js(widac),false)
  await js('zaslon(false)')
  await czekaj(widac)
  assert.equal(await js("pole.isConnected&&pole.value"),'Niezapisana próba')
  assert.equal(await js("document.querySelector('header select').clientWidth>=330"),true)
  await foto('profil')
  await js('zaslon(true)')
  await s.ok('wyjdz',{},id)
  await js('zaslon(false)')
  await czekaj('!pole.isConnected')
  assert.equal(await x.st('wlasne',{},id),401)
  await otworz(await x.wejdz('ewa','wlasciciel'))
  await czekaj("document.body.innerText.includes('Archiwum terminów (1)')")
  await js("[...document.querySelectorAll('summary')].find(x=>x.textContent.includes('Archiwum terminów')).click()")
  await czekaj("document.body.innerText.includes('Termin minął')")
  await js("document.querySelector('details[open]').scrollIntoView()")
  await foto('archiwum')
})
