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
const scope=['plan','treningi','odczucia','bol'],org='bm',trener='piotr'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
test('TABS',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},zakresy:scope}),{s,g}=x
 const ids=['ania','ela']
 for(let i=2;i<50;i++){
  const konto='test'+String(i).padStart(4,'0')
  ids.push(konto)
  g.utworzKonto(SYSTEM,{id:konto,nazwa:'Osoba '+konto})
  g.nadajRole('ewa',{org,konto,rola:'zawodnik'})
  g.polaczZTrenerem('ewa',{org,zawodnik:konto,trener})
  g.udzielZgody(konto,{org,odbiorca:trener,zakresy:scope,tekst:'proba-zgody'})
 }
 const child=spawn('python3',[fileURLToPath(new URL('./tabs.py',import.meta.url))],{stdio:['pipe','pipe','inherit']})
 let text=''
 child.stdout.on('data',d=>text+=d)
 const done=new Promise(resolve=>child.on('close',resolve))
 child.stdin.end(JSON.stringify([s.adres(),await x.wejdz(trener,'trener'),await x.wejdz(trener,'trener'),await x.wejdz(ids.at(-1))]))
 if(await done!==0)throw Error('Chromium incomplete')
 console.log(text)
 const {seq,fresh}=JSON.parse(text)
 assert.equal(fresh,ids.at(-1))
 assert.deepEqual(seq.sort(),ids.sort())
})
