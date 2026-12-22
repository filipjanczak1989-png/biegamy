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
const live=process.argv.includes('--live')
const a=pakiet(v1,live),b=pakiet(v2,live)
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
async function sprawdzLive(){
  const klik=async id=>js("document.getElementById('"+id+"').click()")
  const otworz=async()=>az("document.querySelector('#aktor #scena') && !document.querySelector('#wybor').hidden")
  await otworz()
  await foto('live')
  await js(`Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
    getVoices:()=>[{lang:'pl-PL',localService:true}],
    speak(u){window.ostatnia=u;u.onstart();u.onboundary()},
    cancel(){window.przerwano=true}
  }})
  window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
  document.querySelector('#glos').click();window.usta=document.querySelector('#aktor .cz-postac').dataset.usta`)
  assert.equal(await js('window.usta'),'3')
  await klik('glos')
  assert.ok(await js("window.przerwano"))
  await js("window.ostatnia.onboundary()")
  assert.notEqual(await js("document.querySelector('#aktor .cz-postac').dataset.usta"),'3')
  await klik('run')
  await js("document.querySelector('#pomiar').value='demo';document.querySelector('#plan').value='1'")
  await klik('start')
  await az("document.querySelector('#stan').innerText.includes('Symulacja')")
  await wait(1800)
  await foto('run')
  const kartaTla=await cdp('Target.createTarget',{url:'about:blank'},null)
  await az("document.hidden && document.querySelector('#pauza').textContent==='Wznów'")
  await cdp('Target.closeTarget',kartaTla,null)
  await az('!document.hidden')
  const stan=()=>js("JSON.parse(localStorage.getItem('bm-live-run-v1'))")
  const a=await stan()
  assert.ok(a.otwarty.stan.m>0)
  assert.equal(a.otwarty.plan.length,5)
  await cdp('Page.reload')
  await wait(750)
  await otworz()
  await klik('run')
  await klik('start')
  await az("document.querySelector('#pauza').innerText==='Wznów'")
  assert.deepEqual(await stan(),a)
  await klik('pauza')
  await wait(650)
  await klik('stop')
  const b=await stan()
  assert.equal(b.historia.length,1)
  assert.ok(b.historia[0].stan.m>a.otwarty.stan.m)
  assert.equal(b.historia[0].zrodlo,'Symulator')
  assert.equal(b.otwarty,undefined)
  await klik('wroc')
  await cdp('Browser.setPermission',{permission:{name:'geolocation'},setting:'denied',origin:url},null)
  await klik('run')
  await js("document.querySelector('#pomiar').value='gps'")
  await klik('start')
  await az("document.querySelector('#napis').innerText.includes('zgody')")
  await klik('stop')
  assert.deepEqual(await stan(),b)
  await klik('wroc')
  // Zamiast odbiornika w telefonie wstrzykujemy próbki do przeglądarkowej granicy API.
  await js(`Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
    watchPosition(p,e){window.pozycja=p;window.bladGPS=e;return 77},
    clearWatch(n){window.usuniety=n}
  }})`)
  await klik('run')
  await js("document.querySelector('#pomiar').value='gps'")
  await klik('start')
  await az("typeof window.pozycja==='function'")
  const fix=lat=>js("window.pozycja({timestamp:Date.now(),coords:{latitude:"+lat+",longitude:19,accuracy:4}})")
  await fix(52)
  await wait(710)
  await fix(52.00004)
  await js('window.bladGPS({code:2})')
  await az("document.querySelector('#stan').innerText.includes('Brak GPS')")
  const m=(await stan()).otwarty.stan.m
  assert.ok(m>4&&m<5)
  await fix(53)
  await js('window.bladGPS({code:1})')
  await az("document.querySelector('#napis').innerText.includes('zgody')")
  assert.equal(await js("window.usuniety"),77)
  await fix(54)
  await klik('stop')
  const zapis=await stan()
  assert.equal(zapis.historia[0].stan.m,m)
  assert.doesNotMatch(JSON.stringify(zapis),/"(?:lat|lon|latitude|longitude|coords|gps)":/i)
  assert.deepEqual(zapis.historia[1],b.historia[0])
  await klik('wroc')
  await klik('body')
  await js("document.querySelector('#wizja').open=true")
  await az("document.querySelector('#rozpoznanie').textContent.includes('Rozpoznano')")
  await foto('vision')
  await klik('start')
  await cdp('Browser.setPermission',{permission:{name:'camera'},setting:'denied',origin:url},null)
  await klik('kamera')
  await az("document.querySelector('#sprzet').innerText.includes('Brak dostępu')")
  await az("!document.querySelector('#dodaj').hidden")
  await klik('dodaj')
  await az("document.querySelector('#dane').innerText.includes('1 / 8')")
  await foto('body')
  await klik('stop')
  await klik('wroc')
  await klik('body')
  await js("document.querySelector('#plan').value='2'")
  await klik('start')
  await az("document.querySelector('#dane').innerText.includes('Wdech')")
  await klik('stop')
  console.log('RUN, BODY, restart, odmowy i Stop OK')
}
async function karta(){
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'},null)
  sid=(await cdp('Target.attachToTarget',{targetId,flatten:true},null)).sessionId
  await cdp('Runtime.enable')
  await cdp('Page.enable')
  await cdp('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:1,mobile:true})
  await cdp('Page.navigate',{url})
  if(live)await az("document.querySelector('#aktor #scena')")
  else await az("document.querySelector('main h1')?.textContent==='Mój dzień'")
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
  if(live)await foto('pierwszy')
  else await foto('telefon')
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
  if(live){
    await sprawdzLive()
    await cdp('Page.navigate',{url:url+'dzien.html'})
    await az("document.querySelector('main h1')?.textContent==='Mój dzień'")
  }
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
  if(live){
    assert.equal(await js("JSON.parse(localStorage.getItem('bm-live-run-v1')).historia.length"),2)
    await cdp('Page.navigate',{url:url+'dzien.html'})
  }
  await az("document.body.innerText.includes('1/16')")
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:840,deviceScaleFactor:1,mobile:false})
  await foto('komputer')
  if(live){
    await new Promise(ok=>{http.close(ok);http.closeAllConnections()})
    await cdp('Page.navigate',{url:url+'world/index.html'})
    await az("document.querySelector('#start:enabled')")
    await foto('world')
    const pelna=process.argv.includes('--800')
    if(pelna)await js("document.querySelector('#tryb').value='rower';document.querySelector('#tryb').dispatchEvent(new Event('change'));document.querySelector('#kadencja').value=120")
    await js("document.querySelector('#naped').value='symulator'; document.querySelector('#naped').dispatchEvent(new Event('change')); document.querySelector('#start').click()")
    await wait(5500)
    assert.ok(await js("parseInt(document.querySelector('#metry').innerText)>0"))
    console.log('World',await js("document.querySelector('#metry').innerText+' '+document.querySelector('#info').textContent+' '+document.querySelector('canvas').dataset.pomiar"))
    await foto('trasa')
    if(pelna){
      for(let i=0;i<165;i++){
        const w=await js("({m:document.querySelector('#metry').innerText,p:document.querySelector('#pauza').textContent,gra:document.body.classList.contains('gra')})")
        if(i%20===0)console.log(i,w.m)
        if(!w.gra||w.p==='Wznów')break
        await wait(1000)
      }
      await foto('meta')
      console.log(await js("document.querySelector('canvas').dataset.pomiar.slice(0,480)"))
      assert.match(await js("document.querySelector('#info').textContent"),/wynik w grze · 800 m/)
      assert.equal(await js("JSON.parse(localStorage.getItem('bm-live-run-v1')).historia.length"),2)
    }else await js("document.querySelector('#stop').click()")
  }

  console.log('Odmowa uszkodzonej wersji, komunikat, aktywacja i zachowanie danych OK')
}finally{
  console.log('Koniec');await cdp('Browser.close',{},null).catch(()=>{})
  chrome.stdio[3].end()
  await koniec
  http.close();http.closeAllConnections()
}
