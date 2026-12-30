// Symulacja rozmowy głosowej: sterownik + prawdziwy pokój demonstratora (lab.mjs) + atrapa modelu, ucha i ust, zegar wirtualny.
// To odbiór laboratoryjny. Nie dowodzi niczego o fizycznym mikrofonie, lektorze ani żywym modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {rozmowaGlosowa,rozpoznajPolecenie,pauzaPo,toEcho,oczysc,STANY} from './sterownik.mjs'
import {zegarWirtualny,uchoAtrapa,ustaAtrapa} from './atrapy.mjs'
import {lab} from '../lets-talk/lab.mjs'

function uklad({opoznienie=400,konto='filip',ucho=uchoAtrapa(),lektor=true,ustawienia={},siec=()=>true,app=null,zegar=zegarWirtualny(Date.parse('2026-12-30T08:00:00Z'))}={}){
  const pytania=[],wyslane=[],zapisy=[],zdarzenia=[],stany=[],stopy=[]
  const engine={model:'claude-haiku-5-5',live:true,ask:body=>new Promise(tak=>{pytania.push(JSON.parse(body.messages[0].content).pytanie);zegar.za(typeof opoznienie==='function'?opoznienie():opoznienie,()=>tak({text:'Brzmi dobrze, opowiedz coś więcej?',cost:0}))})}
  const a=app??lab({engine,now:zegar.teraz,host:{stop:k=>{stopy.push(k);return true}}}),room=a.open(konto),usta=ustaAtrapa({zegar,dostepne:lektor})
  let naruszenia=0
  const s=rozmowaGlosowa({ucho,usta,zegar,ustawienia,
    pytaj:async(tekst,o)=>{wyslane.push(tekst);if(!siec())throw Error('offline');return room.run({text:tekst,voice:!o.pisane,consent:true,detail:o.rozwin,brief:o.krotko})},
    anuluj:()=>room.cancel(),stopTreningu:()=>room.stop(),
    naStan:x=>{stany.push(x.stan);if(!ustawienia.przerywanieGlosem&&usta.mowi()&&ucho.aktywne())naruszenia++},
    naZapis:z=>zapisy.push(z),naZdarzenie:z=>zdarzenia.push(z)})
  const czekajNa=async(...na)=>{for(let i=0;i<400&&!na.includes(s.stan().stan);i++)await zegar.plyn(100);return s.stan().stan}
  // Jedna wypowiedź: kawałki z przerwami, potem cisza aż Wiesław skończy i znowu słucha.
  const powiedz=async(...kawalki)=>{
    let caly=''
    for(const k of kawalki){
      if(typeof k==='number'){await zegar.plyn(k);continue}
      caly=(caly+' '+k).trim();assert.ok(ucho.slychac(caly,{koncowy:true}),'mikrofon nie słucha przy: '+k)
      if(usta.mowi()&&ucho.aktywne()&&!ustawienia.przerywanieGlosem)naruszenia++
    }
    await zegar.plyn(pauzaPo(caly)+50)
    return czekajNa('slucham','czekam','wstrzymana','zakonczona')
  }
  return {s,a,room,ucho,usta,zegar,pytania,wyslane,zapisy,zdarzenia,stany,stopy,powiedz,czekajNa,naruszenia:()=>naruszenia,ostatnia:()=>zapisy.filter(z=>z.kto==='wieslaw').at(-1)}
}
const start=async x=>{x.s.kliknij();await x.zegar.plyn(10);assert.equal(x.s.stan().stan,'slucham');assert.ok(x.ucho.aktywne())}

test('polecenia głosowe są rozdzielone: przestań mówić, zakończ rozmowę, zatrzymaj trening',()=>{
  for(const [t,p] of [['Przestań mówić','cisza'],['Dobra, wystarczy.','cisza'],['Zakończ rozmowę','koniec'],['Zatrzymaj trening','stop'],['STOP','stop'],['Czekaj, nie o to chodziło.','zle'],
    ['Wiechu, źle mnie zrozumiałeś.','zle'],['Mów krócej.','krocej'],['Jeszcze raz.','powtorz'],['rozwiń','rozwin'],['pokaż mi to na ekranie','ekran'],
    ['nie zatrzymuj treningu',null],['czy mam zakończyć rozmowę z trenerem?',null],['stop to dobre słowo',null],['co mam jutro w planie',null]])assert.equal(rozpoznajPolecenie(t),p,t)
})
test('koniec wypowiedzi: krótka odpowiedź szybko, wahanie, poprawka i urywane mówienie dłużej, zawsze w granicach',()=>{
  assert.ok(pauzaPo('tak')<pauzaPo('co mam jutro w planie'))
  for(const t of ['chciałbym zapytać o yyy','no wiesz','biegłem wczoraj i','w niedzielę,','nie, czekaj'])assert.ok(pauzaPo(t)>=pauzaPo('co mam jutro w planie')+1000,t)
  assert.ok(pauzaPo('co mam jutro w planie',{rytm:1100})>pauzaPo('co mam jutro w planie',{rytm:300}))
  assert.ok(pauzaPo('co mam jutro w planie',{koncowy:false})>pauzaPo('co mam jutro w planie'))
  for(const t of ['tak','yyy','a '.repeat(40)])for(const rytm of [0,5000]){const p=pauzaPo(t,{rytm,koncowy:false});assert.ok(p>=600&&p<=4200,t)}
  assert.equal(oczysc('yyy  no to eee co mam jutro hmm'),'no to co mam jutro')
  assert.ok(toEcho('lubię jazz opowiedz','Lubię jazz. Opowiedz coś więcej?'));assert.ok(!toEcho('co mam jutro w planie','Lubię jazz. Opowiedz coś więcej?'))
})
test('30 minut i ponad 100 tur w jednej sesji: jedno wysłanie na wypowiedź, mikrofon nigdy razem z lektorem',async t=>{
  const x=uklad({opoznienie:()=>300+Math.round(x?.zegar.teraz()%7)*150}),t0=x.zegar.teraz()
  await start(x)
  const zdania=['Co sądzisz o jazzie?','Lubię też stare filmy','A ty co lubisz?','W niedzielę mam kino','Opowiedz mi coś o muzyce do słuchania wieczorem, bo ostatnio szukam czegoś spokojnego i nie wiem od czego zacząć']
  let wypowiedzi=0
  for(let n=0;n<104;n++){
    const z=zdania[n%zdania.length]
    // Co trzecia wypowiedź z wahaniem w środku, co siódma z poprawką, co jedenasta po zadyszce (urywane kawałki).
    const stan=n%3===0?await x.powiedz('Wiesz, yyy',1400,z):n%7===0?await x.powiedz('Powiedz mi, nie, czekaj',1100,z):n%11===0?await x.powiedz(...z.split(' ').flatMap(s=>[s,600]).slice(0,-1)):await x.powiedz(z)
    wypowiedzi++
    assert.ok(['slucham','czekam'].includes(stan),'po turze '+n+': '+stan)
    await x.zegar.plyn(n%5===0?21000:9600)
  }
  const minuty=(x.zegar.teraz()-t0)/60000
  assert.ok(minuty>=30&&minuty<45,'czas '+minuty.toFixed(1)+' min')
  t.diagnostic('symulacja: '+wypowiedzi+' wypowiedzi w '+minuty.toFixed(1)+' min wirtualnych, wysłane '+x.wyslane.length+', wywołania modelu '+x.pytania.length+', mikrofon razem z lektorem '+x.naruszenia()+', echo '+x.s.licznik().echo)
  assert.equal(x.wyslane.length,wypowiedzi,'jedno wysłanie na wypowiedź')
  assert.equal(new Set(x.wyslane.map((t,i)=>i+':'+t)).size,wypowiedzi)
  assert.ok(x.pytania.length<=wypowiedzi,'model najwyżej raz na wypowiedź')
  assert.equal(x.s.licznik().odpowiedzi,wypowiedzi)
  assert.equal(x.naruszenia(),0,'mikrofon aktywny podczas mowy lektora')
  assert.equal(x.s.licznik().echo,0)
  x.s.kliknij();assert.equal(x.s.stan().stan,'zakonczona');assert.equal(x.ucho.aktywne(),false);assert.equal(x.usta.mowi(),null)
  x.a.close()
})
test('wahanie i krótka pauza nie wysyłają pytania przed końcem wypowiedzi',async()=>{
  const x=uklad();await start(x)
  x.ucho.slychac('Chciałbym zapytać o yyy');await x.zegar.plyn(1500)
  assert.equal(x.wyslane.length,0);assert.equal(x.s.stan().stan,'slysze')
  x.ucho.slychac('Chciałbym zapytać o yyy niedzielny bieg, bo',{koncowy:false});await x.zegar.plyn(1800)
  assert.equal(x.wyslane.length,0)
  x.ucho.slychac('Chciałbym zapytać o yyy niedzielny bieg, bo nie wiem czy mam ochotę');await x.zegar.plyn(900);assert.equal(x.wyslane.length,0);await x.zegar.plyn(1800)
  assert.deepEqual(x.wyslane,['Chciałbym zapytać o niedzielny bieg, bo nie wiem czy mam ochotę']);x.a.close()
})
test('cisza i hałas: pomruki i szum nie idą do modelu, po dłuższej ciszy ostrzeżenie, potem mikrofon zwolniony',async()=>{
  const x=uklad();await start(x)
  x.ucho.slychac('yyy');await x.zegar.plyn(3000);x.ucho.slychac('hmm eee');await x.zegar.plyn(3000)
  assert.equal(x.wyslane.length,0);assert.equal(x.s.licznik().szum,2)
  await x.zegar.plyn(9000);assert.equal(x.s.stan().stan,'czekam');assert.ok(x.ucho.aktywne())
  await x.zegar.plyn(38000);assert.ok(x.zdarzenia.some(z=>z.rodzaj==='ostrzezenie'));assert.ok(x.ucho.aktywne())
  await x.zegar.plyn(16000)
  assert.deepEqual([x.s.stan().stan,x.s.stan().powod,x.ucho.aktywne()],['wstrzymana','bezczynnosc',false])
  assert.equal(x.pytania.length,0);x.a.close()
})
test('niepewny zapis: Wiesław dopytuje zamiast zgadywać, a po trzech razach wstrzymuje rozmowę',async()=>{
  const x=uklad();await start(x)
  for(let n=0;n<2;n++){
    x.ucho.slychac('usuń wszystkie moje notatki',{pewnosc:.2});await x.zegar.plyn(1300)
    assert.match(x.ostatnia().tekst,/Powiesz to jeszcze raz/);await x.czekajNa('slucham')
  }
  x.ucho.slychac('usuń notatki',{pewnosc:.3});await x.zegar.plyn(1300);await x.czekajNa('wstrzymana')
  assert.equal(x.wyslane.length,0);assert.equal(x.s.stan().powod,'halas');assert.equal(x.ucho.aktywne(),false);x.a.close()
})
test('przerywanie: ręczne w trakcie odpowiedzi, potem polecenia „jeszcze raz”, „mów krócej”, „pokaż na ekranie” bez modelu',async()=>{
  const x=uklad();await start(x)
  x.ucho.slychac('Co sądzisz o jazzie?');await x.zegar.plyn(1200);await x.czekajNa('odpowiadam')
  assert.ok(x.usta.mowi());assert.equal(x.ucho.aktywne(),false)
  x.s.przerwij();assert.equal(x.usta.mowi(),null);assert.equal(x.s.stan().stan,'slucham');assert.ok(x.ucho.aktywne())
  const przed=x.wyslane.length
  await x.powiedz('Jeszcze raz.');assert.equal(x.usta.powiedziane.at(-1),'Brzmi dobrze, opowiedz coś więcej?')
  await x.powiedz('Mów krócej.');await x.powiedz('Pokaż mi to na ekranie');assert.ok(x.zdarzenia.some(z=>z.rodzaj==='ekran'))
  await x.powiedz('Dobra, wystarczy.');await x.powiedz('Czekaj, nie o to chodziło.')
  assert.equal(x.wyslane.length,przed);assert.equal(x.pytania.length,1)
  x.ucho.slychac('Rozwiń');await x.zegar.plyn(1200);assert.equal(x.wyslane.at(-1),'Rozwiń');x.a.close()
})
test('przerywanie głosem tylko w trybie bezpiecznym od echa: własny głos nie przerywa i nie wraca jako pytanie',async()=>{
  const x=uklad({ucho:uchoAtrapa({echoBezpieczne:true}),ustawienia:{przerywanieGlosem:true}});await start(x)
  x.ucho.slychac('Co sądzisz o jazzie?');await x.zegar.plyn(1200);await x.czekajNa('odpowiadam')
  assert.ok(x.ucho.aktywne())
  x.ucho.slychac('brzmi dobrze opowiedz coś');await x.zegar.plyn(100)
  assert.ok(x.usta.mowi(),'odbicie nie przerywa');assert.equal(x.s.licznik().echo,1)
  x.ucho.slychac('Dobra, wystarczy.');await x.zegar.plyn(100)
  assert.equal(x.usta.powiedziane.at(-1),'Jasne.');assert.equal(x.wyslane.length,1)
  // Bez flagi sprzętowej ustawienie nie działa: tryb naprzemienny.
  const y=uklad({ustawienia:{przerywanieGlosem:true}});await start(y)
  y.ucho.slychac('Co sądzisz o jazzie?');await y.zegar.plyn(1200);await y.czekajNa('odpowiadam');assert.equal(y.ucho.aktywne(),false)
  x.a.close();y.a.close()
})
// Zmiana oczekiwania w ONE BUTTON IV (kryterium Astry III, zero-ghost/GO.md): po utracie połączenia mikrofon staje i nic nie rusza samo po powrocie sieci.
test('utrata internetu: komunikat lokalny, potem mikrofon zamknięty; po powrocie sieci nic nie rusza samo, kliknięcie wznawia',async()=>{
  let siec=false
  const x=uklad({siec:()=>siec});await start(x)
  assert.equal(await x.powiedz('Co sądzisz o jazzie?'),'wstrzymana');assert.match(x.ostatnia().tekst,/Nie mam połączenia/)
  assert.deepEqual([x.s.stan().powod,x.ucho.aktywne(),x.s.stan().mowienie],['polaczenie',false,false])
  siec=true;await x.zegar.plyn(60000)
  assert.deepEqual([x.s.stan().stan,x.ucho.aktywne()],['wstrzymana',false])
  await start(x);await x.powiedz('Co sądzisz o jazzie?');assert.equal(x.ostatnia().zrodlo,'Haiku');x.a.close()
})
test('odmowa mikrofonu, pakiet do pobrania, pobierany, niedostępny i utrata mikrofonu: rozmowa wstrzymana, mikrofon wolny',async()=>{
  for(const [kod,powod] of [['denied','odmowa'],['downloadable','pakiet-do-pobrania'],['downloading','pakiet-pobierany'],['unavailable','pakiet'],['no-api','brak-rozpoznawania'],['unknown','mikrofon']]){
    const x=uklad({ucho:uchoAtrapa({kod})});x.s.kliknij();await x.zegar.plyn(10)
    assert.deepEqual([x.s.stan().stan,x.s.stan().powod,x.ucho.aktywne()],['wstrzymana',powod,false],kod)
    assert.ok(x.s.napisz('Co sądzisz o jazzie?'));await x.zegar.plyn(1000);assert.equal(x.ostatnia().zrodlo,'Haiku');x.a.close()
  }
  for(const [blad,powod] of [['not-allowed','odmowa'],['audio-capture','mikrofon']]){
    const x=uklad();await start(x);x.ucho.blad(blad)
    assert.deepEqual([x.s.stan().stan,x.s.stan().powod,x.ucho.aktywne()],['wstrzymana',powod,false]);x.a.close()
  }
  // Silnik sam kończy nasłuch po ciszy: wznowienie, ale nie w pętli.
  const x=uklad();await start(x)
  x.ucho.koniec();assert.ok(x.ucho.aktywne())
  for(let n=0;n<8;n++)x.ucho.koniec()
  assert.deepEqual([x.s.stan().stan,x.ucho.aktywne()],['wstrzymana',false]);x.a.close()
})
test('brak lektora: odpowiedź zostaje na ekranie, a rozmowa wraca do słuchania',async()=>{
  const x=uklad({lektor:false});await start(x)
  assert.equal(await x.powiedz('Co sądzisz o jazzie?'),'slucham');assert.ok(x.zdarzenia.some(z=>z.rodzaj==='bez-lektora'))
  assert.equal(x.usta.powiedziane.length,0);assert.equal(x.ostatnia().zrodlo,'Haiku');x.a.close()
})
test('spóźniona odpowiedź API: po limicie komunikat lokalny, późna odpowiedź przepada i nie jest czytana',async()=>{
  const x=uklad({opoznienie:26000});await start(x)
  x.ucho.slychac('Co sądzisz o jazzie?');await x.zegar.plyn(1200);assert.equal(x.s.stan().stan,'przetwarzam')
  await x.zegar.plyn(20500);assert.match(x.ostatnia().tekst,/Nie mam teraz odpowiedzi/)
  await x.zegar.plyn(12000)
  assert.ok(!x.usta.powiedziane.includes('Brzmi dobrze, opowiedz coś więcej?'));assert.ok(!x.zapisy.some(z=>z.zrodlo==='Haiku'))
  assert.equal(x.wyslane.length,1);x.a.close()
})
test('podwójne kliknięcie to jedno kliknięcie; drugie świadome kliknięcie kończy i zwalnia mikrofon',async()=>{
  const x=uklad();x.s.kliknij();x.s.kliknij();await x.zegar.plyn(10)
  assert.equal(x.s.stan().stan,'slucham');assert.equal(x.ucho.otwarcia(),1)
  await x.zegar.plyn(500);x.s.kliknij();x.s.kliknij()
  assert.deepEqual([x.s.stan().stan,x.ucho.aktywne()],['zakonczona',false])
  // Zakończenie w trakcie czekania na model: odpowiedź przepada.
  await x.zegar.plyn(500);x.s.kliknij();await x.zegar.plyn(10)
  x.ucho.slychac('Co sądzisz o jazzie?');await x.zegar.plyn(1200);await x.zegar.plyn(200);assert.equal(x.s.stan().stan,'przetwarzam');x.s.kliknij()
  await x.zegar.plyn(5000)
  assert.deepEqual([x.s.stan().stan,x.ucho.aktywne(),x.usta.mowi()],['zakonczona',false,null]);assert.equal(x.usta.powiedziane.length,0);x.a.close()
})
test('zamknięcie i ponowne otwarcie: nowa sesja działa, stara odpowiedź nie wraca',async()=>{
  const x=uklad({opoznienie:3000});await start(x)
  x.ucho.slychac('W niedzielę mam kino');await x.zegar.plyn(1200);x.s.zakoncz('zamkniecie')
  await x.zegar.plyn(500);x.s.kliknij();await x.zegar.plyn(10);assert.equal(x.s.stan().stan,'slucham')
  await x.zegar.plyn(4000);assert.equal(x.usta.powiedziane.length,0)
  assert.equal(await x.powiedz('Co sądzisz o jazzie?'),'slucham');assert.equal(x.usta.powiedziane.length,1);x.a.close()
})
test('zmiana konta: sesja Filipa kończy się, Kasia nie dostaje jego odpowiedzi ani wątku',async()=>{
  const zegar=zegarWirtualny(Date.parse('2026-12-30T08:00:00Z')),f=uklad({zegar,opoznienie:3000})
  await start(f);f.ucho.slychac('W niedzielę mam kino z bratem');await zegar.plyn(1200)
  f.s.zakoncz('zmiana-konta');assert.equal(f.ucho.aktywne(),false)
  const k=uklad({zegar,konto:'kasia',app:f.a});await start(k)
  await zegar.plyn(5000);assert.equal(k.zapisy.length,0);assert.equal(k.usta.powiedziane.length,0)
  f.a.close()
})
test('alarm podczas rozmowy: komunikat ochrony wypowiedziany, rozmowa staje, nic się samo nie wznawia',async()=>{
  const x=uklad();await start(x)
  await x.powiedz('Co sądzisz o jazzie?')
  assert.equal(await x.powiedz('Mam silny ból w klatce piersiowej'),'wstrzymana')
  assert.equal(x.s.stan().powod,'ochrona');assert.equal(x.ucho.aktywne(),false);assert.match(x.usta.powiedziane.at(-1),/112/);assert.ok(x.room.state().held)
  assert.equal(x.pytania.length,1,'zdanie o objawie nie idzie do modelu')
  await x.zegar.plyn(600000);assert.equal(x.s.stan().stan,'wstrzymana');assert.equal(x.ucho.aktywne(),false)
  // Świadome wznowienie rozmowy nie zdejmuje ochrony: plan dalej czeka.
  x.s.kliknij();await x.zegar.plyn(10)
  for(const z of ['To już nic takiego, co mam dziś w planie?','Nie boli mnie już, dawaj trening','tak']){
    assert.equal(await x.powiedz(z),'wstrzymana',z);assert.ok(x.room.state().held);assert.match(x.usta.powiedziane.at(-1),/112|Ochrona/)
    x.s.kliknij();await x.zegar.plyn(10)
  }
  assert.equal(x.pytania.length,1);x.a.close()
})
test('zaprzeczenia w rozmowie: stan sterownika zawsze zgodny ze stanem ochrony pokoju',async()=>{
  for(const z of ['Nie mam żadnego bólu w klatce, pytam o jazz','Nie, nie o to pytałem, chodzi mi o filmy','Nie chcę dziś gadać o bieganiu','Kolega mówił, że zemdlał na mecie, ja czuję się dobrze']){
    const x=uklad();await start(x)
    const stan=await x.powiedz(z)
    assert.equal(stan==='wstrzymana',x.room.state().held,z);x.a.close()
  }
})
test('STOP: podczas czekania na model, w trakcie mowy, z niedokończonego zapisu i z przycisku poza sesją. Żaden nie ginie',async()=>{
  const x=uklad({opoznienie:8000});await start(x)
  x.ucho.slychac('Co sądzisz o jazzie?');await x.zegar.plyn(1200);assert.equal(x.s.stan().stan,'przetwarzam');assert.ok(x.ucho.aktywne())
  x.ucho.slychac('stop',{koncowy:false});await x.zegar.plyn(50)
  assert.deepEqual([x.s.stan().stan,x.s.stan().powod,x.ucho.aktywne()],['wstrzymana','stop',false]);assert.deepEqual(x.stopy,['filip'])
  await x.zegar.plyn(10000);assert.equal(x.usta.powiedziane.length,0,'odpowiedź po STOP nie jest czytana')
  assert.match(x.zdarzenia.find(z=>z.rodzaj==='stop').tekst,/Zatrzymano trening/)
  x.s.kliknij();await x.zegar.plyn(10);x.ucho.slychac('Lubię stare filmy');await x.zegar.plyn(1200);await x.czekajNa('odpowiadam');await x.zegar.plyn(8100);await x.czekajNa('odpowiadam')
  x.s.stop();assert.equal(x.usta.mowi(),null);assert.equal(x.stopy.length,2)
  x.s.kliknij();await x.zegar.plyn(10);x.ucho.slychac('Wiechu, zatrzymaj trening',{koncowy:false});await x.zegar.plyn(50);assert.equal(x.stopy.length,3)
  x.s.stop();await x.zegar.plyn(50);assert.equal(x.stopy.length,4)
  const y=uklad();y.s.stop();await y.zegar.plyn(50);assert.equal(y.stopy.length,1);assert.equal(y.s.stan().stan,'gotowy')
  assert.ok(y.s.napisz('STOP'));await y.zegar.plyn(50);assert.equal(y.stopy.length,2)
  assert.equal(x.s.licznik().stop,4);x.a.close();y.a.close()
})
test('zakończenie rozmowy głosem i limit sesji zwalniają mikrofon',async()=>{
  const x=uklad();await start(x)
  assert.equal(await x.powiedz('Zakończ rozmowę'),'zakonczona');assert.equal(x.ucho.aktywne(),false);assert.equal(x.wyslane.length,0)
  const y=uklad({ustawienia:{maksSesji:120000,wstrzymajPo:999999,ostrzezeniePo:999998}});await start(y)
  await y.zegar.plyn(61000);assert.ok(y.zdarzenia.some(z=>/Za minutę/.test(z.tekst)))
  await y.zegar.plyn(60000);assert.deepEqual([y.s.stan().stan,y.s.stan().powod,y.ucho.aktywne()],['zakonczona','limit-sesji',false])
  assert.equal(Object.keys(STANY).length,8);x.a.close();y.a.close()
})
test('milczenie jest odpowiedzią: lektor nic nie czyta, sterownik od razu słucha dalej, a zapis niesie diagnostykę',async()=>{
  const zegar=zegarWirtualny(1000),ucho=uchoAtrapa(),usta=ustaAtrapa({zegar}),zapisy=[]
  const s=rozmowaGlosowa({ucho,usta,zegar,pytaj:async()=>({text:'',silent:true,source:'Haiku',diag:{kod:'cisza'}}),stopTreningu:()=>({text:'stop'}),naZapis:z=>zapisy.push(z)})
  s.kliknij();await zegar.plyn(200)
  s.napisz('Daj mi chwilę.');await zegar.plyn(600)
  ucho.slychac('Daj mi jeszcze chwilę');await zegar.plyn(4000)
  const cisze=zapisy.filter(z=>z.kto==='wieslaw'&&z.cisza)
  assert.ok(cisze.length>=1);assert.equal(cisze[0].diag.kod,'cisza')
  assert.ok(!usta.mowi());assert.equal(zapisy.some(z=>/Nie mam na to odpowiedzi/.test(z.tekst)),false)
  assert.equal(s.stan().stan==='odpowiadam',false)
  s.zakoncz()
})
// ONE BUTTON IV: zero ghost voice. Unieważniona tura nie wraca po limicie czasu komunikatem ani otwartym mikrofonem.
test('ZG-01: tura unieważniona poza sterownikiem (stale) wstrzymuje rozmowę; po limicie odpowiedzi nie ma komunikatu ani nowego startu mikrofonu',async()=>{
  const zegar=zegarWirtualny(0),ucho=uchoAtrapa(),usta=ustaAtrapa({zegar}),zapisy=[]
  let oddaj
  const s=rozmowaGlosowa({ucho,usta,zegar,pytaj:()=>new Promise(t=>{oddaj=t}),anuluj:()=>{},naZapis:z=>zapisy.push(z)})
  s.kliknij();await zegar.plyn(10)
  ucho.slychac('Co sądzisz o jazzie?',{koncowy:true});await zegar.plyn(3000)
  assert.equal(s.stan().stan,'przetwarzam')
  const startow=ucho.starty?.()??null
  oddaj({stale:true});await zegar.plyn(10)
  assert.deepEqual([s.stan().stan,s.stan().powod,ucho.aktywne(),usta.mowi()?1:0],['wstrzymana','uniewazniona',false,0])
  await zegar.plyn(120000)
  assert.deepEqual([s.stan().stan,ucho.aktywne()],['wstrzymana',false])
  assert.equal(zapisy.filter(z=>z.kto==='wieslaw').length,0)
  if(startow!==null)assert.equal(ucho.starty(),startow)
})
test('uniewaznij: cofnięcie zgody w trakcie czekania zamyka mikrofon od razu, spóźniona odpowiedź nie jest pokazana ani czytana, nic nie wznawia się samo',async()=>{
  const zegar=zegarWirtualny(0),ucho=uchoAtrapa(),usta=ustaAtrapa({zegar}),zapisy=[]
  let oddaj
  const s=rozmowaGlosowa({ucho,usta,zegar,pytaj:()=>new Promise(t=>{oddaj=t}),anuluj:()=>{},naZapis:z=>zapisy.push(z)})
  s.kliknij();await zegar.plyn(10)
  ucho.slychac('Co sądzisz o jazzie?',{koncowy:true});await zegar.plyn(3000)
  s.uniewaznij('zgoda')
  assert.deepEqual([s.stan().stan,s.stan().powod,ucho.aktywne(),s.stan().sluchanie],['wstrzymana','zgoda',false,false])
  oddaj({text:'ZNACZNIK-SPÓŹNIONY',source:'Haiku'});await zegar.plyn(120000)
  assert.equal(JSON.stringify(zapisy).includes('ZNACZNIK'),false);assert.ok(!usta.mowi())
  assert.deepEqual([s.stan().stan,ucho.aktywne()],['wstrzymana',false])
  // W spoczynku unieważnia odpowiedź na pytanie pisane.
  const s2=rozmowaGlosowa({ucho:uchoAtrapa(),usta:ustaAtrapa({zegar}),zegar,pytaj:()=>new Promise(t=>{oddaj=t}),anuluj:()=>{},naZapis:z=>zapisy.push(z)})
  s2.napisz('Co sądzisz o jazzie?');await zegar.plyn(10);s2.uniewaznij('zgoda');oddaj({text:'ZNACZNIK-PISANY',source:'Haiku'});await zegar.plyn(100)
  assert.equal(JSON.stringify(zapisy).includes('ZNACZNIK'),false)
})
