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
const s=scena(),people=['henryk','ala'],days=['2025-12-31','2026-01-01','2026-11-30','2026-12-08']
const expected=people.map((p,i)=>days.map((day,j)=>['i'+(880000+10*i+j),day,Date.parse(day+'T08:00Z'),i===j%2?4257:5971,1550,'intervals']))
const compare=rows=>expected.map((x,i)=>reconcile(x,rows[i]))
console.log(sha)
try{
 for(const [i,entries] of expected.entries())for(const [id,d,t,m] of entries)
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type) values('${uid(Number(id.slice(1)))}','${ath(people[i])}','Tempo',${m/1000},'00:25:50','${d}T08:00Z','2026-12-19T13:00Z','intervals','intervals','${id}','Run')`)
 const {paczka}=s.eksportuj(),katalog=s.nowy(),args={paczka,katalog,zegar,wlasciciel:ath('trener')}
 for(const turn of [1,2]){
  await wczytaj(args)
  const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true}),rows=[]
  try{
   for(const p of people){
    const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath(p)).konto
    const sid=o.p.otworz(k,'biegamy','zawodnik')
    try{
     rows.push(o.p.wykonaj(sid,'porownaj',{}).wpisy.filter(x=>/^i8800/.test(x.id)).map(x=>[x.id,x.dzien,x.utc,x.metry,x.czas,x.dostawca]))
    }finally{o.p.zamknij(sid)}
   }
  }finally{db.close();o.zamknij()}
  const result=compare(rows)
  console.log(JSON.stringify({turn,result}))
  assert.ok(result.every(x=>!x.delta&&!x.falseMatch))
  // Zamiana samych właścicieli na kopii wyniku. Suma klubu i sumy obu osób są identyczne.
  const swapped=rows.toReversed()
  assert.deepEqual(reconcile(expected.flat(),swapped.flat()).mismatch,[])
  const mutation=compare(swapped)
  console.log(JSON.stringify({turn,mutation}))
  assert.ok(mutation.every(x=>x.falseMatch&&['day','week','month','year'].every(k=>x.differences.some(d=>d[0]===k))))
  assert.ok(rozlicz({paczka,katalog}).ok)
 }
}finally{s.zamknij()}
