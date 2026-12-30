import {klub} from '../../../one/klub.mjs'
import {wykonanie} from '../../../one/wykonanie.mjs'
import {podsumujImporty,dataLokalna} from '../../../one/dziennik.mjs'
import {dzienW} from '../../../one/dzien-polski.mjs'
import {skrot} from '../../../one/rekordy.mjs'
import {DatabaseSync} from 'node:sqlite'
import {writeFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
export const dir=process.env.RC24,base=Date.UTC(2026,0,1),ms=(d,h=12)=>base+d*86400000+h*3600000,day=d=>new Date(ms(d)).toISOString().slice(0,10)
export const ids=Array.from({length:500},(_,i)=>['ania','ela'][i]??'zaw'+i),trainers=['piotr','tola',...Array.from({length:8},(_,i)=>'coach'+i)],coach=i=>trainers[Math.floor(i/50)]
export function schedule(i){
 const plan=[],runs=[],races=[]
 for(let d=0;d<365;d++){
  const race=[60,151,242,333].indexOf(d)
  if(race<0&&![0,3].includes((i+d)%7))continue
  const k=plan.length,metry=race>=0?5000:8000,data=day(d)
  plan.push({id:k+1,data,typ:'Spokojny bieg',metry})
  if(race<0&&((k+i)%17===0||(i%5===0&&d>=100&&d<114)))continue
  const m=race>=0?5000:[5000,5600,5603,7999,8000,8001,10396,10400,12000,8000][(k+i)%10]
  const czas=race>=0?1600+i-20*race:Math.round(m*.34)
  const late=race<0&&d<362&&(k+i)%11===0
  runs.push({d,dzien:data,utc:ms(d,6),metry:m,czas,late,at:d+(late?2:0),retry:(k+i)%13===0})
  if(race>=0)races.push({metry:m,setne:czas*100,dzien:data,zrodlo:'zawody'})
 }
 return {plan,runs:runs.sort((a,b)=>a.at-b.at),races}
}
if(import.meta.main){
 assert(dir)
 const file=dir+'/klub.sqlite',n=Number(process.env.N??500)
 let db=klub(file),clock=base
 Date.now=()=>clock
 const stats={n,planned:0,absent:0,runs:0,meters:0,late:0,retries:0,races:0,bests:0,thresholds:0,checkpoints:[]}
 const lines=['id,coach,plans,runs,meters,late,retries,best5kSeconds']
 for(let i=0;i<n;i++){
  const konto=ids[i],tr=coach(i),{plan,runs,races}=schedule(i)
  const p={kontekst:s=>({org:'bm',konto:s,rola:s===tr?'trener':'zawodnik'}),rozmowa:()=>tr,odbiorcaOceny:()=>JSON.stringify([tr,0]),wykonaj:()=>{
   const entries=db.importy.odczyt('bm',konto)
   return {wersja:entries.length,wpisy:entries,historia:entries.map(w=>({...w,wersje:[w]}))}
  }}
  let version=0,k=0
  for(let d=0;d<365;d++){
   clock=ms(d,5)
   const j=plan[version]
   if(j?.data===day(d)){
    const a=db.terminy.zapisz(p,tr,{...j,id:null,cel:konto,wersja:version})
    assert.equal(a.wersja,++version)
   }
   clock=ms(d,19)
   while(runs[k]?.at===d){
    const {utc,metry,czas,retry}=runs[k],q={utc,metry,czas,wersja:k,potwierdzam:true}
    const a=db.importy.reczny(p,konto,q)
    assert.equal(a.powtorzenie,false)
    if(retry){const b=db.importy.reczny(p,konto,q);assert(b.powtorzenie&&a.id===b.id)}
    k++
   }
  }
  const saved=db.terminy.czytaj(p,tr,konto).plan,entries=p.wykonaj().wpisy.map(w=>({...w,grupa:'bieg'}))
  assert.deepEqual(saved.map(({data,metry})=>[data,metry]),plan.map(({data,metry})=>[data,metry]))
  const expected=runs.reduce((a,r)=>a+r.metry,0),total=podsumujImporty(entries)
  assert.equal(total.metry,expected);assert.equal(total.liczba,runs.length)
  const actual=wykonanie({plan:saved,wpisy:entries,dzis:day(365)})
  assert.equal(actual.pozaPlanem.length,0)
  for(const j of actual.jednostki){
   const r=runs.find(r=>r.dzien===j.data)
   assert.equal(j.wykonanie?.metry,r?.metry)
   if(r)for(const edge of [70,100,130]){
    assert.equal(Math.sign(j.wykonanie.procent.metry-edge),Math.sign(r.metry*100-edge*j.metry))
    stats.thresholds++
   }
  }
  const best=skrot(races).dystanse.find(x=>x.dystans==='5 km').wyniki[0].czas
  assert.equal(best,1540+i);stats.bests++
  const late=runs.filter(r=>r.late).length,retries=runs.filter(r=>r.retry).length
  stats.planned+=plan.length;stats.runs+=runs.length;stats.absent+=plan.length-runs.length;stats.meters+=expected;stats.late+=late;stats.retries+=retries;stats.races+=races.length
  lines.push([konto,tr,plan.length,runs.length,expected,late,retries,best].join(','))
  if((i+1)%50===0||i===n-1){
   db.zamknij()
   const row={people:i+1,bytes:statSync(file).size,rss:process.memoryUsage().rss,elapsed:Math.round(performance.now())}
   stats.checkpoints.push(row);console.log(row)
   db=klub(file)
  }
 }
 db.zamknij()
 const verify=new DatabaseSync(file,{readOnly:true})
 assert.equal(verify.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 verify.close()
 const zones=[]
 for(const [stamp,pl,ny] of [['03-28T23:30','03-29','03-28'],['03-29T22:30','03-30','03-29'],['10-24T22:30','10-25','10-24'],['10-25T22:30','10-25','10-25'],['12-31T23:30','01-01','12-31']]){
  const t=Date.parse('2026-'+stamp+'Z')
  assert.equal(dzienW(t),(pl==='01-01'?'2027-':'2026-')+pl)
  assert.equal(dataLokalna(t,'America/New_York'),'2026-'+ny)
  zones.push([stamp,dzienW(t),dataLokalna(t,'America/New_York')])
 }
 stats.zones=zones
 writeFileSync('ledger.csv',lines.join('\n')+'\n')
 writeFileSync('season.json',JSON.stringify(stats,null,2))
}
