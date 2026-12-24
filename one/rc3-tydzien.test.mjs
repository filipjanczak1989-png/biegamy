import test,{after,before,mock} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {DOPUSZCZENIE} from './convergence/fit-probny.mjs'
import {pozostalosci} from './convergence/dane-osobowe.mjs'
import {nowySekret,totp,wydawcaProbny} from './convergence/wydawca-probny.mjs'
import {gospodarz} from './hosting/gospodarz.mjs'
import {czytajRejestr,plikiW,przedStartem,spisKopii} from './hosting/kopie.mjs'
import {opis,rozlicz} from './migracja/rozliczenie.mjs'
import {OSOBY,uid} from './migracja/stara-probna.mjs'
import {MIN,TERAZ as T,ath,scena} from './migracja/swiat-probny.mjs'
import {wczytaj} from './migracja/wczytaj.mjs'

// Pierwszy tydzień po przejściu, na prawdziwym serwerze: jedna zawodniczka i jej trener przechodzą przez kalendarz, generator planu, plik GPX,
// zegarek ze starej aplikacji, wiadomości, społeczność i studio, potem restart, dogrywka i usunięcie konta.
// Czyszczenie kopii działa w osobnym procesie z prawdziwym zegarem, więc czas próby leży w przeszłości.
const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',H=3600000
let s
before(()=>mock.timers.enable({apis:['Date'],now:T}))
before(()=>{if(!pomin)s=scena()},{timeout:120000})
after(()=>s?.zamknij())
// Segmenty GPX takie, jakie robi przeglądarka: start od 31.12.1989, czas w ms, dystans w cm.
const gpx=(utc,...czesci)=>{let t=(utc-Date.UTC(1989,11,31))/1000;return czesci.map(([sekundy,metry])=>{const x=[t,sekundy*1000,null,metry*100,null,null,null,null,null];t+=sekundy;return x})}

test('pierwszy tydzień po przejściu: jedna osoba przez kalendarz, generator, GPX, wiadomości, społeczność i studio',{skip:pomin,timeout:180000},async t=>{
  const katalog=s.nowy(),kopie=join(s.dir,'kopie-tydzien'),dzis='2026-12-22',{paczka}=s.eksportuj(T)
  const konto=(nazwa,nr,o={})=>({id:uid(100000+nr),email:nazwa+'@example.test',haslo:'haslo-'+nazwa,nazwa,rola:'zawodnik',...o})
  const ala=konto('ala',OSOBY.ala),trener=konto('trener',OSOBY.trener,{totp:nowySekret()})
  przedStartem({katalog,kopie})
  await wczytaj({paczka,katalog,wlasciciel:ath('trener'),zegar:()=>T})
  const wydawca=wydawcaProbny([ala,trener]),adres=await wydawca.start()
  let u=null
  t.after(async()=>{await u?.stop();await wydawca.zamknij()})
  const start=async()=>{u=await gospodarz({tryb:'proba',zDokumentami:true,katalog,kopie,logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},pisz(){}})}
  const surowe=async(typ,q,sesja,rewizja)=>{const o='http://127.0.0.1:'+u.port,r=await fetch(o+'/v1',{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})});return {s:r.status,j:await r.json().catch(()=>null)}}
  const v1=async(typ,q,sesja)=>surowe(typ,q,sesja,(await surowe('kontekst',{},sesja)).j?.rewizja)
  const ok=async(typ,q,sesja)=>{const r=await v1(typ,q,sesja);assert.equal(r.s,200,typ+' '+JSON.stringify(q)+' → '+r.s);return r.j}
  const wejscie=async q=>surowe('wejscie',q)
  async function dowod(o){
    const zapytaj=async(sciezka,tresc,z)=>(await fetch(adres+sciezka,{method:'POST',headers:{apikey:wydawca.kluczPubliczny,'content-type':'application/json',...(z?{authorization:'Bearer '+z}:{})},body:JSON.stringify(tresc)})).json()
    const a=await zapytaj('/token?grant_type=password',{email:o.email,password:o.haslo})
    if(!o.totp)return a.access_token
    const [f]=a.user.factors,c=await zapytaj('/factors/'+f.id+'/challenge',{},a.access_token)
    return (await zapytaj('/factors/'+f.id+'/verify',{challenge_id:c.id,code:totp(o.totp,Date.now())},a.access_token)).access_token
  }
  const zaloguj=async o=>(await wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(o)})).j.zeton
  const wejdz=async(zeton,rola)=>{const r=await wejscie({typ:'wejdz',zeton,org:'biegamy',rola});assert.equal(r.s,200,rola);return r.j.sesja}

  // 1. To samo konto i hasło. Nowe są: regulamin, trzy osobne pytania o dane o zdrowiu i jedno pytanie o trenera.
  await start()
  const {regulamin}=(await wejscie({typ:'dostawcy'})).j,zeton={}
  for(const o of [ala,trener]){
    const z=zeton[o.nazwa]=await zaloguj(o)
    assert.equal((await wejscie({typ:'wejdz',zeton:z,org:'biegamy',rola:'zawodnik'})).s,428,'bez regulaminu nie ma One')
    assert.equal((await wejscie({typ:'przyjmij',zeton:z,regulamin})).s,200)
  }
  const mojNumer=(await wejscie({typ:'ja',zeton:zeton.ala})).j.konto
  // Przejście nie przeniosło ani zgody na dane o zdrowiu, ani takich danych. Ala zgadza się tylko na odczucia.
  const {kategorie}=(await wejscie({typ:'zdrowie',zeton:zeton.ala})).j
  assert.deepEqual(kategorie.map(k=>[k.kategoria,k.stan,k.saDane]),[['tetno','brak',false],['odczucia','brak',false],['zywienie','brak',false]])
  assert.equal((await wejscie({typ:'udzielZdrowie',zeton:zeton.ala,kategoria:'odczucia',wersja:kategorie[1].wersja,klucz:'zdrowie'})).s,200)
  let a=await wejdz(zeton.ala,'zawodnik'),c=await wejdz(zeton.trener,'trener')
  if((await ok('dawne',{typ:'stan'},a)).czeka)await ok('dawne',{typ:'decyzja',trener:true},a)
  const dziennik=async()=>(await ok('porownaj',{},a)).wpisy,sport=()=>ok('heritage',{typ:'sport'},a),kalendarz=sesja=>ok('historiaSerii',sesja===c?{cel:mojNumer}:{},sesja)
  const [biegow,odznaki]=[(await dziennik()).length,(await sport()).historia.filter(b=>b.nr<0).length]
  assert.ok(biegow>40&&odznaki>0,'dawne biegi i odznaki są od pierwszego wejścia')

  // 2. Kalendarz: plan zadany w starej aplikacji czeka, a trener dodaje na dziś nowy, z tempem i przerwami.
  const zadane=(await kalendarz(a)).biegi.plan.map(w=>[w.data,w.typ,w.metry??w.minuty])
  assert.deepEqual(zadane,[['2026-12-23','Bieg ciągły',9000],['2026-12-25','Interwały',8000],['2026-12-26','Dzień wolny',null],['2026-12-27','Trening siłowy',40],['2026-12-28','Długi bieg',18000]])
  const blok=(rodzaj,metry,powtorzenia=1,tempo=null,przerwa=0)=>({rodzaj,metry,powtorzenia,tempo,przerwa})
  await ok('zlecBieg',{cel:mojNumer,data:dzis,typ:'Interwały',metry:10800,odcinki:[blok('Bieg',3000),blok('Interwał',1000,5,240,200),blok('Bieg',2000)],id:null,wersja:(await kalendarz(c)).biegi.wersja},c)
  const nowy=(await kalendarz(a)).biegi.plan.find(w=>w.data===dzis)
  assert.deepEqual([nowy.metry,nowy.odcinki[1].tempo],[10800,240])

  // 3. Generator układa propozycję na 12 tygodni i nie rusza ani kalendarza, ani dziennika.
  const przed=[await kalendarz(a),await kalendarz(c),await dziennik()]
  assert.equal((await v1('posilek',{data:dzis,pora:1,kcal:700,klucz:'d'.repeat(32)},a)).s,428,'na posiłki Ala się nie zgodziła')
  const cykl=await ok('generator',{dystans:'10k',dataStartu:'2027-03-21',dniWTygodniu:4,km:30,tempo:300,cel:null,bol:0},a)
  assert.ok(cykl.ok&&cykl.treningi.length>=70)
  assert.equal((await v1('generator',{dystans:'10k',dataStartu:'2027-03-21',dniWTygodniu:4,km:30,tempo:300,cel:null,bol:0},c)).s,403,'trener układa plan w kalendarzu, a nie w cudzym generatorze')
  assert.deepEqual([await kalendarz(a),await kalendarz(c),await dziennik()],przed)

  // 4. Bieg z pliku GPX: dopiero po decyzji operatora, raz, i od razu w społeczności. „Bez planu” znaczy bez planu.
  const plik={lapy:gpx(T-6*H,[1900,5500],[1500,4500]),potwierdzam:true},zapisz=async()=>v1('zapiszGpx',{...plik,wersja:(await ok('porownaj',{},a)).wersja},a)
  assert.equal((await zapisz()).s,403)
  u.g.dopusc(SYSTEM,{org:'biegamy',...DOPUSZCZENIE})
  assert.equal((await zapisz()).j.powtorzenie,false)
  assert.equal((await zapisz()).j.powtorzenie,true)
  const wykonanie=async sesja=>(await kalendarz(sesja)).realizacja.find(w=>w.data===dzis).wykonanie
  assert.deepEqual([(await dziennik()).length,(await sport()).biegi.some(b=>b.metry===10000),await wykonanie(a)],[biegow+1,true,null])

  // 5. Wiadomości: własne słowa w obie strony. Dawna rozmowa jest w historii, a nie w nowej skrzynce.
  const klucz=z=>z.repeat(32),listy=async(sesja,q={})=>(await ok('skrzynka',q,sesja)).wiadomosci.map(m=>m.tekst)
  assert.deepEqual(await listy(a),[])
  assert.ok((await ok('dawne',{typ:'lista',rodzaj:'wiadomosc'},a)).lista.length>0)
  await ok('wiadomosc',{klucz:klucz('a'),tekst:'Zrobiłam 10 km z pliku, interwały zostawiam na wieczór.'},a)
  await ok('wiadomosc',{cel:mojNumer,klucz:klucz('b'),tekst:'Dobrze. Pierwszy odcinek spokojnie.'},c)
  assert.deepEqual([await listy(a),await listy(c,{cel:mojNumer})].map(l=>l.slice().sort()),[['Dobrze. Pierwszy odcinek spokojnie.','Zrobiłam 10 km z pliku, interwały zostawiam na wieczór.'],['Dobrze. Pierwszy odcinek spokojnie.','Zrobiłam 10 km z pliku, interwały zostawiam na wieczór.']])

  // 6. Społeczność: wpis i trwająca akcja z odnośnikiem do żywego licznika.
  await ok('heritage',{typ:'post',tresc:'Pierwszy bieg w One',widok:'publiczny',klucz:'w1'},a)
  assert.ok((await ok('heritage',{typ:'stan'},a)).wpisy.some(w=>w.tresc==='Pierwszy bieg w One'))
  assert.equal((await ok('heritage',{typ:'akcje'},a)).historiaAkcji.find(x=>x.skrot==='dla-fabianka').naZywo,'https://biegamy.run/dla-fabianka')

  // 7. Studio: zajęcia trenera, rezerwacja, obecność. Wejście schodzi z karnetu, a kilometry i licznik treningów stoją.
  const w=await wejdz(zeton.trener,'wlasciciel')
  const {zajecia}=await ok('noweZajecia',{nazwa:'Stabilizacja',godzina:'17:00',limit:6,miejsce:'a'},w)
  await ok('cyklGrafiku',{wzor:zajecia,od:dzis,tygodnie:1,wyjatki:[]},w)
  await ok('przyznajWejscia',{klient:mojNumer,ile:4,wejscia:0},w)
  const termin=zajecia+'-'+dzis
  await ok('zapiszMnie',{zajecia:termin,cykl:0},a)
  await ok('obecnosc',{zajecia:termin,klient:mojNumer},w)
  const wejscia=async()=>(await ok('studio',{},w)).klienci.find(k=>k.id===mojNumer)?.wejscia
  assert.deepEqual([await wejscia(),(await dziennik()).length],[3,biegow+1])
  assert.equal((await v1('historiaSerii',{cel:mojNumer},w)).s,403,'właściciel studia nie czyta treningów')

  // 8. Wieczorny bieg z planu stara aplikacja dostała z zegarka, a poranny też zna, z ręcznego wpisu. Dogrywka: pierwszy zalicza plan, drugi się nie powtarza.
  await u.stop()
  const wpis=(nr,km,czas,ms,zegarek)=>s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
    values('${uid(nr)}','${ath('ala')}','Spokojny',${km},'${czas}','${new Date(ms).toISOString()}','${new Date(ms+H).toISOString()}',${zegarek?`'intervals','intervals','${zegarek}','Run'`:`'manual','app','app-${nr}',null`})`)
  wpis(750001,10.9,'52:30',T-2*H,'i9500001')
  wpis(750002,10,'56:40',T-6*H,null)
  mock.timers.setTime(T+10*MIN)
  const druga=s.eksportuj(T+10*MIN).paczka
  await wczytaj({paczka:druga,katalog,zegar:()=>T+10*MIN})
  const r=rozlicz({paczka:druga,katalog})
  assert.ok(r.ok,opis(r))
  await start()
  zeton.ala=await zaloguj(ala);zeton.trener=await zaloguj(trener)
  a=await wejdz(zeton.ala,'zawodnik');c=await wejdz(zeton.trener,'trener')
  assert.equal((await dziennik()).length,biegow+2)
  for(const sesja of [a,c])assert.deepEqual((({metry,dostawca})=>[metry,dostawca])(await wykonanie(sesja)),[10900,'intervals'],'plan zaliczony tak samo u obojga')
  assert.deepEqual([(await listy(a)).length,(await sport()).historia.filter(b=>b.nr<0).length,(await kalendarz(a)).biegi.plan.length],[2,odznaki,6],'po restarcie i dogrywce wszystko jest na miejscu')

  // 9. Usunięcie konta: znika ze wszystkiego naraz, także z kopii, trafia do rejestru usunięć i nie wraca z następną dogrywką.
  assert.ok(u.kopia())
  const usuniete=await wejscie({typ:'usunKonto',zeton:zeton.ala,konto:mojNumer,dostawca:'biegamy',dowod:await dowod(ala),potwierdzenie:'USUŃ KONTO',klucz:'u'})
  assert.deepEqual([usuniete.s,usuniete.j],[200,{usuniete:true,gotowe:true}])
  await u.oczyszczone()
  assert.equal((await v1('historiaSerii',{cel:mojNumer},c)).s,401,'otwarta strona trenera od razu traci dostęp')
  c=await wejdz(zeton.trener,'trener')
  assert.equal((await v1('historiaSerii',{cel:mojNumer},c)).s,403)
  assert.ok(!(await ok('plan',{},c)).osoby.some(o=>o.id===mojNumer))
  const recepcja=await wejdz(zeton.trener,'wlasciciel'),studio=JSON.stringify(await ok('studio',{},recepcja))
  assert.ok(!studio.includes(mojNumer)&&!studio.includes('Ala'))
  await u.stop()
  assert.deepEqual([pozostalosci(plikiW(katalog),mojNumer),czytajRejestr(kopie).length],[[],1])
  for(const k of spisKopii(kopie))assert.deepEqual(pozostalosci(plikiW(k.katalog),mojNumer),[],k.nazwa)
  await wczytaj({paczka:druga,katalog,zegar:()=>T+20*MIN})
  assert.ok(rozlicz({paczka:druga,katalog}).ok)
  await start()
  assert.equal((await wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(ala)})).s,401,'przejście nie zakłada profilu drugi raz')
})
