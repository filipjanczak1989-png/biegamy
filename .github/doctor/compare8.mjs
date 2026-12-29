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
import {reference} from './sport8.mjs'
test('Historia biegowa One i niezależny zegar Warszawy',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const user=await x.wejdz('ania')
 const ask=(typ,q={})=>x.s.ok(typ,q,user)
 const entries=[]
 for(const [utc,m,cs] of [['2026-12-20T22:15Z',4257,133700],['2026-12-20T23:15Z',5000,150000],['2026-12-22T07:00Z',5000,145000]]){
  const {id}=await ask('zapiszReczny',{utc:Date.parse(utc),metry:m,czas:cs/100,wersja:(await ask('porownaj')).wersja,potwierdzam:true})
  entries.push({person:'A',kind:'run',source:'manual',id,effort:id,version:1,state:'confirmed',utc,m,cs})
 }
 const {periods:p}=reference({asOf:'2026-12-22T20:00Z',zone:'Europe/Warsaw',person:'A',entries})
 const a=await ask('analiza'),journal=await ask('porownaj')
 for(const w of ['previousWeek','thisWeek']){
  const actual=a.tygodnie.find(row=>row.od===p[w].from)?.metry
  console.log(w,p[w].from,p[w].m,actual)
  assert.equal(actual,p[w].m)
 }
 for(const w of ['today','yesterday']){
  const actual=journal.wpisy.filter(row=>row.dzien===p[w].from).reduce((n,r)=>n+r.metry,0)
  console.log(w,p[w].from,p[w].m,actual)
  assert.equal(actual,p[w].m)
 }
 const best=p.history.records['training/5000']
 const actual=a.rekordy.find(r=>r.dystans==='5 km').wyniki.find(r=>r.skad==='dziennik')
 console.log('5 km',best.source,best.seconds,actual.skad,actual.czas)
 assert.equal(actual.czas,best.seconds)
})
