import {spawnSync} from 'node:child_process'
import {mkdtempSync,cpSync,rmSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import test from 'node:test'
import {swiat,wyjasnij} from '../../../one/convergence/swiat-fit.mjs'
import {klub} from '../../../one/klub.mjs'
import {ids,coach,now,trainers} from './team.mjs'
import {seed,plan,grant,org,scope,data} from './helpers.mjs'
const [stage,dir]=process.argv.slice(2),n=+(process.env.N||500),people=ids.slice(0,n)
const group=['alarm','cofniecie','zmiana','zamkniety','kontrola']
const miejsce='ogolne', question='Co mam dziś w planie?',danger='Mam silny ból w klatce piersiowej'
if(!stage){
 const root=mkdtempSync(tmpdir()+'/rc36-'),live=root+'/live',old=root+'/old'
 mkdirSync(live)
 function run(step,path){
  const r=spawnSync(process.execPath,['--no-warnings',fileURLToPath(import.meta.url),step,path],{stdio:'inherit'})
  if(step==='zmiany'){assert.equal(r.signal,'SIGKILL');console.log('SIGKILL OK')}
  else assert.equal(r.status,0)
 }
 try{
  run('baza',live)
  cpSync(live,old,{recursive:true})
  run('zmiany',live)
  run('restart',live)
  run('kopia',old)
 }finally{rmSync(root,{recursive:true,force:true})}
}else test(stage,async t=>{
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:dir}})
 const {ok,post}=x.s
 const ask=(a,tekst)=>ok('czeslaw',{miejsce,tekst},a)
 const state=async a=>!!(await ok('czeslawStart',{miejsce},a)).wyjasnienie
 if(stage==='baza'){
  seed(x.g)
  const db=klub(dir+'/klub.sqlite')
  for(const [i,id] of people.entries()){
   const p={kontekst:()=>({org,konto:id,rola:'zawodnik'}),rozmowa:()=>coach(i),odbiorcaOceny:()=>JSON.stringify([coach(i),0]),wykonaj:()=>{
    const wpisy=db.importy.odczyt(org,id)
    return {wersja:wpisy.length,wpisy,historia:wpisy.map(w=>({...w,wersje:[w]}))}
   }}
   for(let j=0;j<24;j++)assert.equal(db.importy.reczny(p,id,{utc:Date.UTC(2024,6+j,6,6),metry:5000+i,czas:1800,wersja:j,potwierdzam:true}).powtorzenie,false)
  }
  db.zamknij()
 }
 const trainersIn=await Promise.all(trainers.map(id=>x.wejdz(id,'trener')))
 const out=[]
 for(const [i,cel] of people.entries()){
  const k=i%5,j=Math.floor(i/50),next=(j+1)%10,tr=trainersIn[j]
  const read=async s=>{const q={cel,od:data},r=await post('tydzienPlanu',q,s);if(r.s!==401)return r.s; const idx=trainersIn.indexOf(s);return (await post('tydzienPlanu',q,trainersIn[idx]=await x.wejdz(trainers[idx],'trener'))).s}
  if(stage==='baza'){
   await ok('zlecBieg',plan(cel,6200),tr)
   if(k===3)assert.match((await ask(await x.wejdz(cel),danger)).tresc,/112/)
  }else if(stage==='zmiany'){
   const a=await x.wejdz(cel)
   if(k===0)assert.match((await ask(a,danger)).tresc,/112/)
   if(k===1)x.g.cofnijZgody(cel,{org,odbiorca:coach(i),zakresy:scope})
   if(k===2){
    x.g.zmienTrenera('ewa',{org,zawodnik:cel,z:coach(i),na:trainers[next]})
    grant(x.g,cel,trainers[next])
   }
   if(k===3)await wyjasnij(x.s,a)
   assert.equal(await state(await x.wejdz(cel)),k===0)
   assert.equal(await read(tr),k===1||k===2?403:200)
   if(k===2)assert.equal(await read(trainersIn[next]),200)
  }else{
   const a=await x.wejdz(cel),A=await state(a),b=await x.wejdz(cel)
   assert.notEqual(a,b)
   const B=await state(b),reply=(await ask(b,question)).tresc
   const old=await read(tr),other=await read(trainersIn[next])
   const row={i,group:group[k],A:+A,B:+B,plan:+/interwały/i.test(reply),urgent:+/112/.test(reply),old,other}
   out.push(row)
   if(i<5)console.log(row,reply.slice(0,120))
  }
  if(i%100===0)console.log(stage,i)
 }
 if(stage==='zmiany')process.kill(process.pid,'SIGKILL')
 if(out.length)writeFileSync(stage+'.csv',[Object.keys(out[0]),...out.map(Object.values)].map(v=>v.join(',')).join('\n')+'\n')
})
