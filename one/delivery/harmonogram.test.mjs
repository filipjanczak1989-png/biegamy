import {test} from 'node:test'
import assert from 'node:assert/strict'
import {harmonogram} from './harmonogram.mjs'
for(const tryb of ['aktywny','gotowy','offline','blad','sukces']){
 test('Nominacja · '+tryb,async()=>{
  let kontrole=0,proby=[]
  const op={stan:()=>({gotowe:tryb==='gotowy'?['A']:[]}),async sprawdz(){kontrole++;if(tryb==='offline')throw Error()},async pobierz(s){proby.push(s);if(tryb==='blad')throw Error()}}
  const h=harmonogram(op,()=>tryb==='aktywny','A')
  await Promise.all([h.sprawdz(),h.sprawdz()])
  assert.equal(kontrole,1)
  assert.deepEqual(proby,['sukces','blad'].includes(tryb)?['A']:[])
  assert.equal(h.stan().trwa,false)
  assert.equal(h.stan().faza.includes('bez zmian'),['offline','blad'].includes(tryb))
 })
}