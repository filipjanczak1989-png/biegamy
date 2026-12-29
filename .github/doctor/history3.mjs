import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]
assert.match(sha,/^[a-f0-9]{40}$/)
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
const load=x=>import(pathToFileURL(resolve('one/migracja/'+x+'.mjs')))
const {scena,ath,TERAZ}=await load('swiat-probny'),{uid}=await load('stara-probna')
const {wczytaj,otworzOne}=await load('wczytaj'),{rozlicz}=await load('rozliczenie')
const zegar=()=>TERAZ+600000
const stamp='2026-12-18T08:00:00Z'
const run=(source,at=stamp,m=4257,t=1337,kind='Tempo')=>({source,at,m,t,kind})
const old=[run('manual','2026-12-12T06:00Z',7313,2597),run('strava','2026-12-13T08:00Z',5000,1487),run('intervals','2026-12-14T07:00Z',10000,3481),...[6,19].map(h=>run('manual','2026-12-15T'+String(h).padStart(2,'0')+':00Z',5001,1700)),...['strava','intervals'].map(s=>run(s,'2026-12-16T09:00Z',6420,2100)),run('manual','2026-12-17T12:00Z',1005,299,'Start'),run('manual')]
let fails=0,total=0
async function scenario(label,rows,expected,people=['henryk'],strava='historia'){
 const s=scena()
 try{
  const ids=new Map()
  for(const [a,who] of people.entries()){
   const account=ath(who),keys=[]
   for(const [i,x] of rows.entries()){
    const n=920000+a*100+i,id=uid(n),src=x.source,ext=src==='manual'?null:src==='intervals'?'i'+n:String(n)
    keys.push(id)
    const vals=[id,account,x.kind,x.m/1000,new Date(1000*x.t).toISOString().slice(11,19),new Date(x.at).toISOString(),new Date(Date.parse(x.at)+4000000).toISOString(),src,src==='manual'?'app':src,ext,ext?'Run':null]
    s.pg.zapytaj('insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type) values('+vals.map(v=>v===null?'null':"'"+v+"'").join(',')+');select 1')
   }
   ids.set(who,keys)
  }
  const {paczka}=s.eksportuj(),katalog=s.nowy(),args={paczka,katalog,zegar,strava,wlasciciel:ath('trener')}
  for(const keys of ids.values())assert.equal(paczka.dane.training_logs.filter(r=>keys.includes(r.id)).length,rows.length)
  const snapshots=[]
  for(let turn=0;turn<2;turn++){
   await wczytaj(args)
   const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true}),by={}
   try{
    for(const who of people){
     const konto=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath(who)).konto
     const sid=o.p.otworz(konto,'biegamy','zawodnik')
     try{
      if(who==='bartek'&&!turn)await o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,{typ:'decyzja',trener:false})
      const weeks=(await o.uslugi.trener.analiza(o.p,sid,{})).tygodnie,week=weeks.find(w=>w.od==='2026-12-14')
      const hist=db.prepare('select id,stan,dane from dawne where konto=? order by id').all(konto).filter(x=>ids.get(who).includes(x.id))
      const states=hist.map(x=>x.stan)
      const imported=db.prepare('select id,dostawca,zapis from przyjete_importy where konto=? order by nr').all(konto).filter(x=>hist.some(h=>{const b=JSON.parse(h.dane).bieg;return b?.id===x.id&&b.dostawca===x.dostawca}))
      const asks=await o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,{typ:'pytania'})
      by[who]={q:asks.lista.filter(q=>q.zapisy.some(z=>z.metry===4257)).length,week:week?.metry,next:weeks.find(w=>w.od==='2026-12-21')?.metry??0,states,m:imported.map(x=>JSON.parse(x.zapis).metry)}
     }finally{o.p.zamknij(sid)}
    }
   }finally{db.close();o.zamknij()}
   snapshots.push({by,audit:rozlicz({paczka,katalog}).ok})
  }
  for(const who of people){
   total++
   const x=snapshots[0].by[who],again=snapshots[1].by[who],target=typeof expected==='number'?expected:expected[who]
   const delta=x.week-target,repeat=JSON.stringify(x)===JSON.stringify(again),audit=snapshots.every(a=>a.audit)
   const pass=delta===0&&(label!=='sunday-monday'||x.next===0)&&repeat&&audit&&x.states.length===rows.length
   if(!pass)fails++
   console.log(JSON.stringify({label,who,strava,raw:rows.reduce((s,x)=>s+x.m,0),target,...x,delta,repeat,audit,pass}))
  }
 }finally{s.zamknij()}
}
console.log(sha)
const both=['ala','bartek'],expected={ala:45164,bartek:36684}
await scenario('control',old,expected,both)
await scenario('janusz',[...old,run('intervals')],expected,both)
await scenario('minimal',[run('manual'),run('intervals')],4257)
if(!process.argv.includes('--minimal')){
 const M=run('manual'),W=run('intervals'),S=run('strava')
 await scenario('reverse',[W,M],4257)
 await scenario('two-manual',[M,run('manual','2026-12-18T20:00Z')],8514)
 await scenario('am-pm',[M,run('intervals','2026-12-18T20:00Z')],8514)
 await scenario('two-watches',[W,run('intervals','2026-12-18T20:00Z')],8514)
 await scenario('warmup-race',[run('intervals','2026-12-18T07:40Z',2000,600),run('manual',stamp,10000,2700,'Start')],12000)
 await scenario('midnight-one',[run('intervals','2026-12-17T23:52+01:00'),run('manual','2026-12-18T00:15+01:00')],4257)
 await scenario('midnight-two',[run('intervals','2026-12-17T22:30+01:00'),run('intervals','2026-12-18T00:15+01:00')],8514)
 await scenario('same-instant',[run('manual','2026-12-18T03:00-05:00'),run('intervals','2026-12-18T11:00+03:00')],4257)
 await scenario('different-instants',[run('intervals','2026-12-18T08:00-05:00'),run('intervals','2026-12-18T08:00+03:00')],8514)
 await scenario('sunday-monday',[run('intervals','2026-12-20T23:52+01:00'),run('manual','2026-12-21T00:15+01:00')],4257)
 for(const policy of ['historia','prywatnie']){
  for(const [name,items] of [['strava-watch',[S,W]],['strava-manual',[S,M]],['triple',[M,S,W]]])
   await scenario(name,items,4257,['henryk'],policy)
 }
}
console.log(JSON.stringify({total,fails}))
if(fails)process.exitCode=1
