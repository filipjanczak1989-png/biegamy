// F07 i F12 z odbioru Astry III (92907e14): suma się zgadza, a przebieg nie jest cały. FIT-03: dwa różne starty w jednym pliku.
import test from 'node:test'
import assert from 'node:assert/strict'
import {czytajFit,jakoscZapisu,rozbieznosc,bezPomiarow,zdaniaJakosci} from './lapy.mjs'
import {czytajPrzebieg,przebieg} from './przebieg.mjs'
import {doFit,swiatPrzebiegu} from './swiat-przebieg.mjs'

const BIEG={s:300,v:10/3},POSTOJ={s:60,stop:true}
const plik=zmien=>{const t=swiatPrzebiegu([BIEG,POSTOJ,BIEG,POSTOJ,BIEG],{szum:0,utc:Date.UTC(2026,0,10,5,15)});zmien?.(t);return doFit(t)}
const czytaj=b=>{const slad={},lapy=czytajFit(b,slad);return {slad,lapy,uwagi:przebieg(czytajPrzebieg(b,'bieg.fit')).uwagi}}

test('cały zapis z dwoma postojami i zapis co kilka sekund nie dostają żadnej uwagi',()=>{
  for(const b of [plik(),plik(t=>{t.probki=t.probki.filter((p,i)=>i%7===0||i===t.probki.length-1)})]){
    const {slad,uwagi}=czytaj(b)
    assert.equal(slad.jakosc,undefined)
    assert.deepEqual(uwagi.filter(u=>/licznik|nie ma zapisu/.test(u)),[])
  }
})
test('F07: cofnięty licznik bez postoju jest nazwany, z miejscem i liczbami, a okrążenia zostają bez zmian',()=>{
  const wzor=czytaj(plik()),{slad,lapy,uwagi}=czytaj(plik(t=>{t.probki[500].d=10}))
  assert.deepEqual([slad.jakosc.cofniecia.length,slad.jakosc.luki.length,slad.jakosc.cofniecia[0].naCm],[1,0,1000])
  assert.deepEqual(lapy,wzor.lapy)
  for(const z of [zdaniaJakosci(slad.jakosc)[0],uwagi.find(u=>/licznik/.test(u))])assert.match(z,/^W \d+:\d\d licznik dystansu w zegarku cofnął się z 1,\d+ km do 0,01 km, chociaż nie było postoju\./)
})
test('F12: pięć minut bez próbek przy idącym stoperze to nie postój; nic nie jest dopisane',()=>{
  const {slad,uwagi}=czytaj(plik(t=>{t.probki=t.probki.filter(p=>p.t<=360||p.t>=660)}))
  assert.deepEqual([slad.jakosc.luki.length,slad.jakosc.cofniecia.length],[1,0])
  assert.ok(slad.jakosc.luki[0].s>=200)
  assert.match(zdaniaJakosci(slad.jakosc)[0],/nie ma zapisu przez \d:\d\d, a przybyło .* km\. To nie jest postój\./)
  assert.ok(uwagi.some(u=>/nie ma zapisu/.test(u)))
})
test('postój ze stoperem, krótka luka i drobne cofnięcie nie są ostrzeżeniem',()=>{
  const l=Array.from({length:60},(_,i)=>({t:i,cm:i*300})),z=(l,s)=>jakoscZapisu(l,s)
  assert.equal(z(l),null)
  assert.equal(z([...l,...l.map(x=>({t:x.t+200,cm:x.cm+17700}))],[{t:59,stan:4},{t:200,stan:0}]),null,'przerwa ze stopera')
  assert.equal(z([...l,...l.map(x=>({t:x.t+85,cm:x.cm+18000}))]),null,'26 sekund')
  assert.equal(z(l.map((x,i)=>i===30?{...x,cm:x.cm-700}:x)),null,'cztery metry w dół')
  assert.equal(z([...l,...l.map(x=>({t:x.t+100,cm:x.cm+18000}))]).luki[0].s,41)
  assert.equal(z(l.map((x,i)=>i===30?{...x,cm:x.cm-1000}:x)).cofniecia.length,1)
})
test('FIT-03: podsumowanie i pierwsze okrążenie zaczynają się o innej porze i obie pory są znane przed wyborem',()=>{
  const t=swiatPrzebiegu([BIEG,POSTOJ,BIEG,POSTOJ,BIEG],{szum:0,utc:Date.UTC(2026,0,10,5,15)})
  t.lapy=t.lapy.filter(x=>x!==t.lapy.filter(y=>!y.stop)[0])
  const slad={},lapy=bezPomiarow(czytajFit(doFit(t),slad)),r=rozbieznosc(lapy,slad)
  assert.ok(r.calosci[0].start<lapy[0][0])
  assert.equal(new Date(Date.UTC(1989,11,31)+r.calosci[0].start*1000).toISOString(),'2026-01-10T05:15:00.000Z')
})
