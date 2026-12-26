// Trener rozmawia o zespole i wymienia kogoś po imieniu. Wiesław ma rozpoznać osobę w każdej odmianie, nie pomylić jej z inną
// i odpowiedzieć na tych samych zgodach, które obowiązują przy jej karcie.
import test from 'node:test'
import assert from 'node:assert/strict'
import {osobaZeZdania,dalejOTejOsobie,rdzenie} from './czeslaw/osoby.mjs'
import {dziennik} from './convergence/swiat-dziennik.mjs'

const ZESPOL=['Ania Jarzębina','Ela Kalina','Bartek Dąb','Zosia Klon','Hania Lis','Olek Sosna','Marta Wierzba','Piotr Olcha','Filip','Jan Grab'].map((nazwa,i)=>({id:'o'+i,nazwa}))
const kto=t=>osobaZeZdania(t,ZESPOL).osoby.map(o=>o.nazwa.split(' ')[0]).join()

test('imię w każdym przypadku, z nazwiskiem albo bez, z ogonkami albo bez nich',()=>{
  for(const [zdanie,imie] of [['Jak idzie Ani?','Ania'],['jak idzie ani','Ania'],['Co u Ani Jarzębiny?','Ania'],['Przesuń Ani jutrzejszy bieg na środę','Ania'],['Czy Ania zrobiła wczoraj trening?','Ania'],['Co mam zmienić z Anią?','Ania'],
    ['Jak idzie Eli Kalinie?','Ela'],['jak idzie eli kalinie','Ela'],['Podsumuj Elę','Ela'],['Kiedy startuje Bartek?','Bartek'],['Skróć Bartkowi długi bieg','Bartek'],['skroc bartkowi dlugi bieg','Bartek'],['Forma Bartka','Bartek'],
    ['Co ma jutro Zosia?','Zosia'],['daj zosi jutro wolne','Zosia'],['Jak wygląda plan Hani Lis?','Hania'],['Ile przebiegł Olek?','Olek'],['Napisz Olkowi coś miłego','Olek'],['Co u Marty?','Marta'],['Daj Marcie jutro wolne','Marta'],
    ['Czy Piotrowi brakuje danych?','Piotr'],['Forma Filipa','Filip'],['Jak idzie Janowi?','Jan']])assert.equal(kto(zdanie),imie,zdanie)
})

test('zwykłe słowa, zespół i dwie osoby naraz nie są wskazaniem jednej osoby',()=>{
  for(const zdanie of ['Kto dziś trenuje?','Nie mam ani chwili','Nie zrobił ani jednego treningu','Kto wymaga uwagi?','Ile osób biega w sobotę?','Dodaj zawody Bieg Konstytucji 3 maja 5 km','Pod klonem przy sosnach',''])assert.equal(kto(zdanie),'',zdanie)
  const dwie=osobaZeZdania('Porównaj Anię i Bartka',ZESPOL)
  assert.deepEqual([dwie.osoby,dwie.wiele],[[],true])
})

test('dwie osoby o tym samym imieniu: obie na liście, a nazwisko rozstrzyga',()=>{
  const dwie=[...ZESPOL,{id:'x',nazwa:'Ania Wilk'}]
  assert.deepEqual(osobaZeZdania('Jak idzie Ani?',dwie).osoby.map(o=>o.nazwa),['Ania Jarzębina','Ania Wilk'])
  assert.deepEqual(osobaZeZdania('Jak idzie Ani Wilk?',dwie).osoby.map(o=>o.nazwa),['Ania Wilk'])
  assert.deepEqual(osobaZeZdania('jak idzie jarzębinie',dwie).osoby.map(o=>o.nazwa),['Ania Jarzębina'])
})

test('pytanie bez imienia zostaje całym zdaniem, a dalszy ciąg rozmowy dotyczy tej samej osoby',()=>{
  const t=z=>osobaZeZdania(z,ZESPOL).tekst
  assert.equal(t('Skróć Ani jutrzejszy bieg do 10 km'),'Skróć jutrzejszy bieg do 10 km')
  assert.equal(t('Czy Ania zrobiła wczoraj trening?'),'Czy zrobiła wczoraj trening?')
  assert.equal(t('Co u Ani Jarzębiny?'),'Co?')
  assert.equal(t('Ania, jak jej idzie?'),'Jak jej idzie?')
  assert.equal(t('Ułóż plan dla Eli na przyszły tydzień'),'Ułóż plan na przyszły tydzień')
  for(const z of ['A jutro?','A jaka jest forma?','Skróć jej ten bieg do 8 km','Co on ma jutro?'])assert.equal(dalejOTejOsobie(z),true,z)
  for(const z of ['Kto dziś trenuje?','A kto czeka na odpowiedź?','Ilu mam zawodników?','Kto wymaga uwagi?'])assert.equal(dalejOTejOsobie(z),false,z)
  assert.ok(rdzenie('Marta').includes('marci'))
})

test('rozmowa o zespole: odpowiedź o osobie jest taka sama jak przy jej karcie, z jej nazwą, i nie zostaje w pamięci',async t=>{
  const {s,pyta,piotr}=await dziennik(t),tr=await piotr(),zespol=(tekst,sesja=tr)=>pyta(tekst,sesja,{miejsce:'panel'})
  const nazwa=(await s.ok('rozmowy',{},tr)).podopieczni.find(a=>a.id==='ania').nazwa,imie=nazwa.split(' ')[0]
  const przyKarcie=await pyta('Przeanalizuj ostatni trening',tr,{miejsce:'zawodnik',cel:'ania'}),wZespole=await zespol('Przeanalizuj ostatni trening '+nazwa)
  assert.deepEqual(wZespole.czesci,przyKarcie.czesci)
  assert.equal(wZespole.osoba,nazwa);assert.equal(przyKarcie.osoba,undefined)
  // „A jutro?” nadal dotyczy tej osoby. Pytanie o zespół wraca do zespołu.
  const jutro=await zespol('A jutro?')
  assert.equal(jutro.osoba,nazwa);assert.match(jutro.tresc,/14,5 km/)
  const wszyscy=await zespol('Ile mam zawodników?')
  assert.equal(wszyscy.osoba,undefined)
  assert.equal((await zespol('A jutro?')).osoba,undefined,'po pytaniu o zespół „A jutro?” nie wraca samo do poprzedniej osoby')
  // Zmiana planu z rozmowy o zespole: propozycja mówi, o kogo chodzi, i niczego jeszcze nie zmienia.
  const skroc=await zespol('Skróć '+nazwa+' jutrzejszy bieg do 10 km')
  assert.match(skroc.tresc,/do 10 km/)
  const [p]=(await s.ok('czeslawPropozycje',{},tr)).propozycje
  assert.deepEqual([p.narzedzie,p.cel,p.osoba],['zmien-dystans','ania',nazwa])
  // Rozmowa o osobie nie trafia do historii trenera.
  const historia=JSON.stringify((await s.ok('czeslawHistoria',{},tr)).wpisy)
  assert.doesNotMatch(historia,/6,5 km|Skróć|ostatni trening/);assert.equal(historia.includes(imie+' '),false)
})

test('po cofnięciu zgody to samo pytanie nie daje niczego o tej osobie, także w dalszym ciągu rozmowy',async t=>{
  const {x,s,pyta,piotr}=await dziennik(t),tr=await piotr(),zespol=(tekst,sesja=tr)=>pyta(tekst,sesja,{miejsce:'panel'})
  assert.match((await zespol('Co Ania ma jutro w planie?')).tresc,/14,5 km/)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi','odczucia']},'cofniecie-osoby')
  const nowy=await piotr()
  for(const tekst of ['A jutro?','Co Ania ma jutro w planie?','Jak trenuje Ania?','Skróć Ani jutrzejszy bieg do 8 km']){
    const w=await s.post('czeslaw',{tekst,miejsce:'panel'},nowy),j=JSON.stringify(w.j)
    assert.ok([200,403].includes(w.s),tekst)
    assert.doesNotMatch(j,/14,5 km|Długi bieg|CTL|propozycja/,tekst+': '+j)
  }
})
