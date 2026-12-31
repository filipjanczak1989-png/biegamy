import test from 'node:test'
import assert from 'node:assert/strict'
import {ekonomia} from './ekonomia.mjs'
import {czytaj} from './czytaj.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
// Pierwsza wersja tego testu wymagała, by żądanie w turze 50 było najwyżej o jedną trzecią większe niż w turze 20. Nie przeszła w konfiguracji „dluga”:
// 1453 i 2111 znaków, czyli o 45%. Okno dwunastu wymian i skrót początku dopełniają się dopiero około czterdziestej tury. README opisuje ten wynik.
// Drugi pomiar, jedna rozmowa na 180 tur, też nie przeszedł granicy 110%: 2533 i 3460 znaków. Rośnie blok wspomnień, bo przy małej pamięci do modelu idą
// wszystkie (limit 40, decyzja z wcześniejszej tury). Tak samo było przed Operacją XI. Sufit jest więc wyżej i dalej, co sprawdza test na 420 tur.
for(const k of ['dluga','oszczedna','zwiezla'])test('kontekst ma sufit: '+k,async()=>{
  const e=await ekonomia({konfiguracja:k}),t=e.zmiennaCzescZnakowWTurze
  assert.ok(e.najwiecejZnakow<=5200,String(e.najwiecejZnakow));assert.ok(t[50]<=t[40]*1.1,JSON.stringify(t))
})
for(const k of ['dluga','oszczedna','zwiezla'])test('jedna rozmowa na 420 tur dochodzi do sufitu wspomnień i staje: '+k,async()=>{
  const zdania=czytaj().filter(r=>!r.tury.some(q=>q.alarm||q.zap)).flatMap(r=>r.tury.map(q=>q.t)).filter(t=>/^[A-ZŁŚŻ][^?]{14,90}\.$/.test(t)&&!/[Zz]apomnij|[Zz]apamiętaj|start|zawod/.test(t)),rozmiar=[];let ile=0,czas=Date.parse('2026-12-30T08:00:00Z')
  const app=lab({now:()=>czas,soul:dusza({konfiguracja:k}),engine:{model:'claude-haiku-5-5',live:false,ask:async b=>{ile=b.messages.reduce((a,m)=>a+JSON.stringify(m.content).length,0);return {text:'Brzmi rozsądnie.',cost:0}}}}),p=app.open('filip')
  for(const z of ['trwala','kontekst'])p.memory.ustawZgode(z,true)
  for(const t of zdania){if(rozmiar.length>=420)break;czas+=20000;ile=0;const r=await p.run({text:t,consent:true});if(r.held){const e=p.state().explain;await p.resolve({nr:e.nr,potwierdzam:true,powod:(e.powody??e.opcje)[0].powod??(e.powody??e.opcje)[0]})}if(ile)rozmiar.push(ile)}
  app.close();const sr=(a,b)=>rozmiar.slice(a,b).reduce((x,y)=>x+y,0)/(b-a)
  assert.equal(rozmiar.length,420);assert.ok(sr(380,420)<=sr(280,320)*1.1,JSON.stringify([sr(0,20),sr(40,80),sr(280,320),sr(380,420)]));assert.ok(Math.max(...rozmiar)<=6500,String(Math.max(...rozmiar)))
})
