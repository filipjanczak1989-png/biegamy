import {DOPUSZCZENIE} from "../../../one/convergence/fit-probny.mjs"
import {SYSTEM} from "../../../one/genesis/genesis.mjs"
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-zegarka.mjs'
import {UJAWNIENIE_PLANU} from '../../../one/convergence/plan-zegarka.mjs'
import {rozpisz} from '../../../one/odcinki.mjs'
import {swiatPrzebiegu,doFit,doGpx,doTcx} from '../../../one/swiat-przebieg.mjs'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'

const min=60000,day=1440*min,step=(rodzaj,params)=>({rodzaj,tempo:null,przerwa:0,powtorzenia:1,...params})
async function lab(t){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
 t.mock.timers.enable({apis:['Date'],now:Date.parse(today+'T11:00:00Z')})
 const x=await swiat(t),{s,icu}=x
 x.czas.skok=60*min
 await x.zgoda()
 icu.osoba('i7')
 const athlete=()=>x.wejdz('ola')
 await x.polacz(await athlete(),'i7')
 const api=async q=>x.zeg(await athlete(),q)
 const enable=async()=>{
  const a=await api({typ:'planWlacz',ujawnienie:UJAWNIENIE_PLANU.wersja})
  const q=new URL(a.adres).searchParams
  assert.ok(q.get('scope').includes('CALENDAR:WRITE'))
  await api({typ:'powrot',kod:icu.wydaj('i7','ACTIVITY:READ,CALENDAR:WRITE'),stan:q.get('state')})
  await s.zegarek().gotowe()
 }
 let version=0
 const coach=async (op,q)=>{
  const w=await s.ok(op,{cel:'ola',wersja:version,...q},await x.wejdz('tom','trener'))
  version=w.wersja
  return w.id
 }
 const date=n=>new Date(Date.now()+n*day).toISOString().slice(0,10)
 const plan=(n,metry,o={})=>coach('zlecBieg',{data:date(n),typ:'Spokojny bieg',metry,id:null,...o})
 const cancel=id=>coach('decyzjaBiegu',{id,decyzja:'odwołano'})
 const tick=async(m=2)=>{x.czas.skok+=m*min;await s.zegarek().tura();await s.zegarek().gotowe()}
 const state=async()=> (await api({typ:'stan'})).plan
 const calendar=()=>icu.kalendarz('i7')
 const history=async()=> (await s.ok('historiaSerii',{},await athlete())).realizacja
 return {x,s,icu,athlete,api,enable,plan,cancel,date,tick,state,calendar,history}
}
// Only a read-only fixture. It accepts a frozen sequence or refuses it. No delivery API.
function watch(event,expected){
 const observed=[]
 for(const block of event.description.trim().split(/\n\n+/)){
  const lines=block.split('\n'),n=/^\d+x$/.test(lines[0])?Number(lines.shift().slice(0,-1)):1
  for(let i=0;i<n;i++)observed.push(...lines)
 }
 assert.deepEqual(observed,expected)
 return Object.freeze({device:'SIM',id:event.external_id,n:observed.length,realAck:false})
}
test('trener → One → lokalny kalendarz → odbiornik testowy',async t=>{
 const z=await lab(t)
 const odcinki=[step('Rozgrzewka',{metry:1500,strefa:2}),step('Interwał',{metry:800,tempo:245,tempoDo:255,powtorzenia:4,przerwa:200}),step('Podbieg',{sekundy:75,powtorzenia:2,postojSek:45}),step('Schłodzenie',{sekundy:420,strefa:1})]
 assert.equal(rozpisz(odcinki).metry,5300)
 const id=await z.plan(1,5300,{typ:'Interwały',odcinki})
 await z.tick()
 assert.equal(z.calendar().length,0)
 await z.enable()
 const [e]=z.calendar()
 const rep='- Interwał 800mtr 4:05-4:15/km Pace',rest='- Trucht 200mtr'
 const ack=watch(e,['- Rozgrzewka 1.5km Z2 HR',rep,rest,rep,rest,rep,rest,rep,'- Podbieg 1m15s','- Przerwa 45s','- Podbieg 1m15s','- Schłodzenie 7m Z1 HR'])
 assert.equal(ack.n,12)
 assert.equal((await z.state()).ile,1)
 console.log('SIM',ack.n,'kroków, potwierdzenie urządzenia',ack.realAck)
 await z.plan(3,7300,{id})
 await z.tick()
 assert.deepEqual(z.calendar().map(a=>[a.id,a.external_id,a.start_date_local,a.description]),[[e.id,e.external_id,z.date(3)+'T00:00:00','- Bieg 7.3km']])
 await z.cancel(id);await z.tick()
 assert.equal(z.calendar().length,0)
})
test('dwa takie same biegi, niezależne ID i pora',async t=>{
 const z=await lab(t)
 const id=await z.plan(0,5000,{pora:'rano'})
 await z.plan(0,5000,{pora:'wieczorem'})
 await z.enable()
 const a=z.calendar()
 assert.equal(new Set(a.map(e=>e.external_id)).size,2)
 const label=e=>[e.start_date_local,e.name,e.description]
 console.log('PORY',a.map(label))
 assert.deepEqual(label(a[0]),label(a[1]),'zmiana zachowania wymaga ponownego odbioru')
 z.icu.dodaj('i7',new Date(Date.now()-3600000).toISOString(),4900,1500)
 await z.x.pobierz(await z.athlete())
 assert.equal((await z.x.dziennik(await z.athlete())).wpisy.length,1)
 assert.deepEqual((await z.history()).map(w=>w.wykonanie),[null,null])
 await z.cancel(id);await z.tick();assert.equal(z.calendar().length,1)
})
test('trzy utracone odpowiedzi po zapisie, restart i cofnięcie zgody',async t=>{
 const z=await lab(t)
 await z.enable()
 await z.plan(2,6100)
 const ids=new Set()
 for(let n=0;n<3;n++){
  z.icu.awaria('urwana')
  await z.tick(17)
  assert.equal(z.calendar().length,1)
  ids.add(z.calendar()[0].id)
  const state=await z.state()
  assert.ok(state.blad);assert.equal(state.ile,0)
 }
 await z.x.restart();await z.tick(61)
 assert.equal((await z.state()).ile,1)
 assert.equal(z.calendar().length,1)
 assert.ok(ids.size===1&&ids.has(z.calendar()[0].id))
 await z.api({typ:'planWylacz'})
 assert.equal(z.calendar().length,0)
 await z.plan(4,6200);await z.tick(65);assert.equal(z.calendar().length,0)
})
test('reprodukcja • poprawna długość odpowiedzi, fałszywa zawartość',async t=>{
 const z=await lab(t)
 await z.enable()
 await z.plan(1,6600)
 z.icu.awaria({kod:200,tresc:[{id:42,external_id:'inne-zlecenie'}]})
 await z.tick()
 const state=await z.state()
 console.log('ACK',state.ile,state.blad,'w kalendarzu',z.calendar().length)
 assert.equal(z.calendar().length,0)
 assert.equal(state.ile,1,'jeżeli zniknie fałszywy sukces, zaktualizuj raport')
 await z.tick(61)
 console.log('ACK +61 min', (await z.state()).ile,z.calendar().length)
})
test('brakujące cele • One przyjmuje kadencję, kalendarz jej nie dostaje',async t=>{
 const z=await lab(t)
 const steps=[step('Bieg',{metry:3000,kadencja:174,tempo:300,strefa:3})]
 await z.plan(1,3000,{odcinki:steps})
 await z.enable()
 const [e]=z.calendar()
 console.log('CEL',e.target,e.description)
 assert.match(e.description,/5:00\/km Pace Z3 HR/)
 assert.doesNotMatch(e.description,/174/)
})
test('zakończenie współpracy i oddzielny plan zawodnika',async t=>{
 const z=await lab(t)
 await z.plan(2,4200)
 await z.s.ok('wlasnyTrening',{id:null,wersja:0,data:z.date(2),typ:'Spokojny bieg',metry:6200},await z.athlete())
 await z.enable()
 assert.equal(z.calendar().length,2)
 await z.s.cmd(z.x.zetony.ola,'studio','zawodnik',{typ:'rozlacz',zawodnik:'ola',trener:'tom',klucz:'roz'})
 await z.tick(61)
 assert.deepEqual(z.calendar().map(e=>e.description),['- Bieg 6.2km'])
})
const run='- Interwał 1km 5:00/km Pace'
const exercise=[run,'- Przerwa 1m',run,'- Przerwa 1m',run]
async function decode(fmt,bytes){
 const {chromium}=createRequire(import.meta.url)('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true})
 try{
  const page=await browser.newPage()
  await page.context().setOffline(true)
  const code=readFileSync(new URL('../../../one/lapy.mjs',import.meta.url),'utf8')
  return await page.evaluate(async({fmt,url,b})=>{
   const m=await import(url)
   const buf=Uint8Array.from(atob(b),c=>c.charCodeAt(0))
   const lapy=fmt==='fit'?m.bezPomiarow(m.czytajFit(buf)):fmt==='tcx'?m.czytajTcx(buf):m.czytajGpx(buf)
   return {lapy,preview:fmt==='fit'?m.podsumujFit(lapy):m.podsumujGpx(lapy)}
  },{fmt,url:'data:text/javascript;base64,'+Buffer.from(code).toString('base64'),b:Buffer.from(bytes).toString('base64')})
 }finally{await browser.close()}
}
for(const fmt of ['fit','gpx','tcx','intervals'])for(const count of [2,3]){
 test('powrót '+fmt+' '+count+'/3',async t=>{
  const z=await lab(t)
  await z.plan(0,3000,{typ:'Interwały',odcinki:[step('Interwał',{metry:1000,tempo:300,powtorzenia:3,postojSek:60})]})
  await z.enable()
  const [e]=z.calendar()
  assert.equal(watch(e,exercise).n,5)
  const utc=Date.now()-2*3600000
  const steps=Array.from({length:count},(_,i)=>[...(i?[{s:60,stop:true,v:0}]:[]),{s:300,v:10/3}]).flat()
  const total=count*300+(count-1)*60
  let laps=null
  if(fmt==='intervals'){
   z.icu.dodaj('i7',new Date(utc).toISOString(),count*1000,count*300,{elapsed_time:total})
   for(let i=0;i<2;i++){z.x.czas.skok+=10*min;await z.x.pobierz(await z.athlete())}
  }else{
   z.x.g.dopusc(SYSTEM,{org:"studio",...DOPUSZCZENIE})
   const trace=swiatPrzebiegu(steps,{szum:0,utc})
   const {lapy,preview}=await decode(fmt,({fit:doFit,gpx:doGpx,tcx:doTcx})[fmt](trace))
   laps=lapy.length
   assert.equal(preview.utc,utc)
   assert.ok(lapy.every(w=>w.slice(4).every(v=>v==null)))
   for(const expected of [false,true]){
    const a=await z.athlete()
    const result=await z.s.ok('zapiszGpx',{lapy,wersja:(await z.x.dziennik(a)).wersja,...(fmt==='gpx'?{}:{zrodlo:fmt}),potwierdzam:true},a)
    assert.equal(result.powtorzenie,expected)
   }
  }
  await z.x.restart()
  const d=await z.x.dziennik(await z.athlete())
  assert.equal(d.wpisy.length,1)
  const [entry]=d.wpisy
  const [r]=await z.history()
  console.log('WYNIK',fmt,count,JSON.stringify({laps,metry:entry.metry,czas:entry.czas,ruch:entry.ruch,kanal:entry.dostawca,zrodlo:entry.zrodloImportu,szczegoly:r?.wykonanie?.metry,plan:r?.plan,sekundy:r?.sekundy,naCzas:r?.naCzas?.sekundy,powiazano:!!(r?.wykonanie||r?.naCzas)}))
  assert.equal(entry.zrodloImportu??entry.dostawca,fmt)
  assert.ok(Math.abs(entry.metry-count*1000)<15)
  assert.ok(Math.abs(entry.czas-total)<=2)
  assert.equal(r.plan,3000)
  let link=r.wykonanie??r.naCzas
  if(fmt!=='intervals'){
   assert.ok(!link,'plik dodany bez planu pozostaje do decyzji')
   const choice={id:r.id,wersja:r.wersja,nr:0,stan:'wykonany',dostawca:entry.dostawca,wpis:entry.id}
   const a=await z.athlete()
   for(let i=0;i<2;i++)await z.s.ok('wykonanieTreningu',choice,a)
   await z.x.restart()
   const [confirmed]=await z.history()
   link=confirmed.wykonanie??confirmed.naCzas
   assert.equal((await z.x.dziennik(await z.athlete())).wpisy.length,1)
  }
  assert.ok(link)
  assert.equal(link.id,entry.id)
  assert.equal(link.metry,entry.metry)
  assert.equal(entry.ruch,["fit","intervals"].includes(fmt)?count*300:null)
  if(laps!==null)assert.equal(laps,count)
 })
}
test('brak uprawnień do importu mimo włączonego kalendarza',async t=>{
 const z=await lab(t)
 await z.plan(0,5000);await z.enable()
 const a=await z.athlete()
 const lap=[(Date.now()-3600000-Date.UTC(1989,11,31))/1000,1500000,null,500000,null,null,null,null,null]
 const r=await z.s.post('zapiszGpx',{lapy:[lap],wersja:0,potwierdzam:true},a)
 assert.equal(r.s,403)
 assert.equal((await z.x.dziennik(a)).wpisy.length,0)
})
test('zmiana przed powtórką i odwołanie po utracie odpowiedzi',async t=>{
 const z=await lab(t)
 await z.enable()
 const id=await z.plan(1,4300)
 z.icu.awaria('urwana')
 await z.tick()
 const [old]=z.calendar()
 assert.equal((await z.state()).ile,0)
 await z.plan(2,5350,{id})
 z.icu.awaria('urwana')
 await z.tick(17)
 assert.deepEqual(z.calendar().map(e=>[e.id,e.description]),[[old.id,'- Bieg 5.35km']])
 await z.cancel(id);await z.tick(17)
 assert.equal(z.calendar().length,0)
})
test('utrata odpowiedzi po zapisaniu i cofnięcie zgody na plan',async t=>{
 const z=await lab(t)
 await z.enable()
 await z.plan(1,4300)
 z.icu.awaria('urwana')
 await z.tick()
 assert.equal(z.calendar().length,1)
 await z.api({typ:'planWylacz'})
 await z.tick(61)
 assert.equal(z.calendar().length,0)
})
test('brak środkowego okrążenia w FIT • bez dopisywania trzeciego',async t=>{
 const z=await lab(t)
 z.x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
 await z.plan(0,3000,{typ:'Interwały',odcinki:[step('Interwał',{metry:1000,tempo:300,powtorzenia:3,postojSek:60})]})
 await z.enable()
 watch(z.calendar()[0],exercise)
 const utc=Date.now()-7200000
 const trace=swiatPrzebiegu([{s:300,v:10/3},{s:60,stop:true},{s:300,v:10/3},{s:60,stop:true},{s:300,v:10/3}],{szum:0,utc})
 const removed=trace.lapy.filter(x=>!x.stop)[1]
 trace.lapy=trace.lapy.filter(x=>x!==removed)
 const {lapy,preview}=await decode('fit',doFit(trace))
 assert.equal(lapy.length,2)
 const a=await z.athlete()
 const res=await z.s.post('zapiszGpx',{lapy,wersja:0,zrodlo:'fit',potwierdzam:true},a)
 console.log('BRAK LAP',JSON.stringify({dystansRekordow:trace.probki.at(-1).d,metry:preview.metry,lukaMs:preview.lukaMs,czas:preview.czas,http:res.s}))
 assert.equal(preview.metry,2000)
 assert.equal(res.s,200)
 assert.equal((await z.x.dziennik(a)).wpisy[0].metry,2000)
})
test('reprodukcja • usunięcie HTTP 200 bez usuniętego wpisu',async t=>{
 const z=await lab(t)
 const id=await z.plan(3,4100)
 await z.enable()
 assert.equal(z.calendar().length,1)
 await z.cancel(id)
 z.icu.awaria({kod:200,tresc:{eventsDeleted:0}})
 await z.tick()
 const state=await z.state()
 await z.tick(61)
 console.log('DELETE',state.ile,state.blad,'w kalendarzu po 61 minutach',z.calendar().length)
 assert.equal(state.ile,0)
 assert.equal(z.calendar().length,1,'sprawdź zmianę obsługi potwierdzenia anulowania')
})
test('reprodukcja • zgoda wyłączona, eventsDeleted=0, plan pozostał',async t=>{
 const z=await lab(t)
 await z.plan(3,4100)
 await z.enable()
 z.icu.awaria({kod:200,tresc:{eventsDeleted:0}})
 const result=await z.api({typ:'planWylacz'})
 await z.tick(61)
 console.log('ZGODA',result,'pozostało',z.calendar().length)
 assert.equal(result.planWlaczony,false)
 assert.equal(result.usuniete,true)
 assert.equal(z.calendar().length,1)
})
