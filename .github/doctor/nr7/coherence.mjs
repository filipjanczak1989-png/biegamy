import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=git('rev-parse','HEAD')
assert.equal(sha,process.argv[2])
assert.equal(git('status','--porcelain'),'')
const moduleAt=name=>import(pathToFileURL(process.cwd()+'/one/convergence/'+name+'.mjs'))
const {swiat}=await moduleAt('swiat-fit')
const {intervalsProbny}=await moduleAt('intervals-probny')
const {UJAWNIENIE}=await moduleAt('intervals')
const {UJAWNIENIE_PLANU}=await moduleAt('plan-zegarka')
const now=Date.parse('2026-07-06T16:00:00Z'),data='2026-07-06',cel='ania',miejsce='ogolne'
for(const mode of ['control','pain','alarm','afterPlan','race','twoPlans','forgot','restartFirst'])test(mode,async t=>{
 const icu=intervalsProbny()
 await icu.start()
 t.after(()=>icu.zamknij())
 const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
 let offset=3600000
 const x=await swiat(t,{teraz:now,zakresy:['plan','treningi','odczucia','bol'],srodowisko:{beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+offset}}})
 const {s}=x,{ok}=s,a=await x.wejdz(cel),p=await x.wejdz('piotr','trener'),second=await x.wejdz(cel)
 icu.osoba('i7')
 const zeg=q=>ok('zegarek',q,a)
 for(const [typ,ujawnienie,scope] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
  const stan=new URL((await zeg({typ,ujawnienie})).adres).searchParams.get('state')
  await zeg({typ:'powrot',kod:icu.wydaj('i7',scope),stan})
  await s.zegarek().gotowe()
 }
 await ok('zapiszReczny',{utc:now-86400000,metry:4257,czas:1299,wersja:0,potwierdzam:true},a)
 const pain=()=>ok('zapiszBol',{id:'e'.repeat(32),wersja:0,dzien:data,miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'NR7',stan:'trwa',koniec:null,dlaTrenera:true},second)
 const plan=()=>s.post('zlecBieg',{cel,id:null,data,typ:'Interwały',metry:8000,wersja:0},p)
 const alert=()=>ok('czeslaw',{miejsce,tekst:'Mam silny ból w klatce piersiowej'},second)
 const own=()=>s.post('wlasnyTrening',{id:null,data,typ:'Spokojny bieg',metry:5000,wersja:0},second)
 if(mode!=='control'&&mode!=='race')await pain()
 if(['alarm','twoPlans','forgot','restartFirst'].includes(mode))await alert()
 if(mode==='forgot')await ok('czeslawZapomnij',{potwierdzam:true},second)
 const r=mode==='race'?await Promise.all([plan(),alert(),pain(),own()]):[await plan()]
 if(mode==='afterPlan')await alert()
 if(mode==='twoPlans')r.push(await own())
 for(const stage of (mode==='restartFirst'?['restart','again']:['device2','restart'])){
  if(stage!=='device2')await x.restart()
  const id=stage!=='device2'?await x.wejdz(cel):second,tr=stage!=='device2'?await x.wejdz('piotr','trener'):p
  offset+=120000
  await s.zegarek().tura()
  await s.zegarek().gotowe()
  const b=await ok('czeslawStart',{miejsce},id),chat=await ok('czeslaw',{miejsce,tekst:'Co mam dziś w planie?'},id)
  const week=async (q,who)=>(await ok('tydzienPlanu',q,who)).jednostki.map(z=>[z.typ,z.metry,z.stan,z.autor])
  const history=async(q,who)=>(await ok('treningi',q,who)).wpisy.map(z=>[z.id,z.metry,z.czas])
  const obs={sha,mode,stage,http:r.map(z=>z.s??200),alarm:b.wyjasnienie?.nr.split('-')[0]??'-',brief:b.odprawa.tresc,chat:chat.tresc,coach:await week({cel},tr),player:await week({},id),calendar:(await ok('mojKalendarz',{},id)).wpisy.map(z=>[z.nazwa,z.metry,z.stan]),pain:(await ok('bol',{cel},tr)).zgloszenia.map(z=>z.opis),history:await history({},id),coachHistory:await history({cel},tr),events:icu.kalendarz('i7').map(e=>[e.start_date_local,e.name,e.description])}
  console.log('OBS',JSON.stringify(obs))
 }
})
