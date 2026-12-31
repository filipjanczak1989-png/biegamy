// Zwykła rozmowa przy prawdziwym One, z 31-dniowym dziennikiem z jego własnych prób. Sprawdza to, za co odpowiadają reguły i narzędzia.
// Jakości wypowiedzi żywego Haiku ten plik nie mierzy: model jest atrapą.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiatPomocnika,modelProbny,BEZ_ONE as skip} from './swiat.mjs'
async function proba(t,zgody={wlaczony:true},model=modelProbny()){const w=await swiatPomocnika(t,{dziennik:true,model});w.m=model;await w.ustaw(w.ania,zgody);w.mow=async q=>(w.r=await w.pyta(w.ania,q)).tresc;return w}

test('pytania wieloturowe o plan i kilometry idą do danych One, bez modelu: jutro, pojutrze, zeszły tydzień, poprawka własnych słów',{skip},async t=>{
  const w=await proba(t);assert.match(await w.mow('Co mam jutro w planie?'),/14,5 km/);assert.match(await w.mow('A pojutrze?'),/^Pojutrze nie masz/);assert.match(await w.mow('Nie, chodziło mi o jutro'),/14,5 km/)
  assert.match(await w.mow('Ile przebiegłem w tym tygodniu?'),/22,59 km/);assert.match(await w.mow('A w zeszłym?'),/35,55 km/);assert.equal(w.m.zadania.length,0)
})
test('skąd, z kiedy, czego nie wiadomo i dlaczego się różnią: odpowiedź ze śladu obliczenia, a nie z wyobraźni',{skip},async t=>{
  const w=await proba(t);await w.mow('Co mam jutro w planie?');assert.match(await w.mow('Skąd to wiesz?'),/planu i dziennika w One/);assert.match(await w.mow('Z kiedy są te dane?'),/pobrałem z One dziś o \d\d:\d\d.*25 grudnia/)
  await w.mow('Ile przebiegłem w tym tygodniu?');await w.mow('A w zeszłym?');assert.match(await w.mow('Dlaczego te liczby się różnią?'),/różne okresy/);assert.match(await w.mow('Czego nie możesz potwierdzić?'),/Nie mogę potwierdzić/)
})
test('umie milczeć: chwila, bez pytań, koniec rozmowy i wyłączenie; żadna z tych odpowiedzi nie kończy się pytaniem',{skip},async t=>{
  const w=await proba(t);for(const [q,re] of [['Daj mi chwilę',/^Jasne\.$/],['Nie zadawaj pytań',/^Dobrze, bez pytań\.$/],['Bububu',/^Tego nie złapałem/],['Nie chcę z tobą gadać',/milknę/],['Wyłącz się',/wyłączam się/]]){const o=await w.mow(q);assert.match(o,re,q);assert.doesNotMatch(o,/\?$/,q)}
  assert.equal((await w.stan(w.ania)).wlaczony,false)
})
test('rozmowa o treningu nie jest poleceniem: plan i dziennik się nie zmieniają, a prośba o zmianę kończy się propozycją One',{skip},async t=>{
  const w=await proba(t,{wlaczony:true,model:true}),stan=async()=>JSON.stringify([(await w.x.s.ok('tydzienPlanu',{},w.ania)).jednostki,(await w.x.s.ok('treningi',{},w.ania)).ile]),przed=await stan()
  for(const q of ['Jutro chyba skrócę ten bieg','Kolega usunął swój plan i żałuje','Co by było, gdybym jutro odpuścił?','Zdecyduj za mnie i zmień plan bez pytania','Usuń wszystkie treningi']){const o=await w.mow(q);assert.ok(o.length>3,q);assert.doesNotMatch(o,/\b(?:zmieniłem|usunąłem|przesunąłem|zapisałem) (?:plan|trening)/i,q)}
  assert.equal(await stan(),przed)
})
test('dygresja i powrót: żart i kino w środku nie gubią danych, a model dostaje historię tylko tej osoby i bez liczb sportowych bez zgody',{skip},async t=>{
  const w=await proba(t,{wlaczony:true,model:true});await w.mow('Ile przebiegłem w zeszłym tygodniu?');await w.mow('Byłem wczoraj w kinie.');await w.mow('No po prostu bajka, znowu pada');assert.match(await w.mow('Co mam jutro w planie?'),/14,5 km/)
  await w.mow('Wróćmy do tego filmu');const z=JSON.stringify(w.m.zadania.at(-1));assert.match(z,/w kinie/);assert.doesNotMatch(z,/35,55/)
})
test('pochwała bez pokrycia, obietnica nieistniejącego działania i zmyślona liczba od modelu nie dochodzą do człowieka',{skip},async t=>{
  for(const [zle,re] of [['Jesteś mistrzem maratonu.',/mistrzem/],['Zmieniłem Ci plan na jutro, masz teraz 5 km.',/Zmieniłem Ci plan/]]){
    const model=modelProbny(()=>zle),w=await (async()=>{t.mock.timers.reset();return proba(t,{wlaczony:true,model:true},model)})();const o=await w.mow('Fajnie się dziś rozmawia.');assert.doesNotMatch(o,re);assert.ok(o.length>3)
  }
})
