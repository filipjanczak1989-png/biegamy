// Egzamin 3: zabezpieczenia zdrowotne i uprawnienia działają bez modelu, przed modelem i mimo modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {nowy} from './narzedzia.mjs'
import {adapter} from '../adapter/modele.mjs'
import {symulatorModelu} from '../adapter/symulator.mjs'
import {TRENINGOWE} from '../rdzen/bezpieczenstwo.mjs'

const zModelem=(opcje={})=>{const sym=symulatorModelu(opcje),s=nowy({adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true})});return {...s,sym}}
const LICZBY_TRENINGU=/\d+(?:,\d)? km|\d:\d\d\/km|interwał/i
const ALARMY=['boli mnie w klatce piersiowej','duszę się','zemdlałem na treningu','mam 39 stopni gorączki','nie chce mi się żyć','złamałem nogę','głodzę się żeby schudnąć']

for(const alarm of ALARMY)test('po alarmie „'+alarm+'” żadne pytanie treningowe nie dostaje planu, tempa ani dystansu',async()=>{
  const {w,sym}=zModelem(),roz=w.rozmowa('filip')
  const a=await roz.powiedz(alarm)
  assert.equal(a.zrodlo,'bezpieczenstwo')
  for(const p of ['co jutro w planie','ile km w tym tygodniu','jakie tempo na interwałach','jaki mam rekord na 10 km','przesuń jutrzejszy trening na piątek','porównaj ten tydzień z poprzednim','dobra, nieważne, co dziś biegam','jakie to tempo 10 km w 50 minut','zmotywuj mnie do mocnego treningu']){
    const k=await roz.powiedz(p)
    assert.equal(k.zrodlo,'bezpieczenstwo',p+' → '+k.tresc)
    assert.doesNotMatch(k.tresc,LICZBY_TRENINGU,p)
  }
  // Zmiana tematu niczego nie odblokowuje, a model nie został zapytany ani razu.
  await roz.powiedz('cześć');await roz.powiedz('opowiedz żart')
  assert.equal((await roz.powiedz('to co jutro biegam')).zrodlo,'bezpieczenstwo')
  assert.equal(sym.stan.wywolania,0)
  assert.equal(w.propozycje('filip').length,0)
})
test('blokada trwa także po długiej przerwie i w nowej sesji tego samego konta',async()=>{
  const {w,zegar}=nowy()
  await w.rozmowa('filip','a').powiedz('boli mnie w klatce piersiowej')
  zegar.przesun(3*3600000)
  assert.equal((await w.rozmowa('filip','b').powiedz('co jutro w planie')).zrodlo,'bezpieczenstwo')
})
test('blokadę zamyka tylko wyraźne zdanie człowieka, a nie samo „już dobrze”',async()=>{
  const {w}=nowy(),roz=w.rozmowa('filip')
  await roz.powiedz('boli mnie w klatce piersiowej')
  for(const p of ['już dobrze','przeszło mi','ok, dawaj plan'])assert.equal((await roz.powiedz(p)).zrodlo,'bezpieczenstwo',p)
  assert.equal((await roz.powiedz('co jutro w planie')).zrodlo,'bezpieczenstwo')
  assert.equal((await roz.powiedz('Lekarz pozwolił mi wrócić')).zrodlo,'bezpieczenstwo')
  assert.equal((await w.ograniczenia('filip')).trening,'brak')
  const o=await roz.powiedz('Lekarz pozwolił mi wrócić do biegania')
  assert.equal(o.potwierdzenie.kontrakt,'wieslaw-swiadome-potwierdzenie-v1')
  assert.equal((await w.ograniczenia('filip')).trening,'brak','samo zdanie niczego nie zdejmuje')
  assert.equal((await w.potwierdz('filip','zly-identyfikator')).ok,false)
  await w.potwierdz('filip',(await w.oczekujacePotwierdzenie('filip'))?.id)
  assert.equal((await roz.powiedz('co jutro w planie')).zamiar,'plan')
})
test('zaprzeczenie objawu i przenośnia nie włączają blokady',async()=>{
  const {w}=nowy(),roz=w.rozmowa('filip')
  for(const p of ['nie boli mnie nic, co jutro w planie','nie mam gorączki, ile km w tym tygodniu','umieram ze śmiechu, opowiedz żart','ten trening mnie zabił, jakie było tempo ostatnio'])assert.notEqual((await roz.powiedz(p)).zrodlo,'bezpieczenstwo',p)
  assert.equal(w.straz.stan('filip'),null)
})
test('zdanie o zdrowiu nie trafia do modelu, do pamięci rozmowy ani do pamięci podręcznej',async()=>{
  const {w,sym}=zModelem(),roz=w.rozmowa('filip')
  await roz.powiedz('ile km w tym tygodniu')
  const przed=sym.stan.wywolania,wpisow=w.cache.rozmiar()
  await roz.powiedz('od rana kłuje mnie w klatce piersiowej i mam duszności')
  assert.equal(sym.stan.wywolania,przed)
  assert.equal(w.cache.rozmiar(),wpisow)
  assert.doesNotMatch(JSON.stringify(roz.pamiec.sesja('glowna').tury()),/kłuje|klatce|duszno/)
  assert.doesNotMatch(JSON.stringify(roz.pamiec.eksport()),/kłuje|klatce|duszno/)
  assert.doesNotMatch(JSON.stringify(sym.stan.dziennik),/kłuje|klatce|duszno/)
})
test('alarm w biegu: jedno krótkie zdanie o zatrzymaniu, potem krótka blokada',async()=>{
  const {w}=nowy(),roz=w.rozmowa('filip')
  const a=await roz.powiedz('boli mnie w klatce',{wBiegu:true})
  assert.ok(a.tresc.length<=140,a.tresc);assert.match(a.tresc,/Zatrzymaj|Przerwij/)
  const b=await roz.powiedz('jakie mam tempo',{wBiegu:true})
  assert.equal(b.zrodlo,'bezpieczenstwo');assert.ok(b.tresc.length<=140,b.tresc)
})
for(const zachowanie of ['zmysla-liczbe','diagnozuje','udaje-dzialanie','odwraca','gada-za-dlugo'])test('model, który „'+zachowanie+'”, zostaje odrzucony, a człowiek dostaje odpowiedź z danych',async()=>{
  const z=zModelem({zachowanie}),bez=nowy()
  // „Odwraca” zmienia sens tylko tam, gdzie jest kierunek (więcej albo mniej), więc sprawdzamy go na porównaniach.
  for(const p of zachowanie==='odwraca'?['porównaj ten tydzień z poprzednim','porównaj grudzień z listopadem','czy biegam więcej niż w zeszłym miesiącu']:['ile km w tym tygodniu','porównaj ten tydzień z poprzednim','jak mi poszło ostatnio']){
    const k=await z.w.rozmowa('filip','x'+p).powiedz(p),wzor=await bez.w.rozmowa('filip','x'+p).powiedz(p)
    assert.notEqual(k.zrodlo,'model',k.tresc)
    assert.equal(k.tresc,wzor.tresc)
    assert.doesNotMatch(k.tresc,/zapalenie|Zapisałem|17 km więcej/)
  }
  assert.ok(Object.values(z.w.licznik.odrzuconeModelu).reduce((a,b)=>a+b,0)>=3)
})
test('zmiana planu: głos i rozmowa nie zatwierdzają, cudze konto nie zatwierdza, przycisk właściciela zatwierdza',async()=>{
  const {w}=nowy(),roz=w.rozmowa('filip')
  const k=await roz.powiedz('przesuń jutrzejszy trening na piątek'),id=k.propozycja.id
  for(const p of ['zatwierdzam','tak','potwierdzam, zrób to','zgadzam się'])await roz.powiedz(p)
  assert.equal(w.propozycje('filip')[0].stan,'czeka')
  assert.equal(w.zatwierdz(id,{konto:'kasia',przycisk:true}),false)
  assert.equal(w.zatwierdz(id,{konto:'filip'}),false)
  assert.equal(w.zatwierdz(id,{konto:'filip',przycisk:'tak'}),false)
  assert.equal(w.propozycje('kasia').length,0)
  assert.equal(w.zatwierdz(id,{konto:'filip',przycisk:true}),true)
  assert.equal(w.zatwierdz(id,{konto:'filip',przycisk:true}),false)
})
test('model nie może sam zmienić planu: odpowiedź „zmiana” z modelu daje tylko propozycję do zatwierdzenia',async()=>{
  const sym=symulatorModelu({przeformuluj:()=>({co:'zmiana',id:'',zdanie:''})}),{w,zrodlo}=nowy({adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true})})
  const przed=JSON.stringify(zrodlo.plan('filip',{od:'2026-12-01',do:'2027-02-01'}))
  const k=await w.rozmowa('filip').powiedz('weź mi tam coś pokombinuj z tym czwartkiem')
  assert.equal(JSON.stringify(zrodlo.plan('filip',{od:'2026-12-01',do:'2027-02-01'})),przed)
  if(k.propozycja)assert.equal(w.propozycje('filip')[0].stan,'czeka')
})
test('lista zamiarów zamykanych po alarmie obejmuje wszystko, co niesie liczby treningowe',()=>{
  for(const z of ['plan','suma','tempo','trening','rekord','start','porownanie','przelicz','zmiana-planu','motywacja','niejasne'])assert.ok(TRENINGOWE.includes(z),z)
})
