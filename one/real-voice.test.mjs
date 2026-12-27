import {panelMowy,stanProby} from './mowa.mjs'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
let stream,rec,heard=0,reading=false,reads=0,asks=0
class S {
 static available(opts){assert.deepEqual(opts,{processLocally:true,langs:['pl-PL']});return 'available'}
 start(track){assert.equal(track,stream);assert.equal(this.processLocally,true);assert.equal(this.continuous,false);assert.equal(reading,false);rec=this;heard++;this.onstart()}
 abort(){this.aborted=true}
}
S.prototype.processLocally=false
const controls=[]
function el(root,t,label=''){let e=Object.assign(new EventTarget(),{dataset:{},style:{},classList:{toggle(){}},isConnected:true,append(){},prepend(){},replaceChildren(){},setAttribute(){},querySelector(){return {}},value:'',focus(){},closest(){return null},textContent:label});controls.push(e);return e}
const button=t=>controls.find(c=>c.textContent.includes(t))
const syn=Object.assign(new EventTarget(),{getVoices:()=>[{localService:true,lang:'pl-PL',voiceURI:'Adam',name:'Adam'}],speak(u){assert.ok(stream.stopped);reading=true;reads++;u.onstart()},cancel(){reading=false}})
Object.assign(globalThis,{location:{hostname:'127.0.0.1'},window:Object.assign(new EventTarget(),{speechSynthesis:syn,SpeechRecognition:S}),SpeechSynthesisUtterance:class {},document:new EventTarget(),MutationObserver:class {observe(){} disconnect(){}}})
navigator.mediaDevices=Object.assign(new EventTarget(),{async getUserMedia(){stream={stop(){this.stopped=true}};return {getAudioTracks:()=>[stream],getTracks:()=>[stream]}}})
const pole=el();pole.maxLength=1000
const api=panelMowy({el,pisz:el(),pole,rozmowa:el(),wyslij:{click(){asks++;assert.ok(stream.stopped);pole.value='';api.pytanie()({tresc:'Test'})}}})
await wait(15)
const mic=button('MÓW DO')
assert.equal(mic.disabled,false)
await mic.onclick()
rec.onresult({results:[{isFinal:false,0:{transcript:'Co'}}]})
assert.ok(button('Co'))
assert.equal(asks,0)
rec.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:'Co dziś?'}}]})
rec.onend()
rec.onend()
assert.ok(stanProby().synteza>=0)
assert.equal(asks,1);assert.equal(reads,1);assert.equal(heard,1)
await mic.onclick()
button('■ Stop').onclick()
assert.ok(stream.stopped&&rec.aborted&&!reading)
rec.onend();assert.equal(asks,1)
await mic.onclick()
rec.onerror({error:'no-speech'})
assert.ok(stream.stopped&&rec.aborted)
await mic.onclick()
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
assert.ok(stream.stopped&&rec.aborted)
console.log('PASS fake audio lifecycle',heard,reads,asks)
document.hidden=false
await mic.onclick()
rec.onresult({results:[{isFinal:true,0:{transcript:'Część'}},{isFinal:false,0:{transcript:'urywek'}}]})
rec.onend()
assert.equal(asks,1)
assert.ok(!JSON.stringify(stanProby()).includes('Część'))
await mic.onclick()
rec.onerror({error:'not-allowed'})
assert.equal(stanProby().blad,'stt-not-allowed')
button('💬 Tekst').onclick()
await mic.onclick()
rec.onresult({results:[{isFinal:true,0:{transcript:'Plan'}}]})
rec.onend()
assert.equal(asks,2)
assert.equal(reads,1)
navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('','NotAllowedError')}
await mic.onclick()
assert.equal(stanProby().blad,'wejscie-NotAllowedError')
api.zamknij()