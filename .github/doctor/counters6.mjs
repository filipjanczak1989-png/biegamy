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
const types=new Set(['spokojny','bieg spokojny','wybieganie','długi','tempo','progresja','interwały','start','wyścig','regeneracja','wzmacniający','spacer','marsz','nordic walking','nordic','wędrówka'])
const ext=new Set(['Run','TrailRun','Treadmill','VirtualRun','Walk','Hike','NordicWalk'])
const s=scena(),pg=q=>s.pg.zapytaj(q)
const body=sql.replace(/^--.*$/gm,'').replace(/^begin transaction read only;$/m,'').replace(/^commit;$/m,'').trim().replace(/;$/,'')
const actions=()=>pg("select id,slug,start,least(koniec,'2026-12-22'::date) as last,cap_km_doba cap,cap_km_doba_wyprawa special,wyprawa_athlete_ids team,1000*public.akcja_km_okna(id,start,'2026-12-22') result from public.akcje where not testowa and wystartowala_at is not null order by id")
function check(stage){
 const before=actions(),src=pg("select athlete_id a, training_type t,external_type e, 1000*distance_km m,(logged_at at time zone 'Europe/Warsaw')::date d from public.training_logs where distance_km>0")
 pg(sql)
 assert.deepEqual(actions(),before)
 const audit=pg('select * from ('+body+') x')
 assert.equal(audit.length,before.length)
 for(const x of before){
  const sums=new Map()
  for(const {a,t,e,d,m} of src){
   if(!d||d<x.start||d>x.last||!types.has(t?.trim().toLowerCase())||e?.trim()&&!ext.has(e))continue
   const cap=1000*(x.team?.includes(a)?x.special:x.cap)
   sums.set(a+d,Math.min(cap,(sums.get(a+d)??0)+Number(m)))
  }
  const exact=[...sums.values()].reduce((a,b)=>a+b,0)
  const r=audit.find(r=>r.akcja===x.slug)
  console.log(JSON.stringify({stage,action:x.slug,exact,server:Number(x.result),auditKm:r.licznik_km,controlKm:r.kontrola_km}))
  assert.equal(Number(x.result),exact)
  assert.equal(r.licznik_km,r.kontrola_km)
  assert.equal(Number(r.licznik_km),Math.round(exact/10)/100)
 }
 return before.map(a=>Number(a.result))
}
try{
 console.log(sha)
 const start=check('base')
 for(const [i,t] of ['Rower','Tempo','Spacer'].entries()){
  pg(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source) values('${uid(965771+i)}','${ath('henryk')}','${t}',60,'06:00:00','2026-12-19T07:00Z','2026-12-19T19:00Z','manual','app')`)
  const partial=check(t);assert.deepEqual(partial.map((v,j)=>v-start[j]),[0,[0,60000,100000][i]])
 }
 const end=check('cap')
 assert.deepEqual(end.map((v,i)=>v-start[i]),[0,100000])
 assert.deepEqual(check('repeat'),end)
}finally{s.zamknij()}
