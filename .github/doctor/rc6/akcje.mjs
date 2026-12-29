// Jedynie syntetyczna scena w katalogu tymczasowym. Brak wejścia SQL, adresu bazy i danych osób.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const [sha,proba]=process.argv.slice(2)
assert.match(sha,/^[a-f0-9]{40}$/)
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
assert.ok(['trzy','zmiana','usunięcie','zamknięta','decyzje'].includes(proba))
const load=x=>import(pathToFileURL(resolve('one/migracja/'+x+'.mjs')))
const {scena,ath,TERAZ}=await load('swiat-probny'),{uid}=await load('stara-probna')
const {wczytaj,otworzOne}=await load('wczytaj'),{licznik}=await load('licznik')
const s=scena(),pg=q=>s.pg.zapytaj(q),katalog=s.nowy(),kto=ath('henryk'),akcja='dla-fabianka'
const zegar=()=>TERAZ+600000,napisz=o=>console.log(JSON.stringify({sha,proba,akcja,...o}))
const id=n=>uid(990000+n),klucz=n=>'stary/'+id(n)
let paczka,nr=0,bledy=0
const param=()=>({katalog,paczka,zegar,wlasciciel:ath('trener'),strava:'prywatnie'})
const eksport=()=>{paczka=s.eksportuj(TERAZ+1000*++nr).paczka}
const importuj=async()=>{eksport();await wczytaj(param())}
async function konto(fn){
 const o=otworzOne(katalog,{zegar})
 let sid
 try{
  const db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  let k
  try{k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(kto).konto}finally{db.close()}
  sid=o.p.otworz(k,'biegamy','zawodnik')
  return await fn(q=>o.historia.polecenie(sid,o.p.kontekst(sid).rewizja,q),()=>o.p.wykonaj(sid,'porownaj',{}),o,sid)
 }finally{if(sid)o.p.zamknij(sid);o.zamknij()}
}
const decyzja=licza=>konto(async pytaj=>{
 const {lista,odpowiedzi,wersja}=await pytaj({typ:'pytania'})
 const q=[...lista,...odpowiedzi].find(p=>p.zapisy.some(z=>z.klucz===klucz(2)))
 assert.ok(q,'Brak pytania lub zapisanej odpowiedzi')
 assert.equal(q.zapisy.length,3)
 await pytaj({typ:'powtorzenia',wersja,odpowiedzi:[{nr:q.nr,licza:licza.map(klucz)}]})
})
const stare=()=>pg(`select slug, round(1000*public.akcja_km_okna(id,start,least(koniec,'2026-12-22'::date)))::integer m,
 round(1000*public.akcja_km_okna(id,start,least(koniec,'2026-12-22'::date),array['${kto}'::uuid]))::integer osoba
 from public.akcje where not testowa and wystartowala_at is not null order by slug`)
const baza=stare(),poczatek=baza.find(x=>x.slug===akcja)
assert.equal(poczatek.osoba,0)
async function pomiar(etap,cel,{przed=false,zamrozony=null,raport=null}={}){
 const lista=stare(),x=lista.find(w=>w.slug===akcja)
 assert.deepEqual(lista.filter(w=>w.slug!==akcja),baza.filter(w=>w.slug!==akcja),'Wynik innej akcji uległ zmianie')
 const wklad=x.osoba,zmiana=x.m-poczatek.m
 const dane=przed?null:await konto(async(pytaj,czytaj)=>{
  const w=czytaj().wpisy
  return {dziennikM:w.reduce((s,x)=>s+x.metry,0),jednostki:w.length,pytania:(await pytaj({typ:'pytania'})).lista.length}
 })
 const zrodla=pg(`select source,round(distance_km*1000)::integer m from public.training_logs where athlete_id='${kto}' order by id`)
 const deltaM=wklad-cel
 const blad=zmiana!==wklad||wklad!==(zamrozony??cel)||(!przed&&dane.dziennikM!==cel)
 if(blad)bledy++
 napisz({etap,celM:cel,...dane,zrodla,wkladM:wklad,zmianaAkcjiM:zmiana,deltaM,zamrozony,raport,blad})
}
async function wyrownaj(tryb,cel,etap){
 eksport()
 const {sql,raport}=licznik({...param(),akcja,powtorzenia:tryb})
 const opis={tryb,kopie:raport.nadwyzka.potwierdzone,km:raport.nadwyzka.potwierdzoneKm}
 for(let i=1;i<=2;i++){pg(sql);await pomiar(etap+' / SQL '+i,cel,{raport:opis})}
 await importuj();await pomiar(etap+' / ponowny import i otwarcie',cel)
}
try{
 const trzy=['trzy','decyzje','zamknięta'].includes(proba)
 for(const i of trzy?[1,2,3]:[2]){
  const src=['','manual','intervals','strava'][i]
  pg(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
  values('${id(i)}','${kto}','Tempo',4.257,'00:22:17','2026-12-18T08:00Z','2026-12-18T08:30Z','${src}','${i===1?'app':src}','i${990000+i}','Run')`)
 }
 // Wzorzec to jeden zaplanowany w próbie wysiłek, a nie liczba znalezionych źródeł.
 await pomiar('przed migracją',4257,{przed:true})
 await importuj();await pomiar('po migracji',4257)
 if(trzy){
  await decyzja([2]);await pomiar('wybrano zegarek',4257)
  if(proba==='zamknięta'){
   const stan=stare().find(x=>x.slug===akcja).osoba
   pg("update public.akcje set koniec='2026-12-19' where slug='dla-fabianka'")
   await importuj()
   for(const powtorzenia of ['zostaw','wylacz']){
    assert.throws(()=>licznik({...param(),akcja,powtorzenia}),/wynik jest ostateczny/)
    await pomiar('odmowa / '+powtorzenia,4257,{zamrozony:stan})
   }
  }else if(proba==='trzy'){
   await wyrownaj('zostaw',4257,'domyślne')
   await wyrownaj('wylacz',4257,'jawne wyłączenie')
  }else{
   await wyrownaj('wylacz',4257,'jeden')
   for(const [etap,wybor] of [['cofnięcie',[1,2,3]],['dwa',[1,2]],['ręczny',[1]],['ponownie zegarek',[2]]]){
    await decyzja(wybor)
    const m=4257*wybor.length
    await pomiar(etap,m);await wyrownaj('wylacz',m,etap)
   }
  }
 }else if(proba==='zmiana'){
  for(const [operacja,metry,cel] of [['dystans',5021,5021],['wycofaj',null,0],['przywroc',null,5021]]){
   await konto((_,czytaj,o,sid)=>o.uslugi.koryguj(o.p,sid,{id:'i990002',dostawca:'intervals',wersja:czytaj().wersja,operacja,...(metry?{metry}:{})}))
   await pomiar(operacja,cel);await wyrownaj('zostaw',cel,operacja)
  }
 }else{
  pg(`delete from public.training_logs where id='${id(2)}'`)
  await pomiar('usunięcie u źródła',0,{przed:true})
  for(let i=1;i<=2;i++){await importuj();await pomiar('import po usunięciu '+i,0)}
 }
 napisz({koniec:true,bledy})
 if(bledy)process.exitCode=1
}finally{s.zamknij()}
