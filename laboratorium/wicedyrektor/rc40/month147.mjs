import {spawnSync} from 'node:child_process'
import {mkdtempSync,cpSync,rmSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {ids,coach,now} from '../rc38/team.mjs'
import {seed,plan,scope,off,pain} from '../rc38/helpers.mjs'
const [stage,dir]=process.argv.slice(2),n=+(process.env.N||500),people=ids.slice(0,n)
const time=d=>now+d*86400000,date=d=>new Date(time(d)).toISOString().slice(0,10)
if(!stage){
 const root=mkdtempSync(tmpdir()+'/rc38-'),live=root+'/live',old=root+'/old'
 mkdirSync(live)
 function run(step,path){
  const r=spawnSync(process.execPath,['--no-warnings',process.argv[1],step,path],{stdio:'inherit'})
  if(step==='edit'){assert.equal(r.signal,'SIGKILL');console.log('SIGKILL OK')}
  else assert.equal(r.status,0)
 }
 try{
  run('begin',live)
  cpSync(live,old,{recursive:true})
  run('edit',live)
  run('finish',live)
  run('off',live)
  run('on',live)
  run('restore',old)
 }finally{rmSync(root,{recursive:true,force:true})}
}else test(stage,async t=>{
 const ranges={begin:[0,10],edit:[10,15],finish:[15,30]}
 const [from,end]=ranges[stage]||[30,31]
 const x=await swiat(t,{teraz:time(from),zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:dir,wylaczone:stage==='on'?[]:off}})
 const {ok,post}=x.s,file=dir+'/../expected.json'
 if(stage==='begin'&&n>2)seed(x.g)
 const expected=stage==='begin'?[]:JSON.parse(readFileSync(file))
 const totals={stage,plans:0,runs:0,metres:0,msg:0,pain:0,assistant:0}
 for(let d=from;d<end;d++){
  x.czas(time(d))
  const sessions={}
  for(const [i,cel] of people.entries()){
   if(d<30&&i%10!==d%10)continue
   const a=await x.wejdz(cel),tr=sessions[coach(i)]??=await x.wejdz(coach(i),'trener')
   const data=date(i%10+20),tekst='Wiadomość RC38 nr '+i
   const r=await post('czeslawStart',{miejsce:'ogolne'},a)
   assert.equal(r.s,stage==='on'?200:503)
   totals.assistant++
   if(d<10){
    const {id,wersja}=await ok('zlecBieg',{...plan(cel,6200),data},tr)
    expected[i]={id,wersja}
    await ok('wiadomosc',{klucz:(i+100).toString(16).padStart(32,'0'),tekst},a)
    totals.msg++
   }else if(d<20){
    const {id,wersja}=expected[i]
    await ok('zlecBieg',{...plan(cel,2300+i,wersja,id),data},tr)
   }else{
    const p=await ok('tydzienPlanu',{od:data},a)
    if(i===0&&process.env.DEBUG)console.log(JSON.stringify(p).slice(0,500))
    assert.equal(p.jednostki.find(j=>j.data===data)?.metry,2300+i)
    const m=await ok('skrzynka',{cel},tr)
    assert.ok(JSON.stringify(m).includes(JSON.stringify(tekst)))
    totals.msg++
   }
   totals.plans++
   if(d<30){
    await ok('zapiszReczny',{utc:time(d)-3600000,metry:5000+i+d,czas:1800,wersja:Math.floor(d/10),potwierdzam:true},a)
    if(d>=20&&i%5===0){
     await ok('zapiszBol',{...pain(i),dzien:data},a)
     totals.pain++
    }
   }
   const z=await ok('treningi',{},a)
   if(i===0&&process.env.DEBUG)console.log(JSON.stringify(z).slice(0,350))
   const count=stage==='restore'?3:Math.min(3,1+Math.floor(d/10))
   assert.deepEqual(z.wpisy.map(w=>w.metry).sort(),Array.from({length:count},(_,k)=>5000+i+i%10+k*10))
   totals.runs+=d<30?1:count
   totals.metres+=d<30?5000+i+d:z.wpisy.reduce((s,w)=>s+w.metry,0)
  }
  console.log(date(d),JSON.stringify(totals))
 }
 if(stage==='begin')writeFileSync(file,JSON.stringify(expected))
 if(stage==='edit')process.kill(process.pid,'SIGKILL')
})
