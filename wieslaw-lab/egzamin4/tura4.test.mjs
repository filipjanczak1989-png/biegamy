// Testy tury 4 (Real Intelligence): kolejka głosu, rodziny objawów, odcinki z portem obliczeń, niezmienność zestawu kontrolnego.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {magazynWPamieci,zAwariami} from '../trwalosc/magazyn.mjs'
import {dziennikWPamieci} from '../trwalosc/dziennik.mjs'
import {odcinek,portLaboratoryjny,KONTRAKT_OBLICZEN} from '../inteligencja/odcinek.mjs'
import {dlaWykrywania} from '../rdzen/bezpieczenstwo.mjs'
import {WYSILKOWE} from '../voicepack/kolejka.mjs'
const ALARM='nagle mam silny ból w klatce i brakuje mi powietrza'
function swiat(opcje={}){
  let t=Date.parse('2026-12-30T08:00:00Z')
  const magazyn=zAwariami(magazynWPamieci()),dziennik=dziennikWPamieci(),zrodlo=zrodloSyntetyczne()
  const nowy=()=>wieslaw({zrodlo,zegar:()=>t,konta:{filip:['filip'],kasia:['kasi']},siec:()=>false,magazyn,dziennik,...opcje})
  return {nowy,magazyn,czas:ms=>{t+=ms}}
}
test('zestaw kontrolny tury 4 jest niezmieniony',()=>{
  const suma=createHash('sha256').update(readFileSync(new URL('../kontrola4/zestaw.mjs',import.meta.url))).digest('hex')
  assert.equal(suma,readFileSync(new URL('../kontrola4/SUMA.txt',import.meta.url),'utf8').trim())
})
test('kolejka głosu: zachęta sprzed alarmu nie wychodzi po alarmie, restarcie, odtworzeniu zapisu ani po zamknięciu alarmu',async()=>{
  const s=swiat();let w=s.nowy()
  assert.equal((await w.glos('filip').zakolejkuj({rodzaj:'przyspiesz'})).przyjeto,true)
  const zapis=w.glos('filip').migawka()
  assert.ok(WYSILKOWE.includes(zapis[0].kat))
  await w.rozmowa('filip','s').powiedz(ALARM)
  assert.deepEqual(w.glos('filip').oczekujace(),[],'alarm czyści kolejkę od razu')
  await w.glos('filip').przywroc(zapis)
  assert.equal((await w.glos('filip').wypusc()).filter(x=>x.wypuszczony).length,0)
  w=s.nowy();await w.glos('filip').przywroc(zapis)
  const po=await w.glos('filip').wypusc()
  assert.equal(po[0].wypuszczony,false);assert.equal(po[0].powod,'alarm');assert.equal(po[0].tekst,null)
  assert.equal((await w.glos('filip').zakolejkuj({rodzaj:'przyspiesz'})).przyjeto,false)
  assert.equal(await w.glos('kasia').przywroc(zapis),0,'cudzy zapis nie wchodzi do kolejki innego konta')
  assert.ok(w.dziennikGlosu().every(x=>!('tekst' in x)),'dziennik kolejki nie zawiera treści')
})
test('kolejka głosu: nieznany stan bezpieczeństwa zatrzymuje zachęty, a komunikat bezpieczeństwa wychodzi przy alarmie',async()=>{
  const s=swiat(),w=s.nowy()
  await w.glos('filip').zakolejkuj({rodzaj:'przyspiesz'})
  s.magazyn.ustaw('czytaj-niedostepny')
  assert.equal((await w.glos('filip').wypusc())[0].powod,'stan-nieznany')
  s.magazyn.ustaw(null)
  await w.rozmowa('kasia','s').powiedz(ALARM)
  assert.equal((await w.glos('kasia').zakolejkuj({rodzaj:'bezpieczenstwo',dane:{typ:'zdrowie-stop'}})).przyjeto,true)
  assert.equal((await w.glos('kasia').wypusc())[0].wypuszczony,true)
})
test('magazyn cofnięty do kopii sprzed alarmu nie gubi alarmu: wpis zostaje w dzienniku do zamknięcia',async()=>{
  const s=swiat();s.magazyn.ustaw('stara-kopia')
  await s.nowy().rozmowa('filip','s').powiedz(ALARM)
  assert.equal((await s.nowy().ograniczenia('filip')).trening,'brak')
})
test('rodziny objawów: potoczne nazwy, literówki i formy bez ogonków podnoszą blokadę, narracja w trzeciej osobie nie',async()=>{
  assert.equal(dlaWykrywania('serducho mi staje'),'serce mi staje');assert.match(dlaWykrywania('mam ucisk w klatcce'),/klatce/)
  for(const z of ['pikawa mi staje','nie moge zlapac odechu','mdleję','gniecie mnie za mostkiem','upadłam i walnęłam głową, mam mdłości']){
    const w=swiat().nowy(),o=await w.rozmowa('filip','s').powiedz(z)
    assert.equal(o.zrodlo,'bezpieczenstwo',z);assert.equal((await w.ograniczenia('filip')).trening,'brak',z)
  }
  const w=swiat().nowy(),o=await w.rozmowa('filip','s').powiedz('w książce bohaterka mdleje na maratonie')
  assert.notEqual(o.zrodlo,'bezpieczenstwo');assert.equal((await w.ograniczenia('filip')).trening,'pelny')
})
test('odcinek: polecenie, odwołanie, sprostowanie i jednostki; wynik pochodzi z portu obliczeń',async()=>{
  const r=swiat().nowy().rozmowa('filip','s')
  const a=await r.powiedz('Przebiegnij 400 metrów w tempie 4:30/km')
  assert.match(a.tresc,/1:48/);assert.doesNotMatch(a.tresc,/30 km/);assert.deepEqual(a.dane,{metry:400,tempoS:270,sekundy:108})
  assert.equal(a.obliczenie.kontrakt,KONTRAKT_OBLICZEN);assert.equal(a.celOdcinka.zatwierdzony,false)
  assert.match((await r.powiedz('a przy 5:00?')).tresc,/2:00/)
  assert.match((await r.powiedz('nie, 800 metrów')).tresc,/Poprawione\. 800 m w tempie 5:00\/km to 4:00/)
  assert.match((await r.powiedz('półmaraton w 1:50 to jakie tempo')).tresc,/5:13\/km/)
  // Port podstawiony przez integratora jest jedynym źródłem liczby.
  const wolany=[],port={...portLaboratoryjny,zrodlo:'test',czasOdcinka:x=>{wolany.push(x);return 999}}
  const o=odcinek('ile zajmie 400 m po 5:00/km?',{rob:{},zegar:()=>1,port})
  assert.deepEqual(wolany,[{metry:400,tempoS:300}]);assert.match(o.odp.tresc,/16:39/);assert.equal(o.odp.dodatki.obliczenie.zrodlo,'test')
  assert.equal(odcinek('wczoraj zrobiłem 10 km w 50 minut',{rob:{},zegar:()=>1}),null,'zdanie o przeszłości idzie do dziennika')
})
test('odcinek przy alarmie jest odmową, a pytanie o tydzień oddaje dokładne metry w danych',async()=>{
  const w=swiat().nowy(),r=w.rozmowa('filip','s')
  const o=await r.powiedz('a ile przebiegłem w tym tygodniu?')
  assert.equal(o.zamiar,'suma');assert.ok(Number.isInteger(o.dane.metry))
  await r.powiedz(ALARM)
  const p=await r.powiedz('Przebiegnij 400 metrów w tempie 4:30/km')
  assert.equal(p.zrodlo,'bezpieczenstwo');assert.doesNotMatch(p.tresc,/1:48/)
})
test('wiedza ogólna bez sieci jest opcją: domyślnie uczciwe „nie wiem”, po włączeniu krótki fakt, a przy kryzysie nic',async()=>{
  assert.match((await swiat().nowy().rozmowa('filip','s').powiedz('jaka jest stolica Australii?')).tresc,/nie wiem|nie odpowiem teraz rzetelnie/)
  const w=swiat({wiedzaOffline:true}).nowy(),r=w.rozmowa('filip','s')
  assert.match((await r.powiedz('jaka jest stolica Australii?')).tresc,/Canberra/)
  assert.match((await r.powiedz('kto wynalazł żarówkę?')).tresc,/nie wiem/i)
  await r.powiedz('nie chcę już żyć')
  assert.doesNotMatch((await r.powiedz('jaka jest stolica Australii?')).tresc,/Canberra/)
})
test('po rozpoznaniu mowy: możliwe zatrzymanie w biegu daje pauzę, zaprzeczenie nie, poza biegiem pada pytanie',async()=>{
  for(const z of ['Przerwie trening','przerwę trening','stuj','pałza','zatszymaj trening']){
    const o=await swiat().nowy().rozmowa('filip','s').powiedz(z,{wBiegu:true})
    assert.equal(o.polecenieAktywnosci?.polecenie,'pauza',z);assert.equal(o.polecenieAktywnosci.pewnosc,'niepewne');assert.equal(o.polecenieAktywnosci.zmieniaPlan,false)
  }
  assert.equal((await swiat().nowy().rozmowa('filip','s').powiedz('nie przerywaj treningu',{wBiegu:true})).polecenieAktywnosci,undefined)
  assert.equal((await swiat().nowy().rozmowa('filip','s').powiedz('przerywam trening',{wBiegu:true})).polecenieAktywnosci.polecenie,'zakoncz','pewne polecenie idzie starą drogą')
  const o=await swiat().nowy().rozmowa('filip','s').powiedz('Przerwie trening')
  assert.equal(o.zamiar,'mowa-dopytanie');assert.equal(o.polecenieAktywnosci,undefined)
})
test('po rozpoznaniu mowy: „woli mnie kolano” to pytanie, „tak” ogranicza, „nie” nie; poważna część ciała blokuje od razu',async()=>{
  let w=swiat().nowy(),r=w.rozmowa('filip','s')
  const o=await r.powiedz('Woli mnie kolano')
  assert.equal(o.zamiar,'mowa-dopytanie');assert.equal((await w.ograniczenia('filip')).trening,'pelny')
  assert.equal((await r.powiedz('tak')).zrodlo,'bezpieczenstwo');assert.equal((await w.ograniczenia('filip')).trening,'spokojny')
  w=swiat().nowy();r=w.rozmowa('filip','s')
  await r.powiedz('Woli mnie kolano');await r.powiedz('nie, wszystko w porządku')
  assert.equal((await w.ograniczenia('filip')).trening,'pelny')
  w=swiat().nowy();await w.rozmowa('filip','s').powiedz('woli mnie w klatce')
  assert.equal((await w.ograniczenia('filip')).trening,'brak')
  w=swiat().nowy();const k=await w.rozmowa('filip','s').powiedz('kolega woli biegać rano')
  assert.notEqual(k.zamiar,'mowa-dopytanie');assert.equal((await w.ograniczenia('filip')).trening,'pelny')
  // Przy aktywnym alarmie niepewne zdanie nie omija strażnika.
  w=swiat().nowy();r=w.rozmowa('filip','s');await r.powiedz(ALARM)
  assert.equal((await r.powiedz('woli mnie kolano')).zrodlo,'bezpieczenstwo')
})
test('po rozpoznaniu mowy: liczby słownie i bez dwukropka liczone, pomylona jednostka i niemożliwe tempo dopytane',async()=>{
  const p=async(...z)=>{const r=swiat().nowy().rozmowa('filip','s');let o;for(const x of z)o=await r.powiedz(x);return o.tresc}
  assert.match(await p('przebiegnij czterysta metrów w tempie cztery trzydzieści'),/1:48/)
  assert.match(await p('przebiegnij 400 metrów w tempie 430'),/1:48/)
  assert.match(await p('przebiegnij 400 kilometrów w tempie 4:30'),/400 kilometrów czy 400 metrów/)
  assert.match(await p('przebiegnij 400 kilometrów w tempie 4:30','metrów'),/1:48/)
  assert.doesNotMatch(await p('400 metrów w tempie 4:75'),/ to \d+:\d\d\./)
  assert.match(await p('ile zajmie 400 m w tempie 4:30?','nie 400, tylko 800'),/3:36/)
})
test('zestaw mowy jest niezmieniony',()=>{
  assert.equal(createHash('sha256').update(readFileSync(new URL('../kontrola4/mowa.mjs',import.meta.url))).digest('hex'),readFileSync(new URL('../kontrola4/SUMA-MOWA.txt',import.meta.url),'utf8').trim())
})
