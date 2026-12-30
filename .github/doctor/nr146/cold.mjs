// Three independent Node processes, same synthetic SQLite files. Never persist sessions.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
const [,script,sha,phase,dir]=process.argv
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
assert.match(sha,/^[a-f0-9]{40}$/)
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
console.log('product',sha,process.version)
const ids=['ania','ela',...Array.from({length:48},(_,i)=>'runner'+(i+10))]
const zakresy=['plan','treningi','odczucia','bol']
const read=(folder,key)=>JSON.parse(readFileSync(join(folder,key+'.json')))
if(phase){
 const one=p=>import(pathToFileURL(resolve('one',p+'.mjs')))
 const {swiat}=await one('convergence/swiat-fit'),{SYSTEM}=await one('genesis/genesis')
 test(phase,async t=>{
  const x=await swiat(t,{zakresy,srodowisko:{katalogProby:dir,beta:'Zamknięta Beta'}})
  const {s,g}=x
  const save=v=>writeFileSync(join(dir,phase+'.json'),JSON.stringify(v),{flag:'wx'})
  if(phase==='seed')for(const konto of ids.slice(2)){
   g.utworzKonto(SYSTEM,{id:konto,nazwa:'Osoba '+konto})
   g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
   g.polaczZTrenerem('ewa',{org:'bm',zawodnik:konto,trener:'piotr'})
   g.udzielZgody(konto,{org:'bm',odbiorca:'piotr',zakresy,tekst:'proba-zgody'})
  }
  let coach=await x.wejdz('piotr','trener')
  const page=(strona,uklad=null)=>s.ok('panelTrenera',{strona,uklad},coach)
  const rest=async first=>{
   let token=first.uklad,seq=first.osoby.map(o=>o.id)
   for(let i=1;i<first.stron;i++){
    const p=await page(i,token)
    seq.push(...p.osoby.map(o=>o.id))
    token=p.uklad
   }
   return seq
  }
  if(phase==='seed'){
   const first=await page(0),seq=await rest(first),last=seq.at(-1)
   assert.deepEqual([...seq].sort(),[...ids].sort())
   await s.ok('zapiszBol',{id:'3'.repeat(32),wersja:0,dzien:'2026-12-23',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'NR-COLD',stan:'trwa',koniec:null,dlaTrenera:true},await x.wejdz(last))
   return save({first,last})
  }
  const {first,last}=read(dir,'seed')
  const pain=p=>p.osoby.find(o=>o.id===last)?.sygnaly.some(v=>v.rodzaj==='zgłoszony ból')
  if(phase==='resume'){
   const seq=await rest(first),fresh=await page(0)
   g.cofnijZgody(last,{org:'bm',odbiorca:'piotr',zakresy:['bol']})
   const old=await x.st('panelTrenera',{strona:0,uklad:fresh.uklad},coach)
   coach=await x.wejdz('piotr','trener')
   const again=await page(0,fresh.uklad)
   return save({seq,old,fresh:fresh.osoby[0].id,active:pain(fresh),revoked:pain(again),token:fresh.uklad})
  }
  const stale=await page(0,read(dir,'resume').token),fresh=await page(0)
  async function check(p){
   const rows=[...p.osoby]
   let u=p.uklad
   for(let i=1;i<p.stron;i++){const next=await page(i,u);rows.push(...next.osoby);u=next.uklad}
   const person=rows.find(o=>o.id===last)
   return {complete:rows.length===50&&ids.every(id=>rows.some(o=>o.id===id)),pain:person?.sygnaly.some(v=>v.rodzaj==='zgłoszony ból'),marker:JSON.stringify(rows).includes('NR-COLD')}
  }
  save([await check(stale),await check(fresh)])
 })
}else{
 const temp=mkdtempSync(join(tmpdir(),'nr-cold-'))
 try{
  for(const name of ['seed','resume','verify'])execFileSync(process.execPath,['--no-warnings',fileURLToPath(import.meta.url),sha,name,temp],{timeout:45000,encoding:'utf8'})
  const {last}=read(temp,'seed'),{seq,old,fresh,active,revoked}=read(temp,'resume'),verify=read(temp,'verify')
  console.log({last,old,fresh,active,revoked,total:seq.length,unique:new Set(seq).size,missing:ids.filter(i=>!seq.includes(i)),verify})
  test('COLD-LIST',()=>assert.deepEqual([...seq].sort(),[...ids].sort()))
  test('COLD-PAIN',()=>{assert.equal(fresh,last);assert.equal(active,true)})
  test('COLD-SCOPE',()=>{
   assert.equal(active,true)
   assert.equal(old,401)
   assert.equal(revoked,false)
   for(const v of verify)assert.deepEqual(v,{complete:true,pain:false,marker:false})
  })
 }finally{rmSync(temp,{recursive:true,force:true})}
}
