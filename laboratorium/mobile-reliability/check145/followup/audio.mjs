import test from 'node:test'
import assert from 'node:assert/strict'
import {uchoChrome} from './ucho-chrome.mjs'
import {ustaChrome} from './usta-chrome.mjs'
import {rozmowaGlosowa} from './sterownik.mjs'
import {uchoAtrapa,zegarWirtualny} from './atrapy.mjs'
function speaker(){
 const queue=[]
 const u=ustaChrome({SpeechSynthesisUtterance:class {},speechSynthesis:{
   getVoices:()=>[{name:'lab',localService:true,lang:'pl-PL'}],speak:x=>queue.push(x),cancel(){} }})
 return {u,queue}
}
test('A1 lokalność, confidence 0/0.8, cały zapis, porzucenie',()=>{
 let rec,aborts=0
 const ear=uchoChrome({SpeechRecognition:class{constructor(){rec=this}abort(){aborts++}start(){}}})
 const rows=[]
 const session=ear.start({naWynik:x=>rows.push(x),naBlad:assert.fail,naKoniec:assert.fail})
 assert.equal(rec.processLocally,true);assert.equal(rec.lang,'pl-PL')
 const part=(transcript,confidence)=>Object.assign([{transcript,confidence}],{isFinal:true})
 rec.onresult({results:[part('A',0)]})
 rec.onresult({results:[part('A',0.9),part('B',0.8)]})
 session.porzuc();rec.onresult({results:[part('C',1)]});rec.onend()
 assert.deepEqual(rows.map(x=>[x.tekst,x.pewnosc]),[['A',null],['A B',0.8]])
 assert.equal(aborts,1)
})
test('A2 powtórzony koniec TTS musi dać jedno zamknięcie',()=>{
 const {u,queue}=speaker()
 let n=0
 u.mow('Próba.',{naKoniec:()=>n++,naBlad:assert.fail})
 queue[0].onend();queue[0].onend()
 assert.equal(n,1)
})
test('A3 spóźniony koniec po świadomym przerwaniu',()=>{
 const {u,queue}=speaker()
 u.mow('Próba.',{naKoniec:assert.fail,naBlad:assert.fail}).przerwij()
 queue[0].onend()
})
for(const [i,error] of ['normal','interrupted','canceled','silent'].entries()){
 test('A'+(4+i)+' wyjście z odczytu '+error,async()=>{
  const {u,queue}=speaker(),z=zegarWirtualny(10000)
  const c=rozmowaGlosowa({ucho:uchoAtrapa(),usta:u,zegar:z,pytaj:async()=>({text:'Dzień dobry.',source:'lokalna'}),stopTreningu(){}})
  c.kliknij();await z.plyn(100);c.napisz('Co słychać?');await z.plyn(500)
  assert.equal(queue.length,1);assert.equal(c.stan().sluchanie,false)
  if(error==='normal')queue[0].onend()
  else if(error!=='silent')queue[0].onerror({error})
  await z.plyn(30000)
  console.log(error,c.stan())
  assert.notEqual(c.stan().stan,'odpowiadam')
  c.zakoncz()
 })
}
for(const [id,settings] of [['A8',{}],['A9',{przerywanieGlosem:true}]]){
 test(id+' instrukcja 15, echoBezpieczne i komenda',async()=>{
  const {u,queue}=speaker(),z=zegarWirtualny(10000),ear=uchoAtrapa({echoBezpieczne:true})
  const c=rozmowaGlosowa({ucho:ear,usta:u,zegar:z,ustawienia:settings,pytaj:async()=>({text:'Dzień dobry.',source:'lokalna'}),stopTreningu(){}})
  c.kliknij();await z.plyn(100);c.napisz('Co słychać?');await z.plyn(500)
  assert.equal(queue.length,1)
  const received=ear.slychac('Dobra, wystarczy')
  console.log(id,{received,interruptions:c.licznik().przerwania})
  c.zakoncz()
  assert.equal(received,true)
  assert.equal(c.licznik().przerwania,1)
 })
}
