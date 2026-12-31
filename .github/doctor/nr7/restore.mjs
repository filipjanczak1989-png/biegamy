import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,cpSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(root,...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim()
const sha=process.argv[2],utc=Date.parse('2026-12-23T09:00:00Z')
const ulica={org:'bm',id:'ulica-proby',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
const verify=(p,s)=>{assert.equal(git(p,'rev-parse','HEAD'),s);assert.equal(git(p,'status','--porcelain'),'')}
verify('.',sha)
for(const root of process.argv.slice(3)){
 const old=git(root,'rev-parse','HEAD')
 verify(root,old)
 test(old,async t=>{
  const dir=mkdtempSync(resolve(tmpdir(),'nr7-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const db=resolve(dir,'db'),back=resolve(dir,'back')
  mkdirSync(db)
  let token
  async function phase(path,where,label){
   const {swiat}=await import(pathToFileURL(resolve(path,'one/convergence/swiat-fit.mjs')))
   const {s,wejdz}=await swiat(t,{zakresy:['plan','treningi'],srodowisko:{beta:'Zamknięta Beta',katalogProby:where,ulica}})
   if(token)assert.equal((await s.surowe('kontekst',{},token)).s,401)
   const a=await wejdz('ania'),tr=await wejdz('piotr','trener'),other=await wejdz('tola','trener')
   token=a
   const post=(k,q,id=a)=>s.post(k,q,id)
   if(label==='seed'){
    console.log(old,'join',(await post('udzialUlica',{op:'dolacz',id:ulica.id,zgoda:true})).s)
    await s.ok('zapiszReczny',{utc,metry:4257,czas:1299,wersja:0,potwierdzam:true},a)
    await s.ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},a)
   }
   const alarm=(await s.ok('czeslawStart',{miejsce:'ogolne'},a)).wyjasnienie?.nr??null
   const entries=async id=>{const r=await post('treningi',id===a?{}:{cel:'ania'},id);return r.j.wpisy?.map(w=>[w.id,w.metry,w.czas])??r.s}
   const action=await post('heritage',{typ:'akcje'})
   const result={alarm,history:await entries(a),coach:await entries(tr),other:await entries(other),pain:(await post('bol',{cel:'ania'},tr)).s,credit:action.j.wklad?.metry??null,total:action.j.ulica?.metry??null}
   console.log('OBS',JSON.stringify({sha,old,label,result}))
   await s.stop();t.mock.timers.reset()
   return result
  }
  const seed=await phase(root,db,'seed')
  cpSync(db,back,{recursive:true})
  const stages=[await phase('.',db,'upgrade'),await phase('.',db,'restart'),await phase(root,back,'rollback'),await phase('.',back,'retry')]
  for(const obs of stages)assert.deepEqual(obs,seed)
 })
}
