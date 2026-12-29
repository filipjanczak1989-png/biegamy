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
import {reconcile} from './periods5.mjs'
const n=Number(process.argv[3])
assert.ok([48,480,1800].includes(n))
const who=ath('henryk'),types=['Spokojny','Bieg spokojny','Wybieganie','Długi','Tempo','Progresja','Interwały','Start','Wyścig','Regeneracja','Rower','Trening siłowy','Spacer','Pływanie','Joga i mobilność','Narty','Ergometr','Orbitrek','Inna aktywność','Siłownia','Joga','Zastępczy','Wzmacniający','Odpoczynek','Nieznany','Rytmy','Podbiegi','Fartlek','Trening mieszany']
const alias={'Siłownia':'Trening siłowy',Joga:'Joga i mobilność','Zastępczy':'Inna aktywność','Wzmacniający':'Trening siłowy','Bieg spokojny':'Spokojny',Wybieganie:'Długi','Wyścig':'Start'}
const data=Array.from({length:n},(_,i)=>{
 const t=i%types.length,type=types[t],name=alias[type]??type
 const utc=Date.UTC(2026,11,19,10)-Math.floor(i*2200/n)*86400000
 const day=new Date(utc).toISOString().slice(0,10)
 const id='i'+(740000+i),key=uid(740000+i),m=4000+i%337
 return {id,key,day,utc,type,name,t,m,km:['Trening siłowy','Joga i mobilność','Orbitrek'].includes(name)?null:m}
})
const s=scena(),start=performance.now()
let failed=false
console.log(JSON.stringify({sha,n,from:data.at(-1).day,to:data[0].day,types}))
try{
 pgInsert()
 function pgInsert(){
  const rows=data.map(x=>"('"+x.key+"','"+who+"','"+x.type+"',"+x.m/1000+",'00:22:17','"+new Date(x.utc).toISOString()+"','2026-12-20T14:00Z','intervals','intervals','"+x.id+"',"+(x.t<10?"'Run'":"null")+")")
  s.pg.zapytaj('insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type) values '+rows.join(','))
 }
 const {paczka}=s.eksportuj(),katalog=s.nowy(),args={paczka,katalog,zegar,wlasciciel:ath('trener')}
 const prepMs=Math.round(performance.now()-start)
 assert.deepEqual(paczka.dane.training_logs.filter(r=>r.athlete_id===who).map(r=>r.id).sort(),data.map(x=>x.key).sort())
 for(const turn of [1,2]){
  const t=performance.now()
  await wczytaj(args)
  const ms=Math.round(performance.now()-t),o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(who).konto
  const sid=o.p.otworz(k,'biegamy','zawodnik')
  try{
   const ledger=db.prepare("select id,stan from dawne where rodzaj='trening' and konto=?").all(k)
   const states=Object.fromEntries(ledger.map(x=>[x.id,x.stan]))
   assert.deepEqual(Object.keys(states).sort(),data.map(x=>x.key).sort())
   const labels=new Map(db.prepare('select wpis,rodzaj from rodzaje_biegow where konto=?').all(k).map(x=>[x.wpis,x.rodzaj]))
   const runs=o.p.wykonaj(sid,'porownaj',{}).wpisy.map(x=>[x.id,x.dzien,x.utc,x.metry,x.czas,x.dostawca,labels.get(x.id)])
   const match=reconcile(data.filter(x=>x.t<10).map(x=>[x.id,x.day,x.utc,x.m,1337,'intervals',x.name]),runs)
   const other=db.prepare("select zegarek,rodzaj,dzien,czas,metry from aktywnosci where konto=? and aktywna=1").all(k)
   const byKey=new Map(other.map(x=>[x.zegarek,x]))
   const misses=data.filter(x=>x.t>=10&&x.t<23).filter(x=>{const a=byKey.get(x.id);return !a||a.rodzaj!==x.name||a.dzien!==x.day||a.czas!==1337||a.metry!==x.km})
   const historyOnly=data.filter(x=>x.t>=23&&states[x.key]==='historia')
   const ok=!misses.length&&!match.mismatch.length&&runs.length+other.length+historyOnly.length===n
   failed||=!ok
   console.log(JSON.stringify({turn,prepMs,ms,maxRSSKiB:process.resourceUsage().maxRSS,ledger:ledger.length,runs:runs.length,match,other:other.length,misses:misses.length,historyOnly:historyOnly.length,example:[runs[0],other[0],misses[0]],categories:types.map((type,i)=>[type,states[data[i].key]]),ok}))
  }finally{o.p.zamknij(sid);db.close();o.zamknij()}
  assert.ok(rozlicz({paczka,katalog}).ok)
 }
}finally{s.zamknij()}
if(failed)process.exitCode=1
