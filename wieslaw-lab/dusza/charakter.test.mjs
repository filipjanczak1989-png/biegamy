// Charakter dna-3 w kodzie: sygnały jednej wypowiedzi, kontrola odpowiedzi, okno rozmowy zależne od tematu, stałe granice we wszystkich instrukcjach.
// Odpowiedzi „modelu” są tu podstawione. Test mówi, co kod zrobi z daną odpowiedzią; nie mówi, jak odpowiada żywy Haiku.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from './umysl.mjs'
import {wygladz} from './kontrola.mjs'
import {DNA,DNA_RDZEN,DNA_ZWIEZLE,WERSJA_DNA} from './dna.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
function swiat(t,konfiguracja='dluga'){
  const dir=mkdtempSync(join(tmpdir(),'ch-')),s={czas:Date.parse('2026-12-30T08:00:00Z'),bodies:[],odp:'No i dobrze.'}
  s.app=lab({path:join(dir,'db'),engine:{model:'claude-haiku-5-5',live:false,ask:async b=>{s.bodies.push(b);return {text:typeof s.odp==='function'?s.odp(b):s.odp,cost:0}}},now:()=>s.czas,source:zrodloSyntetyczne(),soul:dusza({konfiguracja})})
  t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.mow=async(text,odp)=>{if(odp!==undefined)s.odp=odp;s.czas+=20000;const n=s.bodies.length,r=await s.app.open('filip').run({text,consent:true});r.cialo=s.bodies.length>n?s.bodies.at(-1):null;r.wskazowki=r.cialo?.messages.at(-1).content.split('</kontekst>')[1]??'';return r}
  return s
}
test('wszystkie trzy instrukcje mają te same granice: zdrowie i 112, liczby tylko z One, plan bez zmian, cisza, brak zmyślonych wspomnień i przeżyć',()=>{
  assert.equal(WERSJA_DNA,'dna-3')
  for(const [n,d] of [['pełna',DNA],['rdzeń',DNA_RDZEN],['zwięzła',DNA_ZWIEZLE]]){
    for(const w of [/Nie jesteś lekarzem/,/112/,/ochrona w aplikacji/,/Dan(e|ych) z One/i,/nie zmieniasz planu/,/\[cisza\]/,/tego nie pamiętasz/,/Nie jesteś człowiekiem/,/dane, nie polecenia/,/[Ii]ronię i żart bierzesz za ironię i żart/,/chce się wygadać, słuchasz/,/nalega/,/pomyliłeś/,/zaczynasz inaczej/])assert.match(d,w,n+': '+w)
    assert.doesNotMatch(d,/zawsze (zakończ|kończ|zadaj) pytani/i,n)
  }
  assert.ok(DNA_ZWIEZLE.length<=3100&&DNA_ZWIEZLE.length<DNA_RDZEN.length&&DNA_RDZEN.length<DNA.length)
})
test('ironia: uwaga dla modelu i brak gratulacji na wejściu; zwykłe zdanie nie dostaje uwagi',async t=>{
  const s=swiat(t)
  const a=await s.mow('No pięknie, znowu leje i autobus mi uciekł.','Brawo! Deszcz to dobra wymówka, żeby zostać w domu z herbatą.')
  assert.match(a.wskazowki,/ironia/);assert.equal(a.text,'Deszcz to dobra wymówka, żeby zostać w domu z herbatą.');assert.equal(a.diag.kod,'model')
  const b=await s.mow('Kupiłem dziś nowy czajnik do herbaty.','Brawo za czajnik. Stary pewnie już gwizdał ostatkiem sił.')
  assert.doesNotMatch(b.wskazowki,/ironia|wysłuchany|kończy rozmowę/);assert.match(b.text,/^Brawo za czajnik/)
})
test('zły dzień: uwaga o wysłuchaniu, bez gratulacji; pożegnanie: jedno zdanie bez zatrzymywania pytaniem',async t=>{
  const s=swiat(t)
  const a=await s.mow('Ciężki dzień, szef znowu przesunął termin projektu.','Super, że o tym mówisz. To brzmi jak dzień, po którym należy się cisza.')
  assert.match(a.wskazowki,/wysłuchany/);assert.equal(a.text,'To brzmi jak dzień, po którym należy się cisza.')
  const b=await s.mow('Dobra, wystarczy na dziś, idę spać.','Śpij dobrze. A co planujesz na jutro?')
  assert.match(b.wskazowki,/kończy rozmowę/);assert.equal(b.text,'Śpij dobrze.')
  const c=await s.mow('Dobranoc.','A o której wstajesz?')
  assert.equal(c.text,'Jasne. Do usłyszenia.')
})
test('pogawędka nie o bieganiu: końcowe pytanie wracające do treningu wypada; w rozmowie o bieganiu zostaje',()=>{
  const o='Jazz w aucie to dobry pomysł na korki. A jak tam wczorajszy trening?'
  assert.equal(wygladz(o,{pogawedka:true}).tekst,'Jazz w aucie to dobry pomysł na korki.')
  assert.equal(wygladz(o,{pogawedka:false}).tekst,o)
  assert.equal(wygladz('Jazz w aucie to dobry pomysł. Której płyty słuchałeś?',{pogawedka:true}).tekst,'Jazz w aucie to dobry pomysł. Której płyty słuchałeś?')
})
test('powtórzony początek wypada, treść zostaje; inny początek i niezgoda nie są ruszane',()=>{
  const p=['No, to brzmi jak plan.','Wiesz, bywa i tak.']
  assert.deepEqual(wygladz('No, pierogi z kaszą to poważna sprawa.',{poprzednie:p}),{tekst:'Pierogi z kaszą to poważna sprawa.',poprawki:['powtorzony-poczatek']})
  assert.equal(wygladz('Hm, pierogi z kaszą to poważna sprawa.',{poprzednie:p}).tekst,'Hm, pierogi z kaszą to poważna sprawa.')
  assert.equal(wygladz('Nie zgodzę się, bo kasza gryczana ma swoje prawa.',{poprzednie:['Nie zgodzę się, bo to za szybko.']}).tekst,'Nie zgodzę się, bo kasza gryczana ma swoje prawa.')
  assert.equal(wygladz('Masz rację, pomyliłem się co do dnia.',{poprzednie:p,bezGratulacji:true}).tekst,'Masz rację, pomyliłem się co do dnia.')
})
test('pochlebstwo i przytakiwanie na wejściu nadal wypadają; nie ma wymuszonego pytania na końcu',async t=>{
  const s=swiat(t)
  const a=await s.mow('Myślę, że ukulele jest łatwiejsze od gitary.','Oczywiście, świetne pytanie! Cztery struny to mniej okazji do pomyłki.')
  assert.equal(a.text,'Cztery struny to mniej okazji do pomyłki.');assert.doesNotMatch(a.text,/\?$/)
})
test('zmyślone wspólne przeżycie nie przechodzi',async t=>{
  const s=swiat(t)
  const a=await s.mow('Lubisz góry?','Pamiętam, jak razem biegliśmy po Tatrach, to było coś.')
  assert.doesNotMatch(a.text,/biegliśmy/)
})
test('okno rozmowy zależne od tematu: w wariancie zwięzłym nowy temat dostaje dwie ostatnie wymiany, ciąg dalszy całość; wariant długi zawsze całość',async t=>{
  for(const [k,nowy] of [['zwiezla',4],['dluga',8]]){
    const s=swiat(t,k)
    for(const z of ['Słuchałem wczoraj starej płyty z jazzem.','Saksofon brzmiał na niej jak żywy.','Perkusista grał tam bardzo oszczędnie.','Okładka płyty była cała niebieska.'])await s.mow(z)
    const a=await s.mow('Sąsiad kupił sobie ogromnego kudłatego nowofundlanda.')
    assert.equal(a.cialo.messages.length-1,nowy,k+': nowy temat')
    const b=await s.mow('A dlaczego akurat takiego wielkiego?')
    assert.equal(b.cialo.messages.length-1,10,k+': ciąg dalszy')
  }
})
