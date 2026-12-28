// Tylko syntetyczne PCM z lokalnego Windows SAPI. Żadnego fizycznego wejścia.
import {laboratorium} from './rc2.mjs'
import {setTimeout as wait} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
if(!process.env.BM_SAPI_TEST)throw Error('Uruchom przez proba-pcm.ps1')
const samples=JSON.parse(readFileSync(0,'utf8').trim().replace(/^\uFEFF/,''))
if(!Array.isArray(samples)||samples.length!==2||samples.some(x=>!/^[A-Za-z0-9+/=]{5000,240000}$/.test(x)))throw Error('Brak próbek SAPI')
const vosk=process.argv.includes('--vosk')
const lab=laboratorium(process.env.LOCALAPPDATA,true,'produkt',false,false,true,false,vosk)
try{
 const {cdp,js,czekaj}=await lab.otworz()
 const {sha,pakiet,pl,sw}=lab.wersja()
 console.log({sha,pakiet,pl,sw,vosk})
 if(pakiet!=='available')throw Error('Brak pakietu')
 const run=async expression=>{
   const r=await cdp('Runtime.evaluate',{expression,userGesture:true,awaitPromise:true,returnByValue:true})
   if(r.exceptionDetails)throw Error('Przerwana próba')
   return r.result.value
 }
 await run(`(()=>{
   const S=window.SpeechRecognition||window.webkitSpeechRecognition
   if(!S?.prototype||!('processLocally' in S.prototype))throw Error()
   const asr=S.prototype.start
   const ctx=new AudioContext()
   const T=window.probaPL={zdarzenia:[],ctx}
   const media=async()=>{
     const dst=ctx.createMediaStreamDestination(),src=ctx.createBufferSource()
     const pcm=new Int16Array(Uint8Array.from(atob(T.dane),x=>x.charCodeAt(0)).buffer)
     const buf=ctx.createBuffer(1,pcm.length,16000)
     buf.getChannelData(0).set(Float32Array.from(pcm,x=>x/32768))
     src.buffer=buf;src.connect(dst)
     T.track=dst.stream.getAudioTracks()[0];T.src=src
     return dst.stream
   }
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:media})
   S.prototype.start=function(t){
     if(!this.processLocally||this.lang!=='pl-PL'||!t||t!==T.track)throw Error()
     const stop=this.stop.bind(this);this.stop=()=>{T.zdarzenia.push('stop');return stop()}
     const audio=this.onaudiostart
     this.onaudiostart=e=>{audio?.call(this,e);T.src.start(ctx.currentTime+1.25)}
     for(const e of ['audiostart','speechstart','result','end','error'])this.addEventListener(e,event=>T.zdarzenia.push(event.error||e))
     return asr.call(this,t)
   }
   const syn=speechSynthesis,speak=syn.speak.bind(syn)
   syn.speak=u=>{if(!u.voice?.localService||!u.voice.lang.startsWith('pl'))throw Error();T.glos=u.voice.name;return speak(u)}
   return ctx.resume()
 })()`)
 await js(`[...document.querySelectorAll('button')].find(b=>b.offsetWidth&&b.innerText.trim()==='Wiesław').click()`)
 const mic='.cz-pisz button[data-stop="false"]:not(:disabled)'
 for(const dane of samples){
   await wait(1250)
   await czekaj(()=>js('!!document.querySelector('+JSON.stringify(mic)+')'))
   await run(`probaPL.zdarzenia=[];probaPL.glos=null;probaPL.dane=${JSON.stringify(dane)};document.querySelector('${mic}').click()`)
   let r
   for(let i=0;i<80;i++){
     await wait(500)
     r=await lab.glos()
     if(r?.blad||r?.czasy?.koniecTTS!=null||r?.czasy?.zwolniono&&!r.czasy.final&&i>8)break
   }
   const x=await js('[probaPL.zdarzenia,probaPL.track?.readyState,probaPL.glos]')
   console.log(x,r?.czasy,r?.blad)
   if(r?.blad||r?.czasy?.koniecTTS==null||x[1]!=='ended'||!vosk&&!x[0].includes('result')||r.czasy.final==null||r.czasy.odpowiedz==null)throw Error('Niepełny cykl')
 }
}finally{await lab.zatrzymaj()}
