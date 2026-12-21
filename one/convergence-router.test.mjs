import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM,genesis} from './genesis/genesis.mjs'
import {zOne,wykonaj} from './genesis/migracja.mjs'
import {autoryzacjaHeritage} from './genesis/most-heritage.mjs'
import {portAktywnosci} from './heritage/aktywnosci.mjs'
import {spolecznosc} from './heritage/spolecznosc.mjs'
import {bramaSpolecznosci} from './heritage/polecenia.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {dane} from './dane.mjs'

const zasiej=g=>{
  if(g.spis(SYSTEM).konta.length)return
  wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
  g.utworzKonto(SYSTEM,{id:'op2',nazwa:'Operator'})
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op2',rola:'operator'})
}
async function swiat(t){
  const s=srodowisko(t)
  const g=await s.start(zasiej)
  return {s,g}
}
const status=async(s,typ,q,id)=>(await s.post(typ,q,id)).s

test('logowanie i role pochodzą z Genesis, konto spoza Genesis nie istnieje',async t=>{
  const {s,g}=await swiat(t)
  assert.deepEqual((await s.ok('konta')).sort(),['admin','b2','demo','f1','fit','op2','operator','recepcja','s1','solo'])
  assert.equal(await status(s,'demo',{konto:'nikt'}),403)
  const op=await s.ok('demo',{konto:'op2'})
  assert.equal((await s.ok('kontekst',{},op)).rola,'operator','operator nadany w Genesis wchodzi do panelu platformy')
  assert.equal(await status(s,'studio',{},op),403)
  const b2=await s.zaloguj('b2','bm','zawodnik')
  const ja=await s.ok('genesis',{typ:'ja'},b2)
  assert.deepEqual([ja.konto,ja.org,ja.rola,ja.demo,ja.role.length],['b2','bm','zawodnik',false,1])
  assert.equal(await status(s,'zmien',{org:'bm',rola:'trener'},b2),403)
  assert.equal(await status(s,'zmien',{org:'fit',rola:'zawodnik'},b2),403)
  for(const q of [{typ:'wszystko'},{typ:'ja',konto:'demo'},{typ:'udziel',odbiorca:'demo',zakresy:['plan'],klucz:'k',org:'fit'},null,[]]){
    assert.equal(await status(s,'genesis',q,b2),400,JSON.stringify(q))
  }
  assert.equal(await status(s,'genesis',{typ:'ja'},'zmyslona'),401)
  assert.equal(await status(s,'genesis',{typ:'zgody'},await s.zaloguj('recepcja','bm','pracownik')),403)
  g.nadajRole('demo',{org:'bm',konto:'s1',rola:'pracownik'})
  assert.equal(await status(s,'demo',{konto:'s1'}),200,'drugie członkostwo nie blokuje logowania')
})

test('wiele sesji jednego konta: zmiana dostępu zamyka wszystkie poza wykonującą',async t=>{
  const {s}=await swiat(t)
  const a=await s.zaloguj('b2','bm','zawodnik'),b=await s.zaloguj('b2','bm','zawodnik')
  const trener=await s.zaloguj('demo','bm','trener'),drugi=await s.zaloguj('demo','bm','trener')
  await s.ok('raportSerii',{cel:'b2'},trener)
  await s.ok('zgoda',{tak:false},a)
  assert.equal(await status(s,'wlasne',{},a),200,'sesja, która cofnęła zgodę, działa dalej')
  assert.equal(await status(s,'wlasne',{},b),401,'druga karta zawodnika wymaga ponownego logowania')
  for(const id of [trener,drugi])assert.equal(await status(s,'raportSerii',{cel:'b2'},id),401)
  const nowy=await s.zaloguj('demo','bm','trener')
  assert.equal(await status(s,'raportSerii',{cel:'b2'},nowy),403)
  assert.equal(await status(s,'decyzjePlanu',{cel:'b2'},nowy),403)
  const h=(await s.ok('genesis',{typ:'zgody'},a)).historia
  assert.deepEqual(h.map(z=>[z.zakres,z.stan]),[['plan','udzielona'],['plan','cofnieta'],['treningi','udzielona'],['treningi','cofnieta']])
  await s.ok('zgoda',{tak:true},a)
  await s.ok('zgoda',{tak:true},a)
  assert.equal((await s.ok('genesis',{typ:'zgody'},a)).historia.length,6,'powtórzona zgoda nie tworzy wersji')
  assert.equal(await status(s,'raportSerii',{cel:'b2'},await s.zaloguj('demo','bm','trener')),200)
})

test('zakres zgody w Genesis obowiązuje w One: plan bez treningów i odwrotnie',async t=>{
  const {s}=await swiat(t)
  const b2=await s.zaloguj('b2','bm','zawodnik')
  await s.ok('genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['plan'],klucz:'c1'},b2)
  const trener=await s.zaloguj('demo','bm','trener')
  assert.equal(await status(s,'raportSerii',{cel:'b2'},trener),200)
  assert.equal(await status(s,'decyzjePlanu',{cel:'b2'},trener),403)
  assert.deepEqual(await s.ok('genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['plan'],klucz:'c1'},b2),{powtorzenie:true,zdarzenia:0})
  assert.equal(await status(s,'genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['treningi'],klucz:'c1'},b2),409)
  assert.equal(await status(s,'genesis',{typ:'udziel',odbiorca:'solo',zakresy:['plan'],klucz:'u1'},b2),403,'zgoda tylko dla własnego trenera')
  const doP=(await s.ok('genesis',{typ:'zgody'},b2)).doPotwierdzenia
  assert.deepEqual(doP.map(x=>x.zakres),['odczucia','tetno','wizyty','zywienie'])
  await s.ok('genesis',{typ:'udziel',odbiorca:'demo',zakresy:['tetno'],klucz:'u2'},b2)
  assert.equal(await status(s,'wlasne',{},b2),200)
  assert.equal(await status(s,'raportSerii',{cel:'b2'},trener),401,'każda zmiana zgody unieważnia sesję trenera')
})

test('zawieszenie, odejście, zmiana trenera i odwołanie przez właściciela',async t=>{
  const {s,g}=await swiat(t)
  let b2=await s.zaloguj('b2','bm','zawodnik')
  g.zawiesKonto('op2',{id:'b2',powod:'weryfikacja'})
  assert.equal(await status(s,'wlasne',{},b2),401)
  assert.equal(await status(s,'heritage',{typ:'stan'},b2),401,'Heritage dzieli sesję i pada razem z nią')
  assert.equal(await status(s,'demo',{konto:'b2'}),403)
  g.przywrocKonto('op2',{id:'b2'})
  b2=await s.zaloguj('b2','bm','zawodnik')
  g.nadajRole('demo',{org:'bm',konto:'solo',rola:'trener'})
  const stary=await s.zaloguj('demo','bm','trener')
  g.zmienTrenera('demo',{org:'bm',zawodnik:'b2',z:'demo',na:'solo'})
  for(const id of [b2,stary])assert.equal(await status(s,'kontekst',{},id),401)
  assert.equal(await status(s,'raportSerii',{cel:'b2'},await s.zaloguj('demo','bm','trener')),403)
  b2=await s.zaloguj('b2','bm','zawodnik')
  assert.deepEqual((await s.ok('genesis',{typ:'zgody'},b2)).trenerzy,['solo'])
  assert.deepEqual(await s.ok('genesis',{typ:'opusc',klucz:'o1'},b2),{powtorzenie:false,zdarzenia:2})
  assert.equal(await status(s,'wlasne',{},b2),401)
  assert.equal(await status(s,'demo',{konto:'b2'}),403,'po odejściu z jedynej organizacji konto nie ma gdzie wejść')
  const wl=await s.zaloguj('demo','bm','wlasciciel'),rec=await s.zaloguj('recepcja','bm','pracownik')
  await s.ok('odwolaj',{konto:'recepcja'},wl)
  assert.equal(await status(s,'studio',{},rec),401)
  assert.deepEqual(g.kontekst('recepcja').role,[])
  assert.deepEqual(g.historiaCzlonkostwa(SYSTEM,{org:'bm',konto:'recepcja'}).at(-1).powod,'odwołanie dostępu w One')
  assert.equal(await status(s,'przywrocDemo',{konto:'recepcja'},wl),403)
  assert.equal(await status(s,'studio',{},wl),200,'właściciel zachowuje sesję po własnej operacji')
  assert.equal(await status(s,'genesis',{typ:'opusc',klucz:'o2'},wl),409,'ostatni właściciel nie odchodzi')
  assert.deepEqual((await s.ok('genesis',{typ:'historia'},wl)).map(h=>h.rola).sort(),['trener','wlasciciel','zawodnik'])
})

test('operacje ochronne Heritage działają przy nierozstrzygniętym imporcie One i po restarcie',async t=>{
  const {s}=await swiat(t)
  let b2=await s.zaloguj('b2','bm','zawodnik'),demo=await s.zaloguj('demo','bm','zawodnik')
  for(const id of [b2,demo]){
    await s.ok('importuj',{},id)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},id)
    await s.her(id,{typ:'profil',nazwa:'Start',widok:'publiczny',klucz:'p'})
  }
  await s.her(b2,{typ:'post',tresc:'Pierwszy wpis',widok:'publiczny',klucz:'w1'})
  const wpis=(await s.her(demo,{typ:'stan'})).wpisy[0]
  await s.ok('rozstrzygnij',{wersja:2,decyzja:'osobny'},b2).catch(()=>{})
  const s1=await s.zaloguj('s1','klub','zawodnik')
  await s.ok('importuj',{},s1)
  assert.equal(await status(s,'heritage',{typ:'sport'},s1),409,'odznaki czekają na decyzję o imporcie')
  for(const q of [{typ:'profil',nazwa:'Cicho',widok:'prywatny',klucz:'p2'},{typ:'stan'},{typ:'skrzynka'}]){
    assert.equal(await status(s,'heritage',q,s1),200,q.typ+' działa mimo oczekującego importu')
  }
  await s.her(b2,{typ:'blok',id:'demo',klucz:'b1'})
  await s.her(b2,{typ:'cofnij',id:wpis.id,klucz:'c1'})
  assert.equal((await s.her(demo,{typ:'stan'})).wpisy.length,0)
  await s.stop()
  await s.start(zasiej)
  b2=await s.zaloguj('b2','bm','zawodnik')
  demo=await s.zaloguj('demo','bm','zawodnik')
  assert.equal((await s.her(b2,{typ:'stan'})).wpisy.find(w=>w.id===wpis.id).widok,'prywatny')
  assert.ok(!(await s.her(demo,{typ:'stan'})).osoby.some(o=>o.id==='b2'),'blokada przetrwała restart')
  assert.equal(await status(s,'heritage',{typ:'przelicz',id:'x',klucz:'q'},b2)>=400,true)
})

test('adapter autoryzacji Heritage: porty dostają tożsamość i prawa wyłącznie z Genesis',t=>{
  const g=genesis()
  t.after(()=>g.zamknij())
  zasiej(g)
  const teraz=Date.parse('2026-12-21T12:00:00Z')
  const sesje=new Map()
  const login=(konto,org)=>{const id='s'+sesje.size;sesje.set(id,{konto,org,rewizja:g.kontekst(konto).rewizja,wygasa:teraz+1000});return id}
  const auth=autoryzacjaHeritage(g,{sesja:id=>sesje.get(id),zegar:()=>teraz})
  const db=new DatabaseSync(':memory:')
  const bieg={zatwierdzona:true,id:'a',wersja:1,utc:teraz-1000,metry:5000,typ:'Spokojny',aktywna:true,zrodlo:'gps'}
  const port=portAktywnosci(db,{zegar:()=>teraz,autoryzuj:auth.aktywnosci,
    pobierz:k=>({org:k.org,konto:k.konto,zakres:k.zakres,kompletna:true,wersja:1,zmiany:[{...bieg,org:k.org,konto:k.konto}]})})
  const grupa=spolecznosc(db,{zegar:()=>teraz,logi:(org,kto,zakres,podmiot)=>port(podmiot.sesja,zakres).zmiany})
  const tablica=bramaSpolecznosci(grupa,auth.spolecznosc)
  const b2=login('b2','bm'),trener=login('solo','klub'),obcy=login('b2','fit')
  assert.deepEqual([port(b2,'sport').org,port(b2,'sport').konto],['bm','b2'])
  assert.throws(()=>port(trener,'sport'),{kod:403},'konto bez roli zawodnika nie ma praw Heritage')
  assert.throws(()=>port(obcy,'sport'),{kod:403},'organizacja z sesji musi być członkostwem w Genesis')
  assert.throws(()=>port('brak','sport'),{kod:403})
  tablica(b2,{typ:'profil',nazwa:'Basia',widok:'publiczny',klucz:'p'})
  assert.equal(tablica(b2,{typ:'stan'}).kto,'b2')
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']})
  assert.throws(()=>tablica(b2,{typ:'stan'}),{kod:403},'stara rewizja Genesis odcina społeczność')
  assert.throws(()=>port(b2,'sport'),{kod:403})
  const nowa=login('b2','bm')
  assert.equal(tablica(nowa,{typ:'stan'}).kto,'b2')
  sesje.get(nowa).wygasa=teraz
  assert.throws(()=>tablica(nowa,{typ:'stan'}),{kod:403},'wygasła sesja')
  const jeszcze=login('b2','bm')
  g.opuscOrganizacje('b2',{org:'bm'})
  assert.throws(()=>tablica(login('b2','bm'),{typ:'stan'}),{kod:403},'po odejściu z organizacji')
  assert.throws(()=>port(jeszcze,'sport'),{kod:403})
  g.nadajRole('demo',{org:'bm',konto:'b2',rola:'zawodnik'})
  g.zawiesKonto('op2',{id:'b2',powod:'weryfikacja'})
  assert.throws(()=>port(login('b2','bm'),'sport'),{kod:403},'zawieszone konto')
})
