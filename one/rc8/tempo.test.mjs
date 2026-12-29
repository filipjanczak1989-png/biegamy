// RC8-01 „Trust the pace”: trwała regresja. Tempo całkowite i tempo w ruchu u Wiesława, na prawdziwym serwerze One, dane syntetyczne.
// Przypadki, pytania i wartości oczekiwane: egzamin.mjs. Bez poprawki ten plik nie przechodzi (dowód: one/rc8/wyniki/before.json).
import test from 'node:test'
import assert from 'node:assert/strict'
import {egzamin,ocen,oczekiwane,tempo,WARIANTY} from './egzamin.mjs'
import {tempoBiegu,tempoOkresu,pomiarTempa,porownywalneTempo} from '../rodzaje.mjs'
import {podstawaTempa,tempaWpisu,zdanieOTempie,zdanieOPostojachOkresu,zdanieOTempieOkresu,opisWpisu} from '../czeslaw/tempo.mjs'
import {plaski,opisWpisu as opisPrzypiety} from '../czeslaw/lokalne.mjs'
import {pytanieOOkres} from '../czeslaw/okresy.mjs'

test('RC8-01 sprawdzian sam się sprawdza: odpowiedzi sprzed poprawki i celowo zepsute nie przechodzą',()=>{
  const b=oczekiwane([{metry:10000,czas:3300,ruch:3000}])
  assert.deepEqual([b.calosc,b.ruch,tempo(3300,9500),tempo(3000,9500)],['5:30','5:00','5:47','5:16'])
  // Zgłoszenie Wicedyrektora, słowo w słowo.
  assert.notDeepEqual(ocen('Ten tydzień, od 21 do 23 grudnia: średnie tempo 5:30/km z 1 biegu, 10 km.',{pyta:'ruch',...b}),[])
  assert.notDeepEqual(ocen('Ostatni bieg: 2026-12-22, bieg, 10 km, 55:00, 5:00/km.',{pyta:'calosc',...b}),[])
  // Liczby zamienione miejscami, podstawa przemilczana, czas całkowity podany jako ruch, brak pomiaru zastąpiony po cichu.
  assert.notDeepEqual(ocen('Tempo w ruchu: 5:30/km. Z postojami: 5:00/km.',{pyta:'ruch',...b}),[])
  assert.notDeepEqual(ocen('Tempo 5:00/km.',{pyta:'ruch',...b}),[])
  assert.notDeepEqual(ocen('Tempo całkowite, z postojami: 5:30/km. W ruchu: 5:00/km.',{pyta:'ruch',...b}),[],'pytanie o ruch, odpowiedź zaczyna od całkowitego')
  assert.notDeepEqual(ocen('Tempo w ruchu: 5:38/km.',{pyta:'ruch',...oczekiwane([{metry:8000,czas:2700}])}),[])
  assert.deepEqual(ocen('Tempo w ruchu: 5:00/km (10 km, 50:00 w ruchu). Z postojami: 5:30/km (55:00).',{pyta:'ruch',...b}),[])
})

test('RC8-01 kontrakt obliczeń: suma czasów przez sumę dystansów, pomiar ruchu tylko tam, gdzie jest, bez zaokrągleń po drodze',()=>{
  const bieg=(metry,czas,ruch,grupa='bieg')=>({grupa,metry,czas,ruch})
  assert.deepEqual(tempoOkresu([bieg(10000,3300,3000),bieg(5000,1500,1400)]),{biegow:2,metry:15000,czas:4800,wRuchu:{biegow:2,metry:15000,czas:4800,sekundy:4400}})
  // Brak pomiaru (null, brak pola), zero i pomiar niemożliwy (dłuższy od całego czasu) to nie jest czas w ruchu. Nie zastępuje go cały czas.
  for(const ruch of [null,undefined,0,3301,-5])assert.deepEqual(tempoOkresu([bieg(10000,3300,ruch),bieg(5000,1500,1400)]).wRuchu,{biegow:1,metry:5000,czas:1500,sekundy:1400},String(ruch))
  // Rower, spacer, siła i bieg bez dystansu albo czasu nie wchodzą do tempa biegu.
  assert.deepEqual(tempoOkresu([bieg(10000,3300,3000),bieg(31200,4500,null,'rower'),bieg(5000,3600,null,'inne'),bieg(null,2400,null,'sila'),bieg(null,1800,1700),bieg(0,1800,1700),bieg(5000,0,0)]),
    {biegow:1,metry:10000,czas:3300,wRuchu:{biegow:1,metry:10000,czas:3300,sekundy:3000}})
  assert.deepEqual(tempoOkresu([]),{biegow:0,metry:0,czas:0,wRuchu:{biegow:0,metry:0,czas:0,sekundy:0}})
  assert.deepEqual(tempaWpisu(bieg(7315,2400,2300)),{calosc:2400*1000/7315,ruch:2300*1000/7315})
  assert.deepEqual([tempaWpisu(bieg(10000,3300,0)).ruch,tempaWpisu(bieg(10000,3300,3400)).ruch,tempaWpisu(bieg(null,3300,3000)),tempaWpisu(bieg(10000,0,0))],[null,null,null,null])
  // Reguła jednego biegu (RCII-03) zostaje: tempo z czasu w ruchu, gdy jest, inaczej z całego. Rekordy i prognozy jej nie używają i nie są tu zmieniane.
  assert.deepEqual([tempoBiegu(bieg(10000,3300,3000)),tempoBiegu(bieg(10000,3300,null)),tempoBiegu(bieg(10000,3300,0))],[300,330,330])
  // Półmaraton co do pół metra: obliczenia przyjmują ułamek, choć dziennik zapisuje pełne metry.
  assert.match(zdanieOTempie(bieg(21097.5,6330,6200),'calosc'),/^Tempo całkowite, z postojami: 5:00\/km \(21,1 km w 1:45:30\)\. W ruchu: 4:54\/km/)
})

test('RC8-01 podstawa z pytania: ruch, całość albo brak wskazania',()=>{
  const p=t=>podstawaTempa(plaski(t))
  for(const t of ['w ruchu','bez postojów','bez przerw','netto','nie licząc postojów','gdy nie liczyć przerw','samego biegania','bez zatrzymań','licząc tylko czas w ruchu','odliczając postoje','czas ruchu'])assert.equal(p('jakie tempo '+t),'ruch',t)
  for(const t of ['całkowite','z postojami','razem z przerwami','od startu do mety','brutto','licząc przerwy','wliczając postoje na światłach','bez odliczania postojów','łącznie z postojami','cały czas'])assert.equal(p('jakie tempo '+t),'calosc',t)
  for(const t of ['','średnie','z postojami i bez','w ruchu i całkowite','oba tempa'])assert.equal(p('jakie tempo '+t),null,t)
  // Okres niesie podstawę w mierze, żeby dopytanie o inny okres jej nie zgubiło.
  const dzis='2026-12-23',o=(t,przed)=>{const x=pytanieOOkres(t,dzis,przed);return x&&[x.od,x.do,x.miara]}
  assert.deepEqual(o('Jakie było średnie tempo w ruchu w tym tygodniu?'),['2026-12-21','2026-12-23','tempo-ruch'])
  assert.deepEqual(o('Jakie było średnie tempo od startu do mety w zeszłym tygodniu?'),['2026-12-14','2026-12-20','tempo-calosc'])
  assert.deepEqual(o('W jakim tempie biegłam w tym tygodniu, nie licząc postojów?'),['2026-12-21','2026-12-23','tempo-ruch'])
  assert.deepEqual(o('Jakie miałam średnie tempo w tym tygodniu?'),['2026-12-21','2026-12-23','tempo'])
  const przed={od:'2026-12-21',do:'2026-12-23',typ:'tydzien',trwa:true,ile:0,miara:'tempo-ruch'}
  assert.deepEqual(o('A z poprzedniego?',przed),['2026-12-14','2026-12-20','tempo-ruch'])
  assert.deepEqual(o('A całkowite?',przed),['2026-12-21','2026-12-23','tempo-calosc'])
  assert.equal(o('Jakie było tempo całkowite ostatniego biegu?',przed),null,'jeden bieg to nie okres, także zaraz po rozmowie o tygodniu')
  // Daty z kropką i pytania spoza tematu zostają przy dotychczasowych regułach.
  assert.deepEqual(o('ile przebiegłem od 3.11 do 9.11'),['2026-11-03','2026-11-09','km'])
  for(const t of ['Jakie tempo mam biec jutro?','Jakie tempo na start w tym tygodniu?'])assert.equal(o(t),null,t)
  assert.equal(o('Ile biegów tempowych w tym tygodniu?')[2],'liczba','rodzaj biegu „Tempo” to nie pytanie o tempo')
})

test('RC8-01 zdania: podstawa zawsze nazwana, brak pomiaru powiedziany wprost, plik przypięty bez zmian',()=>{
  const w={grupa:'bieg',metry:10000,czas:3300,ruch:3000},bez={grupa:'bieg',metry:8000,czas:2700,ruch:null}
  assert.equal(zdanieOTempie(w,'calosc'),'Tempo całkowite, z postojami: 5:30/km (10 km w 55:00). W ruchu: 5:00/km (50:00).')
  assert.equal(zdanieOTempie(w,'ruch'),'Tempo w ruchu: 5:00/km (10 km, 50:00 w ruchu). Z postojami: 5:30/km (55:00).')
  assert.equal(zdanieOTempie(w),zdanieOTempie(w,'ruch'),'bez wskazania: reguła RCII-03, czas w ruchu pierwszy, całkowity obok')
  assert.equal(zdanieOTempie(bez,'ruch'),'Czasu w ruchu ten wpis nie ma, więc tempa w ruchu nie podam. Tempo całkowite, z postojami: 5:38/km (8 km w 45:00).')
  assert.equal(zdanieOTempie({...bez,ruch:0},'ruch'),zdanieOTempie(bez,'ruch'))
  assert.equal(zdanieOTempie(bez),'Tempo całkowite, z postojami: 5:38/km (8 km w 45:00). Czasu w ruchu ten wpis nie ma.')
  assert.equal(opisPrzypiety(w),'bieg, 10 km, 55:00, 5:00/km','lokalne.mjs jest przypięty i czyta go World: zostaje, jak był')
  assert.equal(opisWpisu(w),'bieg, 10 km, 55:00, 5:00/km w ruchu (50:00), z postojami 5:30/km')
  assert.equal(opisWpisu(bez),'bieg, 8 km, 45:00, 5:38/km')
  assert.equal(opisWpisu({grupa:'rower',rodzaj:'Rower',metry:31200,czas:4500,ruch:4000}),opisPrzypiety({grupa:'rower',rodzaj:'Rower',metry:31200,czas:4500,ruch:4000}))
  const okres=l=>({tempo:tempoOkresu(l)})
  assert.equal(zdanieOTempieOkresu(okres([w,{...bez}]),'X','ruch'),'X: średnie tempo w ruchu: 5:00/km z 1 biegu, 10 km, 50:00 w ruchu. Pomiar czasu w ruchu ma 1 z 2 biegów, więc tempo w ruchu liczę tylko z nich (10 km). Z postojami: 5:33/km ze wszystkich 2 biegów.')
  assert.equal(zdanieOTempieOkresu(okres([bez]),'X','ruch'),'X: ten bieg nie ma pomiaru czasu w ruchu, więc tempa w ruchu nie podam. Średnie tempo całkowite, z postojami: 5:38/km z 1 biegu, 8 km w 45:00.')
  assert.equal(zdanieOTempieOkresu(okres([]),'X','ruch'),null)
})

test('RC8-01 egzamin na serwerze One: 20 przypadków A–T, warianty pytań, trener',async t=>{
  assert.ok(WARIANTY.filter(Boolean).length>=30)
  const wiersze=await egzamin(t)
  assert.deepEqual(wiersze.filter(w=>w.bledy.length).map(w=>'['+w.przypadek+'] '+w.pytanie+' → '+w.odpowiedz.slice(0,200)+' !! '+w.bledy.join('; ')),[])
  assert.ok(wiersze.length>=110,'egzamin ma komplet wierszy: '+wiersze.length)
  for(const p of ['A','B','C','D','E','F','G','H','I','J','K','L','M i N','O','P','Q','R','S','T','warianty','trener'])assert.ok(wiersze.some(w=>w.przypadek===p),'przypadek '+p)
})

test('Postoje okresu u Wiesława: pięć stanów wiedzy, a „bez postojów” tylko przy pełnym pomiarze, także z biegiem bez dystansu',()=>{
  const w=(metry,czas,ruch)=>({grupa:'bieg',rodzaj:'Spokojny',dzien:'2026-12-22',metry,czas,ruch}),zd=l=>zdanieOPostojachOkresu({postoje:pomiarTempa(l).postoje,bieg:{czas:l.reduce((n,x)=>n+x.czas,0)}},'Ten tydzień')
  assert.equal(zd([w(10000,3000,3000)]),'Ten tydzień: bez postojów. Cały czas w ruchu: 50:00 (1 bieg).')
  // Dawniej bieg bez dystansu wypadał z rachunku i odpowiedź brzmiała „bez postojów”.
  assert.equal(zd([w(10000,3000,3000),w(null,2100,1800)]),'Ten tydzień: w ruchu 1:20:00, postoje 5:00, razem 1:25:00 (2 biegi).')
  assert.equal(zd([w(10000,3300,3000),w(null,1800,null)]),'Ten tydzień: pomiar czasu w ruchu ma 1 z 2 biegów. Na nich: w ruchu 50:00, postoje 5:00, razem 55:00. O pozostałym biegu tego nie wiem.')
  assert.equal(zd([w(10000,3000,null)]),'Ten tydzień: ten bieg nie ma pomiaru czasu w ruchu, więc nie rozdzielę biegu i postojów. Cały czas: 50:00.')
  assert.equal(zd([]),null)
})
test('Porównania biegów: jedna podstawa tempa dla wszystkich i łączny czas przez łączny dystans',()=>{
  const a={metry:10000,czas:3300,ruch:3000},b={metry:5000,czas:1500,ruch:null},c={metry:5000,czas:1800,ruch:1700}
  assert.deepEqual((({podstawa,jak,jedno,razem})=>[podstawa,jak,jedno(a),jedno(b),razem([a,b])])(porownywalneTempo([a,b])),['calosc',' z postojami',330,300,320])
  assert.deepEqual((({podstawa,jak,jedno,razem})=>[podstawa,jak,jedno(a),jedno(c),razem([a,c])])(porownywalneTempo([a,c])),['ruch',' w ruchu',300,340,313])
  assert.equal(porownywalneTempo([b,{...b,ruch:1500}]).jak,'')
})
