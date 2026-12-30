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
const {swiat}=await one('convergence/swiat-fit'),{SYSTEM}=await one('genesis/genesis')
import {createInterface} from 'node:readline'
const now=Date.parse('2026-12-30T12:00Z')
test('host',async t=>{
 const x=await swiat(t,{teraz:now,srodowisko:{beta:'Zamknięta Beta'},zakresy:['plan','treningi','odczucia','bol']})
 const send=o=>console.log('JSON '+JSON.stringify(o))
 send(x.s.adres())
 for await(const line of createInterface({input:process.stdin})){
  const [cmd,arg]=JSON.parse(line)
  if(cmd==='login')send(await x.wejdz(arg,arg==='piotr'?'trener':'zawodnik'))
  if(cmd==='time'){x.czas(now+arg);send(true)}
  if(cmd==='revoke'){x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']});send(true)}
  if(cmd==='count'){
   const id=await x.wejdz('ania')
   const [op,q,key]=({message:['skrzynka',{},'wiadomosci'],pain:['bol',{},'zgloszenia'],plan:['tydzienPlanu',{od:'2026-12-28'},'jednostki']})[arg]
   send((await x.s.ok(op,q,id))[key].map(w=>w.tekst??w.opis))
  }
  if(cmd==='mail'){
   const a=await x.wejdz('ania')
   if(arg){
    await x.s.ok('wiadomosc',{cel:'ania',klucz:'a'.repeat(32),tekst:'Archiwum NR5'},await x.wejdz('piotr','trener'))
    for(let i=0;i<31;i++)await x.s.ok('wiadomosc',{klucz:String(i).padStart(32,'0'),tekst:'Proba '+i},a)
   }
   send((await x.s.ok('powiadomienia',{},a)).nowe)
  }
  if(cmd==='runs')send((await x.s.ok('treningi',{},await x.wejdz(arg))).wpisy.map(w=>[w.metry,w.czas]))
  if(cmd==='end')break
 }
})
