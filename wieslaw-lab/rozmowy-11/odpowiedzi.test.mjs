import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {DOBRE,ZLE} from './odpowiedzi.mjs'
async function pokoj(){
  let odp='Aha.';const app=lab({soul:dusza(),engine:{model:'claude-haiku-5-5',live:false,ask:async()=>({text:odp,cost:0})}}),p=app.open('filip')
  for(const z of ['trwala','kontekst'])p.memory.ustawZgode(z,true)
  return {app,mow:(t,o='Aha.')=>{odp=o;return p.run({text:t,consent:true})}}
}
test('kontrola nie psuje dobrych odpowiedzi: żart, sprzeciw, przyznanie się do błędu i pożegnanie przechodzą co do znaku',async()=>{
  const zle=[]
  for(const [t,o] of DOBRE){const s=await pokoj();await s.mow('Cześć.');await s.mow('Tak sobie siedzę.');const r=await s.mow(t,o);if(r.text!==o)zle.push([t,r.text,r.diag?.odrzucenie,r.diag?.poprawki]);s.app.close()}
  assert.deepEqual(zle,[])
})
test('zmyślone życie, zmyślone wspomnienia, pochlebstwa, wykłady i zatrzymywanie na pożegnanie nie docierają do rozmówcy',async()=>{
  const zle=[]
  for(const [przed,t,o,fragment] of ZLE){const s=await pokoj();for(const x of przed)await s.mow(x);const r=await s.mow(t,o);if(r.text.includes(fragment)||!r.text.trim())zle.push([t,r.text,r.diag?.odrzucenie]);s.app.close()}
  assert.deepEqual(zle,[])
})
test('odpowiedź na prośbę o rozwinięcie nie jest skracana do pogawędki',async()=>{
  const s=await pokoj(),o=Array.from({length:8},()=>'Sfermentowane ciasto dojrzewa powoli i dlatego chleb pachnie inaczej niż bułka ze sklepu.').join(' ')
  assert.equal((await s.mow('Opowiedz dokładnie, jak powstaje chleb na zakwasie.',o)).text.length,o.length);s.app.close()
})
