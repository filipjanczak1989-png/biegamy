import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
assert.equal(git('rev-parse','HEAD'),process.argv[2])
assert.equal(git('status','--porcelain'),'')
console.log(process.argv[2])
const {swiat}=await import(pathToFileURL(resolve('one/convergence/swiat-fit.mjs')))
test('Pulpit trenera, zgłoszenie bólu z drugiego konta',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},zakresy:['plan','treningi','odczucia','bol']})
 const {s}=x,piotr=await x.wejdz('piotr','trener'),ania=await x.wejdz('ania')
 await s.ok('zapiszSezon',{cel:'ania',bloki:[{nazwa:'Baza',rodzaj:'Baza',od:'2026-12-28',do:'2027-01-24',cele:[30001,0,41002,34997]}],zastap:[]},piotr)
 const child=spawn('python3',['-u',fileURLToPath(new URL('./live14.py',import.meta.url))],{stdio:['pipe','inherit','inherit']})
 child.stdin.end(JSON.stringify([s.adres(),piotr,ania]))
 const [status]=await once(child,'exit')
 assert.equal(status,0)
})
