import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {swiat} from '../../../one/convergence/swiat-zegarka.mjs'
import {swiatPrzebiegu,doFit} from '../../../one/swiat-przebieg.mjs'
import {DOPUSZCZENIE} from '../../../one/convergence/fit-probny.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {czytajPrzebieg} from '../../../one/przebieg.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const variants=['control','missing first','missing middle','missing last','duplicate','lap +500m','session +900m','record rollback','session +60s','no laps','bad CRC','truncated','missing middle records','lap overlap','missing middle no pause']
// Only the little-endian fixture format emitted by swiat-przebieg.mjs. Modify one
// explicit field, preserve valid checksums so semantic inconsistencies reach the reader.
function edit(b,msg,field,at,delta){
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),def=[]
 let found=0,changed=0
 for(let i=b[0];i<b.length-2;){
  const h=b[i++],id=h&15
  if(h&64){
   assert.equal(b[i+1],0)
   const m=v.getUint16(i+2,true),n=b[i+4],fields=[]
   i+=5
   for(let j=0;j<n;j++,i+=3)fields.push([b[i],b[i+1]])
   def[id]={m,fields}
  }else{
   const {m,fields}=def[id]
   for(const [f,width] of fields){
    if(m===msg&&field===f&&found++===at){
     assert.equal(width,4)
     v.setUint32(i,v.getUint32(i,true)+delta,true);changed++
    }
    i+=width
   }
  }
 }
 assert.equal(changed,1)
 let c=0
 for(const x of b.subarray(0,-2)){
  c^=x
  for(let i=0;i<8;i++)c=c&1?(c>>>1)^0xa001:c>>>1
 }
 v.setUint16(b.length-2,c,true)
}
function generate(n){
 const run={s:300,v:10/3},stop={s:60,stop:true}
 const t=swiatPrzebiegu(n===14?[run,run,run]:[run,stop,run,stop,run],{szum:0,utc:Date.UTC(2026,0,10,5,15)})
 const active=t.lapy.filter(x=>!x.stop)
 if([1,2,3,14].includes(n))t.lapy=t.lapy.filter(x=>x!==active[n===14?1:n-1])
 if(n===4)t.lapy.splice(1,0,active[0])
 if(n===7)t.probki[500].d=10
 if(n===9)t.lapy=[]
 if(n===12)t.probki=t.probki.filter(p=>p.t<=360||p.t>=660)
 const b=doFit(t)
 if(n===5)edit(b,19,9,1,50000)
 if(n===6)edit(b,18,9,0,90000)
 if(n===8)edit(b,18,7,0,60000)
 if(n===10)b[200]^=1
 if(n===11)return b.slice(0,-40)
 if(n===13)edit(b,19,2,1,-120)
 return b
}
let browser
test.before(async()=>{browser=await chromium.launch({executablePath:process.env.BM_CHROMIUM||'/usr/bin/chromium'})})
test.after(async()=>await browser?.close())
for(const [n,label] of variants.entries()){
 const id='F'+String(n).padStart(2,'0')
 test(id+' '+label,async t=>{
  const filename=id+'.fit'
  const b=process.env.FROZEN?new Uint8Array(readFileSync(process.env.FROZEN+'/'+filename)):generate(n)
  if(process.env.FIXTURES)writeFileSync(process.env.FIXTURES+'/'+filename,b)
  const obs={id,label,sha:createHash('sha256').update(b).digest('hex')}
  try{
   const p=czytajPrzebieg(b,filename)
   obs.session=p.czesci[0]?.metry
   obs.duration=p.czesci[0]?.sekundy
   obs.record=p.surowe.probki.at(-1)?.d
   obs.samples=p.surowe.probki.length
  }catch{obs.fullReaderRejected=true}
  const x=await swiat(t)
  x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
  const session=await x.wejdz('ola')
  const page=await browser.newPage({offline:true})
  t.after(()=>page.close())
  const origin='http://127.0.0.1:8137/'
  await page.route('**/*',r=>{
   const path=r.request().url().slice(origin.length)
   if(!r.request().url().startsWith(origin))return r.abort()
   if(!path)return r.fulfill({contentType:'text/html',body:'<main></main>'})
   if(!/^[a-zA-Z0-9_/-]+\.mjs$/.test(path))return r.abort()
   return r.fulfill({contentType:'text/javascript',body:readFileSync('one/'+path)})
  })
  let sent
  await page.exposeFunction('bridge',async (op,q)=>{
   if(op==='porownaj')return {wersja:(await x.dziennik(session)).wersja}
   assert.equal(op,'zapiszGpx');sent=q
   const response=await x.s.post(op,q,session)
   obs.http=response.s
   return response.s===200?{}:{error:true}
  })
  await page.goto(origin)
  await page.evaluate(async()=>{
    const {samodzielnyGpx}=await import('/widok-fit.mjs')
    function el(root,type,text='',cls=''){
      const e=document.createElement(type);e.textContent=text;e.className=cls;root.append(e);return e
    }
    samodzielnyGpx(document.querySelector('main'),{api:async(...a)=>{
      const r=await window.bridge(...a);if(r.error)throw Error('400');return r
    },el,przycisk:(r,name,fn)=>{const a=el(r,'button',name);a.onclick=fn;return a}})
    document.querySelector('details').open=true
  })
  await page.locator('input[type=file]').setInputFiles({name:filename,mimeType:'application/octet-stream',buffer:Buffer.from(b)})
  await page.waitForFunction(()=>{const s=document.querySelector('[aria-live]').textContent;return s && !s.startsWith('Sprawdzam')},undefined,{timeout:5000})
  obs.preview=await page.locator('[aria-live]').innerText()
  const button=page.getByRole('button',{name:/Potwierdzam zapis FIT/})
  obs.offered=!!await button.count()
  if(obs.offered){
   await button.click()
   await page.waitForFunction(()=>!document.querySelector('input[type=file]').disabled,undefined,{timeout:6000})
   assert.ok(sent)
   obs.payload=Object.keys(sent).sort()
   obs.laps=sent.lapy.length
   if(n===0&&obs.http===200){
    await x.restart()
    const again=await x.s.post('zapiszGpx',sent,await x.wejdz('ola'))
    obs.replay=again.s
   }
  }
  const entries=(await x.dziennik(await x.wejdz('ola'))).wpisy
  obs.saved=entries.map(e=>e.metry)
  console.log('OBS',JSON.stringify(obs))
  if(n===0){assert.equal(obs.http,200);assert.equal(obs.replay,200);assert.deepEqual(obs.saved,[3000]);assert.match(obs.preview,/06:15/)}
  else if([7,12].includes(n))assert.ok(!obs.saved.length||obs.saved.length===1&&obs.saved[0]===3000)
  else assert.deepEqual(obs.saved,[],'no silent commit of conflicting summaries after generic confirmation')
 })
}
