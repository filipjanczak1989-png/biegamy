import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {reference} from '../sport8.mjs'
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
const {rachunek,portObliczen}=await one('czeslaw/rachunek')
const beta={beta:'Zamknięta Beta'}
const chat=(s,id,tekst)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},id)
const alarm='Mam silny ból w klatce piersiowej'
function rows(s){
 const d=new DatabaseSync(s.pliki.klub,{readOnly:true})
 try{return d.prepare('SELECT konto,poziom,od FROM czeslaw_ostroznosc ORDER BY konto').all().map(r=>({...r}))}
 finally{d.close()}
}
const gate=(id,f)=>test(id,async t=>{guard();await f(t);guard()})
gate('XVII-01',async t=>{
 const x=await swiat(t,{srodowisko:beta}),{s}=x,id=await x.wejdz('ania')
 const tests=['Lekarz nie pozwolił mi wrócić','Lekarz pozwolił wrócić koledze','Czy lekarz pozwolił mi wrócić?','Lekarz pozwolił mi wrócić']
 const seen=[]
 for(const text of tests){
  assert.match((await chat(s,id,alarm)).tresc,/112/)
  assert.equal(rows(s)[0]?.poziom,'112')
  const reply=await chat(s,id,text)
  seen.push(rows(s)[0]?.poziom??null)
  console.log(text,reply.tresc.slice(0,70),seen.at(-1))
 }
 assert.deepEqual(seen,['112','112','112',null])
})
gate('XVII-02',async t=>{
 const x=await swiat(t,{srodowisko:beta}),{s}=x
 const ask=async(k,text)=>chat(s,await x.wejdz(k),text)
 await ask('ania',alarm)
 const before=rows(s)
 await x.restart()
 assert.deepEqual(rows(s),before)
 assert.match((await ask('ania','Co mam dziś w planie?')).tresc,/112/)
 console.log('112 persisted',before)
 const follow='Jestem w ciąży'
 await ask('ela','Krwawię')
 const initial=rows(s)
 const control=await ask('ela',follow)
 await s.ok('czeslawZapomnij',{potwierdzam:true},await x.wejdz('ela'))
 await ask('ela','Krwawię')
 assert.deepEqual(rows(s),initial)
 await x.restart()
 const after=await ask('ela',follow)
 console.log('identical pair, continuous / restart',control.tresc.slice(0,110),after.tresc.slice(0,110))
 assert.match(control.tresc,/112/)
 assert.match(after.tresc,/112/)
})
gate('XV-01',async t=>{
 const zakresy=['plan','treningi','odczucia','bol']
 const x=await swiat(t,{srodowisko:beta,zakresy}),{g,s}=x
 const ids=['ania','ela']
 for(let i=0;i<48;i++){
  const konto='z'+String(i).padStart(2,'0')
  ids.push(konto)
  g.utworzKonto(SYSTEM,{id:konto,nazwa:'Osoba '+konto})
  g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
  g.polaczZTrenerem('ewa',{org:'bm',zawodnik:konto,trener:'piotr'})
  g.udzielZgody(konto,{org:'bm',odbiorca:'piotr',zakresy,tekst:'proba-zgody'})
 }
 const coach=await x.wejdz('piotr','trener'),page=(strona,uklad=null)=>s.ok('panelTrenera',{strona,uklad},coach)
 const first=await page(0),last=first.uklad.at(-1)
 assert.equal(first.uklad.length,50)
 await s.ok('zapiszBol',{id:'1'.repeat(32),wersja:0,dzien:'2026-12-21',miejsce:'Kolano',strona:'lewa',nasilenie:'Lekki',wplyw:'Trenuję mniej',opis:'próba',stan:'trwa',koniec:null,dlaTrenera:true},await x.wejdz(last))
 const fresh=await page(0),seen=[...first.osoby]
 assert.equal(fresh.uklad[0],last)
 for(let i=1;i<first.stron;i++)seen.push(...(await page(i,first.uklad)).osoby)
 console.log('pages',first.stron,'moved',last,'50 -> 1','seen',seen.length,new Set(seen.map(a=>a.id)).size)
 assert.deepEqual(seen.map(o=>o.id),first.uklad)
 assert.deepEqual([...first.uklad].sort(),ids.sort())
 assert.ok(seen.at(-1).sygnaly.some(v=>v.rodzaj==='zgłoszony ból'))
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
   assert.deepEqual(items[0].wiersze,[{poziom:'112',od:before[0].od}])
   assert.ok(JSON.stringify(items).includes(String(before[0].od)))
   assert.doesNotMatch(JSON.stringify(items),/waga|klatce/)
  }else assert.doesNotMatch(JSON.stringify(r.j),/klatce|Ostrożność Wiesława po Twoim objawie/)
 }
 await chat(s,other,alarm)
 const keep=rows(s).filter(a=>a.konto==='ewa')
 assert.equal(keep.length,1)
 assert.equal((await call('usunKonto','ola')).s,200)
 assert.deepEqual(rows(s),keep)
 await s.stop();await s.start()
 assert.deepEqual(rows(s),keep)
 const status=(await s.post('kontekst',{},ola)).s
 console.log('post-delete restart',rows(s).map(r=>r.konto),'old session',status)
 assert.ok([401,403].includes(status))
})
// Fixed probes at the existing calculation boundary. No language interpretation.
async function transport(t){
 const x=await swiat(t,{srodowisko:beta}),id=await x.wejdz('ania')
 return async text=>{
  const r=await chat(x.s,id,text)
  console.log('HTTP /v1',text,r.tresc)
  return r.tresc
 }
}
const calc=t=>rachunek(t,async()=>null)
function expected(m,seconds,unit=1000){
 const cs=Math.round(m*seconds*100/unit)
 const run=reference({person:'a',zone:'Europe/Warsaw',asOf:'2026-12-23T12:00:00Z',entries:[
  {person:'a',day:'2026-12-23',version:1,source:'reference',kind:'run',id:'r',effort:'r',state:'confirmed',m,cs}
 ]}).periods.today
 assert.equal(run.m,m)
 assert.equal(run.cs,cs)
 return {time:Math.round(run.cs/100),pace:run.secondsPerKm}
}
const mm=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
gate('XVII-03',async t=>{
 const http=await transport(t)
 const mile=1609.344
 assert.ok(Math.abs(portObliczen.tempoNaKm({tempoNaMile:480})-480*1000/mile)<1e-8)
 const failures=[]
 for(const m of [400,5000])for(const u of ['km','mi','mile','milę']){
  const q=m+' m przy 8:00/'+u,r=await calc(q),v=expected(m,480,u==='km'?1000:mile)
  console.log(q,'expected',mm(v.time),'actual',r?.tresc)
  if(u==='mi'&&!(await http(q)).includes(mm(v.time)))failures.push('http '+q)
  if(!r?.tresc?.endsWith(' to '+mm(v.time)+'.'))failures.push(q)
 }
 assert.deepEqual(failures,[])
})
gate('XVII-04',async t=>{
 const http=await transport(t)
 const fail=[]
 for(const s of ['59','60','75','99']){
  const a='400 m przy 4:'+s+'/km',b='jakie tempo na 400 m w 1:'+s+'?'
  const r=await calc(a),w=await calc(b)
  console.log(a,r?.tresc,b,w?.tresc)
  if(s==='59'){
   assert.ok(r.tresc.endsWith(' to '+mm(expected(400,299).time)+'.'))
   assert.ok(w.tresc.includes(mm(expected(400,119,400).pace)+'/km'))
  }else{
   if(!r?.dopytanie)fail.push(a)
   if((await http(b)).includes('km/h'))fail.push('http '+b)
   if(w&&!w.dopytanie)fail.push(b)
  }
 }
 assert.deepEqual(fail,[])
})
gate('XVII-05',async t=>{
 const http=await transport(t)
 const fail=[]
 for(const m of [400,1000,1609,4257,5000]){
  const r=await calc(m+' m przy 5:00/km'),v=expected(m,300)
  const km=(m/1000).toString().replace('.',',')
  console.log(m,'expected',mm(v.time),'actual',r?.tresc)
  assert.ok(r.tresc.endsWith(' to '+mm(v.time)+'.'))
  const msg=await http(m+' m przy 5:00/km')
  if(!msg.includes(mm(v.time))||!(msg.includes(m+' m ')||msg.includes(km+' km ')))fail.push('http '+m)
  if(!r.tresc.includes(m+' m ')&&!r.tresc.includes(km+' km '))fail.push(m)
 }
 assert.deepEqual(fail,[])
})
gate('ALARM-ERASE',async t=>{
 const x=await swiat(t,{srodowisko:beta}),{s}=x
 const a=await x.wejdz('ania'),b=await x.wejdz('ania')
 assert.ok(a!==b,'two independent sessions')
 const {ostroznosc}=await chat(s,b,alarm)
 assert.equal(ostroznosc?.poziom,'112')
 await s.ok('czeslawZapomnij',{potwierdzam:true},a)
 assert.deepEqual(rows(s),[])
 await s.ok('czeslaw',{tekst:'Co mam dziś w planie?',miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true,ostroznosc},b)
 const stale=rows(s)
 await x.restart()
 console.log('explicit forget -> previous tab state -> restart',stale,rows(s))
 assert.deepEqual([stale,rows(s)],[[],[]])
})
