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
const {wczytaj,otworzOne}=await load('wczytaj')
const zegar=()=>TERAZ+600000
import {readFileSync} from 'node:fs'
const {licznik}=await load("licznik")
const sql=readFileSync('one/migracja/audyt-licznikow.sql','utf8')
assert.match(sql,/^begin transaction read only;$/m)
import {periods,reconcile} from './periods5.mjs'
const mode=process.argv[3]
assert.ok(['triple','edit','date','undo','remove'].includes(mode))
const multi=['triple','undo'].includes(mode)
let all=false,removed=false
const who=ath('henryk'),id=uid(990002)
const body=sql.replace(/^--.*$/gm,'').replace(/^begin transaction read only;$/m,'').replace(/^commit;$/m,'').trim().replace(/;$/,'')
const s=scena(),katalog=s.nowy()
let bad=0,seq=0,paczka
const params=()=>({katalog,paczka,zegar,wlasciciel:ath('trener'),strava:'prywatnie'})
const stamp='2026-12-18T08:00Z'
let want=['i990002','2026-12-18',Date.parse(stamp),4257,1337,'intervals'],visible=true
const pg=q=>s.pg.zapytaj(q)
const raw=()=>pg(`select source,external_id,(logged_at at time zone 'Europe/Warsaw')::date d,round(extract(epoch from logged_at)*1000)::bigint ts,round(distance_km*1000)::int m,duration from public.training_logs where athlete_id='${who}' order by id`).map(x=>[x.external_id,x.d,Number(x.ts),x.m,x.duration.split(':').reduce((n,t)=>60*n+Number(t),0),x.source])
const action=()=>pg(`select d::date as d,round(1000*public.akcja_km_okna(id,d::date,d::date,array['${who}'::uuid]))::int as m from public.akcje cross join generate_series('2025-12-30'::date,'2026-12-22'::date,'1 day'::interval) d where slug='dla-fabianka' order by d`).filter(x=>x.m).map(x=>[null,x.d,null,x.m])
async function account(fn){
 const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
 const k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(who).konto
 const sid=o.p.otworz(k,'biegamy','zawodnik')
 try{return await fn(o,sid,()=>o.p.wykonaj(sid,'porownaj',{}),q=>o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,q))}
 finally{o.p.zamknij(sid);db.close();o.zamknij()}
}
const balances=()=>pg(`select slug, round(1000*public.akcja_km_okna(id,start,least(koniec,'2026-12-22'::date)))::bigint m from public.akcje where not testowa and wystartowala_at is not null order by slug`).map(x=>[x.slug,Number(x.m)])
let baseline,closed
function snapshot(stage){
 const totals=balances()
 const frozen=totals.filter(([name])=>name==='mikolajki')
 assert.equal(frozen.length,1)
 if(closed)assert.deepEqual(frozen,closed,'zmiana historycznego salda')
 closed=frozen
 const counter=totals.find(([name])=>name==='dla-fabianka')[1]
 const local=periods(action()).total
 if(baseline===undefined)baseline=counter-local
 assert.equal(counter-baseline,local,'zmiana poza kontrolowaną osobą')
 console.log(JSON.stringify({stage,scope:'legacy',totals,local}))
}
async function inspect(stage){
 snapshot(stage)
 const source=raw(),expected=all?[
 [uid(990001),...want.slice(1,5),'biegamy'],want,[uid(990003),...want.slice(1,5),'biegamy']
 ]:visible?[want]:[],city=action()
 pg(sql)
 const audit=pg('select * from ('+body+') x').find(x=>x.akcja==='dla-fabianka')
 assert.equal(audit.licznik_km,audit.kontrola_km)
 const full=pg("select public.akcja_km_okna(id,start,'2026-12-22',array['"+who+"'::uuid])*1000 m from public.akcje where slug='dla-fabianka'")
 assert.equal(Number(full[0].m),periods(city).total,'Suma dni a pełne okno')
 assert.equal(source.length,removed?0:multi?3:1,'Zniknięcie źródła')
 assert.deepEqual(action(),city)
 assert.deepEqual(raw(),source)
 const {one,pending}=await account(async(o,sid,read,ask)=>({
  one:read().wpisy.map(x=>[x.id,x.dzien,x.utc,x.metry,x.czas,x.dostawca]),pending:(await ask({typ:'pytania'})).lista.length}))
 const check={sourceVsOne:reconcile(one,source),actionVsSource:reconcile(source,city,false),one:reconcile(expected,one),source:reconcile(expected,source),action:reconcile(expected,city,false),actionVsOne:reconcile(one,city,false)}
 // Surowe dowody pozostają po wyłączeniu. Decyzję o saldzie oceniamy na wkładzie kwalifikowanym.
 const blocked=[check.one,check.action,check.actionVsOne].some(x=>x.delta||x.falseMatch)
 const operator=licznik(params()).raport
 const review={copies:operator.nadwyzka,decisions:Object.fromEntries(Object.entries(operator.doDecyzji).map(([k,v])=>[k,v.length]))}

 const exactCopies=multi&&!all?8514:0
 const reportedCopies=Math.round(1000*(review.copies.potwierdzoneKm+review.copies.czekajaKm))
 const precision=multi&&reportedCopies!==exactCopies
 const balance={book:'legacy/dla-fabianka',stage,expected:periods(expected).total,raw:periods(source).total,one:check.one.total,action:check.action.total,
   delta:check.action.delta,unsettled:check.actionVsOne.delta,distribution:check.actionVsOne.differences,exactCopies,reportedCopies,precision,
   sqlEstimateKm:audit.nadwyzka_km,blocked}
 console.log(JSON.stringify(balance))
 if(blocked||precision)bad++
 console.log(JSON.stringify({stage,expected:periods(expected),source,one,city,pending,review,check,blocked,sqlKm:[audit.licznik_km,audit.kontrola_km]}))
}
async function migrate(stage){
 paczka=s.eksportuj(TERAZ+1000*++seq).paczka
 await wczytaj(params())
 await inspect(stage)
}
console.log(JSON.stringify({sha,mode}))
try{
 if(mode==='date')pg("update public.akcje set start='2025-12-30' where slug='dla-fabianka'")
 snapshot('beforeFixture')
 const sources=multi?['manual','intervals','strava']:['intervals']
 for(const src of sources){
  const n=990001+['manual','intervals','strava'].indexOf(src)
  pg(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type) values('${uid(n)}','${who}','Tempo',4.257,'00:22:17','${stamp}','2026-12-18T08:30Z','${src}','${src==='manual'?'app':src}','i${n}','Run')`)
 }
 snapshot('preMigration')
 await migrate('initial')
 if(multi){
  await account(async(o,sid,read,ask)=>{
   const {lista,wersja}=await ask({typ:'pytania'})
   assert.equal(lista.length,1)
   const [q]=lista
   assert.equal(q.zapisy.length,3)
   await ask({typ:'powtorzenia',wersja,odpowiedzi:[{nr:q.nr,licza:['stary/'+id]}]})
  })
  await inspect('choose')
  await migrate('reimport')
  for(const policy of ['zostaw','wylacz']){
   const {raport,sql:alignment}=licznik({...params(),powtorzenia:policy})
   console.log(JSON.stringify({policy,excess:raport.nadwyzka}))
   for(let i=1;i<=2;i++){pg(alignment);await inspect(policy+i)}
  }
  await migrate('afterExclusion')
  if(mode==='undo'){
   for(const count of [3,1]){
    await account(async(o,sid,read,ask)=>{
     const {odpowiedzi,wersja}=await ask({typ:'pytania'})
     assert.equal(odpowiedzi.length,1)
     const [q]=odpowiedzi
     const licza=count===3?q.zapisy.map(z=>z.klucz):['stary/'+id]
     await ask({typ:'powtorzenia',wersja,odpowiedzi:[{nr:q.nr,licza}]})
    })
    all=count===3
    await inspect('decision'+count)
    for(const n of [1,2]){
     pg(licznik({...params(),powtorzenia:'wylacz'}).sql)
     await migrate('round'+count+'-'+n)
    }
   }
  }
 }else if(mode==='remove'){
  pg(`delete from public.training_logs where id='${id}'`)
  removed=true;visible=false
  await migrate('deleteAtSource')
  await migrate('repeatDelete')
 }else if(mode==='date'){
  for(const t of ['2026-12-13T21:15Z','2026-11-30T22:15Z','2025-12-31T22:40Z','2026-01-01T10:00Z',stamp]){
   pg(`update public.training_logs set logged_at='${t}' where id='${id}'`)
   want[1]=t.slice(0,10);want[2]=Date.parse(t)
   await migrate(t)
   await migrate(t+'-again')
  }
 }else{
  for(const q of [{operacja:'dystans',metry:5021},{operacja:'opis',opis:{nazwa:'Tempo',czas:1501,ruch:null}},{operacja:'wycofaj'},{operacja:'przywroc'}]){
   await account(async(o,sid,read)=>o.uslugi.koryguj(o.p,sid,{id:'i990002',dostawca:'intervals',wersja:read().wersja,...q}))
   if(q.metry)want[3]=q.metry
   if(q.opis)want[4]=q.opis.czas
   visible=q.operacja!=='wycofaj'
   await inspect(q.operacja)
   await migrate(q.operacja+'-again')
   const plan=licznik(params())
   pg(plan.sql)
   await inspect(q.operacja+'-alignment')

  }
 }
 console.log(JSON.stringify({mode,bad}))
 if(bad)process.exitCode=1
}finally{s.zamknij()}
