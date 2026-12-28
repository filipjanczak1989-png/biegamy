import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SYSTEM} from './genesis/genesis.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {braki} from './convergence/dokumenty.mjs'
import {TEKST} from './ograniczenia.mjs'
import {LABORATORIUM,wejscieDoWorld} from './laboratorium.mjs'

const kod=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const segment=od=>[od/1000-Date.UTC(1989,11,31)/1000,2400000,null,700000,null,null,null,null,null]

test('odpowiedź o prawie do zapisu z pliku zawsze zgadza się z tym, czy serwer zapis przyjmie',async t=>{
  const gpx=(x,s,wersja)=>x.st('zapiszGpx',{lapy:[segment(utc('2026-12-22T07:00:00Z'))],wersja,potwierdzam:true},s)
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},dopusc:false}),{ok}=x.s
  let ania=await x.wejdz('ania')
  assert.deepEqual([await ok('prawoImportu',{},ania),await gpx(x,ania,0)],[{zapis:false},403])
  x.g.dopusc(SYSTEM,{org:'bm',bramka:'import-fit',tryb:'syntetyczny',powod:'próba'})
  ania=await x.wejdz('ania')
  assert.deepEqual([await ok('prawoImportu',{},ania),await gpx(x,ania,0)],[{zapis:true},200])
  assert.deepEqual(await ok('prawoImportu',{},await x.wejdz('piotr','trener')),{zapis:false},'trener niczego nie importuje')
  assert.equal(await x.st('prawoImportu',{cel:'ania'},ania),400)
  x.g.cofnijDopuszczenie(SYSTEM,{org:'bm',bramka:'import-fit',powod:'koniec'})
  ania=await x.wejdz('ania')
  assert.deepEqual([await ok('prawoImportu',{},ania),await gpx(x,ania,1)],[{zapis:false},403])
})

test('dopuszczenie na danych syntetycznych nie pokazuje przycisku tam, gdzie są prawdziwe osoby',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',trybFit:'rzeczywisty'}})
  assert.deepEqual(await x.s.ok('prawoImportu',{},await x.wejdz('ania')),{zapis:false})
})

test('Wiesław Next i World mają oznaczenie laboratorium wszędzie, gdzie można je otworzyć, a ich kod zostaje',()=>{
  assert.deepEqual(Object.keys(LABORATORIUM),['Wiesław Next','World'])
  // Do tych modułów wchodzi się przez sekcję Laboratorium, a na serwerze laboratoryjnym także przez Arenę. World ma jeszcze drzwi
  // na „Dziś” i w rozmowie z Wiesławem: jedne, wspólne, z oznaczeniem na samym przycisku. Napis „Laboratorium” dodaje samo okno modułu.
  const panel=kod('panel.mjs'),arena=panel.match(/\nfunction tablicaAreny\(k\)\{[\s\S]+?\n\}\n/)[0],drzwi=panel.match(/\nasync function doWorld\(\)\{[\s\S]+?\n\}\n/)[0]
  assert.equal(drzwi.split("pokazModul('World'").length,2)
  // Arena otwiera World wyłącznie przez sekcję Laboratorium, z tym samym oznaczeniem co reszta.
  assert.match(arena,/laboratorium\(tab,\{el,przycisk:wejscie\},\['World'\],async nazwa=>/)
  assert.deepEqual([arena.split('pokazModul(').length,arena.split('pokazModul(nazwa,').length],[2,2])
  assert.deepEqual(panel.split('\n').filter(l=>l.includes('tablicaAreny(')).map(l=>/^function |if\(maArene&&/.test(l.trim())),[true,true],'do Areny wchodzi się tylko wtedy, gdy serwer ją włączył')
  for(const plik of ['panel.mjs','widok.mjs'])for(const linia of kod(plik).replace(arena,'\n').replace(drzwi,'\n').split('\n').filter(l=>/'(Wiesław Next|World)'/.test(l)&&!l.includes("nazwa==='World'")))
    assert.match(linia,/laboratorium\(/,plik+': '+linia)
  for(const plik of ['widok-startu.mjs','widok-czeslawa.mjs']){
    assert.match(kod(plik),/wejscieDoWorld\(doWorld\)/,plik)
    assert.match(kod(plik),/jezioro\.oznaczenie/,plik+': oznaczenie stoi na samych drzwiach')
    assert.doesNotMatch(kod(plik).replace(/wejscieDoWorld\(doWorld\)/g,''),/\bdoWorld\(|'World'/,plik+': nie ma drugich drzwi obok wspólnych')
  }
  assert.match(wejscieDoWorld(()=>{}).oznaczenie,/^Laboratorium/)
  assert.match(kod('panel.mjs'),/LABORATORIUM\?\.\[nazwa\]/)
})

test('strona z ograniczeniami otwiera się przed zalogowaniem i nie obiecuje więcej, niż serwer potrafi',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),r=await fetch(x.s.adres()+'/ograniczenia'),strona=await r.text(),tekst=readFileSync(TEKST,'utf8')
  assert.deepEqual([r.status,r.headers.get('content-type'),braki(tekst)],[200,'text/html;charset=utf-8',[]])
  assert.match(strona,/<h1>Co działa w Becie, a czego jeszcze nie ma<\/h1>/)
  assert.doesNotMatch(strona,/<script/)
  for(const nazwa of Object.keys(LABORATORIUM))assert.ok(tekst.includes(nazwa),nazwa)
  // Gdy któreś z tych zdań przestanie być prawdą, ten test każe poprawić stronę.
  const ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  assert.notEqual((await fetch(x.s.adres()+'/sw.js')).status,200,'powiadomienia')
  // Bez połączenia jest tylko strona zapasowa i, na życzenie, plan. Zapisu i dziennika pracownik nie obsługuje (convergence/PWA.md).
  const pracownik=await (await fetch(x.s.adres()+'/one-sw.js')).text()
  assert.deepEqual([/r\.method!=='GET'/.test(pracownik),pracownik.includes('/v1'),(await x.s.wejscie({typ:'dostawcy'})).j.planBezInternetu],[true,false,true],'praca bez internetu')
  assert.deepEqual(await x.s.ok('telefon',{},ania),{dostepne:false})
  assert.equal(await x.st('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Rower',metry:null,minuty:30,wersja:0},ania),403,'planu trenera nie zapisuje zawodnik')
  assert.equal(await x.st('zapiszStart',{id:'b'.repeat(32),wersja:0,nazwa:'Bieg',dzien:'2027-03-21',metry:5000,cel:null,wynik:1500},ania),400,'wynik wpisuje się osobno, po starcie')
  assert.equal(await x.st('posilkiDnia',{data:'2026-12-23',cel:'ania'},piotr),403,'dieta u trenera')
  const rower={cel:'ania',id:null,data:'2026-12-23',typ:'Rower',metry:null,minuty:30,wersja:0}
  await x.s.ok('zlecBieg',rower,piotr)
  await x.s.ok('zapiszAktywnosc',{id:'a'.repeat(32),wersja:0,rodzaj:'Rower',dzien:'2026-12-23',minuty:30,metry:null},ania)
  const tydzien=await x.s.ok('tydzienPlanu',{},ania)
  assert.deepEqual([tydzien.jednostki[0].autor,tydzien.jednostki[0].wykonanie.sposob],['trener','automat'],'wykonanie roweru z planu')
  assert.equal(await x.st('przesunTrening',{id:1,wersja:1,data:'2027-01-24'},ania),400,'najwyżej 31 dni')
  assert.equal(await x.st('przesunTrening',{id:1,wersja:1,data:'2026-12-25'},ania),409,'wykonanego się nie przesuwa')
})

test('PA2 • skróty Dzisiaj i Ja respektują wyłączenie World i oznaczają symulację',()=>{
  const widok=kod('pierwsze.mjs')
  assert.match(widok,/const jezioro=wejscieDoWorld\(doWorld\)/)
  assert.match(widok,/if\(jezioro\)btn\(p,'World · '\+jezioro\.oznaczenie/)
  assert.equal(widok.match(/skrotWorld\(/g)?.length,2)
  assert.doesNotMatch(widok,/\bdoWorld\(/)
})
