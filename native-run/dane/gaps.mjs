import test from 'node:test'
import assert from 'node:assert/strict'
import {load,open,run,sha} from './host.mjs'
const {swiat}=await load('convergence/swiat-fit')
const {klub}=await load('klub')
console.log(sha)
test('NR02-01 · jedna jednostka powinna mieć wykonanie albo możliwość przypisania',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const {s}=x,a=await x.wejdz('ania')
 await s.ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-22',typ:'Spokojny bieg',metry:10000,wersja:0},await x.wejdz('piotr','trener'))
 const k=klub(s.pliki.klub)
 try{
  k.importy.telefon(s.wnetrze().p,a,{...run(0),utc:Date.parse('2026-12-22T06:00Z'),metry:10000,czas:3000,ruch:2950})
 }finally{k.zamknij()}
 const calendar=(await s.ok('mojKalendarz',{od:'2026-12-21'},a)).wpisy
 const choices=(await s.ok('historiaSerii',{},a)).wybory??[]
 const plan=calendar.find(c=>c.co==='trening')
 assert.equal((await x.dziennik(a)).raport.metry,10000)
 console.log(JSON.stringify({planState:plan.stan,choices:choices.length}))
 assert.ok(plan.stan==='wykonany'||choices.some(c=>c.id==='nr02_0'&&c.plany.includes(plan.id)))
})
test('NR02-02 · bieg w dalekiej przyszłości nie może trafić do salda',()=>{
 const h=open(':memory:')
 try{
  try{h.send({...run(0),utc:Date.UTC(2098,0,1)})}catch(e){if(!(e instanceof RangeError||[400,409].includes(e.kod)))throw e}
  assert.equal(h.read().raport.metry,0)
 }finally{h.close()}
})
