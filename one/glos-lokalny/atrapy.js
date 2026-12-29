// Tylko testy Playwright. Atrapy niczego nie nagrywają ani nie odtwarzają.
(()=>{
const v=window.lab={started:0,tracks:0,reads:0,echo:0,pack:'available',requests:0}
const attr=(o,k,value)=>Object.defineProperty(o,k,{value,configurable:true})
attr(navigator.permissions,'query',async()=>({state:'prompt'}))
attr(navigator.mediaDevices,'enumerateDevices',async()=>[{kind:'audioinput',label:'Syntetyczny',deviceId:'test'}])
attr(navigator.mediaDevices,'getUserMedia',async opts=>{
  v.requests++;v.opts=opts
  if(v.error)throw new DOMException('test',v.error)
  if(v.hold)await new Promise(r=>v.release=r)
  v.tracks++
  const track={readyState:'live',kind:'audio',stop(){if(track.readyState!=='ended'){track.readyState='ended';v.tracks--}}}
  return {getTracks:()=>[track],getAudioTracks:()=>[track]}
})
class S{
 static async available(opts){if(!opts.processLocally||opts.langs[0]!=='pl-PL')throw Error('lokalność');return v.pack}
 static async install(opts){if(!opts.processLocally)throw Error('lokalność');v.pack='available';return true}
 start(track){
  if(!this.processLocally||this.lang!=='pl-PL'||!track)throw Error('lokalność')
  if(syn.speaking||v.tracks!==1)v.echo++
  v.stt=this;v.started++;this.onstart()
 }
 part(text,isFinal=false){this.onresult({results:[Object.assign([{transcript:text}],{isFinal})]})}
 stop(){this.onend()}
 abort(){this.onend?.()}
}
S.prototype.processLocally=false
attr(window,'SpeechRecognition',S);attr(window,'webkitSpeechRecognition',S)
const syn=Object.assign(new EventTarget(),{
 speaking:false,pending:false,
 getVoices:()=>[{localService:false,name:'remote',lang:'pl',voiceURI:'cloud'},{localService:true,name:'Ala',lang:'pl-PL',voiceURI:'ala'},{localService:true,name:'Microsoft Adam',lang:'pl-PL',voiceURI:'adam'}],
 speak(u){
   if(v.tracks||this.speaking)v.echo++
   v.voice=u.voice.voiceURI;this.speaking=true;v.u=u;v.reads++;u.onstart()
 },
 cancel(){this.speaking=false}
})
v.end=()=>{syn.speaking=false;v.u.onend()}
attr(window,'speechSynthesis',syn);attr(window,'SpeechSynthesisUtterance',class {constructor(text){this.text=text}})
})()
