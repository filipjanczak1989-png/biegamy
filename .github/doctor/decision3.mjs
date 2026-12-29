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
const separate=process.argv.includes('--evening')
const s=scena(),who=ath('henryk'),katalog=s.nowy()
try{
 console.log(sha)
 for(const [i,src] of ['manual','intervals'].entries()){
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id) values('${uid(990000+i)}','${who}','Tempo',4.257,'00:22:17','2026-12-18T${i&&separate?'20':'08'}:00Z','2026-12-18T${i&&separate?'20':'08'}:30Z','${src}','${i?'intervals':'app'}',${i?"'i990001'":'null'});select 1`)
 }
 const {paczka}=s.eksportuj(),args={paczka,katalog,zegar,wlasciciel:ath('trener')}
 let first
 for(const [action,target] of separate?[['pending',4257],['two',8514],['repeat',8514],['one',4257],['repeat',4257],['two',8514],['repeat',8514]]:[['pending',4257],['one',4257],['repeat',4257],['two',8514],['repeat',8514],['one',4257],['repeat',4257]]){
  if(action==='pending'||action==='repeat')await wczytaj(args)
  const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(who).konto
  const sid=o.p.otworz(k,'biegamy','zawodnik')
  try{
   const ask=q=>o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,q)
   const {lista,odpowiedzi,wersja}=await ask({typ:'pytania'})
   if(action==='one'||action==='two'){
    const [item]=[...lista,...odpowiedzi]
    assert.equal(item.zapisy.length,2)
    const licza=item.zapisy.map(z=>z.klucz).slice(0,action==='one'?1:2)
    await ask({typ:'powtorzenia',wersja,odpowiedzi:[{nr:item.nr,licza}]})
   }
   const week=(await o.uslugi.trener.analiza(o.p,sid,{})).tygodnie.find(w=>w.od==='2026-12-14')
   const after=await ask({typ:'pytania'})
   console.log(JSON.stringify({action,target,actual:week.metry,pending:after.lista.length,answered:after.odpowiedzi.length}))
   if(action==='pending')first=week.metry
   else assert.equal(week.metry,target)
  }finally{o.p.zamknij(sid);db.close();o.zamknij()}
 }
 assert.equal(first,4257,'Saldo przed decyzją')
}finally{s.zamknij()}
