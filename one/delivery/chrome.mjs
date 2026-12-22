import {centrum} from './centrum.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const tmp=mkdtempSync(join(tmpdir(),'bm-centrum-'))
console.log(tmp)
const otwarte=[],linki=[]
const c=await centrum({profil:tmp,start:async url=>{
  const r=await fetch(url)
  assert.equal(r.status,200)
  linki.push(url)
  otwarte.push(new URL(url).pathname)
}})
const chrome=spawn(process.env.BM_CHROMIUM??'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-first-run','--disable-sync','--disable-background-networking','--disable-extensions',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-pipe','--user-data-dir='+join(tmp,'profil'),'about:blank'
],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
const koniec=once(chrome,'close')
const pytania=new Map()

let buf='',id=0,sid
chrome.stdio[4].setEncoding('utf8').on('data',d=>{
  buf+=d
  while(buf.includes('\0')){
    const i=buf.indexOf('\0'),r=JSON.parse(buf.slice(0,i))
    buf=buf.slice(i+1)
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

async function foto(n){writeFileSync(join(tmp,n+'.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))}
async function ekran(width,height){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600})
  await wait(300)
  assert.equal(await js('document.documentElement.scrollWidth'),width)
}
async function klik(id){
  const przycisk="document.getElementById('"+id+"')"
  await az(przycisk+'.disabled===false && !'+przycisk+'.hidden')
  await js(przycisk+'.click()')
  await az("!document.getElementById('stan').disabled")
  assert.equal(await js("document.querySelector('#komunikat').className"),'',await js("document.querySelector('#komunikat').textContent"))
}
try{
  console.log((await cdp('Browser.getVersion')).product)
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'},null)
  sid=(await cdp('Target.attachToTarget',{targetId,flatten:true},null)).sessionId
  await cdp('Runtime.enable')
  await cdp('Page.enable')
  await ekran(1230,990)
  await cdp('Page.navigate',{url:c.adres})
  await az("document.querySelector('#pobierz')?.hidden===false")
  await klik('stan')
  await foto('start')
  for(const id of ['one','live','world','pobierz','przeglad'])await klik(id)
  assert.deepEqual(otwarte,['/','/','/world/index.html','/dzien.html'])
  await js("window.confirm=()=>true")
  await klik('zatwierdz')
  await cdp('Page.reload')
  await az("document.querySelector('#przywroc')?.hidden===false")
  await klik('one')
  assert.equal(otwarte.at(-1),'/dzien.html')
  await foto('wybor')
  await klik('przywroc')
  await klik('one')
  assert.equal(otwarte.at(-1),'/')
  for(const [i,warunek] of [[0,"document.querySelector('main h1')?.textContent==='Mój dzień'"],[1,"document.querySelector('#aktor #scena')"],[2,"document.querySelector('#start:enabled')"]]){
    const panel=sid
    const {targetId}=await cdp('Target.createTarget',{url:'about:blank'},null)
    sid=(await cdp('Target.attachToTarget',{targetId,flatten:true},null)).sessionId
    await cdp('Page.enable')
    await cdp('Page.navigate',{url:linki[i]})
    await az(warunek)
    await cdp('Target.closeTarget',{targetId},null)
    sid=panel
  }
  await ekran(360,820)
  await foto('mobile')
  console.log('Start, Live, World, pobranie lokalne, odbiór, przeładowanie, powrót i szerokość OK')
  await klik('sprawdz')
  assert.equal(await js("document.querySelectorAll('#lista code[title]').length || document.querySelectorAll('#lista div[title]').length"),5)
  console.log('GitHub OK')
}finally{
  await cdp('Browser.close',{},null).catch(()=>{})
  chrome.stdio[3].end()
  await koniec
  c.zamknij()
}
