import test from 'node:test'
import assert from 'node:assert/strict'
import {load,sha} from './host.mjs'
const {swiat,znajomosc}=await load('convergence/swiat-fit')
const {proba}=await load('miasto/fabianka')
const {klub}=await load('klub')
const {porownaj}=await load('ten-sam-bieg')
console.log(sha)
test('GPS, zegarek, Strava, Intervals, FIT i GPX',async t=>{
 const ulica={...proba(0),nazwa:'Ulica Fabianka',okno:{start:'2026-12-01',koniec:'2026-12-31'},siec:[proba(0)]}
 const x=await swiat(t,{srodowisko:{ulica,beta:'Zamknięta Beta'}}),{s}=x
 let a=await x.wejdz('ania'),b=await x.wejdz('ela')
 const ask=(typ,q={})=>s.ok(typ,q,a)
 const sport=()=>x.sport(a)
 const read=()=>x.dziennik(a)
 await znajomosc(x,a,b)
 await ask('udzialUlica',{op:'dolacz',id:'fabianka',wersja:1,zgoda:true})
 await s.ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-22',typ:'Spokojny bieg',metry:10000,wersja:0},await x.wejdz('piotr','trener'))
 const utc=Date.parse('2026-12-22T06:00Z')
 const w={id:'nr02',utc,strefa:'Europe/Warsaw',metry:10000,czas:3000,ruch:2950}
 const k=klub(s.pliki.klub),p=s.wnetrze().p
 t.after(()=>k.zamknij())
 const send=q=>k.importy.telefon(p,a,q)
 assert.equal(send(w).powtorzenie,false)
 assert.throws(()=>send({...w,id:'telefon2'}),{kod:409})
 assert.throws(()=>k.importy.zrodlo(p,a,'strava',[{...w,zrodlo:'sprzet'}]),{kod:400})
 for(const [name,provider] of [['watch','intervals'],['strava','biegamy'],['intervals','intervals']]){
  const item={...w,id:name,zrodlo:'sprzet',prywatny:true}
  assert.equal(porownaj(w,item),'ten sam')
  const sync=q=>k.importy.zrodlo(p,a,provider,[q])[0]
  assert.equal(sync(item).stan,'kolizja')
  assert.equal(sync({...item,decyzja:{wybor:'duplikat',dziennik:(await read()).wersja}}).stan,'duplikat')
  console.log(name,provider,'duplikat',sync(item).stan)
 }
 for(const fit of [true,false]){
  const lap=[(utc-Date.UTC(1989,11,31))/1000,3000000,fit?2950000:null,1000000,null,null,null,null,null]
  const q={lapy:[lap],wersja:(await read()).wersja,potwierdzam:true,...(fit?{zrodlo:'fit'}:{})}
  const res=await s.post('zapiszGpx',q,a)
  console.log(fit?'FIT':'GPX',res.s)
  assert.equal(res.s,409)
 }
 console.log('single choices',(await ask('historiaSerii')).wybory?.length??0)
 await s.ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-22',typ:'Spokojny bieg',metry:10000,wersja:1},await x.wejdz('piotr','trener'))
 const assign=async(id,num)=>{
 const plan=(await ask('historiaSerii')).wybory.find(o=>o.id===id)
 assert.ok(plan.plany.includes(num))
 await ask('koryguj',{operacja:'przypisz',dostawca:'telefon',id,wersja:plan.wersja,plan:num,stan:plan.stan})
 }
 await assign(w.id,1)
 const feed=async()=> (await s.her(b,{typ:'strona',lista:'wpisy'})).wpisy.filter(r=>r.rodzaj==='trening')
 assert.equal((await feed()).length,0)
 const original=await sport()
 const publicRequest={typ:'udostepnij',id:original.biegi[0].id,wersja:original.wersja,widok:'publiczny',pola:'dystans-czas',klucz:'public',zgoda:true}
 assert.equal(await x.st('heritage',publicRequest,a),409)
 assert.equal(await x.st('heritage',{...publicRequest,klucz:'no',widok:'znajomi',zgoda:false},a),409)
 assert.equal((await feed()).length,0)
 console.log('public + no consent: denied')
 await s.her(a,{typ:'udostepnij',id:original.biegi[0].id,wersja:original.wersja,widok:'znajomi',pola:'dystans-czas',klucz:'nr02',zgoda:true})
 async function state(n){
  const m=await read(),h=await sport(),analysis=await ask('analiza'),street=(await ask('udzialUlica',{op:'plan'})).ulice[0]
  const calendar=(await ask('mojKalendarz',{od:'2026-12-21'})).wpisy
  const talk=await ask('czeslaw',{tekst:'Ile kilometrów przebiegłam w tym tygodniu?',miejsce:'ogolne'})
  const result={journal:m.raport.metry,runs:h.biegi.map(b=>b.metry),week:analysis.tygodnie.find(w=>w.od==='2026-12-21').metry,
   month:m.wpisy.filter(z=>z.dzien.startsWith('2026-12')).reduce((t,r)=>t+r.metry,0),
   best:analysis.rekordy.find(w=>w.dystans==='10 km').wyniki[0].czas,street:street.wklad,
   plan:calendar.filter(c=>c.co==='trening').map(c=>c.stan),talk:talk.tresc,medals:h.historia.map(r=>r.id).sort()}
  console.log(JSON.stringify(result))
  for(const field of ['journal','week','month','street'])assert.equal(result[field],10000*n,field)
  assert.equal(result.plan.filter(s=>s==='wykonany').length,n)
  assert.ok(result.medals.includes('pierwsze_10km'))
  assert.equal(result.medals.includes('20km_tydzien'),n===2)
  assert.equal(result.best,3000)
  assert.equal(result.runs.length,n)
  assert.equal(new Set(result.medals).size,result.medals.length)
  assert.ok(result.medals.length)
  assert.match(result.talk,new RegExp('razem '+10*n+' km'))
  const posts=await feed()
  assert.equal(posts.length,1)
  assert.equal(posts[0].tresc,'Trening · 10 km · 50:00')
  assert.equal(posts[0].zrodlo,undefined)
  assert.ok(!/"(lat|lon|route|trasa|punkty|utc|wlasciciel|gps|plan)"\s*:/.test(JSON.stringify(posts[0])))
  return result
 }
 await state(1)
 const second={...w,id:'evening',utc:utc+12*3600000}
 assert.equal(porownaj(w,second),'inny')
 assert.equal(send(second).powtorzenie,false)
 await assign(second.id,2)
 const before=await state(2)
 assert.equal(send(second).powtorzenie,true)
 await x.restart()
 a=await x.wejdz('ania');b=await x.wejdz('ela')
 assert.deepEqual(await state(2),before)
 const [post]=await feed()
 await s.her(a,{typ:'cofnij',id:post.id,klucz:'cofnij'})
 assert.equal((await feed()).length,0)
 assert.equal((await read()).raport.metry,20000)
})
test('Eksport telefonu, usunięcie konta i ponowne otwarcie',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const {s}=x,a=await x.wejdz('ania')
 const {SYSTEM}=await load('genesis/genesis')
 const {kopiaPlikow,pozostalosci}=await load('convergence/dane-osobowe')
 const k=klub(s.pliki.klub)
 try{
  k.importy.telefon(s.wnetrze().p,a,{id:'nr02_export',utc:Date.parse('2026-12-22T06:00Z'),strefa:'Europe/Warsaw',metry:10000,czas:3000,ruch:null})
 }finally{k.zamknij()}
 const backup=person=>JSON.stringify(kopiaPlikow(s.pliki,person))
 assert.ok(backup('ania').includes('nr02_export'))
 assert.ok(!backup('ela').includes('nr02_export'))
 x.g.usunKonto(SYSTEM,{konto:'ania',powod:'decyzja-operatora'})
 assert.notEqual(await x.st('porownaj',{},a),200)
 assert.equal(pozostalosci(s.pliki,'ania').length,0)
 await x.restart()
 assert.equal(pozostalosci(s.pliki,'ania').length,0)
 assert.ok(!backup('ania').includes('nr02_export'))
})
