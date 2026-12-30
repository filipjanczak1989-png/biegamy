import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
console.log('product',sha,process.version)
const one=p=>import(pathToFileURL(resolve('one',p+'.mjs')))
const {swiat}=await one('convergence/swiat-fit')
test('COUNT-COLD',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const read=async()=>x.s.ok('panelTrenera',{},await x.wejdz('piotr','trener'))
 const team=(await read()).osoby.map(w=>w.id)
 const z=await x.wejdz('ania')
 const q={utc:Date.parse('2026-12-22T23:15Z'),metry:4257,czas:1299,wersja:0,potwierdzam:true}
 const receipt=await x.st('zapiszReczny',q,z)
 x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
 await x.restart()
 const coach=await x.wejdz('piotr','trener')
 const view=cel=>x.st('treningi',{cel},coach)
 const {wpisy}=await x.s.ok('porownaj',{},await x.wejdz('ania'))
 const rows=wpisy.map(({metry,utc,czas})=>({metry,utc,czas}))
 const data={team,receipt,rows,denied:await view('ania'),allowed:await view('ela')}
 console.log(JSON.stringify(data))
 assert.deepEqual(team.sort(),['ania','ela'])
 assert.equal(receipt,200)
 assert.deepEqual(rows,[{metry:q.metry,utc:q.utc,czas:q.czas}])
 assert.deepEqual([data.denied,data.allowed],[403,200])
})
