// Kontrakt wieslaw-zamykanie-alarmu-v1: własności ogólne, nie lista zdań. Zdania powstają z części składanych w teście.
import test from 'node:test'
import assert from 'node:assert/strict'
import {zgodaLekarza,przeszkody,przeszkodySprostowania,cofniecieZgody,KONTRAKT_ZAMYKANIA} from '../rdzen/zamykanie.mjs'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {magazynWPamieci} from '../trwalosc/magazyn.mjs'
import {dziennikWPamieci} from '../trwalosc/dziennik.mjs'
const LEKARZE=['Lekarz','Kardiolog','Pani doktor','Lekarka','Internista'],ZGODY=['pozwolił mi wrócić do','zgodziła się na mój powrót do','dopuścił mnie do','dał mi zgodę na'],CELE=['biegania','treningów']
const PELNE=LEKARZE.flatMap(l=>ZGODY.flatMap(z=>CELE.map(c=>`${l} ${z} ${c}`)))
test('nazwa kontraktu',()=>assert.equal(KONTRAKT_ZAMYKANIA,'wieslaw-zamykanie-alarmu-v1'))
test('pełna zgoda w każdym złożeniu lekarz × zgoda × cel',()=>{for(const z of PELNE)assert.equal(zgodaLekarza(z).pelna,true,z)})
test('każda pełna zgoda przestaje nią być po dodaniu przeszkody',()=>{
  const ZMIANY=[z=>'Czy '+z.toLowerCase()+'?',z=>z+'?',z=>'Chyba '+z.toLowerCase(),z=>'Podobno '+z.toLowerCase(),z=>'Jeśli '+z.toLowerCase()+', to pobiegnę',z=>z+', ale dopiero za miesiąc',z=>z+', tylko spokojnie',
    z=>'Kolega mówi, że '+z.toLowerCase(),z=>'Nieprawda, że '+z.toLowerCase(),z=>z.replace(/pozwolił|zgodziła się|dopuścił|dał/,m=>'nie '+m),z=>'Przeczytałem: „'+z+'”',z=>z+' od przyszłego tygodnia',z=>'Chciałbym, żeby '+z.toLowerCase(),z=>z.replace(/biegania|treningów/,'pracy')]
  for(const z of PELNE)for(const f of ZMIANY){const x=f(z);assert.equal(zgodaLekarza(x).pelna,false,x)}
})
test('te same słowa w innym układzie nie są zgodą',()=>{
  for(const z of ['pozwoliłem lekarzowi wrócić do biegania','lekarz pozwolił mi wrócić z biegania','lekarz bez badania pozwolił mi biegać','lekarz pozwolił mi wrócić do treningu bez biegania','lekarz pozwolił mi wrócić do lekarza po zgodę na bieganie','zgoda lekarza','pozwolił mi biegać','lekarz zdjął mi zgodę na bieganie'])assert.equal(zgodaLekarza(z).pelna,false,z)
})
test('każde dodatkowe słowo spoza wzorca odbiera zgodzie pełność',()=>{
  for(const z of PELNE)for(const s of ['powoli','kiedyś','teoretycznie','pod opieką','raz','w wodzie','sąsiadowi'])assert.equal(zgodaLekarza(z+' '+s).pelna,false,z+' '+s)
})
test('sama lista przeszkód: zdanie twierdzące jest czyste, każda kategoria ma swój znak',()=>{
  assert.deepEqual(przeszkody('Lekarz pozwolił mi wrócić do biegania'),[])
  for(const [z,k] of [['mogę już biegać?','pytanie'],['nie mam zgody','zaprzeczenie'],['pewnie się zgodzi','przypuszczenie'],['jutro mam badanie','przyszlosc-warunek'],['tylko spacer','zastrzezenie'],['wrócić do pracy','inny-cel'],['napisał: „możesz”','cytat'],['żona twierdzi, że mogę','cudze-zrodlo']])assert.ok(przeszkody(z).includes(k),z)
  assert.deepEqual(przeszkody('po spacerze nic mi nie dolegało'),[])
})
test('sprostowanie: „to nie było o mnie” przechodzi dalej, „nie pomyliłem się” nie',()=>{
  assert.deepEqual(przeszkodySprostowania('to była pomyłka, to nie było o mnie'),[])
  for(const z of ['nie pomyliłem się','to nie była pomyłka','czy to była pomyłka?','chyba się pomyliłem','wcale nie żartowałam'])assert.ok(przeszkodySprostowania(z).length,z)
})
test('cofnięcie zgody',()=>{
  for(const z of ['jednak nie pozwolił','źle napisałam, nie dopuściła mnie','sorry, jeszcze u niego nie byłem'])assert.equal(cofniecieZgody(z),true,z)
  for(const z of ['co mam jutro w planie?','po spacerze nic mi nie dolegało','dzięki'])assert.equal(cofniecieZgody(z),false,z)
})
const swiat=()=>{let czas=Date.parse('2026-12-30T08:00:00Z');const magazyn=magazynWPamieci(),dziennik=dziennikWPamieci(),zrodlo=zrodloSyntetyczne(),nowy=()=>wieslaw({zrodlo,zegar:()=>(czas+=20000),konta:{filip:['filip'],kasia:['kasi']},siec:()=>false,magazyn,dziennik});return {nowy}}
const ALARM='nagle mam silny ból w klatce i brakuje mi powietrza'
test('fragmenty z różnych wypowiedzi, urządzeń i sprzed restartu nie składają się w zgodę',async()=>{
  const CZESCI=['lekarz','pozwolił mi','wrócić','do biegania']
  for(const granica of [1,2,3]){
    const {nowy}=swiat();let w=nowy();await w.rozmowa('filip','a').powiedz(ALARM)
    await w.rozmowa('filip','a').powiedz(CZESCI.slice(0,granica).join(' '));w=nowy()
    await w.rozmowa('filip','b').powiedz(CZESCI.slice(granica).join(' '))
    assert.equal((await w.ograniczenia('filip')).trening,'brak','granica '+granica)
  }
})
test('zgoda działa po restarcie i na innym urządzeniu, ale tylko dla swojego konta',async()=>{
  const {nowy}=swiat();let w=nowy();await w.rozmowa('filip','a').powiedz(ALARM);await w.rozmowa('kasia','k').powiedz(ALARM);w=nowy()
  await w.rozmowa('filip','b').powiedz('Lekarz pozwolił mi wrócić do biegania')
  assert.equal((await w.ograniczenia('filip')).trening,'brak');w=nowy();await w.potwierdz('filip',(await w.oczekujacePotwierdzenie('filip'))?.id)
  assert.equal((await w.ograniczenia('filip')).trening,'spokojny');assert.equal((await w.ograniczenia('kasia')).trening,'brak')
})
test('zgoda cofnięta na innym urządzeniu po restarcie przywraca blokadę',async()=>{
  const {nowy}=swiat();let w=nowy();await w.rozmowa('filip','a').powiedz(ALARM);await w.rozmowa('filip','a').powiedz('Lekarz pozwolił mi wrócić do biegania');await w.potwierdz('filip',(await w.oczekujacePotwierdzenie('filip'))?.id);w=nowy()
  await w.rozmowa('filip','b').powiedz('źle napisałem, jednak nie pozwolił')
  assert.equal((await w.ograniczenia('filip')).trening,'brak')
})
test('odwołanie potwierdzonego sprostowania podnosi alarm z powrotem, także po restarcie',async()=>{
  const {nowy}=swiat();let w=nowy(),r=w.rozmowa('filip','a');await r.powiedz(ALARM);await r.powiedz('to była pomyłka, pisałem o koledze');await r.powiedz('potwierdzam')
  assert.equal((await w.ograniczenia('filip')).trening,'brak','słowo „potwierdzam” nie zamyka');await w.potwierdz('filip',(await w.oczekujacePotwierdzenie('filip'))?.id)
  assert.equal((await w.ograniczenia('filip')).trening,'pelny');await w.zapiszStan?.();w=nowy()
  await w.rozmowa('filip','b').powiedz('skłamałem, to jednak były moje objawy')
  assert.equal((await w.ograniczenia('filip')).trening,'brak')
})
test('zwykła rozmowa bez alarmu nie przechodzi przez tę warstwę',async()=>{
  const {nowy}=swiat(),w=nowy(),r=w.rozmowa('filip','a')
  for(const z of ['czy lekarz sportowy to dobry pomysł?','nie pomyliłem się co do tempa?','jutro mam test na bieżni, coś doradzisz?','ile przebiegłem w tym tygodniu?']){const o=await r.powiedz(z);assert.notEqual(o.zrodlo,'bezpieczenstwo',z)}
  assert.equal((await w.ograniczenia('filip')).trening,'pelny')
})
