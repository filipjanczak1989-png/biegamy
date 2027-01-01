import {rozmowaGlosowa} from './sterownik.mjs'
import {zegarWirtualny,uchoAtrapa,ustaAtrapa} from './atrapy.mjs'
const real=Date.now
try{
for(const ms of [90000,90001,900000,28800000])for(const advance of [false,true])for(const phase of ['mic','answer','tts','stop','freeze']){
 const z=zegarWirtualny(),ear=uchoAtrapa(),mouth=ustaAtrapa({zegar:z}),start=ear.start,speak=mouth.mow,gate=Promise.withResolvers()
 let input,end,wall=0,asked=0,shown=0
 Date.now=()=>Date.UTC(2026,11,31,23,59,50)+wall+z.teraz()
 ear.start=f=>{input=f;return start(f)}
 mouth.mow=(text,cb)=>{end=cb.naKoniec;return speak(text,cb)}
 const c=rozmowaGlosowa({zegar:{teraz:()=>z.teraz()+(advance?wall:0),za:z.za},ucho:ear,usta:mouth,pytaj:()=>{asked++;return gate.promise},naZapis:e=>{if(e.tekst==='stara')shown++},stopTreningu:()=>({text:'STOP'})})
 c.kliknij();await z.plyn(10)
 if(phase!=='mic'){ear.slychac('Co jutro w planie?');await z.plyn(2400);if(asked!==1)throw Error('missing question')}
 if(phase==='tts'){gate.resolve({text:'stara'});await z.plyn(80);if(!end)throw Error('missing initial speech')}
 if(phase==='freeze')c.uniewaznij('uspienie')
 const old=mouth.powiedziane.length,shown0=shown
 wall+=ms
 if(phase==='stop')c.stop()
 if(phase==='mic')input.naWynik({tekst:'Co jutro w planie?',koncowy:true,pewnosc:1})
 if(phase==='tts'){end();end()}
 gate.resolve({text:'stara'})
 await z.plyn(3200)
 const r={phase,ms,advance,asked,state:c.stan().stan,mic:ear.aktywne(),lateTTS:mouth.powiedziane.length-old,lateText:shown-shown0}
 console.log(JSON.stringify(r))
}
}finally{Date.now=real}
