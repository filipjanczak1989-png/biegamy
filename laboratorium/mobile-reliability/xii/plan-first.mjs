import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {swiat} from './one/convergence/swiat-fit.mjs'
import {zlecenie,zatwierdzenie} from './one/convergence/fit-probny.mjs'
import {czytajFit,bezPomiarow} from './one/lapy.mjs'
import {rozlicz} from './one/akcje.mjs'
import {swiatPrzebiegu,doFit} from './one/swiat-przebieg.mjs'
for(const n of [0,16,20,21])test('plan F'+n,async t=>{
 const x=await swiat(t,{teraz:Date.UTC(2026,0,15,12),srodowisko:{beta:'Zamknięta Beta',wieslaw:false}}),{s}=x
 const u=await x.wejdz('ania'),coach=await x.wejdz('piotr','trener')
 const run={s:500,v:10/3},stop={s:60,stop:true},tr=swiatPrzebiegu([run,stop,run,stop,run],{szum:0,utc:Date.UTC(2026,0,10,5,15)})
 for(const p of tr.probki){
  if(n===16){p.lat=51.1;p.lon=17.03}
  if(n===20){p.lat=51.1+2*(p.lat-51.1);p.lon=17.03+2*(p.lon-17.03)}
  if(n===21){delete p.lat;delete p.lon}
 }
 const raw=doFit(tr),slad={},lapy=bezPomiarow(czytajFit(raw,slad)),hash=createHash('sha256').update(raw).digest('hex')
 const plan=zlecenie('ania','2026-01-10')
 plan.metry=5000;plan.odcinki=[{...plan.odcinki[0],metry:1667},{...plan.odcinki[0],metry:1667},{...plan.odcinki[0],metry:1666}]
 await s.ok('zlecBieg',plan,coach)
 const body={plan:1,nr:0,lapy,mapa:lapy.length===3?[1,2,3]:[1,0,2,0,3],hash}
 await s.ok('importFit',body,u)
 const reg=async who=>(await s.ok('rejestrFit',{},who)).wpisy[0]
 const w=await reg(u),confirm=zatwierdzenie(w,'fit0')
 await s.her(u,confirm)
 const before=await x.dziennik(u)
 await x.restart()
 const v=await x.wejdz('ania'),retry=await s.post('importFit',body,v),ack=await s.post('heritage',confirm,v)
 const a=await s.ok('analiza',{},v),h=await x.sport(v),entries=(await x.dziennik(v)).wpisy
 const db=new DatabaseSync(s.pliki.heritage,{readOnly:true}),badges=db.prepare("select id from heritage_medale where konto='ania'").all().map(r=>r.id)
 db.close()
 const projection=entries.map(e=>({id:'run',wersja:1,metry:e.metry,aktywna:true,typ:'Spokojny',ext:'Run',zrodlo:'sprzet',utc:e.utc}))
 const action=rozlicz({start:'2026-01-01',koniec:'2026-01-31',limitM:50000,celM:20000,wystartowala:true},projection,Date.now()).metry
 const record=a.rekordy.find(r=>r.dystans==='5 km').wyniki.length
 console.log('PLAN',JSON.stringify({n,hash,warning:slad.jakosc?.slad,stored:entries[0]?.slad??null,record,meters:entries.map(e=>e.metry),action,badges,month:h.cele.find(c=>c.okres==='miesiac')?.metry,week:a.tygodnie.filter(j=>j.treningi).map(j=>j.metry),history:JSON.stringify((await s.ok('historiaSerii',{},v)).realizacja).slice(0,320),retry:retry.s,ack:ack.s,plan:(await reg(v)).plan}))
 assert.deepEqual(entries,before.wpisy);assert.equal(record,[16,20].includes(n)?0:1)
})
