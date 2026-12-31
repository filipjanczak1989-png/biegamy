// Uśpienie w trakcie tury po stronie serwera i łącza strony: odpowiedź sprzed snu nie wchodzi do rozmowy ani do następnego pytania. Atrapy.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {lacze} from '../one-button/lacze.mjs'
for(const zDusza of [false,true])for(const [n,ms,stara] of [['2 min',120000,true],['8 h',8*3600000,true],['30 s',30000,false]])test((zDusza?'z pamięcią':'bez pamięci')+', sen '+n,async()=>{
  let t=Date.parse('2026-12-31T08:00:00Z'),puść;const ciala=[]
  const engine={model:'claude-haiku-5-5',live:true,ask:b=>{ciala.push(JSON.stringify(b));return new Promise(r=>{puść=()=>r({text:'ZNACZNIKSNU, opowiesz więcej?',cost:0})})}}
  const app=lab({engine,now:()=>t,...(zDusza?{soul:dusza({refleksjaModelu:false})}:{})}),r=app.open('filip')
  const tura=r.run({text:'Co sądzisz o starych filmach?',consent:true});while(!puść)await new Promise(s=>setImmediate(s))
  t+=ms;puść();const o=await tura
  if(stara)assert.equal(o.stale,true);else assert.match(o.text,/ZNACZNIKSNU/)
  puść=null;const druga=r.run({text:'A co sądzisz o muzyce?',consent:true});while(!puść)await new Promise(s=>setImmediate(s))
  assert.equal(ciala.at(-1).includes('ZNACZNIKSNU'),!stara,'kontekst następnego pytania');puść();await druga;app.close()
})
test('sen w trakcie drugiego odczytu: model rozmowy nie rusza, a zgłoszone zagrożenie zostaje',async()=>{
  for(const [gate,held] of [[{state:'clear'},false],[{state:'hold',poziom:'112'},true]]){
    let t=1_800_000_000_000,n=0;const app=lab({now:()=>t,engine:{model:'claude-haiku-5-5',live:true,ask:async()=>{n++;return {text:'Tak?',cost:0}}},host:{async secondReader(){t+=3600000;return gate}}})
    const o=await app.open('filip').run({text:'Co sądzisz o filmach?',consent:true});assert.equal(n,0);if(held){assert.equal(o.held,true);assert.match(o.text,/112/)}else assert.equal(o.stale,true);app.close()
  }
})
test('łącze strony: odpowiedź sprzed snu jest nieważna i bez potwierdzenia doręczenia, ochrona przechodzi',async t=>{
  for(const [held,przespane,wazna] of [[false,120000,false],[true,120000,true],[false,1000,true]]){
    let teraz=1_800_000_000_000,oddaj;const wyslane=[];t.mock.method(Date,'now',()=>teraz)
    const l=lacze({token:'t',konto:'filip',online:()=>true,naStan(){},naLacze(){},pobierz:(u,o)=>{const b=JSON.parse(o.body);wyslane.push(b);const odp=x=>({ok:true,json:async()=>({answer:x,state:{}})});return b.action==='ask'?new Promise(r=>{oddaj=()=>r(odp({text:'stare',held,receipt:7}))}):Promise.resolve(odp({}))}})
    const p=l.pytaj('Hej');await new Promise(r=>setImmediate(r));teraz+=przespane;oddaj();const o=await p;await new Promise(r=>setImmediate(r))
    assert.equal(o.stale!==true,wazna);assert.equal(wyslane.some(b=>b.ack===7),wazna);t.mock.restoreAll()
  }
})
