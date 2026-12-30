import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const [prev,sha]=process.argv.slice(2)
const root=resolve('.')
const git=(at,...args)=>execFileSync('git',['-C',at,...args],{encoding:'utf8'}).trim()
const check=()=>{
 assert.match(sha,/^[a-f0-9]{40}$/)
 for(const [d,s] of [[prev,'67ac501016b0b6adc14a75a888d15707eaa6a471'],[root,sha]]){
  assert.equal(git(d,'rev-parse','HEAD'),s)
  assert.equal(git(d,'status','--porcelain'),'')
 }
}
check()
const load=(dir,path)=>import(pathToFileURL(resolve(dir,'one',path+'.mjs')))
const {glowa}=await load(root,'hosting/usuniecia')
const {plikiW,zrobKopie,odtworz,usunieciaZBazy}=await load(root,'hosting/kopie')

const from='2026-12-28',to='2027-01-24'
const targets={ania:[30001,0,41002,34997],ela:[34997,41002,0,30001]}
const goals={ania:25301,ela:32617}
const boot=async(t,dir,path)=>{
 const {kopiaPlikow}=await load(dir,'convergence/dane-osobowe')
 const {swiat}=await load(dir,'convergence/swiat-fit')
 const x=await swiat(t,{srodowisko:{wzorzec:(await load(dir,'dane')).dane,beta:'Zamknięta Beta',katalogProby:path}})
 const coach=()=>x.wejdz('piotr','trener')
 const season=(user,cele,zastap=[])=>({cel:user,bloki:[{nazwa:'Baza',rodzaj:'Baza',od:from,do:to,cele}],zastap})
 const blocks=async session=>(await x.s.ok('kalendarzOkresu',{od:from,do:to},session)).bloki
 const seed=async()=>{
  for(const [user,week] of Object.entries(targets)){
   await x.s.ok('zapiszSezon',season(user,week),await coach())
   await x.s.ok('celTygodnia',{metry:goals[user],wersja:0},await x.wejdz(user))
  }
 }
 const verify=async(stage,ids={})=>{
  for(const [user,week] of Object.entries(targets)){
   const a=await x.wejdz(user),[b]=await blocks(a)
   const personal=await x.s.ok('celTygodnia',{},a)
   assert.deepEqual(personal.historia,[['2026-12-21',goals[user]]])
   assert.equal(personal.metry,goals[user])
   assert.deepEqual(b.celeTygodni,week)
   assert.equal(b.metryTygodnia,26500)
   if(ids[user])assert.equal(b.id,ids[user])
   ids[user]=b.id
   const data=kopiaPlikow(x.s.pliki,user)
   const plan=data.find(k=>k.sekcja==='Plan tygodniowy i jego zmiany').wiersze
   const exported=data.find(k=>k.sekcja==='Bloki planu').wiersze
   console.log(stage,user,b.celeTygodni,personal.historia,exported[0].cele_tygodni)
   assert.equal(exported.length,1)
   assert.deepEqual(JSON.parse(exported[0].cele_tygodni),week)
   assert.deepEqual([exported[0].od,exported[0].do],[from,to])
   assert.deepEqual(plan.map(p=>p.cele),[personal.historia])
  }
  return ids
 }
 return {x,coach,season,blocks,seed,verify}
}
console.log(git(prev,'rev-parse','HEAD'),'→',sha)
test('Aktualizacja 1.4.0 → kandydat, kopia, odtworzenie i ponowne otwarcie',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'doctor14-'))
 try{
  const path=join(dir,'old')
  mkdirSync(path)
  const open=(code,where)=>boot(t,code,where)
  const old=await open(prev,path)
  await old.seed()
  const ids=await old.verify('before')
  await old.x.s.stop()
  t.mock.timers.reset()
  const now=await open(root,path)
  await now.verify('update',ids)
  await now.x.restart()
  await now.verify('restart',ids)
  await now.x.s.stop()
  const kopia=zrobKopie({pliki:plikiW(path),cel:join(dir,'copies'),commit:sha}).katalog
  const cel=join(dir,'restored')
  const rejestr=usunieciaZBazy(plikiW(path).genesis)
  odtworz({kopia,cel,rejestr,dowod:glowa(rejestr)})
  t.mock.timers.reset()
  const restored=await open(root,cel)
  await restored.verify('restore',ids)
  await restored.x.s.stop()
 }finally{t.after(()=>rmSync(dir,{recursive:true,force:true}))}
})
test('Zmiana nazwy bloku nie może zgubić celów',async t=>{
 const {x,seed,coach,blocks}=await boot(t,root,null)
 await seed()
 const a=await x.wejdz('ania'),[b]=await blocks(a)
 const q={cel:'ania',id:b.id,wersja:b.wersja,nazwa:'Baza II',rodzaj:b.rodzaj,od:b.od,do:b.do,metryTygodnia:b.metryTygodnia}
 await x.s.ok('zapiszBlok',q,await coach())
 const [after]=await blocks(a)
 console.log('rename',after.metryTygodnia,after.celeTygodni)
 await x.restart()
 const [saved]=await blocks(await x.wejdz('ania'))
 const [other]=await blocks(await x.wejdz('ela'))
 const {kopiaPlikow}=await load(root,'convergence/dane-osobowe')
 const exp=kopiaPlikow(x.s.pliki,'ania').find(s=>s.sekcja==='Bloki planu').wiersze[0]
 console.log('restart',saved.nazwa,saved.celeTygodni,'export',exp.cele_tygodni,'control',other.celeTygodni)
 assert.equal(saved.id,b.id)
 assert.equal(saved.nazwa,'Baza II')
 assert.deepEqual(other.celeTygodni,targets.ela)
 assert.equal((await x.s.ok('celTygodnia',{},await x.wejdz('ania'))).metry,goals.ania)
 assert.deepEqual([after.celeTygodni,saved.celeTygodni,JSON.parse(exp.cele_tygodni)],[targets.ania,targets.ania,targets.ania])
})
test('Dogrywka BiegaMy.run nie nadpisuje celów, notatek i cofniętych zgód One',async()=>{
 const {scena,ath,TERAZ}=await load(root,'migracja/swiat-probny')
 const {otworzOne,wczytaj}=await load(root,'migracja/wczytaj')
 const {DatabaseSync}=await import('node:sqlite')
 const s=scena()
 try{
  const zegar=()=>TERAZ+600000,katalog=s.nowy(),wlasciciel=ath('trener')
  s.pg.zapytaj("update public.coach_athlete_notes set tresc='OLD-PRIVATE-RC14'")
  const {paczka}=s.eksportuj()
  assert(!JSON.stringify(paczka).includes('OLD-PRIVATE-RC14'))
  assert(!Object.hasOwn(paczka.dane,'coach_athlete_notes'))
  for(let turn=0;turn<3;turn++){
   await wczytaj({paczka,katalog,zegar,wlasciciel})
   const o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
   try{
    const row=name=>db.prepare('select konto,trener,stan from dawne_osoby where zrodlo=?').get(ath(name))
    const {konto:cel}=row('ala'),{konto:coach}=row('trener')
    assert.equal(row('ala').trener,coach)
    assert.equal(row('bartek').stan,'czeka')
    const user=o.p.otworz(cel,'biegamy','zawodnik'),tr=o.p.otworz(coach,'biegamy','trener')
    const api=o.uslugi.trener
    if(!turn){
     assert.equal(api.notatkiTrenera(o.p,tr,{cel}).notatki.length,0)
     api.zapiszNotatke(o.p,tr,{cel,id:'3'.repeat(32),wersja:0,dzien:'2026-12-22',tekst:'ONE-PRIVATE-RC14'})
     api.zapiszSezon(o.p,tr,{cel,bloki:[{nazwa:'Baza',rodzaj:'Baza',od:from,do:to,cele:targets.ania}],zastap:[]})
     const {wersja}=o.p.wykonaj(user,'celTygodnia',{})
     o.p.wykonaj(user,'celTygodnia',{metry:goals.ania,wersja})
    }
    const records=db.prepare('select tekst from notatki_trenera where konto=?').all(cel)
    assert.deepEqual(records.map(x=>x.tekst),['ONE-PRIVATE-RC14'])
    assert.equal(o.p.wykonaj(user,'celTygodnia',{}).metry,goals.ania)
    assert.deepEqual(JSON.parse(db.prepare('select cele_tygodni v from bloki_planu where konto=?').get(cel).v),targets.ania)
    if(turn<2){
     assert.deepEqual(api.blokiPlanu(o.p,tr,{cel}).bloki[0].celeTygodni,targets.ania)
     assert.equal(api.notatkiTrenera(o.p,tr,{cel}).notatki[0].tekst,'ONE-PRIVATE-RC14')
    }else assert.throws(()=>api.blokiPlanu(o.p,tr,{cel}),e=>[403,404].includes(e.kod))
    console.log('migration',turn,'targets intact, old private omitted, One note x1, consent pending x1, trainer access',turn<2)
    if(turn===1)o.g.cofnijZgody(cel,{org:'biegamy',odbiorca:coach,zakresy:['plan','treningi']})
   }finally{db.close();o.zamknij()}
  }
 }finally{s.zamknij()}
})
test('RC XIV: zmiana zawodniczki jest w historii, kontrola oznaczenia w zespole',async t=>{
 const {x,coach}=await boot(t,root,null)
 const {ok}=x.s,tr=await coach()
 const {id}=await ok('zlecBieg',{cel:'ania',id:null,wersja:0,data:'2026-12-24',typ:'Spokojny bieg',metry:7000},tr)
 const a=await x.wejdz('ania')
 await ok('przesunTrening',{id,wersja:1,data:'2026-12-25'},a)
 const current=await coach()
 const w=await ok('tydzienPlanu',{cel:'ania',od:'2026-12-21'},current)
 const j=w.jednostki.find(r=>r.id===id)
 console.log('moved',j.data,j.historia?.map(h=>[h.autor,h.zDnia,h.data]))
 const row=(await ok('panelTrenera',{},current)).osoby.find(r=>r.id==='ania')
 console.log('panel',Object.keys(row).join(','),'signals',row.sygnaly.map(r=>r.rodzaj))
 assert.equal(j.data,'2026-12-25')
 assert.ok(j.historia.some(h=>h.zDnia==='2026-12-24'))
})
check()
test('Kontrola dodatnia: jawna wymiana sezonu, stara wersja i brak prawa do edycji',async t=>{
 const {x,seed,coach,blocks,season}=await boot(t,root,null)
 await seed()
 const a=await x.wejdz('ania'),[b]=await blocks(a)
 const q=season('ania',[30002,0,41001,34997],[{id:b.id,wersja:b.wersja}])
 assert.equal(await x.st('zapiszSezon',q,a),403)
 await x.s.ok('zapiszSezon',q,await coach())
 assert.equal(await x.st('zapiszSezon',q,await coach()),409)
 await x.restart()
 assert.deepEqual((await blocks(await x.wejdz('ania')))[0].celeTygodni,q.bloki[0].cele)
})
