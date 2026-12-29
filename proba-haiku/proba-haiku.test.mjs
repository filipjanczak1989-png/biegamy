import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {FAKTY,LIMIT,najwyzszyKoszt,przeprowadz,zadania} from './proba-haiku.mjs'

const decyzja=(co,x={})=>JSON.stringify({co,id:'',zdanie:'',...x})
const KORPUS={zdania:[{tury:['co mam jutro'],ok:['jutro']},{tury:['nogi jak z ołowiu'],ok:['cialo']}],rozmowy:[]}
test('próba Haiku na podstawionej sieci: liczy trafienia, czas i koszt, a zmienione fakty odrzuca',async()=>{
  let n=0,ms=0
  const w=await przeprowadz(KORPUS,async q=>{n++;ms+=1000;const s=q.messages[0].content,t=q.output_config.format?s.endsWith('jutro')?decyzja('znaczenie',{id:'jutro'}):decyzja('cialo'):s.includes('8 km')?'Jutro spokojne 9 km.':FAKTY.find(f=>s.includes(f[1]))[1];return {status:200,cialo:{stop_reason:'end_turn',content:[{type:'text',text:t}],usage:{input_tokens:1000,output_tokens:100}}}},{zegar:()=>ms})
  assert.equal(n,2+FAKTY.length);assert.deepEqual([w.rozumienie.dobrze,w.rozumienie['źle'],w.czas.rozumienie.polowa,w.bledy],[2,0,1000,0])
  assert.equal(w.dolarow,.00105);assert.deepEqual(w.mowa.filter(x=>x.odrzucone).map(x=>x.odrzucone),['nowa-liczba'])
})
test('próba Haiku: zły klucz kończy od razu, dane prywatne i zbyt duży plik nie wychodzą',async()=>{
  let n=0
  await assert.rejects(przeprowadz(KORPUS,async()=>{n++;return {status:401,cialo:{error:{type:'authentication_error'}}}}),/401/);assert.equal(n,1)
  assert.throws(()=>zadania({zdania:[{tury:['zadzwoń 600 700 800'],ok:['dzis']}],rozmowy:[]}),/adres, numer/)
  await assert.rejects(przeprowadz({zdania:Array(LIMIT.wywolan+1).fill(KORPUS.zdania[0]),rozmowy:[]},async()=>{n++}),/Za dużo/);assert.equal(n,1)
  assert.ok(najwyzszyKoszt(zadania(JSON.parse(readFileSync(new URL('../one/modele/zdania.json',import.meta.url),'utf8'))))<.1)
})
