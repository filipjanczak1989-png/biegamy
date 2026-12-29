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
const s=scena(),who=ath('henryk'),katalog=s.nowy()
console.log(sha)
try{
 for(const [i,t] of ['null',"'2026-12-17T12:00Z'"].entries())
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source) values('${uid(965000+i)}','${who}','Tempo',${4.257+i},'00:22:17',${t},'2026-12-18T12:00Z','manual','app')`)
 const {paczka}=s.eksportuj()
 const args={paczka,katalog,zegar,wlasciciel:ath('trener')}
 for(let turn=0;turn<2;turn++){
  await wczytaj(args)
  const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(who).konto
  const sid=o.p.otworz(k,'biegamy','zawodnik')
  try{
   const active=o.p.wykonaj(sid,'porownaj',{}).wpisy.map(x=>[x.id,x.dzien,x.metry,x.czas])
   const kept=db.prepare("select id from dawne where rodzaj='trening' and konto=? order by id").all(k).map(x=>x.id)
   console.log(JSON.stringify({turn,kept,active}))
   assert.deepEqual(kept,[uid(965000),uid(965001)])
   assert.deepEqual(active,[[uid(965001),'2026-12-17',5257,1337]])
  }finally{o.p.zamknij(sid);db.close();o.zamknij()}
 }
}finally{s.zamknij()}
