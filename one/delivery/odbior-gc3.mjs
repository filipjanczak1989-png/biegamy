import {centrum} from './centrum.mjs'
import {przegladarka,wspolneSha} from './rc2.mjs'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
const profil=mkdtempSync(join(tmpdir(),'panel-'))
const c=await centrum({profil,probaOkien:true}),w=przegladarka(profil,true,c.adres)
try{
 await w.czekaj(async()=> (await w.cdp('Target.getTargets',{},null)).targetInfos.some(t=>t.url.startsWith(c.adres)))
 const page=(await w.cdp('Target.getTargets',{},null)).targetInfos.find(t=>t.url.startsWith(c.adres))
 const {sessionId}=await w.cdp('Target.attachToTarget',{targetId:page.targetId,flatten:true},null)
 const js=async expression=>(await w.cdp('Runtime.evaluate',{expression,returnByValue:true},sessionId)).result.value
 await w.cdp('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false},sessionId)
 await wait(4000)
 console.log(await js("document.body.innerText.slice(0,490)"))
 await w.czekaj(()=>js("document.querySelector('#info-wspolne')?.title==='"+wspolneSha+"'"))
 writeFileSync(join(process.env.AUDIT,'Centrum-GC3-final.png'),Buffer.from((await w.cdp('Page.captureScreenshot',{},sessionId)).data,'base64'))
 await js("window.confirm=()=>true")
 if(await js("document.querySelector('#status').textContent.includes('M4 działa')"))throw Error('Fałszywy stan M4')
 for(const [id,stop] of [['gc','stop-gc'],['mirror-m1','stop-m1'],['hpl','stop-hpl']]){
  await js("document.getElementById('"+id+"').click()")
  for(let i=0;i<90;i++){await wait(1000);if(await js("!document.getElementById('"+id+"').disabled"))break}
  console.log(id,await js("[document.getElementById('status').textContent,document.getElementById('komunikat').textContent]"))
  if(await js("document.getElementById('"+stop+"').hidden"))throw Error(id)
  await js("document.getElementById('"+stop+"').click()")
  for(let i=0;i<45;i++){await wait(1000);if(await js("document.getElementById('"+stop+"').hidden"))break}
  if(!await js("document.getElementById('"+stop+"').hidden"))throw Error(stop)
  console.log(stop,await js("document.querySelector('#info-wspolne').title"))
 }
}finally{await w.cdp('Browser.close',{},null).catch(()=>{});c.zamknij()}