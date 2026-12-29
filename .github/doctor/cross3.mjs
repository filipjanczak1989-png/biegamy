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
// Jedynie w tymczasowej bazie sceny. Modelujemy zapis po zatwierdzeniu, bez odtwarzania dekodera ani danych urządzenia.
const {porownaj}=await import(pathToFileURL(resolve('one/ten-sam-bieg.mjs')))
const at=Date.parse('2026-12-18T08:00:00Z'),who=ath('henryk'),s=scena()
let bad=0
console.log(sha)
function sample(kind,offset){
 const dostawca=kind==='ocr'?'reczny':kind==='tcx'?'gpx':kind
 return {dostawca,id:'test-'+kind,utc:at+offset*3600000,strefa:'Europe/Warsaw',dzien:'2026-12-18',czas:1337,metry:4257,ruch:null,wersja:1,typ:'import',aktywny:true,zrodlo:kind==='fit'?'sprzet':'recznie',...(['ocr','tcx'].includes(kind)?{zrodloImportu:kind}:{})}
}
try{
 const original=s.nowy(),args={wlasciciel:ath('trener'),zegar,strava:'prywatnie'}
 await wczytaj({...args,katalog:original,paczka:s.eksportuj().paczka})
 const kinds=['fit','gpx',...(process.argv.includes('--tcx')?['tcx']:[]),'ocr','reczny']
 for(const src of ['intervals','manual','strava']){
  const id=uid(980001)
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id) values('${id}','${who}','Tempo',4.257,'00:22:17','2026-12-18T08:00Z','2026-12-18T08:30Z','${src}','${src==='manual'?'app':src}',${src==='manual'?'null':"'i980001'"});select 1`)
  const paczka=s.eksportuj(TERAZ+1000).paczka
  for(const kind of kinds)for(const offset of [0,12]){
   const katalog=s.kopia(original),x=sample(kind,offset)
   const setup=otworzOne(katalog,{zegar}),db=new DatabaseSync(setup.pliki.klub)
   let k
   try{
    k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(who).konto
    db.prepare('insert into przyjete_importy(org,konto,dostawca,id,wersja,zapis) values(?,?,?,?,?,?)').run('biegamy',k,x.dostawca,x.id,1,JSON.stringify(x))
   }finally{db.close();setup.zamknij()}
   const steps=[]
   for(let j=0;j<2;j++){
    await wczytaj({...args,katalog,paczka})
    const o=otworzOne(katalog,{zegar}),sid=o.p.otworz(k,'biegamy','zawodnik')
    try{
     const week=(await o.uslugi.trener.analiza(o.p,sid,{})).tygodnie.find(w=>w.od==='2026-12-14')
     const ask=q=>o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,q)
     const {lista,wersja}=await ask({typ:'pytania'})
     steps.push({m:week?.metry,q:lista.length})
     if(!j&&lista.length){
      assert.equal(lista.length,1)
      const {nr,zapisy}=lista[0]
      assert.equal(zapisy.length,2)
      const licza=zapisy.map(z=>z.klucz).slice(0,offset?2:1)
      await ask({typ:'powtorzenia',wersja,odpowiedzi:[{nr,licza}]})
     }
    }finally{o.p.zamknij(sid)}
   }
   const audit=rozlicz({paczka,katalog}).ok
   const target=offset?8514:4257
   const state=steps[1].m!==target||steps[1].q?'MISMATCH':steps[0].q?'DECIDED':'MATCH'
   console.log(JSON.stringify({src,kind,offset,target,steps,audit,state}))
   if(!audit||state==='MISMATCH'||steps[0].m>target||(!steps[0].q&&steps[0].m!==target))bad++
  }
  s.pg.zapytaj(`delete from public.training_logs where id='${id}' and athlete_id='${who}';select 1`)
 }
 for(const [i,a] of kinds.entries())for(const b of kinds.slice(i+1))for(const offset of [0,12]){
  const x=sample(a,0),y=sample(b,offset),f=porownaj(x,y),r=porownaj(y,x)
  const ok=f===r&&(offset?f==='inny':f!=='inny')
  console.log(JSON.stringify({contract:[a,b],offset,f,r,ok}))
  if(!ok)bad++
 }
}finally{s.zamknij()}
if(bad)process.exitCode=1
