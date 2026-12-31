// XXXVII-01: baza wróciła ze starszej kopii, a z nią dawny plan. Zawodnik ma dostać plan bieżący albo żaden, nigdy dawny.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {cpSync,mkdirSync,mkdtempSync,readdirSync,renameSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {swiat,wyjasnij} from './convergence/swiat-fit.mjs'
import {intervalsProbny} from './convergence/intervals-probny.mjs'
import {UJAWNIENIE} from './convergence/intervals.mjs'
import {UJAWNIENIE_PLANU} from './convergence/plan-zegarka.mjs'
import {SYSTEM} from './genesis/genesis.mjs'

const DZIS='2026-07-06',JUTRO='2026-07-07',ZAKRESY=['plan','treningi','odczucia','bol'],org='bm'
async function scena(t,{zegarek=false}={}){
  const k=mkdtempSync(join(tmpdir(),'plany-')),dane=join(k,'dane'),obraz=join(k,'obraz');mkdirSync(dane)
  t.after(()=>rmSync(k,{recursive:true,force:true}))
  let icu=null,skok=3600000
  if(zegarek){icu=intervalsProbny();await icu.start();t.after(()=>icu.zamknij())}
  const x=await swiat(t,{teraz:Date.parse(DZIS+'T09:00Z'),zakresy:ZAKRESY,srodowisko:{beta:'Zamknięta Beta',katalogProby:dane,
    ...(icu?{zegarek:{ustawienia:{klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'s',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()},zegar:()=>Date.now()+skok}}:{})}}),{s}=x,{ok}=s
  const kto=(id,rola)=>x.wejdz(id,rola),trener=()=>kto('piotr','trener')
  const w={...x,get g(){return x.g},set g(v){x.g=v},k,dane,obraz,ok,icu,kto,trener,
    async wersja(cel){return (await ok('historiaBiegow',{cel,kalendarz:true},await trener())).biegi},
    async zlec(cel,o={}){const {wersja}=await w.wersja(cel);return ok('zlecBieg',{cel,id:null,data:DZIS,typ:'Interwały',metry:6200,wersja,...o},await trener())},
    async plan(cel){return (await ok('tydzienPlanu',{},await kto(cel))).jednostki.filter(j=>j.data>=DZIS).map(j=>[j.data,j.typ,j.metry,j.stan])},
    async mowi(cel){return (await ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},await kto(cel))).tresc},
    async kopia(){await s.stop();cpSync(dane,obraz,{recursive:true});x.g=await s.start(x.zasiej)},
    async cofnij(czym=()=>{}){await s.stop();rmSync(dane,{recursive:true});cpSync(obraz,dane,{recursive:true});await czym();x.g=await s.start(x.zasiej)},
    async tura(ile=120000){skok+=ile;await s.zegarek().tura();await s.zegarek().gotowe()}}
  return w
}
const baza=(x,f)=>{const db=new DatabaseSync(join(x.dane,'klub.sqlite'));try{return f(db)}finally{db.close()}}

test('po cofnięciu bazy plan jest bieżący: skrócenie, odwołanie, dzień wolny, inny rodzaj, trening na jutro i własny trening zawodnika',async t=>{
  const x=await scena(t),{ok}=x
  await x.zlec('ania');await x.zlec('ela');await x.zlec('ela',{data:JUTRO,typ:'Długi bieg',metry:18000})
  await x.kopia()
  const {plan:[a]}=await x.wersja('ania')
  await x.zlec('ania',{id:a.id,metry:2300})
  await x.zlec('ania',{data:JUTRO,typ:'Spokojny bieg',metry:5000,opis:'Lekko, po wczorajszym bólu łydki.'})
  const e=(await x.wersja('ela')).plan
  await ok('decyzjaBiegu',{cel:'ela',id:e.find(w=>w.data===DZIS).id,wersja:(await x.wersja('ela')).wersja,decyzja:'odwołano'},await x.trener())
  await x.zlec('ela',{typ:'Dzień wolny',metry:null,minuty:null})
  await x.zlec('ela',{id:e.find(w=>w.data===JUTRO).id,data:JUTRO,typ:'Regeneracyjny',metry:4000}).catch(()=>x.zlec('ela',{id:e.find(w=>w.data===JUTRO).id,data:JUTRO,typ:'Spokojny bieg',metry:4000}))
  const t0=await ok('tydzienPlanu',{},await x.kto('ania'))
  await ok('wlasnyTrening',{id:null,wersja:t0.wersje.wlasny,data:JUTRO,typ:'Spokojny bieg',metry:3000},await x.kto('ania'))
  const przed=[await x.plan('ania'),await x.plan('ela'),await x.mowi('ania'),await x.mowi('ela'),(await x.wersja('ania')).historia]
  assert.match(przed[2],/2,3 km/)
  assert.doesNotMatch(przed[3],/Interwały/)
  await x.cofnij()
  const po=[await x.plan('ania'),await x.plan('ela'),await x.mowi('ania'),await x.mowi('ela'),(await x.wersja('ania')).historia]
  assert.deepEqual(po,przed)
  // Kontrpróba: ten sam obraz bez świadka oddaje dawny plan, więc próba umie wykryć usterkę.
  await x.cofnij(()=>{for(const n of readdirSync(join(x.k,'swiadek-one')))if(n.includes('plany'))rmSync(join(x.k,'swiadek-one',n));rmSync(join(x.dane,'swiadek.json'))})
  assert.match(await x.mowi('ania'),/6,2 km/)
})

test('po cofnięciu bazy na zegarek wychodzi bieżący plan, a odwołany nie wychodzi wcale',async t=>{
  const x=await scena(t,{zegarek:true}),{ok,icu}=x
  icu.osoba('i7')
  await x.zlec('ania')
  await x.kopia()
  const a=await x.wersja('ania')
  await x.zlec('ania',{id:a.plan[0].id,metry:2300})
  await x.cofnij()
  for(const [typ,ujawnienie,zakres] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
    const s=await x.kto('ania'),stan=new URL((await ok('zegarek',{typ,ujawnienie},s)).adres).searchParams.get('state')
    await ok('zegarek',{typ:'powrot',kod:icu.wydaj('i7',zakres),stan},s)
    await x.s.zegarek().gotowe()
  }
  await x.tura();await x.tura(61*60000)
  assert.deepEqual(icu.kalendarz('i7').map(e=>e.description),['- Bieg 2.3km'])
  // Świadek planów zaginął. Nikt nie rozmawiał z Wiesławem, a nowy trening i tak nie wychodzi, dopóki trener nie potwierdzi planu.
  await x.zlec('ania',{data:JUTRO,typ:'Spokojny bieg',metry:4000})
  await x.s.stop()
  const sw=join(x.k,'swiadek-one'),n=readdirSync(sw).find(n=>n.endsWith('-plany.sqlite'))
  rmSync(join(sw,n))
  x.g=await x.s.start(x.zasiej)
  await x.tura(62*60000);await x.tura(130*60000)
  assert.deepEqual(icu.kalendarz('i7').map(e=>e.description),['- Bieg 2.3km'])
  await x.zlec('ania',{data:JUTRO,typ:'Spokojny bieg',metry:4500,id:(await x.wersja('ania')).plan.find(w=>w.data===JUTRO).id})
  await x.tura();
  // Po wstrzymaniu nic nie rusza samo: osoba widzi listę i sama wznawia wysyłkę.
  const {wstrzymany}=(await ok('zegarek',{typ:'stan'},await x.kto('ania'))).plan
  assert.deepEqual([wstrzymany.trwa,wstrzymany.biegi.map(b=>b.opis)],[false,['- Bieg 2.3km','- Bieg 4.5km']])
  await ok('zegarek',{typ:'planWznow',odcisk:wstrzymany.odcisk},await x.kto('ania'));await x.s.zegarek().gotowe()
  await x.tura(200*60000);await x.tura(270*60000)
  assert.deepEqual(icu.kalendarz('i7').map(e=>e.description).sort(),['- Bieg 2.3km','- Bieg 4.5km'],'kontrola: po potwierdzeniu wychodzi')
})

test('planu nie da się potwierdzić: stoi tylko ta osoba, na wszystkich drogach, do nowego zapisu trenera. Druga trenuje dalej',async t=>{
  const x=await scena(t),{ok}=x
  await x.zlec('ania');await x.zlec('ela')
  await x.kopia()
  const id=(await x.wersja('ania')).plan[0].id
  await x.zlec('ania',{id,metry:2300})
  // Ktoś pracował na odtworzonej kopii bez świadka: ta sama wersja planu ma tam inną treść.
  await x.cofnij(()=>baza(x,db=>db.exec("INSERT INTO plan_biegow SELECT org,konto,trener,wersja+1,id,data,typ,9900,czas+1,decyzja FROM plan_biegow WHERE konto='ania'")))
  const stan=async()=>{const w=await ok('tydzienPlanu',{},await x.kto('ania'));return [w.wstrzymane===true,w.niepotwierdzony===true,/km|Interwały/.test(await x.mowi('ania'))]}
  assert.deepEqual(await stan(),[true,true,false])
  assert.match(await x.mowi('ania'),/nie da się potwierdzić.*trenera/s)
  assert.equal((await ok('tydzienPlanu',{cel:'ania'},await x.trener())).niepotwierdzony,true,'trener wie, co ma zrobić')
  assert.match(await x.mowi('ela'),/6,2 km/)
  await x.restart()
  assert.deepEqual(await stan(),[true,true,false],'restart niczego nie potwierdza')
  await x.zlec('ania',{id,metry:4000})
  assert.deepEqual(await stan(),[false,false,true])
  assert.match(await x.mowi('ania'),/4 km/)
  await x.restart()
  assert.match(await x.mowi('ania'),/4 km/)
})

test('świadek planów zaginął: dotychczasowe plany czekają na potwierdzenie, a nowa osoba trenuje normalnie',async t=>{
  const x=await scena(t)
  await x.zlec('ania')
  await x.s.stop()
  const sw=join(x.k,'swiadek-one'),n=readdirSync(sw).find(n=>n.endsWith('-plany.sqlite'))
  rmSync(join(sw,n))
  x.g=await x.s.start(x.zasiej)
  assert.equal((await x.ok('tydzienPlanu',{},await x.kto('ania'))).wstrzymane,true,'ekran planu stoi od pierwszego wejścia, także zanim ktokolwiek otworzy rozmowę')
  assert.match(await x.mowi('ania'),/nie da się potwierdzić/)
  await x.zlec('ela')
  assert.match(await x.mowi('ela'),/6,2 km/)
})

test('zgłoszenie bólu po kopii: świadek zna tylko godzinę, więc osoba potwierdza raz. Usunięte konto i cofnięta zgoda znikają także u świadka',async t=>{
  const x=await scena(t),{ok}=x,bol=(id,o={})=>({id:id.repeat(32),wersja:0,dzien:DZIS,miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'tajny opis bólu',stan:'trwa',koniec:null,dlaTrenera:false,...o})
  await x.zlec('ania');await x.zlec('ela')
  await x.kopia()
  await ok('zapiszBol',bol('a'),await x.kto('ania'))
  await x.zlec('ania',{id:(await x.wersja('ania')).plan[0].id,metry:3000})
  const swiadek=()=>{const sw=join(x.k,'swiadek-one'),db=new DatabaseSync(join(sw,readdirSync(sw).find(n=>n.endsWith('-plany.sqlite'))),{readOnly:true});try{return {plany:db.prepare('SELECT konto,wiersze FROM plany').all(),bol:db.prepare('SELECT * FROM zmiany_bolu').all()}}finally{db.close()}}
  assert.doesNotMatch(JSON.stringify(swiadek()),/Kolano|tajny/)
  await x.cofnij()
  assert.equal((await ok('czeslawStart',{miejsce:'ogolne'},await x.kto('ania'))).wyjasnienie?.nr.split('-')[0],'niepewny')
  assert.equal((await ok('czeslawStart',{miejsce:'ogolne'},await x.kto('ela'))).wyjasnienie,null)
  await wyjasnij(x.s,await x.kto('ania'),'nic')
  assert.match(await x.mowi('ania'),/3 km/)
  x.g.usunKonto(SYSTEM,{konto:'ania',powod:'decyzja-operatora'})
  await x.restart()
  await x.kto('ela')
  await ok('kontekst',{},await x.kto('ela'))
  assert.deepEqual([swiadek().plany.filter(w=>w.konto==='ania'),swiadek().bol],[[],[]])
})
