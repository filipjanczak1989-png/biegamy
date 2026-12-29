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
// Jedna osoba bez wcześniejszych biegów. Tożsamość każdego wykonania oprócz sumy.
import {compare} from './balance4.mjs'
const extended=process.argv.includes('--calendar')
const rows=[
 ...(extended?[
 ['year','2025-12-31T23:55+01:00',2200,700],
 ['jan','2026-01-01T10:00+01:00',3100,990],
 ['spring','2026-03-29T01:55+01:00',5800,1800],
 ['summer','2026-03-29T03:45+02:00',1900,650],
 ['month','2026-03-31T23:50+02:00',4700,1460],
 ['apr','2026-04-01T07:05+02:00',3220,1110]
 ]:[]),
 ['dst-a','2026-10-25T02:15+02:00',3000,900],
 ['dst-b','2026-10-25T02:15+01:00',3000,900],
 ['monday','2026-10-26T00:15+01:00',3200,960],
 ['sun','2026-12-13T23:51+01:00',4010,1240],
 ['mon','2026-12-14T00:50+01:00',4010,1240],
 ['warm','2026-12-15T07:40+01:00',2000,600],
 ['race','2026-12-15T08:00+01:00',10000,2700],
 ['am','2026-12-18T09:00+01:00',4257,1337],
 ['pm','2026-12-18T21:00+01:00',4257,1337],
 ['copy','2026-12-18T03:00-05:00',4257,1337]
]
const mode=process.argv[3]??'late'
assert.ok(['late','mixed','legacy'].includes(mode))
const single=process.argv.includes('--no-copy')
if(single)rows.pop()
const s=scena(),who=ath('henryk'),katalog=s.nowy()
const expected=rows.filter(([id])=>id!=='copy').map(([id,t,m,c])=>[id,t.slice(0,10),Date.parse(t),m,c])
const sort=items=>items.slice().sort((a,b)=>a[2]-b[2])
const eq=(a,b)=>JSON.stringify(sort(a))===JSON.stringify(sort(b))
console.log(JSON.stringify({sha,mode,rows}))
try{
 for(const [i,[id,t,m,c]] of rows.entries()){
  const source=id==='copy'?"'manual','app',null,null":"'intervals','intervals','i"+(950000+i)+"','Run'"
  const old=t<'2026-11'
  const logged=old&&mode==='legacy'?t.slice(0,16)+':00.000Z':new Date(t).toISOString()
  const created=old&&mode==='late'?'2026-12-19T12:00:00Z':new Date(Date.parse(t)+3600000).toISOString()
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type) values('${uid(950000+i)}','${who}','${id==='race'?'Start':'Tempo'}',${m/1000},'${new Date(c*1000).toISOString().slice(11,19)}','${logged}','${created}',${source});select 1`)
 }
 const {paczka}=s.eksportuj(),args={paczka,katalog,zegar,wlasciciel:ath('trener')}
 const keys=rows.map((_,i)=>uid(950000+i))
 assert.deepEqual(paczka.dane.training_logs.filter(w=>w.athlete_id===who).map(r=>r.id).sort(),keys)
 let initial,failed=false
 for(const phase of ['pending','choose','restart']){
  if(phase!=='choose'){const r=await wczytaj(args);console.log(JSON.stringify({clock:r.godziny}))}
  const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(who).konto
  const sid=o.p.otworz(k,'biegamy','zawodnik')
  try{
   const ask=q=>o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,q)
   const {lista,wersja}=await ask({typ:'pytania'})
   if(phase==='choose'&&lista.length){
    const odpowiedzi=lista.map(({nr,zapisy})=>({nr,licza:zapisy.map(z=>z.klucz).filter(x=>single||x!=='stary/'+keys.at(-1))}))
    await ask({typ:'powtorzenia',wersja,odpowiedzi})
   }
   const actual=o.p.wykonaj(sid,'porownaj',{}).wpisy.map(w=>{
    const i=rows.findIndex((_,j)=>w.dostawca==='intervals'&&w.id==='i'+(950000+j)||w.dostawca==='biegamy'&&w.id===keys[j])
    return [rows[i]?.[0]??'unknown',w.dzien,w.utc,w.metry,w.czas]
   })
   const history=db.prepare("select id from dawne where rodzaj='trening' and konto=? order by id").all(k).map(x=>x.id)
   const analysis=(await o.uslugi.trener.analiza(o.p,sid,{})).tygodnie
   const weeks=['2026-10-19','2026-10-26'].map(day=>analysis.find(w=>w.od===day)?.metry??null)
   const differences=compare(expected.map(r=>[...r,'intervals']),actual.map(r=>[...r,r[0]==='copy'?'biegamy':'intervals']))
   if(extended)console.log(JSON.stringify({phase,differences}))
   const match=!differences.length&&eq(actual,expected)&&weeks[0]===6000&&weeks[1]===3200
   console.log(JSON.stringify({phase,match,weeks,questions:(await ask({typ:'pytania'})).lista.length,history:history.length,actual:sort(actual)}))
   assert.deepEqual(history,keys)
   if(phase==='pending')initial=match
   else failed||=!match
   const other=actual.filter(x=>x[0]!=='copy')
   console.log(JSON.stringify({phase,withoutCopy:other.reduce((s,x)=>s+x[3],0),missing:expected.filter(a=>!other.some(b=>a[0]===b[0])).map(a=>a[0]),shifted:expected.flatMap(a=>other.filter(b=>a[0]===b[0]&&a[2]!==b[2]).map(b=>[a[0],(b[2]-a[2])/60000,a[1],b[1]]))}))
  }finally{o.p.zamknij(sid);db.close();o.zamknij()}
  assert.ok(rozlicz({paczka,katalog}).ok)
 }
 assert.ok(!failed,'Niezgodne wykonania po decyzji lub restarcie')
 assert.ok(initial,'Przed decyzją wymagana zgodność wykonań bez dodatkowej kopii')
}finally{s.zamknij()}
