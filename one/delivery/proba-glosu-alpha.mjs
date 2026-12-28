// Regresja sterowania w syntetycznym One. Żadnego dostępu do urządzeń.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {laboratorium,personal} from './rc2.mjs'
if(!personal||process.env.BM_PROBA_GLOSU!=='syntetyczna')throw Error('Wymagany tryb syntetyczny')
const lab=laboratorium(process.env.LOCALAPPDATA,true,'produkt')
try{
 const {cdp,js,czekaj}=await lab.otworz()
 const click=async selector=>{
   const xy=await js('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');e.scrollIntoView({block:"center"});const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()')
   for(const type of ['mousePressed','mouseReleased'])await cdp('Input.dispatchMouseEvent',{...xy,type,button:'left',clickCount:1})
 }
 assert.equal(await js(`(()=>{
   window.testSTT={stop:0,sent:0,spoken:0}
   const T=window.testSTT
   class ASR {
     static async available(){return 'available'}
     get processLocally(){return this.l}
     set processLocally(v){this.l=v}
     start(t){if(!this.l||!t.test)throw Error();T.r=this;this.onstart();this.onaudiostart();this.onspeechstart()}
     abort(){}
   }
   Object.defineProperty(window,'SpeechRecognition',{value:ASR})
   Object.defineProperty(window,'webkitSpeechRecognition',{value:ASR})
   Object.defineProperty(navigator,'mediaDevices',{value:Object.assign(new EventTarget(),{async getUserMedia(){
      const t={test:true,stop(){T.stop++}}
      return {getTracks:()=>[t],getAudioTracks:()=>[t]}
   }})})
   window.speechSynthesis.speak=u=>{T.spoken++;u.onstart?.();setTimeout(()=>u.onend?.(),100)}
   document.addEventListener('click',e=>{if(e.target.matches('.cz-pisz > button'))T.sent++},true)
   return true
 })()`),true)
 await js(`[...document.querySelectorAll('button')].find(b=>b.offsetWidth&&b.innerText.trim()==='Wiesław').click()`)
 const mic='.cz-pisz button[data-stop="false"]'
 await czekaj(()=>js("!!document.querySelector('[data-odczyt]')"))
 assert.deepEqual(await js("[document.querySelectorAll('[data-odczyt]').length,document.querySelectorAll('.cz-pisz button[data-stop]').length,!!window.BM_GLOS_LOKALNY]"),[1,1,false])
 const finish=async final=>{
   await click(mic)
   await czekaj(()=>js('!!testSTT.r'))
   await js(`(()=>{const r=testSTT.r;testSTT.r=null;r.onresult({results:[Object.assign([{transcript:'Co mam dzisiaj w planie?'}],{isFinal:${final}})]});r.onend();r.onend()})()`)
 }
 await finish(false)
 await wait(350)
 assert.deepEqual(await js("[testSTT.stop,testSTT.sent,document.querySelector('.cz-pisz input').value.length>0]"),[1,0,true])
 await js("document.querySelector('.cz-pisz input').value=''")
 await finish(true)
 await czekaj(()=>js("testSTT.spoken===1"))
 await wait(450)
 assert.deepEqual(await js("[testSTT.stop,testSTT.sent,testSTT.spoken]"),[2,1,1])
 console.log('Próba 1',await lab.glos())
 await click('[data-odczyt] input')
 await finish(true)
 await czekaj(async()=>Number.isFinite((await lab.glos())?.czasy?.odpowiedz))
 await wait(400)
 assert.deepEqual(await js("[testSTT.stop,testSTT.sent,testSTT.spoken]"),[3,2,1])
 console.log('Próba 2 · wyciszenie',await lab.glos())
}finally{await lab.zatrzymaj()}
