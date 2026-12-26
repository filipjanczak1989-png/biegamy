import {laboratorium,wspolneSha} from './rc2.mjs'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const a=laboratorium(mkdtempSync(join(tmpdir(),'one-odbior-')),true,'wspolne')
try{
 const w=await a.otworz()
 console.log('Klient',a.wersja())
 assert.equal(a.wersja().sha,wspolneSha)
 await w.osoba('Filip','Zawodnik')
 const shot=async n=>writeFileSync(join(process.env.AUDIT,n+'.png'),Buffer.from((await w.cdp('Page.captureScreenshot')).data,'base64'))
 await shot('One-ffaa')
 console.log(await w.js("[document.title,document.body.innerText.includes('World'),document.body.innerText.includes('Wiesław')]"))
 await w.js("[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Wiesław')?.click()")
 await w.czekaj(()=>w.js("!document.querySelector('[inert]')&&!!document.querySelector('.cz-pisz textarea,.cz-pisz input')"))
 await shot('Wieslaw-ffaa')
 console.log('Wiesław obecny')
}finally{await a.zatrzymaj()}
