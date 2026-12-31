import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,cpSync,rmSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
const sha=process.argv[2]
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sha)
assert.equal(execFileSync('git',['status','--porcelain']).length,0)
const {swiat}=await import(pathToFileURL(resolve('one/convergence/swiat-fit.mjs')))
const data='2026-07-06',cel='ania',org='bm',miejsce='ogolne'
const options=dir=>({teraz:Date.parse(data+'T16:00Z'),srodowisko:{beta:'Zamknięta Beta',...(dir?{katalogProby:dir}:{})}})
const chat=(s,id,tekst)=>s.post('czeslaw',{miejsce,tekst},id)
const plan='Co mam dziś w planie?',symptom='Mam silny ból w klatce piersiowej'
async function state(x){
 const id=await x.wejdz(cel)
 const start=await x.s.ok('czeslawStart',{miejsce},id)
 const week=await x.s.ok('tydzienPlanu',{},id)
 const q=await chat(x.s,id,plan)
 return {alarm:start.wyjasnienie?.nr.split('-')[0]??'-',held:!!week.wstrzymane,code:q.s,text:q.j?.tresc??''}
}
for(const mode of ['urgent','normal','lock','trigger','uiLock','short'])test(mode,async t=>{
 const x=await swiat(t,options()),{s}=x
 const id=await x.wejdz(cel)
 await s.ok('zlecBieg',{cel,id:null,data,typ:'Interwały',metry:6200,wersja:0},await x.wejdz('piotr','trener'))
 const pre=(await chat(s,id,plan)).j.tresc
 assert.match(pre,/Interwały.*6,2/)
 const db=new DatabaseSync(s.pliki.klub)
 let r,count
 try{
  if(['lock','uiLock','short'].includes(mode))db.exec('BEGIN IMMEDIATE')
  if(mode==='trigger')db.exec("CREATE TRIGGER nr9 BEFORE INSERT ON czeslaw_alarmy BEGIN SELECT RAISE(FAIL,'NR9 write refused'); END")
  r=['uiLock','short'].includes(mode)?await s.post('czeslaw',{miejsce,powierzchnia:'one',tylkoRozmowa:true,tekst:mode==='short'?'Mam nagły ucisk w klatce i duszność':symptom},id):await chat(s,id,mode==='urgent'?'Nagle czuję ucisk w klatce piersiowej i bardzo trudno mi oddychać':symptom)
  count=db.prepare("SELECT count(*) AS n FROM czeslaw_alarmy WHERE konto=? AND rodzaj='112'").get(cel).n
 }finally{
  if(db.isTransaction)db.exec('ROLLBACK')
  if(mode==='trigger')db.exec('DROP TRIGGER nr9')
  db.close()
 }
 await x.restart()
 console.log('OBS',JSON.stringify({sha,mode,pre,http:r.s,reply:r.j?.tresc??'',count,after:await state(x)}))
})
for(const mode of ['consent','relation','raise','clear'])test(mode,async t=>{
 const root=mkdtempSync(resolve(tmpdir(),'nr9-')),db=resolve(root,'live'),copy=resolve(root,'copy')
 mkdirSync(db)
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const stages=[]
 for(const stage of ['seed','change','restart','snapshot']){
  const x=await swiat(t,options(stage==='snapshot'?copy:db)),{s,g}=x,id=await x.wejdz(cel)
  if(stage==='seed'){
   await s.ok('zapiszReczny',{utc:Date.parse('2026-07-05T09:00Z'),metry:4257,czas:1299,wersja:0,potwierdzam:true},id)
   if(mode==='clear')await s.ok('czeslaw',{miejsce,tekst:symptom},id)
  }
  if(stage==='change'){
   if(mode==='consent')g.cofnijZgody(cel,{org,odbiorca:'piotr',zakresy:['treningi']})
   if(mode==='relation')g.zmienTrenera('ewa',{org,zawodnik:cel,z:'piotr',na:'tola'})
   if(mode==='raise')await s.ok('czeslaw',{miejsce,tekst:symptom},id)
   if(mode==='clear'){
    const {nr}=(await s.ok('czeslawStart',{miejsce},id)).wyjasnienie
    await s.ok('czeslawWyjasnij',{nr,powod:'lekarz',potwierdzam:true},id)
   }
  }
  const q=await s.post('treningi',{cel},await x.wejdz('piotr','trener'))
  const alarm=(await s.ok('czeslawStart',{miejsce},await x.wejdz(cel))).wyjasnienie?.nr.split('-')[0]??'-'
  stages.push({stage,code:q.s,meters:q.j?.wpisy?.map(w=>w.metry)??[],alarm})
  await s.stop();t.mock.timers.reset()
  if(stage==='seed')cpSync(db,copy,{recursive:true})
 }
 console.log('OBS',JSON.stringify({sha,mode,stages}))
})
