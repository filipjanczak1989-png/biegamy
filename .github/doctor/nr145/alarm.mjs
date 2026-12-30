import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const sha=process.argv[2],git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim()
function guard(){
 assert.match(sha,/^[a-f0-9]{40}$/)
 assert.equal(git('rev-parse','HEAD'),sha)
 assert.equal(git('status','--porcelain'),'')
}
guard()
console.log('product',sha,process.version)
const one=p=>import(pathToFileURL(resolve('one',p+'.mjs')))
const {swiat}=await one('convergence/swiat-fit'),{SYSTEM}=await one('genesis/genesis')
const {srodowisko}=await one('convergence/srodowisko'),{POTWIERDZENIE}=await one('convergence/tozsamosc')
const beta={beta:'Zamknięta Beta'}
const chat=(s,id,tekst)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},id)
const alarm='Mam silny ból w klatce piersiowej'
function rows(s){
 const d=new DatabaseSync(s.pliki.klub,{readOnly:true})
 try{return d.prepare('SELECT konto,poziom,od FROM czeslaw_ostroznosc ORDER BY konto').all().map(r=>({...r}))}
 finally{d.close()}
}
const gate=(id,f)=>test(id,async t=>{guard();await f(t);guard()})
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const {straz}=await one('czeslaw/bezpieczenstwo')
const old=sha==='e770292384c13fb8a69a72b2d4702ec649bf8480'
const lab=t=>swiat(t,{srodowisko:beta})
const post=(s,id,ostroznosc)=>s.post('czeslaw',{miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true,tekst:'Co mam dziś w planie?',ostroznosc},id)
const forget=(s,id)=>s.ok('czeslawZapomnij',old?{potwierdzam:true}:{potwierdzam:true,ostroznosc:true},id)
const confirm=(s,id,nr,potwierdzam=true)=>s.post('czeslawWyjasnij',{nr,powod:'lekarz',potwierdzam},id)
function details(s){
 if(old)return rows(s).map(({konto,poziom,od})=>({konto,rodzaj:poziom,od}))
 const d=new DatabaseSync(s.pliki.klub,{readOnly:true})
 try{return d.prepare('SELECT konto,rodzaj,od FROM czeslaw_alarmy ORDER BY konto,rodzaj').all().map(r=>({...r}))}
 finally{d.close()}
}
gate('XVII-01',async t=>{
 const x=await lab(t),{s}=x,id=await x.wejdz('ania')
 const result=[]
 for(const text of ['Lekarz nie pozwolił mi wrócić','Lekarz pozwolił wrócić koledze','Czy lekarz pozwolił mi wrócić?','Lekarz pozwolił mi wrócić']){
  await chat(s,id,alarm)
  assert.equal(rows(s)[0]?.poziom,'112')
  await chat(s,id,text)
  result.push(rows(s)[0]?.poziom??null)
 }
 console.log('four messages, no confirmation',result)
 assert.deepEqual(result,Array(4).fill('112'))
 const {wyjasnienie:w}=await s.ok('czeslawStart',{miejsce:'ogolne'},id)
 assert.ok(w?.nr)
 assert.equal((await confirm(s,id,w.nr,false)).s,400)
 assert.equal(rows(s)[0]?.poziom,'112')
 const r=await confirm(s,id,w.nr)
 assert.deepEqual([r.s,r.j?.zamkniete],[200,true])
 await x.restart()
 assert.deepEqual(rows(s),[])
})
gate('XVII-02',async t=>{
 const x=await lab(t),{s}=x
 const ask=async(k,text)=>chat(s,await x.wejdz(k),text)
 const first='Krwawię',next='Jestem w ciąży'
 await ask('ania',first)
 const a=await ask('ania',next)
 await ask('ela',first)
 const state=details(s)
 await x.restart()
 assert.deepEqual(details(s),state)
 const b=await ask('ela',next)
 console.log('112 uninterrupted / restart',a.tresc.includes('112'),b.tresc.includes('112'))
 assert.match(a.tresc,/112/)
 assert.match(b.tresc,/112/)
 assert.deepEqual(rows(s).map(v=>v.poziom),['112','112'])
})
gate('KEEP',async t=>{
 const x=await lab(t),{s}=x,id=await x.wejdz('ania')
 await chat(s,id,alarm)
 const before=rows(s)
 assert.equal(before[0].poziom,'112')
 const result=await s.ok('czeslawZapomnij',{potwierdzam:true},id)
 await x.restart()
 const r=await chat(s,await x.wejdz('ania'),'Co mam dziś w planie?')
 console.log('after chat deletion and restart',rows(s),result.ostroznosc)
 assert.deepEqual(rows(s),before)
 assert.equal(result.ostroznosc,true)
 assert.match(r.tresc,/112/)
})
gate('DUAL',async t=>{
 const x=await lab(t),{s}=x,a=await x.wejdz('ania'),b=await x.wejdz('ania')
 assert.ok(a!==b)
 for(const ids of [[a,b],[b,a]]){
  await Promise.all([chat(s,ids[0],alarm),chat(s,ids[1],'Boli mnie kolano')])
  assert.deepEqual(rows(s).map(v=>v.poziom),['112'])
 }
 await x.restart()
 assert.deepEqual(rows(s).map(v=>v.poziom),['112'])
})
gate('STALE-DECISION',async t=>{
 const x=await lab(t),{s}=x,a=await x.wejdz('ania'),b=await x.wejdz('ania')
 const r=await chat(s,a,'Boli mnie kolano')
 assert.ok(r.wyjasnienie?.nr,'Wymagany numer sprawy')
 x.czas(Date.now()+1000)
 await chat(s,b,alarm)
 assert.equal((await confirm(s,a,r.wyjasnienie.nr)).s,409)
 assert.equal(rows(s)[0].poziom,'112')
})
for(const restart of [false,true])gate(restart?'LATE-RESTART':'LATE',async t=>{
 const x=await lab(t),{s}=x,a=await x.wejdz('ania'),b=await x.wejdz('ania')
 assert.ok(a!==b)
 const {ostroznosc}=await chat(s,b,alarm)
 assert.equal(ostroznosc?.poziom,'112')
 if(!old)assert.ok(ostroznosc.nr)
 x.czas(Date.now()+1000)
 await forget(s,a)
 assert.deepEqual([...details(s),...rows(s)],[])
 if(restart)await x.restart()
 x.czas(Date.now()+1000)
 const r=await post(s,restart?await x.wejdz('ania'):b,ostroznosc)
 assert.ok([200,409].includes(r.s))
 const stale=details(s)
 await x.restart()
 console.log('late state',restart,r.s,stale,details(s))
 assert.deepEqual([stale,details(s),rows(s)],[[],[],[]])
})
gate('WRITE',async t=>{
 const dir=mkdtempSync(resolve(tmpdir(),'nr145-')),path=resolve(dir,'lab.sqlite')
 const a=new DatabaseSync(path),b=new DatabaseSync(path)
 t.after(()=>{a.close();b.close();rmSync(dir,{recursive:true,force:true})})
 const g=straz({db:a})
 a.exec('PRAGMA busy_timeout=0')
 b.exec('BEGIN IMMEDIATE')
 g.zapisz('u','112')
 assert.deepEqual([g.stan('u').poziom,g.utrwalona('u')],['112',false])
 b.exec('ROLLBACK')
 assert.deepEqual([g.stan('u').poziom,g.utrwalona('u')],['112',true])
 const h=straz({db:b})
 assert.equal(h.stan('u').poziom,'112')
 b.exec('BEGIN IMMEDIATE')
 if(!old)assert.equal(g.wyjasnij('u',{nr:g.stan('u').nr,powod:'lekarz'}),'nieudane')
 assert.equal(old?g.zamknij('u'):g.wymaz('u'),false)
 assert.equal(g.stan('u').poziom,'112')
 b.exec('ROLLBACK')
 assert.equal(h.stan('u').poziom,'112')
 assert.equal(old?g.zamknij('u'):g.wymaz('u'),true)
 assert.ok(!h.stan('u'))
})
gate('ALARM-DATA',async t=>{
 const s=srodowisko(t,{docelowy:false,...beta})
 await s.start(g=>{
  g.utworzKonto(SYSTEM,{id:'szef',nazwa:'Szef'})
  g.utworzOrganizacje(SYSTEM,{id:'bm',nazwa:'Las',wlasciciel:'szef'})
  for(const id of ['ola','ewa','trener']){
   g.zarejestruj(SYSTEM,{id,nazwa:id,dostawca:'test',podmiot:id})
   g.nadajRole('szef',{org:'bm',konto:id,rola:id==='trener'?'trener':'zawodnik'})
  }
  g.polaczZTrenerem('szef',{org:'bm',zawodnik:'ola',trener:'trener'})
  g.udzielZgody('ola',{org:'bm',odbiorca:'trener',zakresy:['plan','treningi','odczucia'],tekst:'proba-zgody'})
 })
 const enter=async id=>(await s.toz(await s.zetonDla(id),{typ:'wejdz',org:'bm',rola:id==='trener'?'trener':'zawodnik'})).sesja
 const call=async(typ,id,konto=id,proof=id)=>s.wejscie({typ,konto,zeton:await s.zetonDla(id),dowod:s.dowod(proof),dostawca:'test',...(typ==='usunKonto'?{klucz:'delete',potwierdzenie:POTWIERDZENIE}:{})})
 const ola=await enter('ola'),other=await enter('ewa'),coach=await enter('trener')
 console.log('contexts',await Promise.all([ola,other,coach].map(async id=>(await s.post('kontekst',{},id)).s)))
 await chat(s,ola,alarm)
 const before=rows(s)
 assert.deepEqual(before.map(r=>[r.konto,r.poziom]),[['ola','112']])
 for(const typ of ['kopiaDanych','usunKonto']){
  for(const [id,p] of [['ewa','ewa'],['trener','trener'],['ola','ewa']]){
   const r=await call(typ,id,'ola',p)
   console.log(typ,id,p,r.s)
   assert.ok([401,403].includes(r.s))
  }
 }
 for(const id of [other,coach,ola])assert.equal((await s.post('czeslawZapomnij',{potwierdzam:true,konto:'ola'},id)).s,400)
 assert.equal((await s.post('czeslawZapomnij',{},ola)).s,400)
 await chat(s,other,'Lekarz pozwolił mi wrócić')
 assert.deepEqual(rows(s),before)
 for(const id of ['ola','ewa','trener']){
  const r=await call('kopiaDanych',id)
  assert.equal(r.s,200)
  const items=r.j.dane.filter(z=>z.sekcja==='Ostrożność Wiesława po Twoim objawie')
  console.log('export',id,JSON.stringify(items))
  if(id==='ola'){
   assert.equal(items.length,1)
   const all=details(s).map(({rodzaj,od})=>({rodzaj,od}))
   assert.ok(all.some(v=>v.rodzaj==='112'))
   assert.deepEqual(items[0].wiersze,old?[{poziom:'112',od:before[0].od}]:all)
   if(!old)assert.deepEqual(r.j.dane.find(z=>z.sekcja==='Najcięższa z tych spraw')?.wiersze,[{poziom:'112',od:before[0].od}])
   assert.ok(JSON.stringify(items).includes(String(before[0].od)))
   assert.doesNotMatch(JSON.stringify(items),/waga|klatce/)
  }else assert.doesNotMatch(JSON.stringify(r.j),/klatce|Ostrożność Wiesława po Twoim objawie|Najcięższa z tych spraw/)
 }
 await chat(s,other,alarm)
 const keep=rows(s).filter(a=>a.konto==='ewa')
 assert.equal(keep.length,1)
 const retained=details(s).filter(a=>a.konto==='ewa')
 assert.ok(retained.length)
 assert.equal((await call('usunKonto','ola')).s,200)
 assert.deepEqual(rows(s),keep)
 assert.deepEqual(details(s),retained)
 await s.stop();await s.start()
 assert.deepEqual(rows(s),keep)
 assert.deepEqual(details(s),retained)
 const status=(await s.post('kontekst',{},ola)).s
 console.log('post-delete restart',rows(s).map(r=>r.konto),'old session',status)
 assert.ok([401,403].includes(status))
})
