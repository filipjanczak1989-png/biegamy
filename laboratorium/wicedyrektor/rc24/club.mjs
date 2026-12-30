import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {ids,trainers,coach,dir,ms,day,schedule} from './season.mjs'
import {copyFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const scope=['plan','treningi','odczucia','bol'],org='bm',annual={od:day(0),do:day(364)}
test('500',async t=>{
 const folder=mkdtempSync(tmpdir()+'/season-')
 t.after(()=>rmSync(folder,{recursive:true,force:true}))
 copyFileSync(dir+'/klub.sqlite',folder+'/klub.sqlite')
 const x=await swiat(t,{teraz:ms(-2),zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:folder}})
 const add=(konto,rola)=>{x.g.utworzKonto(SYSTEM,{id:konto,nazwa:'Konto '+konto});x.g.nadajRole('ewa',{org,konto,rola})}
 const grant=(id,tr)=>x.g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})
 const link=(id,tr)=>{x.g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr});grant(id,tr)}
 for(const tr of trainers.slice(2))add(tr,'trener')
 for(const [i,id] of ids.entries())if(i>=2){add(id,'zawodnik');link(id,coach(i))}
 x.czas(ms(365))
 const login=tr=>x.wejdz(tr,'trener')
 const get=(...a)=>x.s.ok(...a)
 const results={periods:[],annual:[],pages:[],permissions:[],recovery:[]}
 const save=()=>writeFileSync('club.json',JSON.stringify(results,null,2))
 const report=async(id,s)=>get('raportTreningow',{...annual,...(id?{cel:id}:{})},s)
 for(const [i,tr] of trainers.entries()){
  const s=await login(tr),team=ids.slice(i*50,i*50+50)
  for(const id of team)assert.equal(x.s.wnetrze().p.odbiorcaOceny(s,id),JSON.stringify([tr,0]))
  for(const [a,b] of [[0,89],[90,180],[181,272],[273,364]]){
   const q={od:day(a),do:day(b)}
   const z=await get('zestawienieZespolu',q,s)
   const errors=[]
   let meters=0,count=0,plans=0
   for(const id of team){
    const k=schedule(ids.indexOf(id)),runs=k.runs.filter(r=>r.d>=a&&r.d<=b)
    const m=runs.reduce((n,r)=>n+r.metry,0),p=k.plan.filter(j=>j.data>=q.od&&j.data<=q.do).length
    meters+=m;count+=runs.length;plans+=p
    const o=z.osoby.find(o=>o.id===id)
    if(o?.bieg?.metry!==m||o?.treningi!==runs.length||o?.plan?.jednostek!==p||o?.plan?.wykonane!==runs.length)errors.push({id,m,p,r:runs.length,got:[o?.bieg?.metry,o?.treningi,o?.plan?.jednostek,o?.plan?.wykonane]})
   }
   const actual=z.razem
   results.periods.push({tr,...q,meters,count,plans,actual,errors})
   if(!i&&!a)console.log(z.osoby[0]?.plan,actual,errors[0])
   save()
  }
  for(const id of [team[0],team[49]]){
   const m=schedule(ids.indexOf(id)).runs.reduce((n,r)=>n+r.metry,0)
   const ath=await report(null,await x.wejdz(id)),c=await report(id,s)
   results.annual.push({id,m,ath:ath.grupy.bieg.metry,coach:c.grupy.bieg.metry,unlinked:ath.pozaPlanem})
  }
  console.log(tr,Math.round(performance.now()),process.memoryUsage().rss)
  save()
 }
 for(const [i,tr] of trainers.entries()){
  const id=ids[i*50+7],next=trainers[(i+1)%10],old=await login(tr)
  const status=async(c)=>{const a=await x.s.post('raportTreningow',{cel:id,...annual},c);return [a.s,a.j?.grupy?.bieg?.metry??null]}
  x.g.cofnijZgody(id,{org,odbiorca:tr,zakresy:['treningi']})
  const revoked=await status(old)
  x.g.rozlaczZTrenerem('ewa',{org,zawodnik:id,trener:tr,powod:'transfer'})
  link(id,next)
  const former=await status(await login(tr)),after=await status(await login(next))
  results.permissions.push({id,tr,next,revoked,former,after})
  save()
 }
 await x.restart()
 for(const a of results.permissions){
  const owner=await report(null,await x.wejdz(a.id))
  a.owner=owner.grupy.bieg.metry
  a.expected=schedule(ids.indexOf(a.id)).runs.reduce((m,r)=>m+r.metry,0)
  a.previousStatus=await x.st('raportTreningow',{...annual,cel:a.id},await login(a.tr))
  save()
 }
 for(let i=0;i<10;i++){
  const id=ids[i*50+8]
  x.g.usunKonto(id,{konto:id,powod:'decyzja-uzytkownika'})
 }
 await x.restart()
 for(const [i,tr] of trainers.entries()){
  const s=await login(tr),z=await get('zestawienieZespolu',{od:day(300),do:day(364)},s)
  const need=ids.slice(i*50,i*50+50).filter((_,j)=>j!==7&&j!==8).concat(ids[((i+9)%10)*50+7])
  const seen=z.osoby.map(a=>a.id)
  results.recovery.push({tr,n:seen.length,missing:need.filter(id=>!seen.includes(id)),extra:seen.filter(id=>!need.includes(id))})
  save()
 }
})
