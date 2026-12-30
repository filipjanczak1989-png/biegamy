// RC XV: HTTP only, server-side ordering handle from One 1.4.5.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]??'9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
assert.match(sha,/^[a-f0-9]{40}$/)
function guard(){
 assert.equal(git('rev-parse','HEAD'),sha)
 assert.equal(git('status','--porcelain'),'')
}
guard()
console.log('product',sha,process.version)
const one=p=>import(pathToFileURL(resolve('one',p+'.mjs')))
const {swiat}=await one('convergence/swiat-fit'),{SYSTEM}=await one('genesis/genesis')
for(const n of [50,125])test(n===50?'XV-01':'Integrator XV-05',async t=>{
 guard()
 const zakresy=['plan','treningi','odczucia','bol']
 const {s,g,wejdz}=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},zakresy})
 const ids=['ania','ela']
 for(let i=0;i<n-2;i++){
  const konto='z'+String(i).padStart(n===50?2:31,'0')
  ids.push(konto)
  g.utworzKonto(SYSTEM,{id:konto,nazwa:'Osoba '+konto})
  g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
  g.polaczZTrenerem('ewa',{org:'bm',zawodnik:konto,trener:'piotr'})
  g.udzielZgody(konto,{org:'bm',odbiorca:'piotr',zakresy,tekst:'proba-zgody'})
 }
 const coach=await wejdz('piotr','trener')
 const page=async(strona,uklad=null)=>{
  const p=await s.ok('panelTrenera',{strona,uklad},coach)
  assert.equal(p.strona,strona)
  assert.equal(p.liczba,n)
  assert.match(p.uklad,/^[A-Za-z0-9_-]{16}$/)
  return p
 }
 const read=async first=>{
  const list=[...first.osoby]
  for(let i=1;i<first.stron;i++)list.push(...(await page(i,first.uklad)).osoby)
  assert.deepEqual(list.map(r=>r.id).sort(),[...ids].sort())
  return list
 }
 const before=(await read(await page(0))).map(r=>r.id)
 const first=await page(0),last=before.at(-1)
 assert.deepEqual(first.osoby.map(r=>r.id),before.slice(0,12))
 await s.ok('zapiszBol',{id:'1'.repeat(32),wersja:0,dzien:'2026-12-21',miejsce:'Kolano',strona:'lewa',nasilenie:'Lekki',wplyw:'Trenuję mniej',opis:'próba',stan:'trwa',koniec:null,dlaTrenera:true},await wejdz(last))
 const fresh=await page(0)
 assert.equal(fresh.osoby[0].id,last)
 assert.notEqual(fresh.uklad,first.uklad)
 const seen=await read(first)
 assert.deepEqual(seen.map(r=>r.id),before)
 assert.ok(seen.at(-1).sygnaly.some(v=>v.rodzaj==='zgłoszony ból'))
 const reordered=await read(fresh)
 assert.deepEqual(reordered.map(r=>r.id),[last,...before.slice(0,-1)])
 console.log({n,pages:first.stron,originalBytes:Buffer.byteLength(JSON.stringify(before)),handle:first.uklad.length,unique:new Set(seen.map(a=>a.id)).size,from:n,to:1})
 guard()
})
