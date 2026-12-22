import {pakiet} from './pakiet.mjs'
import {nasluch,serwer} from './serwer.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'

const tmp=mkdtempSync(join(tmpdir(),'one-pwa-'))
console.log(tmp)
const v1=join(tmp,'v1'),v2=join(tmp,'v2')
const a=pakiet(v1),b=pakiet(v2)
assert.equal(a.wersja,b.wersja)
// Zmiana tylko kodu workera wystarcza do próby cyklu instalacji.
const sw=join(v2,'sw.js')
writeFileSync(sw,readFileSync(sw,'utf8').replace(b.wersja,'0000000000000002'))
let http=serwer(v1)
const port=await nasluch(http,0),url='http://127.0.0.1:'+port+'/'
const chrome=spawn(process.env.BM_CHROMIUM??'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-first-run','--disable-sync','--disable-background-networking','--disable-extensions',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-pipe','--user-data-dir='+join(tmp,'profil'),'about:blank'
],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
const koniec=once(chrome,'close')
const pytania=new Map()
const aktywne=new Set()
let buf='',id=0,sid
chrome.stdio[4].setEncoding('utf8').on('data',d=>{
  buf+=d
  while(buf.includes('\0')){
    const i=buf.indexOf('\0'),r=JSON.parse(buf.slice(0,i))
    buf=buf.slice(i+1)
    if(r.method==='ServiceWorker.workerVersionUpdated')for(const v of r.params.versions){
      if(v.status==='activated'&&v.scriptURL===url+'sw.js')aktywne.add(v.versionId)
    }
    if(r.method==='Runtime.exceptionThrown')console.log(r.params.exceptionDetails.exception?.description)
    pytania.get(r.id)?.(r)
    pytania.delete(r.id)
  }
})
function cdp(method,params={},sessionId=sid){
  return new Promise((ok,fail)=>{
    const nr=++id
    const limit=setTimeout(()=>fail(Error(method)),15000)
    pytania.set(nr,r=>{clearTimeout(limit);r.error?fail(Error(JSON.stringify(r.error))):ok(r.result)})
    chrome.stdio[3].write(JSON.stringify({id:nr,sessionId:sessionId??undefined,method,params})+'\0')
  })
}
async function js(expression){
  const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,userGesture:true,awaitPromise:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description)
  return r.result.value
}
async function az(w){
  for(let i=0;i<100;i++){if(await js(w))return;await wait(100)}
  throw Error(w+' '+await js('document.body.innerText.slice(0,400)'))
}
async function karta(){
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'},null)
  sid=(await cdp('Target.attachToTarget',{targetId,flatten:true},null)).sessionId
  await cdp('Runtime.enable')
  await cdp('Page.enable')
  await cdp('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:1,mobile:true})
  await cdp('Page.navigate',{url})
  await az("document.querySelector('main h1')?.textContent==='Mój dzień'")
  return targetId
}
async function restart(dir){
  if(http.listening)await new Promise(ok=>{http.close(ok);http.closeAllConnections()})
  http=serwer(dir)
  await nasluch(http,port)
}
async function foto(n){writeFileSync(join(tmp,n+'.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))}
try{
  console.log('Chrome',(await cdp('Browser.getVersion')).product)
  const targets=await cdp('Target.getTargets')
  const nadzor=(await cdp('Target.attachToTarget',{targetId:targets.targetInfos.find(t=>t.type==='page').targetId,flatten:true})).sessionId
  await cdp('ServiceWorker.enable',{},nadzor)
  const tab=await karta()
  await az("document.querySelector('#gotowosc')?.textContent==='Dostępna offline' && !!navigator.serviceWorker.controller")
  await foto('telefon')
  assert.equal(await js('document.documentElement.scrollWidth'),360)
  const {errors}=await cdp('Page.getAppManifest')
  assert.deepEqual(errors,[])
  const wynik=await cdp('Page.getInstallabilityErrors')
  console.log(wynik)
  assert.deepEqual(wynik.installabilityErrors,[])
  console.log('IndexedDB');const kod=await js("import('/lokalnie.mjs').then(m=>m.lokalnie('probaZapisu',true))")
  assert.ok(kod)
  console.log('Cache');const cache=await js("caches.keys().then(async l=>(await (await caches.open(l[0])).keys()).map(r=>new URL(r.url).pathname))")
  assert.equal(cache.length,a.lista.length-1)
  assert.ok(!cache.includes('/v1'))
  if(http.listening)await new Promise(ok=>{http.close(ok);http.closeAllConnections()})
  console.log('Offline');await cdp('Page.reload')
  await wait(600)
  await az("document.querySelector('main h1')?.textContent==='Mój dzień'")
  await js("document.querySelector('main .glowny').click()")
  await az("document.querySelector('.prowadzenie .glowny:enabled')")
  await js("document.querySelector('.prowadzenie .glowny').click()")
  await az("document.body.innerText.includes('Zakończ i zachowaj postęp')")
  await js("[...document.querySelectorAll('button')].find(x=>x.textContent.startsWith('Zakończ i zachowaj')).click()")
  await az("document.body.innerText.includes('1/16')")
  await js("document.querySelector('.dol button:last-child').click()")
  await az("document.querySelector('.zapis summary')")
  await js("document.querySelector('.zapis summary').click()")
  await az('document.body.innerText.includes('+JSON.stringify(kod)+')')
  await foto('historia')
  console.log('Offline, zapis i historia OK')
  const styl=join(v2,'styl.css'),oryginal=readFileSync(styl)
  writeFileSync(styl,'/* niepełny pakiet */')
  await restart(v2)
  await js("document.querySelector('#sprawdz').click()")
  await az("document.querySelector('#aktualizacja').innerText.includes('kompletnej')")
  assert.deepEqual(await js('caches.keys()'),['bm-one-demo-v1-'+a.wersja])
  writeFileSync(styl,oryginal)
  await restart(v2)
  await js("document.querySelector('#sprawdz').click()")
  await az("document.body.innerText.includes('Nowa wersja')")
  await foto('aktualizacja')
  assert.equal(await js("caches.keys().then(l=>l.length)"),2)
  await cdp('Target.closeTarget',{targetId:tab},null)
  for(let i=0;i<200&&aktywne.size<2;i++)await wait(100)
  assert.equal(aktywne.size,2,'Oczekiwanie na aktywację drugiej wersji po zamknięciu karty')
  await karta()
  await az("caches.keys().then(l=>l.length===1 && l[0].endsWith('0000000000000002'))")
  assert.equal(await js("import('/lokalnie.mjs').then(m=>m.lokalnie('probaZapisu'))"),kod)
  await az("document.body.innerText.includes('1/16')")
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:840,deviceScaleFactor:1,mobile:false})
  await foto('komputer')
  console.log('Odmowa uszkodzonej wersji, komunikat, aktywacja i zachowanie danych OK')
}finally{
  console.log('Koniec');await cdp('Browser.close',{},null).catch(()=>{})
  chrome.stdio[3].end()
  await koniec
  http.close();http.closeAllConnections()
}
