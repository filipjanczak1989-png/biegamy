// Tryby rozmowy, czytanie odpowiedzi na wiadomość wpisaną, test lektora, dziennik mowy, jedna karta naraz i wielokrotny STOP.
// Atrapy i zegar wirtualny: to nie jest dowód o fizycznym mikrofonie ani lektorze.
import test from 'node:test'
import assert from 'node:assert/strict'
import {rozmowaGlosowa,TRYBY,pauzaPo} from './sterownik.mjs'
import {zegarWirtualny,uchoAtrapa,ustaAtrapa} from './atrapy.mjs'
import {lacze} from './lacze.mjs'

function uklad({tryb,ucho=uchoAtrapa(),lektor=true,odpowiedz=()=>({text:'No i dobrze.',source:'symulacja'}),opoznienie=300,stop=null,zegar=zegarWirtualny(1000)}={}){
  const usta=ustaAtrapa({zegar,dostepne:lektor}),zapisy=[],zdarzenia=[],diag=[],stany=[],stopy=[]
  const s=rozmowaGlosowa({ucho,usta,zegar,ustawienia:tryb?{tryb}:{},naDiagnoze:d=>diag.push(d),
    pytaj:(t,o)=>new Promise((tak,nie)=>zegar.za(opoznienie,()=>{try{tak(odpowiedz(t,o))}catch(e){nie(e)}})),
    stopTreningu:stop??(()=>{stopy.push(1);return {text:'Zatrzymano trening.'}}),
    naStan:x=>stany.push(x),naZapis:z=>zapisy.push(z),naZdarzenie:z=>zdarzenia.push(z)})
  return {s,ucho,usta,zegar,zapisy,zdarzenia,diag,stany,stopy}
}
const fazy=(d,co)=>d.filter(x=>x.co===co).map(x=>x.faza)

test('tryb „piszę i czytam”: odpowiedź tylko na ekranie, lektor milczy, przycisk rozmowy nie otwiera mikrofonu',async()=>{
  const u=uklad({tryb:'pisze'})
  assert.equal(u.s.napisz('Co słychać?'),true)
  await u.zegar.plyn(5000)
  assert.equal(u.zapisy.at(-1).tekst,'No i dobrze.');assert.deepEqual(u.usta.powiedziane,[])
  u.s.kliknij();await u.zegar.plyn(2000)
  assert.equal(u.ucho.otwarcia(),0);assert.equal(u.s.stan().stan,'gotowy')
  assert.match(u.zdarzenia.at(-1).tekst,/mikrofon jest wyłączony/)
})
test('tryb „piszę, Wiesław odpowiada głosem”: odpowiedź jest czytana, mikrofon nie rusza ani w trakcie, ani po odczycie, ani po czasie',async()=>{
  const u=uklad({tryb:'pisze-glos'})
  u.s.napisz('Co słychać?');await u.zegar.plyn(400)
  assert.deepEqual(u.usta.powiedziane,['No i dobrze.']);assert.equal(u.s.stan().mowienie,true);assert.equal(u.s.stan().stan,'gotowy')
  await u.zegar.plyn(5000)
  assert.equal(u.s.stan().mowienie,false)
  assert.deepEqual(fazy(u.diag,'synteza'),['start','slychac','koniec'])
  u.s.kliknij();await u.zegar.plyn(200000)
  assert.equal(u.ucho.otwarcia(),0);assert.deepEqual(fazy(u.diag,'rozpoznawanie'),[])
  // Ochrona też jest czytana, a milczenie nie.
  const o=uklad({tryb:'pisze-glos',odpowiedz:t=>t==='ból'?{text:'Ochrona aktywna.',held:true}:{text:'',silent:true}})
  o.s.napisz('ból');await o.zegar.plyn(3000);o.s.napisz('hm');await o.zegar.plyn(3000)
  assert.deepEqual(o.usta.powiedziane,['Ochrona aktywna.']);assert.equal(o.ucho.otwarcia(),0)
})
test('tryb „rozmawiam swobodnie”: wiadomość wpisana poza sesją dostaje odpowiedź głosem i nie zaczyna sesji; w sesji działa jak dotąd',async()=>{
  const u=uklad({})
  assert.equal(u.s.tryb(),'rozmowa')
  u.s.napisz('Co słychać?');await u.zegar.plyn(6000)
  assert.deepEqual(u.usta.powiedziane,['No i dobrze.']);assert.equal(u.ucho.otwarcia(),0);assert.equal(u.s.stan().stan,'gotowy')
  u.s.kliknij();await u.zegar.plyn(50)
  assert.equal(u.s.stan().stan,'slucham');assert.equal(u.ucho.otwarcia(),1)
  u.s.napisz('A teraz?');await u.zegar.plyn(8000)
  assert.equal(u.usta.powiedziane.length,2);assert.equal(u.s.stan().stan,'slucham')
})
test('odczyt wiadomości wpisanej można przerwać, a STOP, nowa wiadomość, zakończenie i zmiana trybu uciszają go od razu',async()=>{
  for(const czym of ['przerwij','stop','napisz','zakoncz','tryb','uniewaznij']){
    const u=uklad({tryb:'pisze-glos',odpowiedz:()=>({text:'To jest dość długa odpowiedź, którą lektor czyta przez kilka sekund bez przerwy.'})})
    u.s.napisz('Opowiedz.');await u.zegar.plyn(600)
    assert.ok(u.usta.mowi(),czym)
    if(czym==='przerwij')u.s.przerwij();else if(czym==='stop')u.s.stop();else if(czym==='napisz')u.s.napisz('Inna sprawa.');else if(czym==='zakoncz')u.s.zakoncz();else if(czym==='tryb')u.s.ustawTryb('pisze');else u.s.uniewaznij('zgoda')
    assert.equal(u.usta.mowi(),null,czym);assert.equal(u.s.stan().mowienie,false,czym)
    assert.equal(fazy(u.diag,'synteza').at(-1),'przerwana',czym)
    await u.zegar.plyn(czym==='napisz'?200:60000)
    assert.equal(u.ucho.otwarcia(),0,czym)
    if(czym!=='napisz')assert.equal(u.usta.mowi(),null,czym)
  }
})
test('spóźniona odpowiedź na wiadomość wpisaną nie jest czytana po STOP ani po unieważnieniu',async()=>{
  for(const czym of ['stop','uniewaznij']){
    const u=uklad({tryb:'pisze-glos',opoznienie:2000})
    u.s.napisz('Co słychać?');await u.zegar.plyn(500)
    if(czym==='stop')u.s.stop();else u.s.uniewaznij('zgoda')
    await u.zegar.plyn(10000)
    assert.deepEqual(u.usta.powiedziane,[],czym);assert.equal(u.s.licznik().odrzuconeSpoznione,1,czym)
  }
})
test('zmiana trybu w trakcie sesji głosowej kończy sesję i mikrofon sam nie wraca',async()=>{
  const u=uklad({})
  u.s.kliknij();await u.zegar.plyn(50)
  assert.equal(u.ucho.aktywne(),true)
  assert.equal(u.s.ustawTryb('pisze-glos'),true)
  assert.equal(u.ucho.aktywne(),false);assert.equal(u.s.stan().stan,'zakonczona');assert.equal(u.s.stan().powod,'tryb')
  await u.zegar.plyn(300000)
  assert.equal(u.ucho.otwarcia(),1)
  assert.equal(u.s.ustawTryb('cokolwiek'),false);assert.deepEqual(Object.keys(TRYBY),['pisze','pisze-glos','rozmowa'])
})
test('po zakończeniu, STOP i wstrzymaniu sesji żadne spóźnione zdarzenie ani zegar nie otwiera mikrofonu',async()=>{
  for(const czym of ['zakoncz','stop','uniewaznij']){
    const u=uklad({opoznienie:1500})
    u.s.kliknij();await u.zegar.plyn(50)
    u.ucho.slychac('Opowiedz mi coś o bieganiu',{koncowy:true});await u.zegar.plyn(pauzaPo('Opowiedz mi coś o bieganiu')+100)
    assert.equal(u.s.stan().stan,'przetwarzam',czym)
    const przed=u.ucho.otwarcia()
    if(czym==='zakoncz')u.s.zakoncz();else if(czym==='stop')u.s.stop();else u.s.uniewaznij('polaczenie')
    const po=u.ucho.otwarcia()
    await u.zegar.plyn(600000)
    assert.equal(u.ucho.aktywne(),false,czym);assert.equal(u.ucho.otwarcia(),po,czym);assert.ok(po<=przed+0,czym)
    assert.deepEqual(u.usta.powiedziane,[],czym)
  }
})
test('test lektora: bez mikrofonu, z czasem do pierwszego dźwięku i do końca; brak głosu, błąd, brak zdarzeń i trwająca sesja są nazwane',async()=>{
  let u=uklad({tryb:'pisze'})
  let p=u.s.testLektora();await u.zegar.plyn(10000);let w=await p
  assert.equal(w.wynik,'ok');assert.equal(w.glos,'Atrapa lektora');assert.equal(w.msDoGlosu,40);assert.ok(w.ms>w.msDoGlosu)
  assert.equal(u.ucho.otwarcia(),0);assert.equal(u.zapisy.length,0)
  assert.deepEqual(u.diag.filter(x=>x.test).map(x=>x.faza),['start','slychac','koniec'])
  u=uklad({lektor:false});w=await u.s.testLektora();assert.equal(w.wynik,'brak-glosu')
  u=uklad({});u.usta.ustawAwarie('synthesis-failed');p=u.s.testLektora();await u.zegar.plyn(1000);w=await p
  assert.deepEqual([w.wynik,w.kod],['blad','synthesis-failed'])
  u=uklad({});u.usta.ustawAwarie('start');w=await u.s.testLektora();assert.deepEqual([w.wynik,w.kod],['blad','start'])
  u=uklad({});u.usta.ustawBrakZdarzen(true);p=u.s.testLektora();await u.zegar.plyn(20000);w=await p
  assert.deepEqual([w.wynik,w.kod],['blad','brak-zakonczenia']);assert.equal(u.usta.mowi(),null)
  u=uklad({});u.s.kliknij();await u.zegar.plyn(50);w=await u.s.testLektora();assert.equal(w.wynik,'sesja-trwa');assert.deepEqual(u.usta.powiedziane,[])
})
test('dziennik mowy: początek, koniec i błędy rozpoznawania oraz syntezy w sesji; bez treści wypowiedzi',async()=>{
  const u=uklad({})
  u.s.kliknij();await u.zegar.plyn(50)
  u.ucho.slychac('Tajne zdanie o moim psie',{koncowy:true});await u.zegar.plyn(pauzaPo('Tajne zdanie o moim psie')+500)
  await u.zegar.plyn(4000)
  u.ucho.koniec();await u.zegar.plyn(50)
  u.ucho.blad('audio-capture');await u.zegar.plyn(50)
  const d=u.s.dziennik()
  assert.deepEqual(fazy(d,'synteza'),['start','slychac','koniec'])
  assert.ok(fazy(d,'rozpoznawanie').includes('koniec'));assert.equal(d.find(x=>x.faza==='blad').kod,'audio-capture')
  assert.equal(fazy(d,'rozpoznawanie')[0],'start')
  assert.doesNotMatch(JSON.stringify(d),/Tajne|psie|No i dobrze/)
  assert.equal(d.find(x=>x.co==='synteza'&&x.faza==='start').znakow,'No i dobrze.'.length)
  // Błąd lektora w sesji zatrzymuje rozmowę i jest w dzienniku z kodem.
  const b=uklad({});b.usta.ustawAwarie('audio-busy');b.s.kliknij();await b.zegar.plyn(50)
  b.ucho.slychac('Cześć',{koncowy:true});await b.zegar.plyn(5000)
  assert.equal(b.s.stan().powod,'lektor');assert.equal(b.s.dziennik().find(x=>x.co==='synteza'&&x.faza==='blad').kod,'audio-busy');assert.equal(b.ucho.aktywne(),false)
})
test('dwie karty: mikrofon trzyma jedna; druga dostaje odmowę i może pisać; po zakończeniu pierwszej druga może zacząć',async()=>{
  const blokada={},zegar=zegarWirtualny(1000)
  const a=uklad({ucho:uchoAtrapa({blokada}),zegar}),b=uklad({ucho:uchoAtrapa({blokada}),zegar})
  a.s.kliknij();b.s.kliknij();await zegar.plyn(100)
  assert.equal(a.ucho.aktywne(),true);assert.equal(b.ucho.aktywne(),false)
  assert.deepEqual([b.s.stan().stan,b.s.stan().powod],['wstrzymana','inna-karta']);assert.equal(b.ucho.otwarcia(),0)
  b.s.napisz('Piszę z drugiej karty.');await zegar.plyn(6000)
  assert.equal(b.zapisy.at(-1).tekst,'No i dobrze.');assert.equal(b.ucho.otwarcia(),0)
  for(const czym of ['zakoncz','stop','wstrzymanie']){
    if(czym==='zakoncz')a.s.zakoncz();else if(czym==='stop')a.s.stop();else a.ucho.blad('audio-capture')
    await zegar.plyn(500)
    b.s.kliknij();await zegar.plyn(500)
    assert.equal(b.ucho.aktywne(),true,czym)
    a.s.kliknij();await zegar.plyn(500)
    assert.equal(a.ucho.aktywne(),false,czym);assert.equal(a.s.stan().powod,'inna-karta',czym)
    b.s.zakoncz();await zegar.plyn(500);a.s.kliknij();await zegar.plyn(500)
    assert.equal(a.ucho.aktywne(),true,czym)
  }
})
test('wielokrotny STOP: każde kliknięcie ucisza od razu, do serwera idzie jedno żądanie naraz i jest jeden komunikat; kolejny STOP po odpowiedzi działa znowu',async()=>{
  const zegar=zegarWirtualny(1000);let wyslane=0
  const u=uklad({zegar,stop:()=>new Promise(r=>{wyslane++;zegar.za(800,()=>r({text:'Zatrzymano trening.'}))})})
  u.s.kliknij();await zegar.plyn(50)
  for(let i=0;i<5;i++){u.s.stop();await zegar.plyn(20)}
  assert.equal(u.ucho.aktywne(),false);assert.equal(wyslane,1)
  await zegar.plyn(2000)
  assert.equal(u.zapisy.filter(z=>z.stop).length,1);assert.deepEqual([u.s.licznik().stop,u.s.licznik().stopPowtorzone],[5,4])
  u.s.stop();await zegar.plyn(2000)
  assert.equal(wyslane,2);assert.equal(u.zapisy.filter(z=>z.stop).length,2)
  // Łącze: pięć STOP naraz to jedno żądanie do serwera, także gdy sieci nie ma (jeden zaległy STOP).
  const zadania=[];let siec=true
  const l=lacze({token:'t',konto:'filip',pobierz:async(url,o)=>{const b=JSON.parse(o.body);zadania.push(b.action);await new Promise(r=>setTimeout(r,20));if(!siec)throw Error('offline');return {ok:true,json:async()=>({answer:{text:'Zatrzymano trening.'},state:{held:false}})}},online:()=>siec,naStan(){},naLacze(){}})
  let w=await Promise.all([1,2,3,4,5].map(()=>l.stop()))
  assert.equal(zadania.filter(x=>x==='stop').length,1);assert.ok(w.every(x=>x.potwierdzony===true))
  siec=false;zadania.length=0
  w=await Promise.all([1,2,3].map(()=>l.stop()))
  assert.equal(zadania.filter(x=>x==='stop').length,1);assert.ok(w.every(x=>x.potwierdzony===false));assert.equal(l.zaleglyStop(),'filip')
  siec=true;zadania.length=0;await l.stan()
  assert.deepEqual(zadania,['stop','state']);assert.equal(l.zaleglyStop(),null)
})
test('tryby pisane nie otwierają mikrofonu przy żadnej kolejności działań (1500 losowych kroków na tryb)',async()=>{
  for(const tryb of ['pisze','pisze-glos']){
    const u=uklad({tryb});let ziarno=tryb.length*7919
    const los=n=>{ziarno=(ziarno*1103515245+12345)%2147483648;return ziarno%n}
    for(let i=0;i<1500;i++){
      const k=los(9)
      if(k===0)u.s.kliknij();else if(k===1)u.s.napisz('Wiadomość '+i);else if(k===2)u.s.przerwij();else if(k===3)u.s.stop();else if(k===4)u.s.zakoncz();else if(k===5)u.s.uniewaznij('zgoda');else if(k===6)u.s.testLektora();else if(k===7)u.s.ustawTryb(tryb);else u.s.napisz('stop')
      await u.zegar.plyn(los(900))
      assert.equal(u.ucho.otwarcia(),0);assert.equal(u.ucho.aktywne(),false)
      if(tryb==='pisze')assert.equal(u.usta.powiedziane.filter(t=>!/^Tu Wiesław/.test(t)).length,0)
    }
  }
})
