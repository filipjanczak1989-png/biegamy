import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]
assert.match(sha,/^[a-f0-9]{40}$/)
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
import test from 'node:test'
const {swiat}=await import(pathToFileURL(resolve('one/convergence/swiat-fit.mjs')))
console.log(sha)
const id=n=>String(n).padStart(32,'0')
for(const action of ['Stadion','Ulica']){
 test('Domyślne urządzenie w pomieszczeniu a teren '+action,async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),u=await x.wejdz('ania')
  const ask=(typ,q)=>x.s.ok(typ,q,u)
  const put=(rodzaj,id,dane,wersja=0)=>ask('zapiszTeczke',{rodzaj,id,dane,wersja})
  const read=async()=>Object.fromEntries((await ask('teczka',{rodzaj:'sprzet'})).wpisy.map(x=>[x.rodzaj,x.razem]))
  const run=action==='Stadion',external=run?'Buty':'Rower',inside=run?'Bieżnia':'Trenażer'
  for(const [i,rodzaj] of [external,inside].entries())
   await put('sprzet',id(i+1),{rodzaj,nazwa:'Test '+rodzaj,od:'2026-12-01',poczatek:0,limit:null,domyslny:['*'],archiwum:null,korekta:0})
  const before=await read()
  let key
  if(run){
   const w=await ask('zapiszReczny',{utc:Date.UTC(2026,11,21,8),metry:4257,czas:1337,wersja:0,potwierdzam:true})
   key='reczny/'+w.id
  }else{
   await ask('zapiszAktywnosc',{id:id(9),wersja:0,rodzaj:'Rower',dzien:'2026-12-22',minuty:90,metry:40000})
   key='aktywnosc/'+id(9)
  }
  await put('szczegoly',key,{teren:action})
  const automatic=await read()
  await put('szczegoly',key,{teren:action,sprzet:[id(1)]},1)
  const explicit=await read()
  console.log(JSON.stringify({action,before,automatic,explicit}))
  assert.equal(explicit[inside],before[inside])
  assert.equal(explicit[external]-before[external],run?4257:40000)
  assert.equal(automatic[inside],before[inside],'Oczekiwanie odbiorowe: oznaczenie stadionu lub ulicy nie zwiększa przebiegu urządzenia stacjonarnego')
 })
}
