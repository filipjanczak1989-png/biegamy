import {rozmowa} from './rozmowa.mjs'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const czat=rozmowa(mkdtempSync(join(tmpdir(),'glos-test-')),true)
try{
const {js,cdp,czekaj}=await czat.otworz()
await wait(1500)
const q=s=>'document.querySelector('+JSON.stringify(s)+')'
const shot=async n=>writeFileSync(join(process.env.AUDIT,n+'.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))
console.log(await js("[document.visibilityState,document.querySelector('.wi-audio select').value,document.querySelector('.wi-audio output').textContent,innerWidth,innerHeight]"))
await js(q('.wi-audio summary')+'.click()')
await wait(400)
await shot('Wieslaw-ustawienia')
await js(q('.wi-audio summary')+'.click()')
await js(q('.wi-audio button:nth-child(2)')+'.click()')
await wait(400)
await shot('Wieslaw-glos')
console.log('widok',await js("[document.body.scrollWidth,innerWidth,document.querySelector('.wi-audio').getBoundingClientRect().top]"))
// Wyłącznie atrapa źródła i wyjścia. Nie wywołujemy urządzeń ani silnika mowy.
assert.equal(await js(`(()=>{
  // Widoczność symulowana wyłącznie w teście z atrapami obu urządzeń.
  window.proba={mowy:[],stop:0,track:0}
  const a=window.proba
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{a.track++;const x={stop(){a.track--}};return {getAudioTracks:()=>[x],getTracks:()=>[x]}}}})
  const s=window.SpeechRecognition||window.webkitSpeechRecognition
  Object.defineProperty(s,'available',{configurable:true,value:async o=>o.processLocally?'available':'unavailable'})
  s.prototype.start=function(){a.stt=this;this.onstart()}
  s.prototype.abort=()=>{}
  speechSynthesis.speak=u=>{a.mowy.push([u.text,a.track]);a.u=u;u.onstart()}
  speechSynthesis.cancel=()=>a.stop++
  Object.defineProperty(document,'hidden',{value:false,configurable:true})
  return speechSynthesis.speak.toString().includes('a.mowy')&&s.prototype.start.toString().includes('a.stt')
})()`),true)
await js("document.querySelector('.wi-audio button:nth-child(2)').click()")
await js("document.querySelector('.wi-audio details button').click()")
console.log('test TTS',await js('proba.mowy'))
assert.equal(await js('proba.mowy.length'),1)
await js("document.querySelector('.wi-audio>div:first-child button:last-child').click();proba.u.onend()")
assert.equal(await js('proba.stop'),1)
await js("document.querySelector('.cz-pisz textarea').value='Co mam dziś w planie?';document.querySelector('.cz-pisz button.glowny').click()")
await czekaj(()=>js("!document.querySelector('[inert]')&&proba.mowy.length===2"))
console.log('One',await js("[proba.mowy[1],document.querySelector('.wi-audio').dataset.odpowiedzMs]"))
assert.match(await js('proba.mowy[1][0]'),/osiem kilometrów/)
await js('proba.u.onend()')
const klik=t=>js("[...document.querySelectorAll('.wi-audio button')].find(x=>x.textContent.includes("+JSON.stringify(t)+")).click()")
await klik('Sprawdź pakiet')
await czekaj(()=>js("[...document.querySelectorAll('.wi-audio button')].some(x=>x.textContent.includes('NA ŻYWO')&&!x.disabled)"))
await klik('NA ŻYWO')
await czekaj(()=>js('proba.track===1&&!!proba.stt'))
assert.equal(await js('proba.stt.processLocally'),true)
await js("proba.pierwszy=proba.stt;proba.stt.onresult({resultIndex:0,results:[{0:{transcript:'Co mam jutro w planie?'},isFinal:true}]});proba.stt.onend()")
await czekaj(()=>js('proba.mowy.length===3'))
assert.equal(await js('proba.mowy[2][1]'),0)
await js('proba.u.onend()')
await czekaj(()=>js('proba.stt!==proba.pierwszy&&proba.track===1'))
await js("proba.stt.onerror({error:'not-allowed'});proba.stt.onend()")
await wait(850)
assert.equal(await js('proba.track'),0)
console.log('STT/TTS symulowane · dwie tury, brak nasłuchu przy syntezie, odmowa zwalnia tor')
}finally{await czat.zatrzymaj()}
