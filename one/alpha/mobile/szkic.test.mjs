import test from 'node:test'
import assert from 'node:assert/strict'
import {kontekst,nowyKod,sejf,sprzataj,niedokonczony,wspolne} from './szkic.mjs'
const osoba=(konto='f',org='x')=>kontekst({konto,org,rola:'zawodnik'})
const pola=['2026-03-01','09:00','12.7','88','50','','prywatny tekst']
function pamiec(){
 return {getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}}
}
test('JAN-003 • właściciel odzyska po 30 minutach i następnego dnia, po 48 godzinach odmowa',async()=>{
 const p=pamiec(),kod=nowyKod()
 let t=0
 const otworz=()=>sejf(kod,osoba(),p,()=>t)
 await (await otworz()).zapisz(pola)
 assert.ok(!JSON.stringify(p).includes(kod.replaceAll('-','')))
 for(const x of ['prywatny tekst','12.7','2026-03-01'])assert.ok(!JSON.stringify(p).includes(x))
 for(const h of [.5,24]){t=h*3600000;assert.deepEqual(await (await otworz()).czytaj(),pola)}
 t=48*3600000
 await assert.rejects((await otworz()).czytaj())
 sprzataj(p,t)
 assert.equal(JSON.stringify(p),'{}')
})
test('JAN-003 • zły kod, inne konto, organizacja, rola, podmiana treści',async()=>{
 const p=pamiec(),kod=nowyKod()
 await (await sejf(kod,osoba(),p)).zapisz(pola)
 for(const [k,o] of [[nowyKod(),osoba()],[kod,osoba('k')],[kod,osoba('f','y')]])await assert.rejects((await sejf(k,o,p)).czytaj())
 assert.throws(()=>kontekst({rola:'trener',konto:'f',org:'x'}))
 const id=Object.keys(p).find(x=>x.startsWith('one-szkic-'))
 p[id]=p[id].replace(/"dane":"./,s=>s.slice(0,-1)+(s.endsWith('f')?'0':'f'))
 await assert.rejects((await sejf(kod,osoba(),p)).czytaj())
})
test('JAN-003 • konflikt kart, brak miejsca i usunięcie',async()=>{
 const p=pamiec(),kod=nowyKod(),a=await sejf(kod,osoba(),p)
 await a.zapisz(pola)
 const b=await sejf(kod,osoba(),p)
 await a.zapisz(pola)
 await assert.rejects(b.zapisz(pola))
 assert.throws(()=>b.usun())
 p.setItem=()=>{throw Error('limit')}
 await assert.rejects(a.zapisz(pola))
 a.usun()
 assert.equal(JSON.stringify(p),'{}')
})

import {kluczSzkicu} from './klucz.mjs'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
test('Prywatny profil • aktualna rewizja, rola, oddzielne klucze i czasy',async t=>{
 const d=mkdtempSync(join(tmpdir(),'szkic-')),plik=join(d,'test')
 t.after(()=>rmSync(d,{recursive:true}))
 writeFileSync(plik,randomBytes(32),{mode:0o600})
 const osoba={org:'x',konto:'k',rola:'zawodnik',rewizja:1}
 const otworz=(p={})=>kluczSzkicu({...osoba,...p},1,plik)
 const {kod,owner}=otworz()
 assert.equal(kontekst(osoba),owner)
 for(const p of [{rewizja:2},{rola:'wlasciciel'},{konto:''}])assert.throws(()=>otworz(p))
 const store=pamiec()
 await (await sejf(kod,owner,store,()=>0)).zapisz(pola)
 for(const p of [{konto:'f'},{org:'y'}]){
   const obcy=otworz(p)
   await assert.rejects((await sejf(obcy.kod,obcy.owner,store,()=>1)).czytaj())
 }
 for(const s of [30,300,310,900,1800,3600,86400]){
   assert.deepEqual(await (await sejf(otworz().kod,owner,store,()=>s*1000)).czytaj(),pola)
 }
})

test('kluczSzkicu nie zwraca treści ani metryk, odmawia bez rewizji i przy błędnej konfiguracji',t=>{
 const dir=mkdtempSync(join(tmpdir(),'one-profil-')),plik=join(dir,'klucz')
 t.after(()=>rmSync(dir,{recursive:true}))
 const k={org:'lab',konto:'test',rola:'zawodnik',rewizja:2,notatka:'syntetyczna',tetno:143}
 assert.throws(()=>kluczSzkicu(k,null,plik),{kod:403})
 writeFileSync(plik,randomBytes(31),{mode:0o600})
 assert.throws(()=>kluczSzkicu(k,2,plik),{kod:503})
 writeFileSync(plik,randomBytes(32))
 const wynik=kluczSzkicu(k,2,plik)
 assert.deepEqual(Object.keys(wynik).sort(),['kod','owner'])
 assert.equal(wynik.owner,kontekst(k))
 assert.match(wynik.kod,/^[a-f0-9]{32}$/)
})

test('bez pliku klucz działa do zamknięcia serwera, osobny dla każdego konta',()=>{
 const k={org:'lab',konto:'test',rola:'zawodnik',rewizja:2},{kod,owner}=kluczSzkicu(k,2,undefined)
 assert.match(kod,/^[a-f0-9]{32}$/)
 assert.equal(kluczSzkicu(k,2,undefined).kod,kod)
 assert.notEqual(kluczSzkicu({...k,konto:'inny'},2,undefined).kod,kod)
 assert.equal(owner,kontekst(k))
 for(const rola of ['pracownik','wlasciciel'])assert.throws(()=>kluczSzkicu({...k,rola},2,undefined),{kod:403})
 // Trener chroni nim pola formularza po utracie sesji. To inny klucz niż ten, który ta sama osoba ma jako zawodnik.
 assert.notEqual(kluczSzkicu({...k,rola:'trener'},2,undefined).kod,kod)
})
test('ekran Dzisiaj: niedokończony bieg widzi tylko jego właściciel, bez kopii serwer nie dostaje pytania',async()=>{
 const p=pamiec(),pytania=[]
 const jako=konto=>async typ=>{pytania.push(typ);const k={org:'lab',konto,rola:'zawodnik',rewizja:1};return typ==='kontekst'?k:kluczSzkicu(k,1,undefined)}
 assert.equal(await niedokonczony(jako('kasia'),p),null)
 assert.deepEqual(pytania,[])
 const {kod,owner}=await jako('kasia')('kluczSzkicu')
 await (await sejf(kod,owner,p)).zapisz(['2026-12-28','18:50','7.31','43','0','Tempo'])
 assert.equal(await niedokonczony(jako('kasia'),p),'7,31 km · 43 min · 28 grudnia')
 assert.equal(await niedokonczony(jako('filip'),p),null)
 assert.equal(await niedokonczony(async()=>{throw Error('401')},p),null)
 // Podmieniona odpowiedź serwera z kluczem innej osoby niczego nie otwiera.
 assert.equal(await niedokonczony(async typ=>typ==='kontekst'?{org:'lab',konto:'filip',rola:'zawodnik'}:{kod,owner},p),null)
 p.setItem('one-wspolne-urzadzenie','1')
 assert.ok(wspolne(p))
 pytania.length=0
 assert.equal(await niedokonczony(jako('kasia'),p),null)
 assert.deepEqual(pytania,[],'na wspólnym urządzeniu nikt nawet nie pyta o klucz')
})

import {maOchrone,oznaczWspolne,przygotujOchrone,zapomnijOchrone} from './szkic.mjs'
// Zamki przeglądarki w najprostszej postaci: wspólny i na wyłączność, w kolejności zgłoszeń.
function zamki(){
 let ogon=Promise.resolve(),wspolni=[]
 return {request(nazwa,opcje,fn){
   if(typeof opcje==='function'){fn=opcje;opcje={}}
   if(opcje.mode==='shared'){const w=ogon.then(fn);wspolni.push(w.catch(()=>{}));return w}
   const czekaj=[ogon,...wspolni];wspolni=[]
   const w=Promise.all(czekaj).then(fn)
   ogon=w.catch(()=>{})
   return w
 }}
}
test('urządzenie wspólne: zapis, który był w toku, nie zostawia kopii',async()=>{
 const p=pamiec(),z=zamki(),kod=nowyKod(),a=await sejf(kod,osoba(),p)
 await a.zapisz(pola)
 const zapisy=Array.from({length:20},()=>z.request('one-szkice',{mode:'shared'},()=>a.zapisz(pola)).catch(e=>e.message))
 await oznaczWspolne(true,p,z)
 const po=await Promise.all([...zapisy,...Array.from({length:5},()=>a.zapisz(pola).catch(e=>e.message))])
 assert.deepEqual(Object.keys(p).filter(k=>k.startsWith('one-szkic-')),[])
 assert.ok(po.includes('Wspólne'))
 await oznaczWspolne(false,p,z)
 assert.equal(wspolne(p),false)
})
test('klucz pobrany po wejściu działa bez sieci tylko w tej samej sesji',async t=>{
 const g=globalThis,p=pamiec(),dawne=Object.getOwnPropertyDescriptor(g,'navigator')
 Object.defineProperty(g,'navigator',{configurable:true,value:{locks:zamki()}})
 g.localStorage=p
 t.after(()=>{delete g.localStorage;if(dawne)Object.defineProperty(g,'navigator',dawne);else delete g.navigator;zapomnijOchrone()})
 let sesja='s1',siec=true,konto='kasia'
 const api=async typ=>{
   if(!siec)throw new TypeError('Failed to fetch')
   const k={org:'lab',konto,rola:'zawodnik',rewizja:1}
   return typ==='kontekst'?k:kluczSzkicu(k,1,undefined)
 }
 api.kto=()=>sesja
 assert.equal(await przygotujOchrone(api),true)
 const {kod,owner}=await api('kluczSzkicu')
 await (await sejf(kod,owner,p)).zapisz(['2026-12-28','18:50','7.31','43','0','Tempo'])
 siec=false
 assert.equal(maOchrone(api),true)
 assert.equal(await niedokonczony(api,p),'7,31 km · 43 min · 28 grudnia')
 // Ktoś inny w tej samej karcie: klucz poprzedniej osoby nie działa.
 sesja='s2';konto='filip'
 assert.equal(maOchrone(api),false)
 assert.equal(await niedokonczony(api,p),null)
 sesja='s1'
 zapomnijOchrone()
 assert.equal(maOchrone(api),false,'po wylogowaniu klucza nie ma')
 // Odmowa serwera to nie brak sieci: klucz znika od razu.
 siec=true;await przygotujOchrone(api)
 const odmowa=async()=>{throw Error('401')};odmowa.kto=api.kto
 assert.equal(await niedokonczony(odmowa,p),null)
 assert.equal(maOchrone(api),false)
 // Bez numeru sesji nic nie zostaje w pamięci.
 const bez=async typ=>api(typ)
 assert.equal(await przygotujOchrone(bez),false)
})
test('1.3.3 • pełny szkic Kasi z oceną, źródłem i wyłączonymi nagrodami',async()=>{
 const p=pamiec(),kod=nowyKod(),k=osoba('kasia')
 const dane=['2026-03-01','05:10','7.31','43','0','Spokojny','nie','good','prywatna notatka','ocr']
 await (await sejf(kod,k,p)).zapisz(dane)
 assert.deepEqual(await (await sejf(kod,k,p)).czytaj(),dane)
 assert.doesNotMatch(JSON.stringify(p),/prywatna|Spokojny|good|kasia/)
 await assert.rejects((await sejf(kod,osoba('filip'),p,Date.now,(await sejf(kod,k,p)).id)).czytaj())
})
