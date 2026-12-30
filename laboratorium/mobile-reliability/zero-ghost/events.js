const live=new Set(),words=[],seen=[]
let starts=0,playing=false
window.SpeechRecognition=class {
 static available(){return window.slow?new Promise(r=>window.unlock=r):Promise.resolve('available')}
 get processLocally(){return this.local}
 set processLocally(x){this.local=x}
 start(){if(!this.local)throw Error('online ASR');starts++;live.add(this)}
 stop(){live.delete(this)}
 abort(){live.delete(this)}
}
navigator.permissions.query=async()=>({state:'granted'})
window.SpeechSynthesisUtterance=class extends EventTarget{constructor(text){super();this.text=text}}
Object.defineProperty(window,'speechSynthesis',{value:{
 addEventListener(){},getVoices(){return [{lang:'pl-PL',name:'test',localService:true}]},
 cancel(){playing=false},speak(u){words.push(u);playing=true;u.dispatchEvent(new Event('start'))}
}})
window.say=text=>{
 const x=[{transcript:text,confidence:.97}]
 x.isFinal=true
 ;[...live][0].onresult({results:[x]})
}
window.finish=()=>{
 const u=words[0]
 playing=false
 u.dispatchEvent(new Event('end'));u.onend();u.onend()
}
const original=window.fetch
window.fetch=async(...args)=>{
 const r=await original(...args)
 if(args[0]==='/turn'){
   const q=JSON.parse(args[1].body)
   await r.clone().text()
   seen.push(q.action+':'+q.account)
   if(window.delay&&q.action==='ask')await new Promise(r=>window.deliver=r)
 }
 return r
}
window.snapshot=()=>({starts,mic:live.size,spoken:words.length,playing,seen,
 state:document.body.dataset.stan,face:!!document.body.dataset.voicing,
 held:document.body.dataset.ochrona==='tak',reply:!['','O czym dziś pogadamy?'].includes(document.querySelector('#reply').textContent.trim()),
 account:document.querySelector('#account').value,receipt:document.querySelector('#receipt').innerText})
Object.assign(window,{seen,words,live})
window.endAll=()=>{
 for(let i=0;i<words.length&&i<8;i++){
   playing=false
   words[i].dispatchEvent(new Event('end'))
   words[i].onend()
 }
}
