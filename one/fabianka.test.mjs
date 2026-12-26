import test from 'node:test'
import assert from 'node:assert/strict'
import {miasto,proba} from './miasto/fabianka.mjs'
import {kopiaPlikow,pozostalosci} from './convergence/dane-osobowe.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
const typ='udzialUlica',plan={op:'plan'},gab={op:'gablota'}
const dolacz=(id,wersja=1)=>({op:'dolacz',id,wersja,zgoda:true})
test('Fabianka · zgoda, korekta, powtórzenie importu ręcznego, wycofanie i usunięcie konta',async t=>{
 const {s,ja,g,admin}=await miasto(t)
 const u=async()=> (await s.ok(typ,plan,ja)).ulice[0]
 const inny=await s.zaloguj('ola','bm','zawodnik')
 assert.equal((await u()).metry,86000)
 assert.equal((await u()).wklad,64000)
 assert.equal((await u()).etapy.length,6)
 assert.equal((await s.ok(typ,plan,admin)).ulice[0].wklad,null)
 assert.equal((await s.post(typ,{...dolacz('fabianka'),zgoda:false},inny)).s,400)
 assert.equal((await s.post(typ,dolacz('trakt-1'),ja)).s,409)
 await s.ok(typ,{op:'wyjdz',id:'fabianka'},ja)
 const ukryta=(await s.ok(typ,plan,inny)).ulice[0]
 assert.deepEqual([ukryta.metry,ukryta.wklad,ukryta.etapy],[null,null,[]])
 await s.ok(typ,dolacz('fabianka'),ja)
 await s.ok(typ,dolacz('fabianka'),inny)
 const q={utc:Date.UTC(2026,11,21,8),metry:18000,czas:6300,wersja:0,potwierdzam:true}
 const w=await s.ok('zapiszReczny',q,inny)
 assert.equal((await u()).metry,104000)
 assert.ok((await s.ok('zapiszReczny',{...q,wersja:1},inny)).powtorzenie)
 const ref={id:w.id,dostawca:'reczny'}
 await s.ok('koryguj',{...ref,operacja:'dystans',metry:12000,wersja:1},inny)
 assert.equal((await u()).metry,98000)
 await s.ok('koryguj',{...ref,operacja:'wycofaj',wersja:2},inny)
 assert.equal((await u()).metry,86000)
 g.usunKonto(SYSTEM,{konto:'s1',powod:'decyzja-operatora'})
 assert.equal((await u()).metry,86000)
 assert.equal((await u()).liczba,3)
})
test('Kreator · role, izolacja organizacji, równoległy zapis, historia i cykl życia',async t=>{
 const {s,ja,admin}=await miasto(t,1)
 const obcy=await s.zaloguj('jan','inne','wlasciciel')
 const trener=await s.zaloguj('trener','bm','trener')
 const dodaj={op:'dodaj',d:proba(2).d}
 for(const a of [ja,trener])assert.equal((await s.post(typ,dodaj,a)).s,403)
 assert.equal((await s.post(typ,{...dodaj,org:'inne'},admin)).s,400)
 assert.equal((await s.post(typ,{op:'dodaj',d:{...dodaj.d,prywatnosc:'publiczna'}},admin)).s,400)
 const para=await Promise.all([1,2].map(()=>s.post(typ,dodaj,admin)))
 assert.deepEqual(para.map(x=>x.s).sort(),[200,409])
 const {id}=para.find(x=>x.s===200).j
 assert.equal((await s.ok(typ,plan,ja)).ulice.length,1)
 assert.equal((await s.ok(typ,plan,obcy)).ulice.length,0)
 assert.equal((await s.post(typ,{op:'zatwierdz',id,wersja:1},obcy)).s,404)
 const edytuj={op:'edytuj',id,wersja:1,d:{...dodaj.d,nazwa:'Aleja Wiatru'}}
 assert.deepEqual((await Promise.all([1,2].map(()=>s.post(typ,edytuj,admin)))).map(x=>x.s).sort(),[200,409])
 let wersja=2
 for(const op of ['zatwierdz','pauza','wznow','zamknij','wznow','zamknij','archiwizuj']){
  await s.ok(typ,{op,id,wersja},admin)
  wersja++
  if(op==='pauza')assert.equal((await s.post(typ,dolacz(id,wersja),ja)).s,409)
 }
 assert.equal((await s.post(typ,{op:'wznow',id,wersja},admin)).s,409)
 const a=(await s.ok(typ,plan,ja)).ulice[1]
 assert.deepEqual([a.stan,a.historia.length,a.d.nazwa,a.metry],['archiwum',wersja,'Aleja Wiatru',null])
})
test('Gablota · inne konto, odświeżenie, wylogowanie, druga sesja, eksport, restart i usunięcie',async t=>{
 const {s,ja,admin}=await miasto(t)
 const {historia}=await s.her(ja,{typ:'sport'})
 const id=historia[0].id
 const akcja={op:'wyroznij',id,wersja:0,pole:'profil',tak:true}
 assert.equal((await s.post(typ,akcja,admin)).s,403)
 assert.equal((await s.post(typ,{...akcja,id:'nie_ma'},ja)).s,400)
 const druga=await s.zaloguj('b2','bm','zawodnik')
 const r=await Promise.all([ja,druga].map(u=>s.post(typ,akcja,u)))
 assert.deepEqual(r.map(w=>w.s).sort(),[200,409])
 await s.ok(typ,{...akcja,pole:'ulubione',wersja:1},druga)
 assert.deepEqual((await s.ok(typ,gab,ja)).profil,[id])
 assert.deepEqual((await s.ok(typ,gab,await s.zaloguj('s1','bm','zawodnik'))).profil,[])
 const sekcja=()=>kopiaPlikow(s.pliki,'b2').find(a=>a.sekcja==='Prywatna gablota')
 assert.deepEqual(sekcja().wiersze[0].ulubione,[id])
 await s.ok('wyjdz',{},ja)
 await s.stop();const g=await s.start()
 const a=await s.zaloguj('b2','bm','zawodnik')
 assert.deepEqual(await s.ok(typ,gab,a),{wersja:2,profil:[id],ulubione:[id]})
 assert.deepEqual(await s.ok(typ,{op:'wyczysc',wersja:2},a),{wersja:3,profil:[],ulubione:[]})
 await s.ok(typ,{...akcja,wersja:3},a)
 g.usunKonto(SYSTEM,{konto:'b2',powod:'decyzja-operatora'})
 await s.ok(typ,plan,await s.zaloguj('ewa','bm','wlasciciel'))
 assert.deepEqual(pozostalosci(s.pliki,'b2'),[])
})
test('Plan miasta · skalowanie 500 ulic bez danych innych uczestników',async t=>{
 const {s,ja}=await miasto(t,500)
 const start=performance.now(),a=await s.ok(typ,plan,ja)
 t.diagnostic('500 ulic · HTTP '+Math.round(performance.now()-start)+' ms · '+Buffer.byteLength(JSON.stringify(a))+' B')
 assert.equal(a.ulice.length,500)
 assert.equal(new Set(a.ulice.map(u=>u.id)).size,500)
 assert.ok(a.ulice.slice(1).every(u=>u.metry===null&&u.wklad===null))
 assert.doesNotMatch(JSON.stringify(a),/"konto"|"pozycje"|"s1"|"solo"/)
})
test('Pauza ukrywa wynik i wstrzymuje udział, wznowienie nie mnoży kilometrów',async t=>{
 const {s,ja,admin}=await miasto(t)
 const id='fabianka'
 const stan=async()=> (await s.ok(typ,plan,ja)).ulice[0]
 await s.ok(typ,{op:'pauza',id,wersja:1},admin)
 const a=await stan()
 assert.deepEqual([a.metry,a.wklad,a.etapy,a.moj],[null,null,[],true])
 await s.ok(typ,{op:'wznow',id,wersja:2},admin)
 assert.equal((await stan()).metry,86000)
 await s.ok(typ,{op:'zamknij',id,wersja:3},admin)
 assert.equal((await stan()).metry,null)
 await s.ok(typ,{op:'wyjdz',id},ja)
 assert.equal((await stan()).moj,false)
})
test('Zamknięta ulica · odczyt tylko po weryfikacji, zawsze w granicach progu i organizacji',async t=>{
 const id='fabianka',cert={org:'inne',id,zatwierdzone:true,osob:3,metry:99000}
 const {s,ja,admin}=await miasto(t,1,null,()=>cert)
 const odczyt=async()=> (await s.ok(typ,plan,ja)).ulice[0]
 await s.ok(typ,{op:'zamknij',id,wersja:1},admin)
 assert.equal((await odczyt()).metry,null)
 cert.org='bm';cert.zatwierdzone=false
 assert.equal((await odczyt()).metry,null)
 cert.zatwierdzone=true
 assert.equal((await odczyt()).metry,99000)
 await s.ok(typ,{op:'wyjdz',id},ja)
 assert.equal((await odczyt()).metry,null)
})
