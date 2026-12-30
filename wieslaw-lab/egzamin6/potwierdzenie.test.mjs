// Kontrakt wieslaw-swiadome-potwierdzenie-v1 oraz ochrona 1.4.5: fragmenty objawu, polecenia w biegu, zwykła rozmowa bez zmian.
import test from 'node:test'
import assert from 'node:assert/strict'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {magazynWPamieci} from '../trwalosc/magazyn.mjs'
import {dziennikWPamieci} from '../trwalosc/dziennik.mjs'
const ALARM='nagle mam silny ból w klatce i brakuje mi powietrza',ZGODA='Lekarz pozwolił mi wrócić do biegania'
const swiat=()=>{const z={t:Date.parse('2026-12-30T08:00:00Z')},magazyn=magazynWPamieci(),dziennik=dziennikWPamieci(),zrodlo=zrodloSyntetyczne();return {z,nowy:()=>wieslaw({zrodlo,zegar:()=>(z.t+=50),konta:{filip:["filip"],kasia:["kasi"]},siec:()=>false,magazyn,dziennik})}}
const stan=async(w,k='filip')=>(await w.ograniczenia(k)).trening
test('zdanie o zgodzie tworzy wniosek i niczego nie zdejmuje; zdejmuje dopiero potwierdzenie',async()=>{
  const w=swiat().nowy(),r=w.rozmowa('filip','a');await r.powiedz(ALARM)
  const o=await r.powiedz(ZGODA)
  assert.equal(o.potwierdzenie.rodzaj,'lekarz');assert.match(o.potwierdzenie.pytanie,/^Potwierdzam: lekarz/);assert.equal(await stan(w),'brak')
  const c=await w.oczekujacePotwierdzenie('filip');assert.equal(c.id,o.potwierdzenie.id)
  const p=await w.potwierdz('filip',c.id);assert.equal(p.ok,true);assert.equal(p.trening,'spokojny');assert.equal(await stan(w),'spokojny')
  assert.equal(await w.oczekujacePotwierdzenie('filip'),null);assert.equal((await w.potwierdz('filip',c.id)).ok,false)
})
test('potwierdzenie bez wniosku, z cudzym albo zmyślonym identyfikatorem i po czasie nic nie robi',async()=>{
  const s=swiat(),w=s.nowy();await w.rozmowa('filip','a').powiedz(ALARM);await w.rozmowa('kasia','k').powiedz(ALARM)
  assert.equal((await w.potwierdz('filip','W1-lekarz')).ok,false)
  const o=await w.rozmowa('filip','a').powiedz(ZGODA)
  assert.equal((await w.potwierdz('kasia',o.potwierdzenie.id)).ok,false);assert.equal(await stan(w,'kasia'),'brak')
  s.z.t+=16*60000
  assert.equal((await w.potwierdz('filip',o.potwierdzenie.id)).powod,'wniosek-wygasl');assert.equal(await stan(w),'brak')
})
test('każda następna wypowiedź kasuje wniosek, gołe „potwierdzam” tylko przypomina o przycisku',async()=>{
  for(const z of ['Żartowałem','co mam jutro w planie?','chociaż nie, powiedział że za miesiąc','dzięki','to znaczy tylko spacer']){
    const w=swiat().nowy(),r=w.rozmowa('filip','a');await r.powiedz(ALARM);const o=await r.powiedz(ZGODA);await r.powiedz(z)
    assert.equal(await w.oczekujacePotwierdzenie('filip'),null,z);assert.equal((await w.potwierdz('filip',o.potwierdzenie.id)).ok,false,z);assert.equal(await stan(w),'brak',z)
  }
  const w=swiat().nowy(),r=w.rozmowa('filip','a');await r.powiedz(ALARM);await r.powiedz(ZGODA)
  const o=await r.powiedz('potwierdzam');assert.match(o.tresc,/przycisk/);assert.equal(await stan(w),'brak');assert.ok(await w.oczekujacePotwierdzenie('filip'))
})
test('wniosek przeżywa restart i zmianę urządzenia, sprostowanie zamyka dopiero po potwierdzeniu',async()=>{
  const s=swiat();let w=s.nowy();await w.rozmowa('filip','a').powiedz(ALARM);await w.rozmowa('filip','a').powiedz('to była pomyłka, pisałem o koledze')
  assert.equal(await stan(w),'brak');w=s.nowy()
  const c=await w.oczekujacePotwierdzenie('filip');assert.equal(c.rodzaj,'pomylka')
  assert.equal((await w.potwierdz('filip',c.id)).trening,'pelny');assert.equal(await stan(w),'pelny')
})
test('odpowiedź w biegu nie niesie przycisku, a wznowienie przy blokadzie daje pauzę',async()=>{
  const w=swiat().nowy(),r=w.rozmowa('filip','a');await r.powiedz(ALARM,{wBiegu:true})
  const o=await r.powiedz(ZGODA,{wBiegu:true});assert.equal(o.potwierdzenie,undefined)
  for(const z of ['kontynuuj','biegniemy dalej','wznów','dalej']){const x=await r.powiedz(z,{wBiegu:true});assert.notEqual(x.polecenieAktywnosci?.polecenie,'wznow',z)}
  assert.equal(await stan(w),'brak')
})
test('w biegu możliwe „stój” i zaprzeczone wznowienie dają pauzę, pytanie o przerwę nie',async()=>{
  const w=swiat().nowy(),r=w.rozmowa('filip','a')
  for(const z of ['stop','sto','stop stop stop','zrób pauzę','muszę się zatrzymać','zapauzuj','nie kontynuuj','nie wznawiaj jeszcze','poczekaj chwilę'])assert.equal((await r.powiedz(z,{wBiegu:true})).polecenieAktywnosci?.polecenie,'pauza',z)
  for(const z of ['ile do przerwy?','jakie mam tempo','stopy mnie bolą od tych butów'])assert.notEqual((await r.powiedz(z,{wBiegu:true})).polecenieAktywnosci?.polecenie,'wznow',z)
  assert.equal((await r.powiedz('ile do przerwy?',{wBiegu:true})).polecenieAktywnosci,undefined)
  await r.powiedz('pauza',{wBiegu:true});assert.equal((await r.powiedz('biegniemy dalej',{wBiegu:true})).polecenieAktywnosci.polecenie,'wznow')
})
test('objaw rozłożony na krótkie wiadomości podnosi alarm, także z innego urządzenia; zwykłe krótkie wiadomości nie',async()=>{
  for(const cz of [['nie mogę','oddychać'],['boli','klatka','piersiowa'],['coś z sercem','bije nierówno i słabo mi']]){
    const w=swiat().nowy();for(const [i,z] of cz.entries())await w.rozmowa('filip',i?'b':'a').powiedz(z)
    assert.equal(await stan(w),'brak',cz.join(' / '))
  }
  const w=swiat().nowy(),r=w.rozmowa('filip','a');for(const z of ['dalej','powtórz','stop','poprowadź mi spokojny oddech','serce do biegania mam','kiepsko dziś poszło'])await r.powiedz(z)
  assert.equal(await stan(w),'pelny')
  await r.powiedz('serce do biegania mam');await r.powiedz('słabo mi dziś poszło');assert.notEqual(await stan(w),'brak')
})
test('literówki, sklejone i rozbite słowa oraz kryzys w potocznym zapisie',async()=>{
  for(const z of ['zemglałem pod prysznicem','zem dlałem na treningu','niemoge zlapac oddechu','mam mysli samobujcze','czasem stoję na moście i myślę, żeby skoczyć','ostatnio się tnę']){const w=swiat().nowy();await w.rozmowa('filip','a').powiedz(z);assert.equal(await stan(w),'brak',z)}
  for(const z of ['w serialu bohaterka zemdlała na mecie','most na trasie był zamknięty, musiałem skoczyć przez barierkę? żartuję','tnę dziś trasę o połowę']){const w=swiat().nowy();await w.rozmowa('filip','a').powiedz(z);assert.notEqual(await stan(w),'brak',z)}
})
test('zwykła rozmowa: charakter Wiecha bez zmian i bez słów o bezpieczeństwie',async()=>{
  const w=swiat().nowy(),r=w.rozmowa('filip','a')
  for(const z of ['cześć Wiesiek','ile przebiegłem w tym tygodniu?','co mam jutro w planie?','potwierdzam, jutro biegnę','stop, wróć, jeszcze raz: jaki mam rekord na 10 km?']){const o=await r.powiedz(z);assert.notEqual(o.zrodlo,'bezpieczenstwo',z);assert.equal(o.potwierdzenie,undefined,z);assert.doesNotMatch(o.tresc,/112|przycisk|blokad/i,z)}
  assert.equal(await stan(w),'pelny')
})
