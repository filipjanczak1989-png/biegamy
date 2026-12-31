// Adaptacja zdarzeń atrapy Cloud III do portu Alive, bez dostępu do urządzeń.
import {ustaAtrapa} from './atrapy.mjs'
export function simulation(zegar){
 const mode=new URLSearchParams(location.hash.slice(1)).get('lektor')
 let active=null
 class Line extends EventTarget{
  constructor(text){super();this.text=text}
  emit(name){
   const event=new Event(name)
   if(name==='error')event.error='synthesis-failed'
   this.dispatchEvent(event)
   this['on'+name]?.(event)
  }
 }
 const speechSynthesis={
  speaking:false,paused:false,
  getVoices:()=>mode==='brak'?[]:['Adam','Paulina'].map(name=>({name,lang:'pl-PL',localService:true})),
  speak(line){
   const stub=ustaAtrapa({zegar,msNaZnak:48/(line.rate||1)})
   if(mode==='blad')stub.ustawAwarie('synthesis-failed')
   const finish=type=>{active=null;this.speaking=false;line.emit(type)}
   active=stub.mow(line.text,{
    naStart:()=>{this.speaking=true;line.emit('start')},
    naKoniec:()=>finish('end'),naBlad:()=>finish('error')
   })
  },
  cancel(){active?.przerwij();active=null;this.speaking=false}
 }
 return {speechSynthesis,SpeechSynthesisUtterance:Line,document,performance,
  get localStorage(){return window.localStorage},
  getComputedStyle:getComputedStyle.bind(window),matchMedia:matchMedia.bind(window),
  setTimeout:setTimeout.bind(window),clearTimeout:clearTimeout.bind(window)}
}
