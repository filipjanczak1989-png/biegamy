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
import {mkdtempSync,mkdirSync,cpSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
for(const path of process.argv.slice(3)){
 const old=execFileSync('git',['-C',path,'rev-parse','HEAD'],{encoding:'utf8'}).trim()
 assert.equal(execFileSync('git',['-C',path,'status','--porcelain']).length,0)
 test('UP-'+old,async t=>{
  const dir=mkdtempSync(resolve(tmpdir(),'iv-up-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const db=resolve(dir,'database'),backup=resolve(dir,'backup')
  mkdirSync(db)
  let token
  async function open(root,where,seed=false){
   const {swiat}=await import(pathToFileURL(resolve(root,'one/convergence/swiat-fit.mjs')))
   const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',katalogProby:where}})
   if(token){
    const {s}=await x.s.surowe('kontekst',{},token)
    console.log('previousSession',s)
    assert.equal(s,401)
   }
   const id=await x.wejdz('ania')
   token=id
   const read=()=>x.s.ok('porownaj',{},id)
   if(seed)await x.s.ok('zapiszReczny',{utc:Date.parse('2026-12-23T09:00:00Z'),metry:4257,czas:1299,wersja:(await read()).wersja,potwierdzam:true},id)
   let details
   if(process.env.NR5_DETAILS==='1'){
    if(seed){
     const coach=await x.wejdz('piotr','trener')
     await x.s.ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-30',typ:'Spokojny bieg',metry:8000,wersja:0},coach)
     await x.s.ok('wiadomosc',{klucz:'a'.repeat(32),tekst:'Archiwum NR5'},id)
     await x.s.ok('zapiszBol',{id:'b'.repeat(32),wersja:0,dzien:'2026-12-23',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'NR5',stan:'trwa',koniec:null,dlaTrenera:false},id)
    }
    const mail=(await x.s.ok('skrzynka',{},id)).wiadomosci.map(m=>m.tekst)
    const pain=(await x.s.ok('bol',{},id)).zgloszenia.map(p=>[p.id,p.opis,p.miejsce,p.dzien,p.dlaTrenera])
    const plan=(await x.s.ok('tydzienPlanu',{od:'2026-12-28'},id)).jednostki.map(p=>[p.data,p.metry,p.typ])
    details={mail,pain,plan}
    console.log(JSON.stringify(details))
    assert.deepEqual(mail,['Archiwum NR5'])
    assert.deepEqual(plan,[['2026-12-30',8000,'Spokojny bieg']])
    assert.equal(pain.length,1)
    assert.equal(pain[0][4],false)
    assert.deepEqual(pain[0].slice(0,4),['b'.repeat(32),'NR5','Kolano','2026-12-23'])
   }
   const {wpisy}=await read()
   assert.equal(wpisy.length,1)
   const {id:key,dostawca,metry,czas,utc}=wpisy[0]
   console.log(old,seed?'seed':where===backup?'rollback':'update',{key,dostawca,metry,czas,utc})
   await x.s.stop()
   t.mock.timers.reset()
   return {key,dostawca,metry,czas,utc,details}
  }
  const ref=await open(path,db,true)
  cpSync(db,backup,{recursive:true})
  assert.deepEqual(await open('.',db),ref)
  assert.deepEqual(await open('.',db),ref)
  assert.deepEqual(await open(path,backup),ref)
  assert.deepEqual(await open('.',backup),ref)
  assert.ok(ref.key&&ref.dostawca==='reczny'&&ref.metry===4257&&ref.czas===1299&&ref.utc===Date.parse('2026-12-23T09:00:00Z'))
 })
}
