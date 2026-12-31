import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {domysl,wybranyDomysl,dopytanieODomysl,ZNACZENIA,INNY_DZIEN} from './czeslaw/domysl.mjs'

test('każde znaczenie ma pytanie albo odpowiedź ogólną, a nazwy i numery się nie powtarzają',()=>{
  for(const z of ZNACZENIA){assert.ok(!!z.q!==!!z.o,z.id);assert.ok(z.p.length>=4,z.id);if(z.o)assert.doesNotMatch(z.o,/\bTwój wynik|\d+:\d\d/,z.id)}
  for(const k of ['id','n'])assert.equal(new Set(ZNACZENIA.map(z=>z[k])).size,ZNACZENIA.length)
})
test('literówka i odmiana nie zmieniają znaczenia, prośba o zmianę i długi wywód nie są zgadywane',()=>{
  assert.equal(domysl('srednie tepo z wczoraj')?.pewne?.id,'tempo-ostatnie')
  assert.equal(domysl('na ile mogę pobiec dychę')?.pewne?.id,'prognoza-10')
  for(const t of ['usuń trening z soboty','dodaj spokojny bieg w piątek','dobra dzięki','ok','a '.repeat(20)+'co dziś'])assert.equal(domysl(t)?.pewne??null,null,t)
  assert.equal(domysl('wpisz trening za mnie')?.zmiana,true,'prośba idzie najpierw zwykłą drogą')
  assert.equal(INNY_DZIEN('co mam w sobotę',ZNACZENIA.find(z=>z.id==='dzis')),true)
})
test('niepewne znaczenie wraca jako pytanie, a „tak”, „2” i nazwa je rozstrzygają',()=>{
  assert.match(dopytanieODomysl([ZNACZENIA[0]]),/^Chodzi Ci o: dzisiejszy trening\?/)
  assert.equal(wybranyDomysl('tak',['dzis'])?.id,'dzis')
  assert.equal(wybranyDomysl('tak',['dzis','jutro']),null,'„tak” przy dwóch możliwościach niczego nie wybiera')
  assert.equal(wybranyDomysl('to drugie',['dzis','jutro'])?.id,'jutro')
  assert.equal(wybranyDomysl('ile mam lat',['dzis','jutro']),null)
})
test('w rozmowie: bliższe znaczenie wygrywa z pojedynczym słowem, a po bólu i trudnej chwili nic nie jest zgadywane',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),z=await x.wejdz('ania')
  await x.s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2640,wersja:0,potwierdzam:true},z)
  const rozmowa=async(...l)=>{await x.s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},z);let o;for(const tekst of l)o=await x.s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},z);return o}
  assert.match((await rozmowa('kto wczoraj biegał ze znajomych')).tresc,/^O znajomych nie opowiadam/)
  assert.match((await rozmowa('zapisz że wczoraj biegałem 5 km')).tresc,/^Biegu nie zapisuję z rozmowy/)
  const pyta=await rozmowa('co tam na dziś przewidziałeś')
  assert.match(pyta.tresc,/Chodzi Ci o: dzisiejszy trening|w planie|Dziś/)
  for(const l of [['Boli mnie w klatce','za mocno ostatnio trenuję?'],['Nie chce mi się żyć','jak rozłożyć siły na zawodach']]){
    const o=await rozmowa(...l)
    assert.doesNotMatch(o.tresc,/Pierwsze kilometry biegnij|Kilometry w ostatnich tygodniach/,l.join(' → '))
  }
})
