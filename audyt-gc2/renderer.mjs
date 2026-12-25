import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const states='spoczynek powitanie sluchanie namysl mowienie wyjasnianie motywowanie radosc gratulacje troska ostrzezenie pozegnanie'.split(' ')
export function sprawdz(wspolny,op,args){
 assert.equal(typeof wspolny,'boolean')
 assert.ok(Array.isArray(args))
 if(op==='stan'){
  assert.ok(args.length===1||args.length===2)
  assert.ok(states.includes(args[0]))
  if(wspolny)assert.ok(!['troska','ostrzezenie'].includes(args[0]))
  if(args.length===2){
   assert.deepEqual(Object.keys(args[1]),['sila'])
   assert.ok(Number.isFinite(args[1].sila))
  }
 }else if(op==='usta'){
  assert.equal(args.length,1)
  assert.ok(Number.isInteger(args[0])&&args[0]>=0&&args[0]<=4)
 }else if(['mow','pauza'].includes(op)){
  assert.equal(args.length,1)
  assert.equal(typeof args[0],'boolean')
 }else{assert.equal(op,'zwolnij');assert.equal(args.length,0)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!process.argv[2])throw Error('Brak zapisu wywołań renderera')
 const calls=JSON.parse(readFileSync(process.argv[2]))
 assert.ok(calls.length>0)
 for(const x of calls){
  assert.deepEqual(Object.keys(x).sort(),['args','op','wspolny'])
  sprawdz(x.wspolny,x.op,x.args)
 }
 for(const op of ['stan','usta','mow','pauza','zwolnij'])assert.ok(calls.some(x=>x.op===op),op)
 for(const v of [true,false])assert.ok(calls.some(x=>x.wspolny===v&&x.op==='stan'))
 console.log(calls.length,'wywołań, zakres parametrów zgodny')
}
