import test from 'node:test'
import assert from 'node:assert/strict'
import {podobnyDystans,porownaj,przestawionyZegar,rodzaj,sasiedniDzien,start,tenSamDystans,wyrazne} from './ten-sam-bieg.mjs'

const U=Date.parse('2026-12-20T07:00:00Z'),MIN=60000,H=60*MIN
const z=(utc,metry,czas,dodatek={})=>({utc,metry,czas,ruch:null,start:'urzadzenie',...dodatek}),reka=(utc,metry,czas,dodatek={})=>z(utc,metry,czas,{start:'dzien',...dodatek})
const wObie=(a,b,wynik,opis)=>{assert.equal(porownaj(a,b),wynik,opis);assert.equal(porownaj(b,a),wynik,opis+' (odwrotnie)')}

test('ten sam trening: ta sama zasada w obie strony, a sam dzień i dystans nigdy nie wystarczają',()=>{
  // Dwa urządzenia.
  wObie(z(U,10000,3300),z(U+40000,10060,3290),'ten sam','dwa zegarki na jednej trasie')
  wObie(z(Date.parse('2026-12-20T22:59:30Z'),5000,1800),z(Date.parse('2026-12-20T23:00:30Z'),5000,1800),'ten sam','start po obu stronach północy')
  wObie(z(U,10000,3300),z(U+10*H,10000,3300),'inny','dwa równe biegi jednego dnia')
  wObie(z(U,5000,1800),z(U,5600,1800),'moze','ten sam start, a dystans różny o ponad pół kilometra')
  wObie(z(U,42200,14400),z(U+90*MIN,20000,7000),'moze','zegarek włączony w połowie maratonu')
  wObie(z(U,10000,43200,{ruch:3300}),z(U+11*H,10000,3300),'moze','zegarek niewyłączony po porannym biegu nie pochłania wieczornego')
  wObie(z(U,10000,43200,{ruch:3300}),z(U+50*MIN,10000,3300),'moze','zegarek niewyłączony, a drugi bieg ruszył przed upływem godziny')
  wObie(z(U,400,90),z(U+3*MIN,400,90),'inny','krótkie odcinki jeden po drugim')
  wObie(z(U,400,60),z(U+110000,400,60),'moze','dwie minuty to jeszcze rozbieżność zegarów')
  // Nowy Jork w listopadzie: stara baza ma 20:00 czasu miejscowego zapisane jak polskie, a naprawdę było to 1:00 w nocy UTC.
  const nowyJork=z(Date.parse('2026-11-21T01:00:00Z'),9000,2900,{strefa:'America/New_York'}),wStarej=z(Date.parse('2026-11-20T19:00:00Z'),9040,2900,{bezStrefy:true})
  wObie(nowyJork,wStarej,'moze','przesunięta godzina z zagranicy')
  wObie(nowyJork,{...wStarej,bezStrefy:false},'inny','po poprawce godzina jest pewna')
  wObie(nowyJork,{...wStarej,metry:12000},'inny','inny dystans')
  wObie(wStarej,{...wStarej,utc:wStarej.utc-10*H},'inny','dwa biegi z tego samego zegarka mają to samo przesunięcie')
  wObie(z(wStarej.utc+20000,9000,2900),wStarej,'ten sam','w Polsce godzina się zgadza')
  wObie(z(wStarej.utc+20000,9000,2900,{strefa:'Europe/Berlin'}),wStarej,'ten sam','w Berlinie jest ta sama')
  wObie(z(wStarej.utc+20000,9000,2900,{strefa:'Asia/Tokyo'}),wStarej,'moze','w Tokio zgodność byłaby zbiegiem okoliczności')
  // Ultra: jeden zegarek mierzy czas z postojami, drugi w ruchu.
  wObie(z(U,100400,14.5*3600),z(U+MIN,101300,12.2*3600),'ten sam','ultra z postojami')
  wObie(z(U,100400,14.5*3600),z(U+50*MIN,97000,13*3600),'ten sam','drugi zegarek włączony na ultra po niecałej godzinie')
  wObie(z(U,100000,14*3600),z(U,60000,8*3600),'moze','bateria padła w połowie ultra')
  // Wpis z ręki w starej aplikacji: godzina nic nie znaczy.
  wObie(z(U,10020,3300),reka(U+9*H,10000,3310),'moze','wpis z ręki wieczorem')
  wObie(z(U,10020,3300),reka(U,10000,3300),'moze','nawet identyczny wpis z ręki to tylko pytanie')
  wObie(z(U,10020,3300),reka(U,15000,5000),'inny','inny dystans')
  wObie(z(U,10020,3300),reka(U+30*H,10000,3300),'inny','inny dzień')
  wObie(z(U,10020,3300),reka(U,10000,3300,{rodzaj:'rower'}),'inny','rower to nie bieg')
  wObie(z(Date.parse('2026-12-20T22:20:00Z'),13000,4500),reka(Date.parse('2026-12-21T06:00:00Z'),13000,null),'moze','bieg przez północ wpisany z datą mety')
  wObie(z(Date.parse('2026-12-20T22:03:00Z'),10000,3390),reka(Date.parse('2026-12-21T06:00:00Z'),10000,null),'moze','meta pół minuty przed północą, wpis już z nową datą')
  wObie(z(Date.parse('2026-12-20T20:30:00Z'),10000,3300),reka(Date.parse('2026-12-21T06:00:00Z'),10000,null),'inny','meta o 22:25 to jeszcze nie następny dzień')
  wObie(z(Date.parse('2026-12-20T23:01:00Z'),10000,3300),reka(Date.parse('2026-12-20T17:00:00Z'),10000,null),'moze','start minutę po północy, a na zegarku zawodów jeszcze przed')
  wObie(z(Date.parse('2026-12-18T11:00:00Z'),310000,48*3600),reka(Date.parse('2026-12-19T11:00:00Z'),310000,null),'moze','bieg 48-godzinny wpisany pod środkowym dniem')
  wObie(z(Date.parse('2026-12-21T01:00:00Z'),9000,2900,{strefa:'America/New_York'}),reka(Date.parse('2026-12-20T17:00:00Z'),9000,2900),'moze','Nowy Jork: tam jeszcze poprzedni dzień')
  wObie(z(Date.parse('2026-12-21T01:00:00Z'),9000,2900,{strefa:'America/New_York'}),reka(Date.parse('2026-12-21T11:00:00Z'),9000,2900),'moze','Nowy Jork: w Polsce już następny dzień i z taką datą ktoś go wpisał')
  wObie(z(Date.parse('2026-12-20T21:00:00Z'),9000,2900,{strefa:'Asia/Tokyo'}),reka(Date.parse('2026-12-21T03:00:00Z'),9000,2900),'moze','Tokio: tam już następny dzień')
  // Godzina wpisana z pamięci w One.
  wObie(z(U,5000,1500),z(U+40*MIN,5000,1500,{start:'podany'}),'moze','pomyłka o kwadrans')
  wObie(z(U,5000,1500),z(U+3*H,5000,1500,{start:'podany'}),'inny','podana godzina wyraźnie inna')
  wObie(z(Date.parse('2026-12-20T23:20:00Z'),8000,2700,{start:'podany'}),reka(Date.parse('2026-12-20T17:00:00Z'),8000,null),'moze','podana godzina tuż po północy, a w starej aplikacji jeszcze poprzedni dzień')
  wObie(z(Date.parse('2026-12-21T00:20:00Z'),8000,2700,{start:'podany'}),reka(Date.parse('2026-12-20T17:00:00Z'),8000,null),'inny','ponad godzinę po północy to już ten dzień')
  wObie(z(U,5000,1500,{start:'podany'}),z(U+40*MIN,5000,1500,{start:'podany'}),'inny','dwa starty podane przez tę samą osobę')
  wObie(z(U,5000,1500),z(U,5000,1500,{start:'podany'}),'moze','godzina z pamięci nie jest dowodem, nawet gdy wszystko się zgadza')
  wObie(z(U,5000,1500,{start:'podany'}),z(U+10*MIN,8000,2500,{start:'podany'}),'moze','podane godziny zachodzą na siebie')
})

test('zegar przestawiony o równe godziny: pytanie, nigdy cichy wniosek',()=>{
  const p=(ms,metry=10040,czas=3310,o={})=>[z(U,10000,3300),z(U+ms,metry,czas,o)],g=(...a)=>{const [x,y]=p(...a);assert.equal(przestawionyZegar(x,y),przestawionyZegar(y,x));return przestawionyZegar(x,y)}
  for(const n of [1,2,3]){wObie(...p(n*H),'moze','dokładnie '+n+' godz.');assert.deepEqual([g(n*H),g(-n*H),g(n*H+2*MIN),g(n*H-2*MIN)],[n,n,n,n])}
  assert.deepEqual([g(0),g(4*H),g(H+2*MIN+1),g(H-2*MIN-1),g(1.5*H)],[0,0,0,0,0]);wObie(...p(H+3*MIN),'inny','trzy minuty obok równej godziny');wObie(...p(4*H),'inny','cztery godziny')
  // Dystans do 5 procent, czas do jednego procenta, a przy krótkich biegach do 10 sekund. Wystarczy zgoda czasu w ruchu.
  assert.deepEqual([g(H,10500),g(H,10540),g(H,10000,3333),g(H,10000,3334),g(H,10000,3334,{ruch:3300})],[1,0,1,0,1]);assert.deepEqual([610,611].map(c=>przestawionyZegar(z(U,2000,600),z(U+H,2000,c))),[1,0])
  assert.deepEqual([g(H,10000,3300,{start:'podany'}),g(H,10000,3300,{start:'dzien'}),g(H,10000,3300,{rodzaj:'marsz'})],[0,0,0])
  const z2=(x,y)=>przestawionyZegar(z(U,10000,3300,{dostawca:x}),z(U+H,10000,3300,{dostawca:y}));assert.deepEqual([z2('telefon','telefon'),z2('telefon','intervals'),z2('intervals','intervals'),z2('gpx','telefon')],[0,1,1,1])
})

test('zegarek przy godzinie z domu: pytanie, gdy starty dzieli dokładnie różnica stref',()=>{
  const g=(strefa,h,o={})=>{const [x,y]=[z(U,10000,3300,{strefa}),z(U+h*H,10040,3310,{strefa:'Europe/Warsaw',...o})];assert.equal(przestawionyZegar(x,y),przestawionyZegar(y,x));return przestawionyZegar(x,y)}
  // Zima: Tokio 8 godzin, Delhi 4,5, Nowy Jork 6, Kiritimati 13. Obca różnica i bieg w Polsce nie pytają.
  assert.deepEqual([g('Asia/Tokyo',8),g('Asia/Tokyo',-8),g('Asia/Kolkata',4.5),g('America/New_York',6),g('Pacific/Kiritimati',13)],[8,8,4.5,6,13])
  assert.deepEqual([g('Asia/Tokyo',7),g('Asia/Tokyo',8+3/60),g('Europe/Warsaw',8),g(undefined,8),g('Asia/Tokyo',8,{czas:3400}),g('Asia/Tokyo',8,{start:'podany'}),g('Asia/Tokyo',32)],[0,0,0,0,0,0,0])
  // Latem ta sama strefa jest godzinę bliżej: liczy się dzień biegu, a nie stała liczba.
  const L=Date.parse('2026-07-01T07:00:00Z');assert.equal(przestawionyZegar(z(L,10000,3300,{strefa:'Asia/Tokyo'}),z(L+7*H,10000,3300)),7)
  wObie(z(U,10000,3300,{strefa:'Asia/Tokyo'}),z(U+8*H,10000,3300),'moze','pytanie, nigdy cichy wniosek')
})

test('ten sam trening: progi, rodzaje i poszlaki',()=>{
  assert.deepEqual([[10000,10300],[10000,10540],[100000,104900],[5000,0]].map(([a,b])=>tenSamDystans({metry:a},{metry:b})),[true,false,true,false])
  assert.deepEqual([[5000,5500],[5000,5600],[20000,22000],[20000,22300]].map(([a,b])=>podobnyDystans({metry:a},{metry:b})),[true,false,true,false])
  assert.deepEqual(['Spokojny','Wybieganie','Spacer','Nordic walking','Rower',null].map(rodzaj),['bieg','bieg','marsz','marsz','rower','null'])
  const w=(dostawca,zrodlo,dodatek)=>start({dostawca,zrodlo,...dodatek})
  assert.deepEqual([w('biegamy','recznie'),w('biegamy','sprzet'),w('reczny','recznie'),w('intervals','recznie'),w('intervals','sprzet'),w('gpx','recznie'),w('telefon','gps'),w('intervals','sprzet',{start:'dzien'})],
    ['dzien','urzadzenie','podany','podany','urzadzenie','urzadzenie','urzadzenie','dzien'])
  // Podpowiedź: kopia zegarka z ręki. Dwa treningi na tej samej pętli w innym tempie nią nie są.
  assert.deepEqual([wyrazne(z(U,10020,3300),reka(U,10000,3310)),wyrazne(z(U,10020,3300),reka(U,10000,null)),wyrazne(z(U,12370,3920),reka(U,12000,3900)),wyrazne(z(U,10020,3300),reka(U,10000,2400))],[true,true,true,false])
  // Tokio w listopadzie, w One wpisane z ręki czasem polskim: 20:08 dziesiątego. Zegarek ma w starej bazie 4:08 jedenastego.
  const zTokio=z(Date.parse('2026-11-11T03:08:00Z'),21100,6700,{bezStrefy:true}),reczny=z(Date.parse('2026-11-10T19:10:00Z'),21200,6720,{start:'podany'})
  assert.deepEqual([porownaj(reczny,zTokio),sasiedniDzien(reczny,zTokio),sasiedniDzien(reczny,{...zTokio,bezStrefy:false}),sasiedniDzien(reczny,{...zTokio,czas:9000})],['inny',true,false,false])
  // Ultra: 14 godzin z postojami i 11 w ruchu to nadal może być ten sam bieg, wpisany pod dniem mety. Przy dziesiątce taka różnica czasu już nie.
  assert.deepEqual([[100000,14,11],[10000,1.4,1.1]].map(([m,x,y])=>sasiedniDzien(z(U,m,x*3600),reka(U+26*H,m,y*3600))),[true,false])
  // Sąsiedni dzień liczy się tylko razem z dystansem i czasem.
  const poPolnocy=reka(U+26*H,10000,3300)
  assert.deepEqual([sasiedniDzien(z(U,10020,3300),poPolnocy),sasiedniDzien(z(U,10020,2500),poPolnocy),sasiedniDzien(z(U,10900,3300),poPolnocy),sasiedniDzien(z(U,10020,3300),z(U+26*H,10000,3300)),sasiedniDzien(z(U,10020,3300),reka(U+60*H,10000,3300))],
    [true,false,false,false,false])
})
