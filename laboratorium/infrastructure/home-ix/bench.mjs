import '../ready-viii/offline.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,mkdirSync,rmSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes,createHash} from 'node:crypto'
const [h,out,N,Y,W='12']=process.argv.slice(2),n=+N,years=+Y
const mod=f=>import(h+'/one/'+f+'.mjs')
const {swiat,znajomosc,SRODA:T}=await mod('convergence/swiat-fit'),{SYSTEM}=await mod('genesis/genesis')
const {plik,okrazenia,zlecenie}=await mod('convergence/fit-probny')
const k=await mod('hosting/kopie'),{glowa}=await mod('hosting/usuniecia'),{klub}=await mod('klub')
const size=p=>statSync(p).isDirectory()?readdirSync(p).reduce((a,b)=>a+size(p+'/'+b),0):statSync(p).size
const io=()=>Object.fromEntries(readFileSync('/proc/self/io','utf8').trim().split('\n').map(l=>l.split(': ')))
const day=86400000,date=u=>new Date(u).toISOString().slice(0,10)
test(N+'/'+Y,async t=>{
 const root=mkdtempSync(tmpdir()+'/mc9-'),live=root+'/live',dir=root+'/copies',klucz=randomBytes(32).toString('hex')
 mkdirSync(live)
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const ids=Array.from({length:n},(_,i)=>['ania','ela'][i]??'zaw'+i),coach=i=>['piotr','tola'][i]??'coach'+i
 const count=52*years
 if(count){
  const f=live+'/klub.sqlite',c=klub(f)
  c.importy.reczny({kontekst:()=>({org:'bm',konto:'ania',rola:'zawodnik'}),odbiorcaOceny:()=>null,wykonaj:()=>({wersja:0,wpisy:c.importy.odczyt('bm','ania'),historia:[]})},'ania',{utc:T-70*day,metry:5000,czas:1600,wersja:0,potwierdzam:true})
  c.zamknij()
  const b=new DatabaseSync(f),row=JSON.parse(b.prepare('select zapis from przyjete_importy').get().zapis)
  b.exec('delete from przyjete_importy; BEGIN')
  const insert=b.prepare('insert into przyjete_importy values(NULL,?,?,?,?,?,?)'),plan=b.prepare('insert into plan_biegow values(?,?,?,?,?,?,?,?,?,?)')
  for(const [i,id] of ids.entries())for(let j=0;j<count;j++){
   const utc=T-(60+7*(count-j))*day,tr=coach(Math.floor(i/50))
   const key=createHash('sha256').update(JSON.stringify([utc,5000,1600])).digest('hex').slice(0,48)
   insert.run('bm',id,'reczny',key,1,JSON.stringify({...row,utc,id:key,zapisano:utc+2000000,dzien:date(utc),odbiorca:JSON.stringify([tr,0])}))
   plan.run('bm',id,tr,j+1,j+1,date(utc),'Spokojny bieg',5000,utc-day,'zapis')
  }
  b.exec('COMMIT');b.close()
 }
 const zakresy=['plan','treningi','odczucia','bol'],swiadek=k.swiadekPrzyKopiach(dir)
 const x=await swiat(t,{zakresy,srodowisko:{katalogProby:live,swiadekProby:swiadek,beta:'Zamknięta Beta',wieslaw:false}})
 const {s,g}=x,{ok}=s
 const add=(konto,rola)=>{g.utworzKonto(SYSTEM,{id:konto,nazwa:'Test '+konto});g.nadajRole('ewa',{org:'bm',konto,rola})}
 for(let i=2;i<n;i++){
  const zawodnik=ids[i],trener=coach(Math.floor(i/50))
  if(i>=100&&i%50===0)add(trener,'trener')
  add(zawodnik,'zawodnik')
  g.polaczZTrenerem('ewa',{org:'bm',zawodnik,trener})
  g.udzielZgody(zawodnik,{org:'bm',odbiorca:trener,zakresy,tekst:'test'})
 }
 const a=await x.wejdz('ania'),e=await x.wejdz('ela'),tr=await x.wejdz('piotr','trener')
 await znajomosc(x,a,e)
 assert.equal((await x.dziennik(a)).wersja,count)
 for(let i=0;i<W;i++)await ok('zlecBieg',zlecenie('ela',date(T-(i+1)*day),{wersja:count+i}),tr)
 const pliki=k.plikiW(live)
 k.zapiszRejestr(dir,[],{klucz})
 const times={},cpu=process.cpuUsage(),start=performance.now(),before=io()
 const measure=async(name,f)=>{const a=performance.now();const r=await f();(times[name]??=[]).push(performance.now()-a);return r}
 let kopia
 for(let i=0;i<W;i++){
  x.czas(T+i*1000)
  const utc=T-(i+1)*day
  await Promise.all([
   measure('raport',()=>ok('zestawienieZespolu',{od:'2026-12-01',do:'2026-12-23'},tr).then(v=>assert.equal(v.osoby.length,Math.min(n,50)))),
   measure('dzisiaj',()=>Promise.all(['tydzienPlanu','treningi','mojeStarty','powiadomienia'].map(op=>ok(op,{},a)))),
   measure('wpis',()=>ok('zapiszReczny',{utc,metry:5500,czas:1600,wersja:count+i,potwierdzam:true},a)),
   measure('FIT',()=>ok('importFit',plik(okrazenia(utc),{plan:count+i+1}),e)),
   measure('bol',()=>ok('zapiszBol',{id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:date(T),miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'Test '+i,stan:'trwa',koniec:null,dlaTrenera:true},e)),
   measure('wiadomosc',()=>ok('napisz',{do:'ela',klucz:String(i+1).padStart(32,'a'),tekst:'test '+i},a)),
   measure('kalendarz',()=>ok('mojKalendarz',{},e)),
   process.env.WITHOUT_COPY==='1'?null:measure('kopia',async()=>{await new Promise(r=>setImmediate(r));kopia=k.zrobKopie({pliki,cel:dir,klucz})})
  ])
 }
 const used=process.cpuUsage(cpu),wall=performance.now()-start,after=io()
 const rss=process.resourceUsage().maxRSS/1024,bytes=size(live),witness=size(swiadek)
 if(!kopia)kopia=k.zrobKopie({pliki,cel:dir,klucz})
 await s.stop()
 const rejestr=k.czytajRejestr(dir,{klucz}),b=performance.now()
 k.odtworz({kopia:kopia.katalog,cel:root+'/new',klucz,rejestr,dowod:glowa(rejestr),swiadek})
 k.przedStartem({katalog:root+'/new',kopie:dir,klucz})
 const restore=performance.now()-b
 writeFileSync(out,JSON.stringify({n,years,count,times,wall,cpu:(used.user+used.system)/1000,rss,bytes,witness,restore,io:Object.fromEntries(Object.keys(after).map(key=>[key,after[key]-before[key]]))}))
})
