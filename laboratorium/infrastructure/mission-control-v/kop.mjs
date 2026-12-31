// Tylko izolowane laboratorium. Próba regresji KOP-01, bez prawdziwych danych.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync,mkdirSync,mkdtempSync,renameSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {record,verified} from './journal.mjs'
import test from 'node:test'
const [home,root,step]=process.argv.slice(2)
const load=name=>import(home+'/one/'+name+'.mjs')
const {swiat}=await load('convergence/swiat-fit')
const {SYSTEM}=await load('genesis/genesis')
const {ZAKRESY}=await load('genesis/zdarzenia')
const {plikiW,zrobKopie,czytajRejestr,zapiszRejestr,odtworz,sprawdzKopie}=await load('hosting/kopie')
const {glowa}=await load('hosting/usuniecia')
if(!step){
 const d=mkdtempSync(tmpdir()+'/kop-one-')
 writeFileSync(d+'/key',randomBytes(32).toString('hex'),{mode:0o600})
 mkdirSync(d+'/live')
 function run(p){
   const r=spawnSync(process.execPath,['--no-warnings',import.meta.filename,home,d,p],{timeout:90000,stdio:'inherit'})
   if(p==='mutate')assert.equal(r.signal,'SIGKILL')
   else assert.equal(r.status,0)
 }
 run('seed')
 cpSync(d+'/live',d+'/raw',{recursive:true})
 run('mutate')
 run('restart')
 renameSync(d+'/live',d+'/lost')
 const klucz=readFileSync(d+'/key','utf8'),rejestr=czytajRejestr(d+'/registry',{klucz})
 const kopia=d+'/old'
 assert.ok(sprawdzKopie(kopia,{klucz}).ok)
 assert.throws(()=>odtworz({kopia,zegar:()=>Date.UTC(2026,11,23,17),cel:d+'/none',klucz,rejestr}),e=>e.kod===409)
 const dowod=JSON.parse(readFileSync(d+'/witness'))
 const r=odtworz({kopia,zegar:()=>Date.UTC(2026,11,23,17),cel:d+'/official',klucz,rejestr,dowod})
 assert.equal(r.kwarantanna,false)
 console.log('PASS rejected missing witness, replayed deletions',r.ponowioneUsuniecia)
 run('official')
 run('raw')
 odtworz({kopia,zegar:()=>Date.UTC(2026,11,23,17),cel:d+'/guarded',klucz,rejestr,dowod})
 run('guarded')
}else test(step,async t=>{
 const dir=root+'/'+(['raw','official','guarded'].includes(step)?step:'live')
 const klucz=readFileSync(root+'/key','utf8')
 const x=await swiat(t,{zakresy:ZAKRESY,srodowisko:{beta:'Zamknięta Beta',katalogProby:dir}})
 const {g,s}=x
 const grant=(id,tr='piotr',org='bm')=>g.udzielZgody(id,{org,odbiorca:tr,zakresy:ZAKRESY,tekst:'syntetyczna'})
 if(step==='seed'){
   for(const id of ['klub','usun']){
     g.utworzKonto(SYSTEM,{id,nazwa:'Test '+id})
     g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
     g.polaczZTrenerem('ewa',{org:'bm',zawodnik:id,trener:'piotr'})
     grant(id)
   }
   const a=await x.wejdz('ania')
   await s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T09:00Z'),metry:4257,czas:1299,wersja:0,potwierdzam:true},a)
   await s.ok('zapiszBol',{id:'a'.repeat(32),wersja:0,dzien:'2026-12-23',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'LAB',stan:'trwa',koniec:null,dlaTrenera:true},a)
   const k=zrobKopie({pliki:plikiW(dir),cel:root+'/copies',commit:'db578595',klucz})
   cpSync(k.katalog,root+'/old',{recursive:true})
 }
 if(step==='mutate'){
   record(root,{type:'consent',org:'bm',user:'ania',coach:'piotr',scopes:ZAKRESY})
   record(root,{type:'coach',org:'bm',user:'ela',coach:'piotr'})
   record(root,{type:'club',org:'bm',user:'klub'})
   record(root,{type:'hold',org:'bm',user:'ania'})
   g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:ZAKRESY})
   g.zmienTrenera('ewa',{org:'bm',zawodnik:'ela',z:'piotr',na:'tola'})
   grant('ela','tola')
   g.utworzOrganizacje('op',{id:'nowy',nazwa:'Nowy klub',wlasciciel:'ewa'})
   g.odbierzRole('ewa',{org:'bm',konto:'klub',rola:'zawodnik',powod:'transfer'})
   for(const [konto,rola] of [['klub','zawodnik'],['tola','trener']])g.nadajRole('ewa',{org:'nowy',konto,rola})
   g.polaczZTrenerem('ewa',{org:'nowy',zawodnik:'klub',trener:'tola'})
   grant('klub','tola','nowy')
   g.usunKonto('usun',{konto:'usun',powod:'decyzja-uzytkownika'})
   const a=await x.wejdz('ania')
   await s.ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},a)
   const cel=root+'/registry'
   zapiszRejestr(cel,[...g.usuniecia(SYSTEM),...g.cofnieciaDoRejestru(SYSTEM)],{klucz})
   writeFileSync(root+'/witness',JSON.stringify(glowa(czytajRejestr(cel,{klucz}))))
 }
 let hold=false
 if(step==='guarded'){
   const events=verified(root)
   assert.equal(events.length,4)
   for(const e of events){
     if(e.type==='consent'||e.type==='coach'){
       const zakresy=(e.scopes??ZAKRESY).filter(z=>g.podopieczni(e.coach,e.org,z).includes(e.user))
       if(zakresy.length)g.cofnijZgody(e.user,{org:e.org,odbiorca:e.coach,zakresy})
     }else if(e.type==='club')g.odbierzRole('ewa',{org:e.org,konto:e.user,rola:'zawodnik',powod:'transfer'})
     else if(e.type==='hold')hold=true
     else throw Error('unrecognized')
   }
   assert.ok(hold)
 }
 const tr=await x.wejdz('piotr','trener'),a=await x.wejdz('ania')
 const get=(op,cel)=>s.post(op,{cel},tr)
 const runs=await get('treningi','ania'),pain=await get('bol','ania')
 const result={step,hold,scopes:ZAKRESY.filter(z=>g.podopieczni('piotr','bm',z).includes('ania')),
   run:runs.s,meters:runs.j.wpisy?.[0]?.metry,pain:pain.s,visible:pain.j.zgloszenia?.length,
   plan:(await get('tydzienPlanu','ania')).s,
   oldCoach:(await get('treningi','ela')).s,oldClub:(await get('treningi','klub')).s,
   newCoach:g.podopieczni('tola','bm','treningi').includes('ela'),
   newClub:g.podopieczni('tola','nowy','treningi').includes('klub'),
   account:g.spis(SYSTEM).konta.includes('usun'),
   alarm:(await s.ok('czeslawStart',{miejsce:'ogolne'},a)).wyjasnienie?.nr.split('-')[0]??'-'}
 console.log(JSON.stringify(result))
 const after=['mutate','restart'].includes(step)
 assert.equal(result.account,['seed','raw'].includes(step))
 assert.equal(result.alarm,after?'112':'-')
 assert.equal(result.newCoach,after);assert.equal(result.newClub,after)
 const denied=after||hold
 assert.deepEqual(result.scopes,denied?[]:ZAKRESY)
 for(const f of ['run','pain','oldCoach','oldClub','plan'])assert.equal(result[f],denied?403:200)
 if(!denied){assert.equal(result.meters,4257);assert.equal(result.visible,1)}
 if(step==='mutate')process.kill(process.pid,'SIGKILL')
})
