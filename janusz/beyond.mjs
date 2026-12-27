import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {randomInt} from 'node:crypto'
const {swiat}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {SYSTEM}=await import(resolve('one/genesis/genesis.mjs'))
const seed=Number(process.env.SEED??randomInt(1,2147483647))
console.log({seed})
let n=seed
const draw=k=>Math.floor((n=n*16807%2147483647)*k/2147483647)
const ulica={org:'bm',id:'ulica-proby',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
for(const [a,b,total] of [[17360,8730,26090],[8730,17360,26090],[20000,20000,40000],[5000,10000,15000],[21098,4567,25665]])test('Przyrost '+a+' + '+b,async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',ulica}}),{s,g}=x
 const people=[]
 for(const name of ['Irena','Szymon','Rafał','Iwona','Halina']){
  const id='qa'+draw(10000000),nazwa=name+' '+draw(9999)
  g.utworzKonto(SYSTEM,{id,nazwa})
  g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
  const u=await x.wejdz(id)
  const save=async(metry,day,wersja)=>{
    const q={utc:Date.UTC(2026,11,day,6+draw(13),draw(60)),metry,czas:Math.round(metry*.34),wersja,potwierdzam:true}
    await s.ok('zapiszReczny',q,u)
    const retry=await s.post('zapiszReczny',q,u)
    console.log(JSON.stringify({id,nazwa,q,retry:retry.s}))
    assert.ok([200,409].includes(retry.s))
  }
  const count=people.length+1
  for(let j=0;j<count;j++)await save(1200+draw(1500),j+1,j)
  await s.ok('udzialUlica',{op:'dolacz',id:ulica.id,zgoda:true},u)
  people.push({id,u,count,save})
 }
 const view=async id=>s.her(await x.wejdz(id),{typ:'akcje'})
 const sum=async()=> (await view(people[2].id)).ulica.metry
 const base=await sum()
 for(const [i,m] of [a,b].entries()){
  const p=people[i],v=(await view(p.id)).wklad.metry
  await p.save(m,9+draw(12),p.count)
  assert.equal((await view(p.id)).wklad.metry-v,m)
 }
 assert.equal(await sum()-base,total)
 await x.restart()
 const actual=await sum()-base
 console.log({base,actual,total})
 assert.equal(actual,total)
})
