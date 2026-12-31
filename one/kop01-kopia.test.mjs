// KOP-01 (Astra I, Astra V): starsza kopia nie przywraca cofniętych zgód dla trenera, dostępu dawnego trenera i dawnego klubu ani nie usuwa późniejszego alarmu.
// Przebieg jak w próbie Astry V: kopia, potem cofnięcia, alarm i usunięcie konta, potem utrata serwera i odtworzenie.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,readFileSync,renameSync,rmSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {swiat,wyjasnij} from './convergence/swiat-fit.mjs'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {ZAKRESY} from './genesis/zdarzenia.mjs'
import {czytajRejestr,odtworz,plikiW,przedStartem,swiadekPrzyKopiach,usunieciaZBazy,uzgodnij,zapiszRejestr,zrobKopie} from './hosting/kopie.mjs'
import {glowa} from './hosting/usuniecia.mjs'
const klucz=randomBytes(32).toString('hex'),T=Date.parse('2026-12-23T17:00:00Z')
const zgoda=(g,kto,trener='piotr',org='bm')=>g.udzielZgody(kto,{org,odbiorca:trener,zakresy:ZAKRESY,tekst:'syntetyczna'})

const trenerzy=(katalog,kto)=>{const db=new DatabaseSync(plikiW(katalog).genesis,{readOnly:true});try{return db.prepare("SELECT trener FROM g_relacje WHERE zawodnik=? AND stan='aktywna'").all(kto).map(r=>r.trener)}finally{db.close()}}

async function utrata(t){
  const dir=mkdtempSync(join(tmpdir(),'kop01-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const zywe=join(dir,'zywe'),kopie=join(dir,'kopie');cpSync(mkdtempSync(join(tmpdir(),'pusty-')),zywe,{recursive:true})
  const x=await swiat(t,{zakresy:ZAKRESY,srodowisko:{beta:'Zamknięta Beta',katalogProby:zywe,swiadekProby:swiadekPrzyKopiach(kopie)}}),{s,g}=x
  for(const id of ['klub','usun']){g.utworzKonto(SYSTEM,{id,nazwa:'Próba '+id});g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'});g.polaczZTrenerem('ewa',{org:'bm',zawodnik:id,trener:'piotr'});zgoda(g,id)}
  await s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T09:00Z'),metry:4257,czas:1299,wersja:0,potwierdzam:true},await x.wejdz('ania'))
  zapiszRejestr(kopie,usunieciaZBazy(plikiW(zywe).genesis),{klucz,zegar:Date.now})
  const kopia=zrobKopie({pliki:plikiW(zywe),cel:kopie,klucz}).katalog
  x.czas(T+3600000)
  g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:ZAKRESY})
  g.zmienTrenera('ewa',{org:'bm',zawodnik:'ela',z:'piotr',na:'tola'})
  g.odbierzRole('ewa',{org:'bm',konto:'klub',rola:'zawodnik',powod:'transfer'})
  g.usunKonto('usun',{konto:'usun',powod:'decyzja-uzytkownika'})
  await s.ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},await x.wejdz('ania'))
  zapiszRejestr(kopie,usunieciaZBazy(plikiW(zywe).genesis),{klucz,zegar:Date.now})
  await s.stop()
  return {dir,zywe,kopie,kopia,x,rejestr:czytajRejestr(kopie,{klucz}),dowod:glowa(czytajRejestr(kopie,{klucz}))}
}
// swiadek: domyślnie nowe miejsce, w którym nic jeszcze nie wiadomo, czyli serwer postawiony z samej kopii.
async function widok(t,katalog,{zegar=T+7200000,swiadek=join(katalog,'..','nowy-swiadek')}={}){
  t.mock.timers.reset()
  const x=await swiat(t,{teraz:zegar,zakresy:ZAKRESY,srodowisko:{beta:'Zamknięta Beta',katalogProby:katalog,swiadekProby:swiadek}})
  const trener=await x.wejdz('piotr','trener'),kod=async(typ,cel)=>(await x.s.post(typ,{cel},trener)).s
  return {x,trener,treningi:Object.fromEntries(await Promise.all(['ania','ela','klub'].map(async c=>[c,await kod('treningi',c)]))),
    sprawa:(await x.s.ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania'))).wyjasnienie?.nr.split('-')[0]??null,
    zakresy:ZAKRESY.filter(z=>x.g.podopieczni('piotr','bm',z).length)}
}

test('nowy serwer z samej kopii i rejestru: dawny dostęp nie wraca, a trening stoi, bo nie wiadomo, co zgłoszono po kopii',async t=>{
  const u=await utrata(t),nowy=join(u.dir,'nowy')
  renameSync(u.zywe,join(u.dir,'utracone'))
  rmSync(swiadekPrzyKopiach(u.kopie),{recursive:true})
  assert.throws(()=>odtworz({kopia:u.kopia,cel:join(u.dir,'bez'),klucz,rejestr:u.rejestr,zegar:Date.now}),e=>e.kod===409,'bez świadka jak dotąd')
  odtworz({kopia:u.kopia,cel:nowy,klucz,rejestr:u.rejestr,dowod:u.dowod,zegar:Date.now})
  const w=await widok(t,nowy)
  assert.deepEqual(w.treningi,{ania:403,ela:403,klub:403})
  assert.deepEqual(w.zakresy,[])
  assert.equal(w.sprawa,'niepewny')
  const {ok}=w.x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:6200,wersja:0},w.trener).then(()=>assert.fail('bez zgody trener nie układa planu'),()=>{})
  await wyjasnij(w.x.s,await w.x.wejdz('ania'),'nic')
  assert.equal((await ok('czeslawStart',{miejsce:'ogolne'},await w.x.wejdz('ania'))).wyjasnienie,null)
  // Nowa zgoda udzielona po odtworzeniu zostaje. Dawny wpis w rejestrze dotyczy tamtej, cofniętej.
  w.x.czas(T+7300000)
  zgoda(w.x.g,'ania')
  await w.x.s.stop()
  assert.equal(przedStartem({katalog:nowy,kopie:u.kopie,klucz,zegar:Date.now}),0)
  const po=await widok(t,nowy,{zegar:T+7400000})
  assert.equal(po.treningi.ania,200)
  assert.equal(po.treningi.ela,403)
})

test('stare bazy wgrane ręcznie na miejsce: start sam cofa zgody, a alarm trzyma plik, którego kopia nie zna',async t=>{
  const u=await utrata(t)
  for(const [n,p] of Object.entries(plikiW(u.zywe)))cpSync(join(u.kopia,n+'.sqlite'),p)
  assert.ok(przedStartem({katalog:u.zywe,kopie:u.kopie,klucz,zegar:Date.now})>0)
  assert.deepEqual(trenerzy(u.zywe,'ela'),['tola'],'świadek mówi pierwszy, przed rejestrem i przed serwerem')
  const w=await widok(t,u.zywe,{swiadek:swiadekPrzyKopiach(u.kopie)})
  assert.deepEqual([w.treningi,w.sprawa],[{ania:403,ela:403,klub:403},'112'])
  // Świadek oddaje całość, także to, czego rejestr cofnięć nie zna: nową współpracę.
  assert.deepEqual([trenerzy(u.zywe,'ela'),w.x.g.sprawdz().ok],[['tola'],true])
})

test('stare bazy bez świadka: cofnięte zgody trzyma sam rejestr usunięć, a trening stoi do potwierdzenia',async t=>{
  const u=await utrata(t)
  for(const [n,p] of Object.entries(plikiW(u.zywe)))cpSync(join(u.kopia,n+'.sqlite'),p)
  rmSync(swiadekPrzyKopiach(u.kopie),{recursive:true});rmSync(join(u.zywe,'swiadek.json'))
  assert.ok(przedStartem({katalog:u.zywe,kopie:u.kopie,klucz,zegar:Date.now})>0)
  const w=await widok(t,u.zywe)
  assert.deepEqual([w.treningi.ania,w.treningi.klub,w.sprawa],[403,403,'niepewny'])
})

test('kontrola: bez rejestru cofnięć ta sama kopia oddaje dostęp, więc próba umie wykryć usterkę',async t=>{
  const u=await utrata(t)
  for(const [n,p] of Object.entries(plikiW(u.zywe)))cpSync(join(u.kopia,n+'.sqlite'),p)
  rmSync(join(u.zywe,'swiadek.json'),{force:true})
  assert.equal((await widok(t,u.zywe)).treningi.ania,200)
})

test('oficjalne odtworzenie na serwerze, który ma świadka: nic nie ginie i nikt nie musi niczego potwierdzać',async t=>{
  const u=await utrata(t),nowy=join(u.dir,'nowy'),swiadek=swiadekPrzyKopiach(u.kopie)
  rmSync(u.zywe,{recursive:true})
  odtworz({kopia:u.kopia,cel:nowy,klucz,rejestr:u.rejestr,dowod:u.dowod,zegar:Date.now,swiadek})
  assert.equal(przedStartem({katalog:nowy,kopie:u.kopie,klucz,zegar:Date.now}),0)
  const w=await widok(t,nowy,{swiadek})
  assert.deepEqual([w.treningi,w.sprawa],[{ania:403,ela:403,klub:403},'112'])
  assert.deepEqual(trenerzy(nowy,'ela'),['tola'],'nowa współpraca trwa')
  // Starsze wydanie świadka nie zna, więc bieżący alarm stoi też w samej bazie klubu.
  const db=new DatabaseSync(plikiW(nowy).klub,{readOnly:true});t.after(()=>db.close())
  assert.deepEqual([db.prepare('SELECT konto,rodzaj FROM czeslaw_alarmy').all().map(x=>({...x})),db.prepare('SELECT konto,poziom FROM czeslaw_ostroznosc').all().map(x=>({...x}))],[[{konto:'ania',rodzaj:'112'}],[{konto:'ania',poziom:'112'}]])
})

test('odtworzenie bez świadka, na którym ktoś zdążył coś zmienić: start odmawia, bo ogon nie jest samym rejestrem usunięć',async t=>{
  const u=await utrata(t),nowy=join(u.dir,'nowy'),swiadek=swiadekPrzyKopiach(u.kopie)
  rmSync(u.zywe,{recursive:true})
  odtworz({kopia:u.kopia,cel:nowy,klucz,rejestr:u.rejestr,dowod:u.dowod,zegar:Date.now})
  // Te same bazy bez dopisków człowieka przechodzą.
  cpSync(nowy,join(u.dir,'czyste'),{recursive:true})
  const g=genesis(plikiW(nowy).genesis,{zegar:Date.now})
  g.odbierzRole('ewa',{org:'bm',konto:'ela',rola:'zawodnik',powod:'pomyłka na odtworzonej kopii'})
  g.zamknij()
  await assert.rejects(widok(t,nowy,{swiadek}),e=>e.kod===503&&/różnymi drogami/.test(e.message))
  const w=await widok(t,join(u.dir,'czyste'),{swiadek})
  assert.deepEqual([w.treningi,w.sprawa],[{ania:403,ela:403,klub:403},'112'])
})

test('świadek zaginął: serwer nie wstaje, a polecenie uzgodnij wymaga oświadczenia i zostawia ślad',async t=>{
  const u=await utrata(t),swiadek=swiadekPrzyKopiach(u.kopie)
  renameSync(swiadek,join(u.dir,'zguba'))
  await assert.rejects(widok(t,u.zywe,{swiadek}),e=>e.kod===503&&/świadka/.test(e.message))
  assert.throws(()=>uzgodnij({katalog:u.zywe,kopie:u.kopie,oswiadczenie:'tak'}),e=>e.kod===409)
  assert.deepEqual(uzgodnij({katalog:u.zywe,kopie:u.kopie,oswiadczenie:'To bieżące bazy, serwer stał cały czas.',zegar:Date.now}),{odlozony:null,ochrona:'niepewna'})
  assert.match(readFileSync(join(u.kopie,'oswiadczenia.jsonl'),'utf8'),/zaginął/)
  const w=await widok(t,u.zywe,{swiadek})
  assert.deepEqual([w.treningi.ania,w.sprawa],[403,'112'],'alarm znała też baza klubu')
})
