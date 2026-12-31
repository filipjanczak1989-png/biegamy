import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {DIALOGI} from './dialogi.mjs'
for(const d of DIALOGI)test('wzorcowa rozmowa przechodzi bez zmian: '+d.tytul,async()=>{
  let odp='';const app=lab({soul:dusza(),engine:{model:'claude-haiku-5-5',live:false,ask:async()=>({text:odp,cost:0})}}),p=app.open(d.konto),zle=[]
  for(const z of ['trwala','kontekst'])p.memory.ustawZgode(z,true)
  assert.ok(d.tury.length>=20);for(const [t,o] of d.tury){odp=o;const r=await p.run({text:t,consent:true});if(r.text!==o)zle.push([t,o,r.text,r.diag?.odrzucenie,r.diag?.poprawki,r.diag?.kod])}
  app.close();assert.deepEqual(zle,[])
})
