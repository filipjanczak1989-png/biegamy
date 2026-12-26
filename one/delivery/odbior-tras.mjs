import {laboratorium} from './rc2.mjs'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const profil=mkdtempSync(join(tmpdir(),'one-route-'))
for(const cel of ['silownia','jezioro']){
 const a=laboratorium(profil,true,'wspolne')
 try{
  const w=await a.otworz(cel)
  await wait(1800)
  console.log(cel,await w.js("[document.title,document.querySelector('main')?.innerText.slice(0,120),[...document.querySelectorAll('main button')].map(e=>e.innerText).filter(t=>/Studio|World|Stanowiska/.test(t)),!!document.querySelector('iframe[title=World]')]"))
  writeFileSync(join(process.env.AUDIT,cel+'-ffaa.png'),Buffer.from((await w.cdp('Page.captureScreenshot')).data,'base64'))
  assert.ok(await w.js(cel==='jezioro'?"!!document.querySelector('iframe[title=World][src]')":"document.querySelector('main').innerText.includes('Stanowiska')"))
 }catch(e){console.error(e.message);process.exitCode=1}
 finally{await a.zatrzymaj()}
}