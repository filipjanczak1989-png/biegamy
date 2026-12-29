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
import {readFileSync} from 'node:fs'
const {licznik}=await load("licznik")
const sql=readFileSync('one/migracja/audyt-licznikow.sql','utf8')
assert.match(sql,/^begin transaction read only;$/m)
const s=scena(),who=ath('ala'),sources=['manual','intervals','strava']
const query="select public.akcja_km_okna(id,start,'2026-12-22'::date) km from public.akcje where slug='dla-fabianka'"
const meters=()=>Math.round(1000*s.pg.zapytaj(query)[0].km)
const audit=()=>{
 const before=meters()
 s.pg.zapytaj(sql)
 assert.equal(meters(),before)
 const body=sql.replace(/^--.*$/gm,'').replace(/^begin transaction read only;$/m,'').replace(/^commit;$/m,'').trim().replace(/;$/,'')
 const a=s.pg.zapytaj('select * from ('+body+') x').find(w=>w.akcja==='dla-fabianka')
 assert.equal(a.licznik_km,a.kontrola_km)
 return a
}
const ids=sources.map((_,i)=>uid(990001+i))
let errors=0
console.log(sha)
try{
 const base=meters(),start=audit()
 const once=s.nowy(),args={zegar,wlasciciel:ath('trener'),strava:'prywatnie'}
 const initial=s.eksportuj().paczka
 await wczytaj({...args,katalog:once,paczka:initial})
 async function read(katalog){
  const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(who).konto
  const sid=o.p.otworz(k,'biegamy','zawodnik')
  try{
   const a=await o.uslugi.trener.analiza(o.p,sid,{})
   const w=o.p.wykonaj(sid,'porownaj',{}).wpisy.filter(x=>x.metry===4257)
   const {lista}=await o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,{typ:'pytania'})
   return {week:a.tygodnie.find(w=>w.od==='2026-12-14').metry,q:lista.filter(i=>i.zapisy.some(x=>x.metry===4257)).length,rows:w.map(x=>[x.dostawca,x.id,x.metry,x.czas,x.dzien])}
  }finally{o.p.zamknij(sid);db.close();o.zamknij()}
 }
 const zero=(await read(once)).week
 for(const a of sources)for(const b of sources.filter(x=>x!==a)){
  const order=[a,b,sources.find(x=>x!==a&&x!==b)]
  const staged=s.kopia(once),all=s.kopia(once)
  let paczka
  for(const [i,src] of order.entries()){
   const id=ids[sources.indexOf(src)]
   s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id) values('${id}','${who}','Tempo',4.257,'00:22:17','2026-12-18T08:00Z','2026-12-18T08:3${i}Z','${src}','${src==='manual'?'app':src}','i${990001+sources.indexOf(src)}')`)
   paczka=s.eksportuj(TERAZ+1000*(i+1)).paczka
   const raw=meters()-base,check=audit()
   const line={order,i,raw,bySource:Object.fromEntries(order.slice(0,i+1).map(k=>[k,4257])),known:4257,excess:Math.max(0,raw-4257),missing:Math.max(0,4257-raw),sqlCopies:check.pewne_powtorzenia-start.pewne_powtorzenia,sqlExcess:Math.round((check.nadwyzka_km-start.nadwyzka_km)*1000),sqlPending:Math.round((check.do_sprawdzenia_km-start.do_sprawdzenia_km)*1000)}
   console.log(JSON.stringify(line))
   if(raw!==4257||line.sqlCopies!==i||Math.abs(line.sqlExcess-line.excess)>10)errors++
   await wczytaj({...args,katalog:staged,paczka})
  }
  let batchRows
  for(const [mode,katalog] of [['batch',all],['staged',staged]]){
   if(mode==='batch')await wczytaj({...args,katalog,paczka})
   const account=()=>licznik({...args,katalog,paczka}).raport.nadwyzka
   const first=await read(katalog)
   const accounting=account()
   await wczytaj({...args,katalog,paczka})
   const repeat=await read(katalog)
   const delta=repeat.week-zero,stable=JSON.stringify(first)===JSON.stringify(repeat)&&JSON.stringify(accounting)===JSON.stringify(account())
   if(mode==='batch')batchRows=repeat.rows
   const sameSource=JSON.stringify(batchRows)===JSON.stringify(repeat.rows)
   if(!sameSource)errors++
   const ok=stable&&delta===4257&&repeat.rows.length===1&&repeat.rows[0][3]===1337&&repeat.rows[0][4]==='2026-12-18'
   console.log(JSON.stringify({order,mode,delta,accounting,stable,sameSource,first,repeat,ok}))
   if(!ok)errors++
  }
  s.pg.zapytaj("delete from public.training_logs where id in ('"+ids.join("','")+"')")
  assert.equal(meters(),base)
 }
}finally{s.zamknij()}
if(errors)process.exitCode=1
