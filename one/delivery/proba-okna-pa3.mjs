// Tylko własne okno Chrome Centrum z syntetycznym profilem. Bez rozszerzeń i urządzeń.
import {laboratorium} from './rc2.mjs'
import {appendFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {freemem} from 'node:os'
const kandydat=process.argv.includes('--kandydat')
const osoba=process.argv.includes('--kasia')?'kasia':'filip'
const dir=join(process.env.TEMP,'pa3-'+osoba+'-'+Date.now())
mkdirSync(dir)
console.log(dir.split('\\').at(-1))
const start=Date.now()
let n=0
async function nagraj(w){
 await w.cdp('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false})
 const obserwuj=`window.bledy=[];const oryginal=window.fetch.bind(window);window.fetch=async(...args)=>{
  const r=await oryginal(...args)
  if(!r.ok){
   let typ
   try{typ=JSON.parse(args[1]?.body).typ}catch{}
   bledy.push([r.status,/^[a-zA-Z]{1,32}$/.test(typ)?typ:'inne'])
  }
  return r
 };window.staryPanel=0;window.klatki=0;requestAnimationFrame(function f(){
   const m=document.querySelector('main')
   if(m&&!m.inert&&m.offsetWidth&&m.querySelector('h1,h2')&&!m.querySelector('.osoby')&&!m.classList.contains('pf')&&document.querySelector('header select'))window.staryPanel++
   window.klatki++
   if(!window.koniecProby)requestAnimationFrame(f)
 })`
 await w.cdp("Page.addScriptToEvaluateOnNewDocument",{source:obserwuj})
 await w.js(obserwuj)
 w.klatka(({data,sessionId,metadata})=>{
   w.cdp('Page.screencastFrameAck',{sessionId}).catch(()=>{})
   if(n>=160)return
   appendFileSync(join(dir,'czas.txt'),metadata.timestamp+'\n')
   writeFileSync(join(dir,String(n++).padStart(3,'0')+'.jpg'),Buffer.from(data,'base64'))
   if(n===1)console.log('początek filmu',metadata.timestamp)
 })
 await w.cdp('Page.startScreencast',{format:'jpeg',quality:75,everyNthFrame:1})
}
const lab=laboratorium(process.env.LOCALAPPDATA,true,'produkt',false,false,kandydat,false,false,null,nagraj)
try{
 const {cdp,js,czekaj}=await lab.otworz(osoba==='kasia'?osoba:undefined)
 await wait(1300)
 const {serwer,klient,kontrola,sw,zapas,ponowiono,aktualne,pl,pakiet,zgoda,polityka,vosk}=await lab.odczytaj()
 console.log({serwer,klient,kontrola,sw,zapas,ponowiono,aktualne,pl,pakiet,zgoda,polityka,vosk,ms:Date.now()-start,freeMiB:Math.round(freemem()/1048576)})
 await cdp('Page.stopScreencast')
 console.log(await js(`(window.koniecProby=true,{klatki:window.klatki??null,staryPanel:window.staryPanel??null,identity:document.documentElement.hasAttribute('data-identity'),nav:document.querySelector('.pf-nav [aria-current]')?.innerText})`))
 if(!aktualne||!sw||!zapas||!kontrola||serwer!==klient)throw Error('Nie potwierdzono zgodności okna')
 if(!n)throw Error('Brak klatek')
 const widok=async()=>console.log(await js(`[...document.querySelectorAll('main button,main h1,main h2')].filter(x=>x.offsetWidth).map(x=>x.innerText.trim()).filter(x=>x.length<45).slice(0,20)`))
 const klik=async t=>{
  if(!await js(`[...document.querySelectorAll('button')].some(b=>b.offsetWidth&&b.innerText.trim()===${JSON.stringify(t)}&&(b.click(),true))`))throw Error('Brak '+t)
  await wait(1300)
  await widok()
 }
 await widok()
 await klik('Trening')
 if(await js(`[...document.querySelectorAll('button')].some(b=>b.offsetWidth&&b.innerText.trim()==='Dziennik')`))await klik('Dziennik')
}finally{await lab.zatrzymaj()}
