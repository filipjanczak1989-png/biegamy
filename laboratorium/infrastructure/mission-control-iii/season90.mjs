// Wymaga dwóch lokalnych drzew One. Wyłącznie baza syntetyczna w nowym katalogu.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,cpSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
const [stable,lab,work,first,last,crash]=process.argv.slice(2)
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
if(!work){
 assert(stable&&lab)
 const root=mkdtempSync(tmpdir()+'/one-90-')
 let path=root+'/live',start=1
 mkdirSync(path)
 for(const end of [10,20,30,40,50,60,70,80,90,91]){
   const kill=end===20||end===70
   const app=end<=30||end===50?stable:lab
   const r=spawnSync(process.execPath,['--no-warnings',import.meta.filename,resolve(app),'run',path,start,end,kill?1:0],{stdio:'inherit',timeout:120000})
   if(kill)assert.equal(r.signal,'SIGKILL')
   else {
     assert.equal(r.status,0)
     const copy=root+'/backup-'+end
     cpSync(path,copy,{recursive:true})
     const dbs=readdirSync(copy).filter(n=>n.endsWith('.sqlite'))
     assert.equal(dbs.length,5)
     for(const f of dbs){
       assert.equal(hash(path+'/'+f),hash(copy+'/'+f))
       const db=new DatabaseSync(copy+'/'+f,{readOnly:true})
       assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok')
       db.close()
     }
     if(end===40||end===80){path=root+'/restore-'+end;cpSync(copy,path,{recursive:true})}
   }
   console.log('DAY',end,'version',app===stable?'145':'146-lab',kill?'crash':'ok')
   start=end+1
 }
 console.log('PASS 90 dni, 180 biegów, 2 awarie, 2 odtworzenia')
}else{
 const {srodowisko}=await import(pathToFileURL(resolve(stable,'one/convergence/srodowisko.mjs')))
 const {SYSTEM}=await import(pathToFileURL(resolve(stable,'one/genesis/genesis.mjs')))
 test('90 dni • fragment',async t=>{
   const epoch=Date.UTC(2026,0,1,16),ids=['filip','kasia']
   t.mock.timers.enable({apis:['Date'],now:epoch+(first-1)*86400000})
   const api=srodowisko(t,{beta:'Zamknięta Beta',katalogProby:work})
   await api.start(g=>{
     if(g.spis(SYSTEM).konta.length)return
     for(const id of ids)g.utworzKonto(SYSTEM,{id,nazwa:id})
     g.zalozOrganizacje('filip',{id:'bm',nazwa:'Klub laboratoryjny',trener:true})
     for(const konto of ids)g.nadajRole('filip',{org:'bm',konto,rola:'zawodnik'})
     g.polaczZTrenerem('filip',{org:'bm',zawodnik:'kasia',trener:'filip'})
     g.udzielZgody('kasia',{org:'bm',odbiorca:'filip',zakresy:['plan','treningi','odczucia','bol'],tekst:'proba-zgody'})
   })
   const x={s:api,wejdz:id=>api.zaloguj(id,'bm','zawodnik'),czas:ms=>t.mock.timers.setTime(ms)}
   for(let day=+first;day<=+last;day++){
     const now=epoch+86400000*(day-1)
     x.czas(now)
     const sessions=await Promise.all(ids.map(i=>x.wejdz(i)))
     await Promise.all(sessions.map(async(s,i)=>{
       const ok=(op,q={})=>x.s.ok(op,q,s)
       const entries=async()=>{const out=[];let od=0;while(od!==undefined){const page=await ok('treningi',{od});out.push(...page.wpisy);od=page.dalej}return out}
       const before=await entries()
       assert.equal(before.length,day-1)
       assert.deepEqual(before.map(w=>w.metry).sort(),Array.from({length:day-1},(_,n)=>4001+n+1000*i).sort())
       if(day===91)return
       const q={utc:now-7200000,metry:4000+day+i*1000,czas:1500,wersja:day-1,potwierdzam:true}
       if(day%10===0){
         const ctrl=new AbortController();ctrl.abort()
         await assert.rejects(fetch(x.s.adres()+'/v1',{method:'POST',signal:ctrl.signal}),{name:'AbortError'})
       }
       await ok('zapiszReczny',q)
       if(day%7===0)await ok('zapiszReczny',q)
       await ok('mojKalendarz')
       if(i&&day%3===0)await ok('wiadomosc',{klucz:day.toString(16).padStart(32,'0'),tekst:'Dzień '+day})
       if(i&&day%15===0)await ok('zapiszBol',{id:(i*1000+day).toString(16).padStart(32,'0'),wersja:0,dzien:new Date(now).toISOString().slice(0,10),miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'LAB',stan:'trwa',koniec:null,dlaTrenera:true})
       assert.equal((await entries()).length,day)
       if(!i&&day%3===0)await api.ok('wiadomosc',{cel:'kasia',klucz:(300+day).toString(16).padStart(32,'0'),tekst:'Dzień '+day},await api.zaloguj('filip','bm','trener'))
     }))
   }
   if(crash==='1')process.kill(process.pid,'SIGKILL')
 })
}
