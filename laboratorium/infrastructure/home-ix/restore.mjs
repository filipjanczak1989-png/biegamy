import '../ready-viii/offline.mjs'
import test from 'node:test'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync,readFileSync,readdirSync,cpSync,renameSync,appendFileSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes,createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
const [h,out]=process.argv.slice(2),mod=f=>import(h+'/one/'+f+'.mjs')
const {swiat,znajomosc,SRODA:T}=await mod('convergence/swiat-fit'),{SYSTEM}=await mod('genesis/genesis')
const {dzisiaj}=await mod('pierwsze')
const {ZAKRESY:zakresy}=await mod('genesis/zdarzenia')
const k=await mod('hosting/kopie'),{glowa}=await mod('hosting/usuniecia'),day=86400000
const copy=(a,b)=>cpSync(a,b,{recursive:true})
const hash=s=>createHash('sha256').update(s).digest('hex')
test('odtworzenie bez ponowień klienta',async t=>{
 const root=mkdtempSync(tmpdir()+'/ix-'),live=root+'/live',dir=root+'/copies',klucz=randomBytes(32).toString('hex')
 mkdirSync(live)
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const open=(katalogProby,d,teraz)=>swiat(t,{teraz,zakresy,srodowisko:{katalogProby,swiadekProby:k.swiadekPrzyKopiach(d),beta:'Zamknięta Beta',wieslaw:false}})
 const close=async x=>{await x.s.stop();t.mock.timers.reset()}
 const x=await open(live,dir,T-1000),{s,g}=x,{ok}=s
 for(const konto of ['cofnij','usun']){
  g.utworzKonto(SYSTEM,{id:konto,nazwa:'Test '+konto})
  g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
  g.polaczZTrenerem('ewa',{org:'bm',zawodnik:konto,trener:'piotr'})
  g.udzielZgody(konto,{org:'bm',odbiorca:'piotr',zakresy,tekst:'test'})
 }
 const a=await x.wejdz('ania'),e=await x.wejdz('ela'),tr=await x.wejdz('piotr','trener')
 await znajomosc(x,a,e)
 assert.equal(await x.st('treningi',{cel:'cofnij'},tr),200)
 const send=async(i,file,a0=a,e0=e)=>{
  await ok('napisz',{do:'ela',klucz:String(i).repeat(32),tekst:'msg'+i},a0)
  const jpeg=readFileSync(h+'/one/widoki/'+file+'.jpg').toString('base64')
  const {rewizja}=await ok('kontekst',{},a0)
  const r=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},body:JSON.stringify({typ:'wyslijZdjecie',q:{do:'ela',klucz:String(i+3).repeat(32),tekst:'photo'+i,jpeg},sesja:a0,rewizja})})
  assert.equal(r.status,200)
  const id=(await ok('rozmowa',{z:'ania'},e0)).wiadomosci.find(v=>v.tekst==='photo'+i).zdjecie.id
  return hash((await ok('zdjecieRozmowy',{id,mini:false},e0)).jpeg)
 }
 const photo1=await send(1,'konta')
 const plan={cel:'ania',data:'2026-12-23',typ:'Interwały',metry:6200,wersja:0,id:null}
 const {id,wersja}=await ok('zlecBieg',plan,tr)
 const run=(metry,wersja)=>ok('zapiszReczny',{utc:T-(3-wersja)*day,metry,czas:1600,wersja,potwierdzam:true},a)
 await run(5000,0)
 const pliki=k.plikiW(live),record=()=>k.zapiszRejestr(dir,k.usunieciaZBazy(pliki.genesis),{klucz,zegar:Date.now})
 record()
 const old=k.zrobKopie({pliki,cel:dir,klucz,zegar:Date.now})
 await s.stop();copy(dir,root+'/stale')
 x.g=await s.start(x.zasiej)
 x.czas(T)
 const a2=await x.wejdz('ania'),e2=await x.wejdz('ela'),tr2=await x.wejdz('piotr','trener')
 await ok('zlecBieg',{...plan,id,wersja,metry:2300},tr2)
 await ok('zapiszReczny',{utc:T-day,metry:7000,czas:1800,wersja:1,potwierdzam:true},a2)
 const w=(await x.dziennik(a2)).wpisy.find(v=>v.metry===5000)
 await ok('koryguj',{wersja:2,id:w.id,dostawca:w.dostawca,operacja:'dystans',metry:5500},a2)
 await ok('ochronaZglos',{poziom:'112'},e2)
 x.g.cofnijZgody('cofnij',{org:'bm',odbiorca:'piotr',zakresy})
 x.g.usunKonto('usun',{konto:'usun',powod:'decyzja-uzytkownika'})
 const photo2=await send(2,'administrator',a2,e2)
 record()
 const latest=k.zrobKopie({pliki,cel:root+'/other',klucz,zegar:Date.now})
 assert.throws(()=>k.zrobKopie({pliki,cel:dir,klucz,punkt:n=>{if(n==='klub')throw Error('interrupt')}}),/interrupt/)
 assert.equal(readdirSync(dir).filter(v=>v.startsWith('kopia-')).length,1)
 await close(x)
 renameSync(live,root+'/lost')
 const dowod=glowa(k.czytajRejestr(dir,{klucz}))
 // SIGKILL w procesie pomocniczym. Klucz tylko przez stdin.
 for(const phase of ['backup','restore']){
  const d=root+'/kill-'+phase,cel=root+'/interrupted-'+phase
  copy(dir,d)
  const proc=spawnSync(process.execPath,['--no-warnings','--input-type=module','-e',`
   import {readFileSync} from 'node:fs'
   const {phase,d,cel,h,klucz,source,name,T}=JSON.parse(readFileSync(0,'utf8'))
   const k=await import(h+'/one/hosting/kopie.mjs'),{glowa}=await import(h+'/one/hosting/usuniecia.mjs')
   const kill=()=>process.kill(process.pid,'SIGKILL'),rejestr=k.czytajRejestr(d,{klucz})
   if(phase==='backup')k.zrobKopie({pliki:k.plikiW(source),cel:d,klucz,punkt:n=>{if(n==='klub')kill()}})
   else k.odtworz({kopia:d+'/'+name,cel,klucz,rejestr,dowod:glowa(rejestr),zegar:()=>T+3600000,swiadek:k.swiadekPrzyKopiach(d),przedUsunieciem:kill})
  `],{input:JSON.stringify({phase,d,cel,h,klucz,source:root+'/lost',name:old.nazwa,T})})
  assert.equal(proc.signal,'SIGKILL',proc.stderr.toString())
  assert.equal(readdirSync(d).filter(n=>n.startsWith('kopia-')).length,1)
  assert.ok(k.sprawdzKopie(d+'/'+old.nazwa,{klucz}).ok)
  if(phase==='restore')assert.throws(()=>k.przedStartem({katalog:cel,kopie:d,klucz,zegar:()=>T+3600000}),e=>e.kod===503)
  console.log('SIGKILL',phase,'PASS')
 }
 async function sample(mode,age){
  const r=mkdtempSync(root+'/row-'),d=r+'/b',cel=r+'/new',now=T+age,zegar=()=>now
  copy(mode==='rollback'?root+'/stale':dir,d)
  const swiadek=k.swiadekPrzyKopiach(d)
  let kopia=d+'/'+old.nazwa
  if(mode==='newest'){kopia=d+'/'+latest.nazwa;copy(latest.katalog,kopia)}
  if(mode.startsWith('before-')){
   const src=r+'/assembled'
   copy(latest.katalog,src)
   const f='/'+mode.slice(7)+'.sqlite'
   copyFileSync(kopia+f,src+f)
   kopia=k.zrobKopie({pliki:k.plikiW(src),cel:d,klucz,zegar}).katalog
   rmSync(src,{recursive:true})
  }
  const row={mode,age}
  if(mode==='rotation'){
   copy(root+'/lost',r+'/hot')
   await close(await open(r+'/hot',d,now))
  }
  if(mode==='registry')k.zapiszRejestr(d,[],{klucz,zegar})
  if(['offhost','noProof'].includes(mode))rmSync(swiadek,{recursive:true})
  if(mode.startsWith('mix-')){const name='/'+mode.slice(4)+'.sqlite';copyFileSync(latest.katalog+name,kopia+name)}
  if(mode==='missing')rmSync(kopia+'/proba.sqlite')
  if(mode==='stale')copyFileSync(root+'/stale/usuniecia.json',d+'/usuniecia.json')
  if(['partial','hole'].includes(mode)){
   const f=swiadek+'/'+readdirSync(swiadek).find(n=>n.endsWith('-wpisy.sqlite'))
   if(mode==='partial')rmSync(f)
   else{
    const b=new DatabaseSync(f)
    assert.equal(b.prepare("DELETE FROM wpisy WHERE tabela='przyjete_importy' AND wiersz LIKE '%7000%' AND wiersz LIKE '%:7000,%'").run().changes,1)
    b.close()
   }
  }
  let y
  try{
   const rejestr=k.czytajRejestr(d,{klucz})
   k.odtworz({kopia,cel,klucz,rejestr,dowod:mode==='noProof'?null:mode==='rollback'?glowa(rejestr):dowod,zegar,swiadek:mode==='offhost'?null:swiadek,przedUsunieciem:()=>{if(mode==='interrupt')throw Error('interrupt')}})
   k.przedStartem({katalog:cel,kopie:d,klucz,zegar})
   y=await open(cel,d,now)
   const {ok}=y.s,a=await y.wejdz('ania'),e=await y.wejdz('ela'),tr=await y.wejdz('piotr','trener')
   const p=await ok('tydzienPlanu',{od:plan.data},a),alarm=await ok('ochrona',{},e)
   const m=(await ok('rozmowa',{z:'ania'},e)).wiadomosci
   const photo=async(i,expected)=>{
    const id=m.find(v=>v.tekst==='photo'+i)?.zdjecie?.id
    if(!id)return false
    const q={id,mini:false}
    return await y.st('zdjecieRozmowy',q,e)===200&&hash((await ok('zdjecieRozmowy',q,e)).jpeg)===expected
   }
   const screen=dzisiaj({t:await ok('tydzienPlanu',{},a),tr:await ok('treningi',{},a)})[0]
   Object.assign(row,{screen,status:'OPEN',metres:(await y.dziennik(a)).wpisy.map(v=>v.metry).sort(),plan:p.jednostki.map(j=>j.metry),paused:!!p.wstrzymane,coach:await y.st('treningi',{cel:'cofnij'},tr),deleted:!y.g.spis(SYSTEM).konta.includes('usun'),alarm:alarm.wyjasnienie?.nr?.split('-')[0]??'-',protected:!!alarm.wstrzymane,msg1:m.some(v=>v.tekst==='msg1'),msg2:m.some(v=>v.tekst==='msg2'),jpeg1:await photo(1,photo1),jpeg2:await photo(2,photo2)})
  }catch(err){
   if(y||mode==='full')throw err
   Object.assign(row,{status:'STOP',code:err.kod,message:err.message.replaceAll(root,'LAB')})
  }finally{if(y)await close(y);else t.mock.timers.reset()}
  appendFileSync(out,JSON.stringify(row)+'\n')
  rmSync(r,{recursive:true})
 }
 for(const age of [3600000,day,7*day,30*day-1,30*day,31*day,89*day,90*day-1,90*day,90*day+1,91*day,120*day]){
  await sample('full',age)
  if(age>=89*day){await sample('rotation',age);await sample('registry',age)}
 }
 for(const m of ['newest',...k.BAZY.map(n=>'before-'+n),'offhost','partial','hole',...k.BAZY.map(n=>'mix-'+n),'missing','stale','noProof','interrupt','rollback'])await sample(m,3600000)
})
