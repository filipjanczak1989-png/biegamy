import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {zbudujPomocnika} from './silnik.mjs'
function proba(t){
  const katalog=mkdtempSync(join(tmpdir(),'dor-')),zadania=[],otwarte=[];t.after(()=>{for(const p of otwarte)p.zamknij();rmSync(katalog,{recursive:true,force:true})})
  const engine={model:'claude-haiku-5-5',live:true,async ask(b){zadania.push(JSON.stringify(b.messages));return {text:'Odpowiedź numer '+zadania.length+'.',cost:.00001}}}
  return {zadania,start(){const p=zbudujPomocnika({katalog,engine});otwarte.push(p);const r=p.app.open('o/a');r.memory.ustawZgode('trwala',true);r.memory.ustawZgode('kontekst',true);return r}}
}
const q=(text,extra={})=>({text,consent:true,receipts:true,...extra})
test('awaria przed potwierdzeniem odbioru: nieodebrana wymiana nie leży na dysku i po restarcie nie idzie do modelu; odebrana wraca',async t=>{
  const s=proba(t);let r=s.start();const a=await r.run(q('Byłem dziś z córką w kinie.'));r.ack(a.receipt);await r.run(q('Potem poszliśmy na lody.'))
  r=s.start() // drugi proces na tych samych danych, pierwszy nie zdążył niczego domknąć
  await r.run(q('Co u Ciebie?'));assert.match(s.zadania.at(-1),/w kinie/);assert.doesNotMatch(s.zadania.at(-1),/na lody|numer 2/)
})
test('bez awarii: nieodebrana znika przed następnym pytaniem i przy zamknięciu; potwierdzenie obcego numeru nic nie zmienia',async t=>{
  const s=proba(t),r=s.start(),a=await r.run(q('Byłem dziś z córką w kinie.'));assert.equal(r.ack(a.receipt+7),false);await r.run(q('Co u Ciebie?'));assert.doesNotMatch(s.zadania.at(-1),/w kinie|numer 1/)
  await r.finish();const n=s.start();await n.run(q('Jesteś tam?'));assert.doesNotMatch(s.zadania.at(-1),/Co u Ciebie|numer 2/)
})
