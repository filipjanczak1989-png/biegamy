import {serwer} from './serwer.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {setTimeout as czekaj} from 'node:timers/promises'
import assert from 'node:assert/strict'
const chrome=process.env.BM_CHROMIUM
assert.ok(chrome)
const http=serwer().listen(0,'127.0.0.1')
await once(http,'listening')
const adres='http://127.0.0.1:'+http.address().port
const profil=mkdtempSync(join(tmpdir(),'one-proba-'))
const proc=spawn(chrome,['--headless=new','--disable-gpu','--disable-extensions','--disable-sync','--no-first-run',
  '--disable-background-networking','--remote-debugging-pipe','--user-data-dir='+profil,'about:blank'],
  {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
const zamkniety=once(proc,'close')
const pytania=new Map()
let bufor='',nr=0,sessionId,blad=false,koniec=false
const limit=setTimeout(()=>proc.kill(),90000)
function przerwij(){
  koniec=true
  for(const p of pytania.values())p.blad(Error('Brak Chromium'))
  pytania.clear()
}
proc.once('close',przerwij)
proc.stdio[3].on('error',przerwij)
proc.stdio[4].on('error',przerwij)
proc.stdio[4].setEncoding('utf8')
proc.stdio[4].on('data',fragment=>{
  bufor+=fragment
  while(bufor.includes('\0')){
    const i=bufor.indexOf('\0')
    const m=JSON.parse(bufor.slice(0,i))
    bufor=bufor.slice(i+1)
    if(m.method==='Runtime.exceptionThrown') blad=true
    const p=pytania.get(m.id)
    if(!p)continue
    pytania.delete(m.id)
    if(m.error)p.blad(Error(m.error.message))
    else p.ok(m.result)
  }
})
function polecenie(method,params={}){
  return new Promise((ok,blad)=>{
    if(koniec)return blad(Error('Przerwane'))
    const id=++nr
    pytania.set(id,{ok,blad})
    proc.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0')
  })
}
async function js(expression){
  const w=await polecenie('Runtime.evaluate',{expression,returnByValue:true,userGesture:true})
  assert.ok(!w.exceptionDetails,expression)
  return w.result.value
}
async function ekran(t){
  for(let i=0;i<80;i++){
    if(await js("!document.querySelector('main').inert && document.body.innerText.includes("+JSON.stringify(t)+")"))return
    await czekaj(80)
  }
  throw Error('Nie wyświetlono '+t)
}
async function klik(t){
  await ekran(t)
  await js("[...document.querySelectorAll('button')].find(x=>x.textContent==="+JSON.stringify(t)+").click()")
}
async function rozmiar(width,height){
  await polecenie('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1})
}
async function foto(n,t){
  await ekran(t)
  await czekaj(180)
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'),n)
  const {data}=await polecenie('Page.captureScreenshot',{format:'jpeg',quality:86})
  writeFileSync(new URL('./widoki/'+n+'.jpg',import.meta.url),Buffer.from(data,'base64'))
  console.log(n)
}
async function rola(i){
  await js("(()=>{const s=document.querySelector('nav select');s.selectedIndex="+i+";s.dispatchEvent(new Event('change'))})()")
}
try{
  mkdirSync(new URL('./widoki/',import.meta.url),{recursive:true})
  const {targetId}=await polecenie('Target.createTarget',{url:'about:blank'})
  sessionId=(await polecenie('Target.attachToTarget',{targetId,flatten:true})).sessionId
  await polecenie('Runtime.enable')
  await rozmiar(1366,820)
  await polecenie('Page.navigate',{url:adres})
  await foto('konta','Wybierz perspektywę')
  await klik('Studio • trzy role')
  await foto('trener','Plan tygodnia')
  await klik('Przygotuj szkic')
  await foto('zmiana','Podgląd zmiany')
  await klik('Zatwierdź zmianę')
  await ekran('Plan zatwierdzony')
  // Druga, niezależna sesja syntetycznego zawodnika wycofuje zgodę.
  const post=async(typ,q,sesja)=>fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja})})
  const zawodnik=await (await post('demo',{konto:'b2'})).json()
  assert.equal((await post('zgoda',{tak:false},zawodnik)).status,200)
  await ekran('Lista została odświeżona')
  assert.equal(await js("document.body.innerText.includes('Zawodnik 02')"),false)
  await rola(1)
  await ekran('Mój tydzień')
  assert.equal(await js("document.querySelector('.tydzien b').textContent"),'Mobilność')
  await rozmiar(390,844)
  await foto('telefon','Mój tydzień')
  await rozmiar(1366,940)
  await klik('Wczytaj dwie próbki')
  await ekran('To ten sam trening')
  await js("window.scrollTo(0,document.body.scrollHeight)")
  await foto('import','Suma próby · 5 km')
  await klik('To ten sam trening')
  await ekran('Wszystkie wpisy rozpatrzone')
  await klik('Cofnij decyzję')
  await ekran('To dwa treningi')
  await klik('To ten sam trening')
  await ekran('Wszystkie wpisy rozpatrzone')
  assert.ok(await js("document.body.innerText.includes('Suma próby · 5 km')"))
  await js("window.scrollTo(0,0)")
  await rola(2)
  await klik('Zarezerwuj')
  await klik('Potwierdź wejście')
  await klik('Symuluj parowanie')
  await foto('studio','Połączono w symulacji')
  await klik('Zmień konto')
  await klik('Operator platformy')
  await foto('operator','Dziennik operatora')
  assert.equal(await js("document.body.innerText.includes('Zawodnik 01')"),false)
  assert.equal(blad,false)
}finally{
  sessionId=undefined
  await polecenie('Browser.close').catch(()=>proc.kill())
  await zamkniety.catch(()=>{})
  clearTimeout(limit)
  http.close()
  http.closeAllConnections()
  rmSync(profil,{recursive:true,maxRetries:5,retryDelay:300})
}
