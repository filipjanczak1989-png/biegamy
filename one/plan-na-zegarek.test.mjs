import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat} from './convergence/swiat-zegarka.mjs'
import {UJAWNIENIE} from './convergence/intervals.mjs'
import {UJAWNIENIE_PLANU,naZegarek} from './convergence/plan-zegarka.mjs'

// Plan na zegarek: bieg z kalendarza One w kalendarzu intervals.icu tej osoby. Próbny intervals.icu na tym komputerze,
// więc próby mówią, co i kiedy wysyłamy, a nie jak wygląda to na tarczy prawdziwego zegarka.
const D=86400000,MIN=60000,H=60*MIN,PLAN=UJAWNIENIE_PLANU.wersja
const odc=(rodzaj,o)=>({rodzaj,powtorzenia:1,przerwa:0,tempo:null,...o})

test('zapis kroków: te same kilometry co w planie, składnia sprawdzona na zegarku, a słowa trenera nie udają kroków',()=>{
  const kroki=(odcinki,o={})=>naZegarek({data:'2027-01-12',typ:'Interwały',metry:null,odcinki,...o}).description.split('\n')
  assert.deepEqual(naZegarek({data:'2027-01-12',typ:'Długi bieg',metry:21098}),{category:'WORKOUT',type:'Run',target:'PACE',start_date_local:'2027-01-12T00:00:00',name:'Długi bieg · BiegaMy',description:'- Bieg 21.098km'})
  assert.deepEqual(kroki([odc('Rozgrzewka',{metry:2000,strefa:2}),odc('Interwał',{metry:800,powtorzenia:5,przerwa:400,tempo:225,tempoDo:230}),odc('Schłodzenie',{sekundy:600})]),
    ['- Rozgrzewka 2km Z2 HR','','4x','- Interwał 800mtr 3:45-3:50/km Pace','- Trucht 400mtr','','- Interwał 800mtr 3:45-3:50/km Pace','- Schłodzenie 10m'],'pięć odcinków i cztery przerwy, tak jak liczy to One')
  assert.deepEqual(kroki([odc('Interwał',{sekundy:90,powtorzenia:2,truchtSek:45})]),['- Interwał 1m30s','- Trucht 45s','- Interwał 1m30s'])
  assert.deepEqual(kroki([odc('Podbieg',{metry:200,powtorzenia:3,postojSek:125,tempo:240})]),['2x','- Podbieg 200mtr 4:00/km Pace','- Przerwa 2m05s','','- Podbieg 200mtr 4:00/km Pace'])
  assert.deepEqual(kroki([odc('Bieg',{metry:1500,powtorzenia:3})]),['3x','- Bieg 1.5km'])
  const {description}=naZegarek({data:'2027-01-12',typ:'Interwały',metry:8000,opis:'- 2 km spokojnie\n6x 1 km, 3 x 200 m\n– luźno na koniec\nTempo: 4:50 · Tętno: 160-168'})
  assert.equal(description,'• 2 km spokojnie\n6 × 1 km, 3 × 200 m\n• luźno na koniec\nTempo: 4:50 · Tętno: 160-168\n\n- Bieg 8km')
  assert.equal(description.split('\n').filter(w=>/^\s*-|\d+x/.test(w)).length,1,'krok jest jeden: nasz')
  for(const w of [{typ:'Trening siłowy',metry:null,minuty:40},{typ:'Rower',metry:null,minuty:90},{typ:'Dzień wolny',metry:null,minuty:null},{typ:'Regeneracja',metry:null,minuty:30}])assert.equal(naZegarek({data:'2027-01-12',...w}),null,w.typ)
})

const stoi=new WeakSet()
async function scena(t,opcje={}){
  // Cała próba stoi w południe dzisiejszego dnia. Na prawdziwym zegarze ostatnie dwie minuty przed północą przenosiły ją na jutro.
  if(!stoi.has(t))t.mock.timers.enable({apis:['Date'],now:Date.parse(new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})+'T11:00:00Z')})
  stoi.add(t)
  const x=await swiat(t,opcje),{s,icu}=x
  // Zegarek idzie godzinę przed resztą. Gdyby się zrównał, zmiana planu wyglądałaby na sprzed chwili i czekała minutę spokoju.
  x.czas.skok=H
  await x.zgoda()
  x.icu.osoba('i7')
  x.dz=n=>new Date(Date.now()+x.czas.skok+n*D).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  x.plan=async()=>{const tom=await x.wejdz('tom','trener');return s.ok('czytajBiegi',{cel:'ola'},tom).catch(()=>null)}
  x.wersja=0
  x.zlec=async(data,typ,metry,o={})=>{const w=await s.ok('zlecBieg',{cel:'ola',data,id:null,metry,typ,wersja:x.wersja,...o},await x.wejdz('tom','trener'));x.wersja=w.wersja;return w.id}
  x.decyzja=async(id,decyzja)=>{x.wersja=(await s.ok('decyzjaBiegu',{cel:'ola',id,decyzja,wersja:x.wersja},await x.wejdz('tom','trener'))).wersja}
  // Wysyłanie prowadzi serwer: minutę po zmianie i w turze gospodarza.
  x.tura=async(ile=2*MIN)=>{x.czas.skok+=ile;await s.zegarek().tura();await s.zegarek().gotowe()}
  x.wlacz=async(sesja,atleta='i7',zakres='ACTIVITY:READ,CALENDAR:WRITE')=>{
    const {adres}=await x.zeg(sesja,{typ:'planWlacz',ujawnienie:PLAN}),q=new URL(adres).searchParams
    const w=await x.zeg(sesja,{typ:'powrot',kod:icu.wydaj(atleta,zakres),stan:q.get('state')})
    await s.zegarek().gotowe()
    return {...w,scope:q.get('scope')}
  }
  x.kalendarz=(atleta='i7')=>icu.kalendarz(atleta).map(e=>[e.start_date_local.slice(0,10),e.name.replace(' · BiegaMy',''),e.description.split('\n').at(-1)])
  x.zdarzen=()=>icu.dziennik.filter(q=>q.sciezka.includes('/events')).length
  return x
}

test('włączenie: osobna zgoda i osobny zakres, potem biegi na 14 dni idą za planem trenera i własnym',async t=>{
  const x=await scena(t),{s,dz}=x,ola=await x.wejdz('ola')
  assert.equal(await x.kod(ola,{typ:'planWlacz',ujawnienie:PLAN}),409,'najpierw zegarek')
  await x.polacz(ola,'i7')
  const dlugi=await x.zlec(dz(3),'Długi bieg',18000,{opis:'Ostatnie 2 km szybciej'}),interwaly=await x.zlec(dz(1),'Interwały',4000,{odcinki:[odc('Interwał',{metry:800,powtorzenia:5,przerwa:0})]})
  await x.zlec(dz(2),'Trening siłowy',null,{minuty:40});await x.zlec(dz(4),'Dzień wolny',null,{minuty:null});await x.zlec(dz(13),'Spokojny bieg',7000);await x.zlec(dz(14),'Spokojny bieg',9000);await x.zlec(dz(-1),'Spokojny bieg',5000)
  await x.tura()
  assert.deepEqual([x.zdarzen(),(await x.zeg(ola,{typ:'stan'})).plan.wlaczony],[0,false],'bez zgody nic nie wychodzi z One')
  assert.equal(await x.kod(ola,{typ:'planWlacz',ujawnienie:'starsza'}),409)
  // Bez zaznaczonego kalendarza i z innego konta nic się nie zmienia, a zegarek dalej działa.
  for(const [atleta,zakres,kod] of [['i7','ACTIVITY:READ',403],['i8','ACTIVITY:READ,CALENDAR:WRITE',409]]){
    const {adres}=await x.zeg(ola,{typ:'planWlacz',ujawnienie:PLAN})
    assert.equal(await x.kod(ola,{typ:'powrot',kod:x.icu.wydaj(atleta,zakres),stan:new URL(adres).searchParams.get('state')}),kod)
  }
  assert.equal((await x.pobierz(ola)).polaczenie.stan,'czynne')
  assert.deepEqual(await x.wlacz(ola),{planWlaczony:true,scope:'ACTIVITY:READ,CALENDAR:WRITE'})
  assert.deepEqual(x.kalendarz(),[[dz(1),'Interwały','- Interwał 800mtr'],[dz(3),'Długi bieg','- Bieg 18km'],[dz(13),'Spokojny bieg','- Bieg 7km']],'same biegi, od dziś na 14 dni')
  assert.match(x.icu.kalendarz('i7')[1].description,/^Ostatnie 2 km szybciej\n\n- /)
  let {plan}=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([plan.wlaczony,plan.ile,plan.do,plan.blad],[true,3,dz(13),null])
  const spokoj=x.zdarzen()
  await x.tura();await x.tura(H)
  assert.equal(x.zdarzen(),spokoj,'bez zmian w planie nie ma ani jednego zapytania')

  // Zmiana trenera, przesunięcie przez zawodniczkę, własny bieg i odwołanie. Seria zmian to jedno wysłanie.
  await x.zlec(dz(3),'Długi bieg',16000,{id:dlugi})
  await x.tura(-x.czas.skok)
  assert.equal(x.zdarzen(),spokoj,'minuta spokoju, bo trener może jeszcze poprawiać')
  x.wersja=(await s.ok('przesunTrening',{id:interwaly,wersja:x.wersja,data:dz(5)},ola)).wersja
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:dz(6),typ:'Spokojny bieg',metry:6000},ola)
  const byly=x.icu.kalendarz('i7').map(e=>e.id)
  await x.tura()
  assert.deepEqual(x.kalendarz(),[[dz(3),'Długi bieg','- Bieg 16km'],[dz(5),'Interwały','- Interwał 800mtr'],[dz(6),'Spokojny bieg','- Bieg 6km'],[dz(13),'Spokojny bieg','- Bieg 7km']])
  assert.equal(x.zdarzen(),spokoj+2,'jeden zapis i jedno sprawdzenie w kalendarzu')
  assert.ok(byly.every(id=>x.icu.kalendarz('i7').some(e=>e.id===id)),'zmieniony trening to ten sam wpis, a nie drugi')
  await x.decyzja(dlugi,'odwołano')
  await x.tura()
  assert.deepEqual(x.kalendarz().map(w=>w[0]),[dz(5),dz(6),dz(13)])
  // Następnego dnia dochodzi trening z nowego, czternastego dnia, a restart niczego nie powtarza.
  await x.restart()
  await x.tura(D)
  assert.deepEqual(x.kalendarz().map(w=>[w[0],w[2]]),[[dz(4),'- Interwał 800mtr'],[dz(5),'- Bieg 6km'],[dz(12),'- Bieg 7km'],[dz(13),'- Bieg 9km']])
  // Własny wpis osoby i trening z innej aplikacji zostają nietknięte także po wyłączeniu.
  const wlasnyWpis=x.icu.zaplanuj('i7',{start_date_local:dz(2)+'T00:00:00',name:'Basen',description:'Moje'}),ola2=await x.wejdz('ola')
  assert.deepEqual(await x.zeg(ola2,{typ:'planWylacz'}),{planWlaczony:false,usuniete:true})
  assert.deepEqual(x.icu.kalendarz('i7').map(e=>e.id),[wlasnyWpis])
  assert.equal((await x.pobierz(ola2)).polaczenie.stan,'czynne','wyłączenie planu nie rozłącza zegarka')
  // Prawo do kalendarza już jest, więc ponowne włączenie nie prowadzi przez intervals.icu.
  assert.equal(await x.kod(ola2,{typ:'planWlacz',ujawnienie:'starsza'}),409)
  assert.deepEqual(await x.zeg(ola2,{typ:'planWlacz',ujawnienie:PLAN}),{planWlaczony:true})
  await s.zegarek().gotowe()
  assert.equal(x.kalendarz().length,5)
  assert.equal(await x.kod(await x.wejdz('tom','trener'),{typ:'planWlacz',ujawnienie:PLAN}),403,'włącza tylko zawodnik, na swoim koncie')
})

test('koniec współpracy, rozłączenie i usunięcie konta: przyszłe treningi znikają z zegarka, zanim odwołamy dostęp',async t=>{
  for(const droga of ['rozstanie','rozłączenie','usunięcie']){
    const x=await scena(t),{s,dz}=x,ola=await x.wejdz('ola')
    await x.polacz(ola,'i7')
    await x.zlec(dz(2),'Spokojny bieg',8000)
    await s.ok('wlasnyTrening',{id:null,wersja:0,data:dz(3),typ:'Spokojny bieg',metry:6000},ola)
    await x.wlacz(ola)
    const swoj=x.icu.zaplanuj('i7',{start_date_local:dz(4)+'T00:00:00',name:'Moje',description:''})
    assert.equal(x.kalendarz().length,3)
    if(droga==='rozstanie'){
      await s.cmd(x.zetony.ola,'studio','zawodnik',{typ:'rozlacz',zawodnik:'ola',trener:'tom',klucz:'roz'})
      await x.tura(H+MIN)
      assert.deepEqual(x.kalendarz().map(w=>w[0]),[dz(3),dz(4)],'plan byłego trenera schodzi z zegarka, własny zostaje')
      continue
    }
    // Pierwsza próba trafia na awarię. Dostępu nie odwołujemy, dopóki kalendarz nie jest czysty.
    x.icu.awaria({kod:503})
    if(droga==='rozłączenie')assert.deepEqual(await x.zeg(ola,{typ:'odlacz'}),{odlaczone:true,odwolane:false})
    else await s.toz(x.zetony.ola,{typ:'usunKonto',konto:'ola',dostawca:'test',dowod:s.dowod('sub-ola'),potwierdzenie:'USUŃ KONTO',klucz:'us'})
    await s.zegarek().tura()
    const odwolania=x.baza(db=>db.prepare('SELECT * FROM intervals_odwolania').all())
    assert.equal(odwolania.length,1)
    assert.ok(!JSON.stringify(odwolania).includes('ola')&&JSON.parse(odwolania[0].plan).every(w=>Object.keys(w).sort().join()==='numer,zdarzenie'&&/^one-[0-9a-f]{32}$/.test(w.numer)&&/^\d+$/.test(w.zdarzenie)),'same numery, bez osoby i bez treści')
    await x.tura(H+MIN)
    assert.deepEqual(x.icu.kalendarz('i7').map(e=>e.id),[swoj])
    assert.equal(x.icu.zetony.size,0,'dostęp odwołany na końcu')
    assert.equal(x.baza(db=>db.prepare('SELECT count(*) n FROM intervals_plan').get().n+db.prepare('SELECT count(*) n FROM intervals_odwolania').get().n),0)
  }
})

test('awarie: nic nie ginie i nic się nie dubluje, a odmowa zapisu wyłącza wysyłanie z wyjaśnieniem',async t=>{
  const x=await scena(t),{s,dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(2),'Spokojny bieg',8000)
  await x.wlacz(ola)
  const awarie=[[{kod:500},16*MIN],[{kod:200,tresc:{}},16*MIN],[{kod:200,tresc:[]},16*MIN],['cisza',16*MIN],['urwana',16*MIN],[{kod:401},H+MIN],[{kod:429,naglowki:{'retry-after':'1800'}},31*MIN]]
  for(const [i,[awaria,czekaj]] of awarie.entries()){
    x.icu.awaria(awaria)
    await x.zlec(dz(3),'Spokojny bieg',9000+100*i)
    await x.tura()
    const {plan}=await x.zeg(ola,{typ:'stan'})
    assert.ok(plan.blad&&plan.wlaczony,JSON.stringify(awaria))
    const ile=x.zdarzen()
    await x.tura(MIN)
    assert.equal(x.zdarzen(),ile,'po awarii nie pytamy od razu')
    await x.tura(czekaj)
    assert.equal((await x.zeg(ola,{typ:'stan'})).plan.blad,null)
  }
  const biegi=x.kalendarz()
  assert.deepEqual([biegi.length,new Set(biegi.map(w=>w[2])).size],[8,8],'każdy raz, choć odpowiedzi ginęły w drodze')
  x.icu.awaria({kod:403})
  await x.zlec(dz(4),'Spokojny bieg',5000)
  await x.tura()
  const {plan,polaczenie}=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([plan.wlaczony,polaczenie.stan],[false,'czynne'])
  assert.match(plan.blad,/Włącz wysyłanie planu ponownie/)
})

test('trening w drodze: odwołany przed ponowieniem albo rozłączony w trakcie nie zostaje w kalendarzu na zawsze',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(2),'Spokojny bieg',8000)
  await x.wlacz(ola)
  // intervals.icu zapisał trening, ale odpowiedź zginęła. Zanim ponowiliśmy, trener go odwołał.
  x.icu.awaria('urwana')
  const id=await x.zlec(dz(3),'Długi bieg',18000)
  await x.tura()
  assert.deepEqual(x.kalendarz().map(w=>w[0]),[dz(2),dz(3)])
  const {plan}=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([plan.ile,!!plan.blad],[1,true],'niepotwierdzonego nie liczymy jako wysłany')
  await x.decyzja(id,'odwołano')
  await x.tura(16*MIN)
  assert.deepEqual(x.kalendarz().map(w=>w[0]),[dz(2)])
  // Rozłączenie, gdy zapis jest już w drodze.
  const pusc=x.icu.wstrzymaj(),bylo=x.zdarzen()
  await x.zlec(dz(4),'Spokojny bieg',5000)
  const tura=x.tura()
  while(x.zdarzen()===bylo)await new Promise(ok=>setTimeout(ok,20))
  const rozlacz=x.zeg(ola,{typ:'odlacz'})
  await new Promise(ok=>setTimeout(ok,300))
  pusc()
  assert.deepEqual(await rozlacz,{odlaczone:true,odwolane:true})
  await tura
  assert.deepEqual([x.kalendarz(),x.icu.zetony.size],[[],0])
})

test('wyłączenie planu i utrata roli: przyszłe treningi znikają także po awarii, a miniony zostaje w kalendarzu osoby',async t=>{
  const x=await scena(t),{s,dz}=x,wierszy=()=>x.baza(db=>db.prepare('SELECT count(*) n FROM intervals_plan').get().n)
  let ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(0),'Spokojny bieg',5000)
  const daleki=await x.zlec(dz(3),'Długi bieg',18000)
  await x.zlec(dz(4),'Spokojny bieg',6000)
  await x.wlacz(ola)
  assert.equal(x.kalendarz().length,3)
  await x.zlec(dz(20),'Długi bieg',18000,{id:daleki})
  await x.tura()
  assert.deepEqual(x.kalendarz().map(w=>w[0]),[dz(0),dz(4)],'trening przełożony poza 14 dni wróci na zegarek w swoim czasie')
  await x.restart()
  await x.tura(D)
  // Dzień minionego treningu zapisany raz: następne przebiegi mogą przejść przez północ.
  const miniony=dz(-1)
  assert.deepEqual([x.kalendarz().map(w=>w[0]),wierszy()],[[miniony,dz(3)],1])
  ola=await x.wejdz('ola')
  x.icu.awaria({kod:503})
  const {uwaga,...w}=await x.zeg(ola,{typ:'planWylacz'})
  assert.deepEqual([w,/usunąć.*Spróbujemy ponownie/.test(uwaga)],[{planWlaczony:false,usuniete:false},true])
  assert.equal(x.kalendarz().length,2)
  await x.tura(16*MIN)
  assert.deepEqual([x.kalendarz().map(w=>w[0]),wierszy(),(await x.zeg(ola,{typ:'stan'})).plan.blad],[[miniony],0,null])
  // Rola odebrana w One: plan przestaje wychodzić, choć zegarek nadal jest połączony.
  await x.zeg(ola,{typ:'planWlacz',ujawnienie:PLAN})
  await s.zegarek().gotowe()
  assert.equal(x.kalendarz().length,2)
  await s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'odbierz',konto:'ola',rola:'zawodnik',powod:'koniec',klucz:'odb'})
  await x.tura(H+MIN)
  assert.deepEqual([x.kalendarz().map(w=>w[0]),wierszy()],[[miniony],0])
})

test('wyłączenie po odebraniu prawa do kalendarza mówi wprost, że treningi trzeba usunąć tam samemu',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(2),'Spokojny bieg',8000)
  await x.wlacz(ola)
  x.icu.awaria({kod:403})
  const w=await x.zeg(ola,{typ:'planWylacz'})
  assert.deepEqual([w.planWlaczony,w.usuniete],[false,false])
  assert.match(w.uwaga,/usuń tam samodzielnie/)
  const ile=x.zdarzen()
  await x.tura(D)
  assert.deepEqual([x.zdarzen(),(await x.zeg(await x.wejdz('ola'),{typ:'stan'})).plan.blad],[ile,w.uwaga],'nie pytamy bez końca, a wyjaśnienie zostaje')
})

test('trening wysłany dawniej z BiegaMy.run nie zostaje na zegarku obok tego z One',async t=>{
  const x=await scena(t,{klientDawny:'biegamy-run'}),{s,dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(2),'Spokojny bieg',8000)
  const nr=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
  await s.stop()
  const db=new DatabaseSync(s.pliki.klub)
  // Trzy dawne treningi z przejścia: przeniesiony, odwołany potem w One i taki, którego kalendarz One nie pokazuje.
  for(const [n,stan] of [[1,'kalendarz/1'],[2,'kalendarz/2'],[3,'historia']])db.prepare("INSERT INTO dawne(org,konto,rodzaj,id,dzien,inny,stan,odcisk,dane) VALUES('studio','ola','plan',?,?,NULL,?,'x','{}')").run(nr(n),dz(2),stan)
  db.close()
  await s.start()
  for(const kto of ['ola','tom'])x.zetony[kto]=await s.zetonDla('sub-'+kto)
  for(const n of [1,2])x.icu.zaplanuj('i7',{external_id:nr(n),oauth_client_id:'biegamy-run',start_date_local:dz(n)+'T00:00:00',name:'Spokojny · BiegaMy',description:'- Bieg 8km'})
  const obcy=x.icu.zaplanuj('i7',{external_id:nr(9),oauth_client_id:'inna',start_date_local:dz(2)+'T00:00:00',name:'Inny',description:'x'})
  await x.wlacz(await x.wejdz('ola'))
  assert.deepEqual(x.icu.kalendarz('i7').map(e=>[e.oauth_client_id,e.external_id===nr(9)]),[['inna',true],[x.icu.klient,false]],'każdy bieg jest na zegarku raz')
  assert.ok(x.icu.kalendarz('i7').some(e=>e.id===obcy))
  const ile=x.zdarzen()
  await x.zlec(dz(3),'Spokojny bieg',6000)
  await x.tura()
  assert.equal(x.zdarzen(),ile+2,'zapis i jego sprawdzenie; dawnych treningów szukamy raz na dobę, a nie przy każdej zmianie')
})

// INT-08, Astra III 7ece4d95: sam zgodny numer nie dowodzi, że wpis jest nasz.
test('dawny wpis bez potwierdzonego właściciela zostaje w kalendarzu, a osoba dostaje prośbę o sprawdzenie',async t=>{
  for(const [nazwa,opcje,wlasciciel,ma] of [['cudza aplikacja',{klientDawny:'biegamy-run'},'inna',true],['bez właściciela',{klientDawny:'biegamy-run'},null,true],['nie znamy dawnej aplikacji',{},'biegamy-run',true],['nasza dawna',{klientDawny:'biegamy-run'},'biegamy-run',false],['ta sama aplikacja co dziś',{},'nasza',false]])await t.test(nazwa,async t=>{
    const x=await scena(t,opcje),{s,dz}=x
    await x.polacz(await x.wejdz('ola'),'i7')
    await x.zlec(dz(2),'Spokojny bieg',8000)
    const nr='00000000-0000-4000-8000-000000000001'
    await s.stop()
    const db=new DatabaseSync(s.pliki.klub)
    db.prepare("INSERT INTO dawne(org,konto,rodzaj,id,dzien,inny,stan,odcisk,dane) VALUES('studio','ola','plan',?,?,NULL,'historia','x','{}')").run(nr,dz(2));db.close()
    await s.start()
    for(const kto of ['ola','tom'])x.zetony[kto]=await s.zetonDla('sub-'+kto)
    const id=x.icu.zaplanuj('i7',{external_id:nr,oauth_client_id:wlasciciel==='nasza'?x.icu.klient:wlasciciel,start_date_local:dz(2)+'T00:00:00',name:'Spokojny · BiegaMy'})
    const ola=await x.wejdz('ola');await x.wlacz(ola)
    const stan=async()=>{const {plan}=await x.zeg(await x.wejdz('ola'),{typ:'stan'});return [x.icu.kalendarz('i7').some(e=>e.id===id),plan.niepewne??0,plan.blad]}
    assert.deepEqual(await stan(),[ma,ma?1:0,null])
    assert.equal(x.icu.kalendarz('i7').length,ma?2:1,'trening z One jest raz')
    // Restart: licznik był tylko w pamięci. Do następnego sprawdzenia ekran mówi, że sprawdza, zamiast milczeć (Astra III, check146).
    await x.restart()
    const po=(await x.zeg(await x.wejdz('ola'),{typ:'stan'})).plan
    assert.deepEqual([po.niepewne,po.sprawdzamy],[undefined,ma?true:undefined],nazwa)
    if(ma){await x.tura(61*MIN);const potem=(await x.zeg(await x.wejdz('ola'),{typ:'stan'})).plan;assert.deepEqual([potem.niepewne,potem.sprawdzamy],[1,undefined])}
    // Osoba usuwa go sama: prośba znika przy następnej wysyłce.
    if(ma){x.icu.osoba('i7').kalendarz.delete(id);await x.tura(61*MIN);assert.deepEqual(await stan(),[false,0,null])}
  })
})

test('kopia danych mówi, co wysłaliśmy i na jakiej zgodzie',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(2),'Spokojny bieg',8000)
  await x.wlacz(ola)
  const kopia=JSON.stringify(await x.s.toz(x.zetony.ola,{typ:'kopiaDanych',konto:'ola',dostawca:'test',dowod:x.s.dowod('sub-ola')}))
  assert.ok(kopia.includes(PLAN)&&kopia.includes('Biegi z planu wysłane do intervals.icu'))
  assert.notEqual(PLAN,UJAWNIENIE.wersja)
})

// Reality Check XIV (Astra III): odpowiedź 200 nie dowodzi, że w kalendarzu coś się zmieniło.
test('intervals.icu odpowiada 200, ale nie usuwa: One nie mówi, że usunęło, i próbuje dalej',async t=>{
  const x=await scena(t),{dz}=x
  let ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(3),'Spokojny bieg',8000)
  await x.wlacz(ola)
  x.icu.awaria({kod:200,tresc:{eventsDeleted:0}},null,{kod:200,tresc:{eventsDeleted:1}})
  const w=await x.zeg(ola,{typ:'planWylacz'})
  assert.deepEqual([w.planWlaczony,w.usuniete,x.kalendarz().length],[false,false,1])
  assert.match(w.uwaga,/nadal są w Twoim kalendarzu/)
  assert.deepEqual((({wlaczony,ile,blad})=>[wlaczony,ile,!!blad])((await x.zeg(ola,{typ:'stan'})).plan),[false,1,true],'widać, że trening nadal tam jest')
  await x.restart()
  await x.tura(16*MIN)
  assert.equal(x.kalendarz().length,0)
  assert.deepEqual((({ile,blad})=>[ile,blad])((await x.zeg(await x.wejdz('ola'),{typ:'stan'})).plan),[0,null])
})

test('kalendarza nie da się odczytać po usunięciu: wynik jest niepewny, a nie udany',async t=>{
  for(const [awaria,wzor,potem] of [[{kod:503},/Nie udało się sprawdzić/,null],[{kod:403},/Sprawdź .* samodzielnie/,'zostaje'],['urwana',/Nie udało się sprawdzić/,null],[{kod:200,tresc:{}},/Nie udało się sprawdzić/,null]])await t.test(JSON.stringify(awaria),async t=>{
    const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
    await x.polacz(ola,'i7')
    await x.zlec(dz(3),'Spokojny bieg',8000)
    await x.wlacz(ola)
    x.icu.awaria(null,awaria)
    const w=await x.zeg(ola,{typ:'planWylacz'})
    assert.deepEqual([w.planWlaczony,w.usuniete],[false,false])
    assert.match(w.uwaga,wzor)
    await x.tura(16*MIN)
    const {blad}=(await x.zeg(ola,{typ:'stan'})).plan
    if(potem)assert.match(blad,wzor)
    else assert.equal(blad,null,'następna próba potwierdza')
  })
})

test('odwołany trening, którego intervals.icu nie usunęło, nie znika z rachunku One',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  const id=await x.zlec(dz(3),'Spokojny bieg',8000)
  await x.zlec(dz(4),'Długi bieg',16000)
  await x.wlacz(ola)
  await x.decyzja(id,'odwołano')
  x.icu.awaria({kod:200,tresc:{eventsDeleted:0}},null,{kod:200,tresc:{eventsDeleted:0}})
  await x.tura()
  const {plan}=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([x.kalendarz().length,plan.ile],[2,2])
  assert.match(plan.blad,/nadal są w Twoim kalendarzu/)
  await x.tura(16*MIN)
  assert.deepEqual([x.kalendarz().map(w=>w[0]),(await x.zeg(ola,{typ:'stan'})).plan.blad],[[dz(4)],null])
})

test('potwierdzenie obcego treningu, innego dnia albo dwa razy tego samego nie jest przyjęciem planu',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.wlacz(ola)
  await x.zlec(dz(2),'Spokojny bieg',6600)
  await x.zlec(dz(3),'Spokojny bieg',7700)
  const moje=async()=>x.baza(db=>db.prepare('SELECT numer,dzien FROM intervals_plan ORDER BY dzien').all().map((w,i)=>({id:i+1,external_id:w.numer,start_date_local:w.dzien+'T00:00:00'})))
  x.icu.awaria({kod:200,tresc:[{id:42,external_id:'inne-zlecenie'},{id:43,external_id:'drugie'}]})
  await x.tura()
  let {plan}=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([x.kalendarz().length,plan.ile,/Spróbujemy ponownie/.test(plan.blad)],[0,0,true])
  const [a,b]=await moje()
  for(const zla of [[a,a],[a,{...b,start_date_local:dz(9)+'T00:00:00'}],[{...a,id:null},b]]){
    x.icu.awaria({kod:200,tresc:zla})
    await x.tura(16*MIN)
    ;({plan}=await x.zeg(ola,{typ:'stan'}))
    assert.deepEqual([x.kalendarz().length,plan.ile,!!plan.blad],[0,0,true],JSON.stringify(zla))
  }
  await x.tura(16*MIN)
  assert.deepEqual([x.kalendarz().length,(await x.zeg(ola,{typ:'stan'})).plan.ile],[2,2])
})

test('odpowiedź bez naszych numerów rozstrzyga odczyt kalendarza, a nie domysł',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.wlacz(ola)
  await x.zlec(dz(2),'Spokojny bieg',6600)
  x.icu.awaria('bez numerów')
  await x.tura()
  const {plan}=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([x.kalendarz().length,plan.ile,plan.blad],[1,1,null])
})

test('rozłączenie nie odwołuje dostępu, dopóki przyszłe treningi stoją w kalendarzu',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(3),'Spokojny bieg',8000)
  await x.wlacz(ola)
  x.icu.awaria({kod:200,tresc:{eventsDeleted:0}},null,{kod:200,tresc:{eventsDeleted:0}})
  assert.deepEqual(await x.zeg(ola,{typ:'odlacz'}),{odlaczone:true,odwolane:false})
  assert.equal(x.kalendarz().length,1)
  await x.tura(H+MIN)
  assert.deepEqual([x.kalendarz().length,x.icu.zetony.size],[0,0])
})

// Astra III, 60ff09c6: numer aplikacji nie dowodzi własności, a dwa treningi nie mogą mieć jednego numeru zdarzenia.
test('wpis innej aplikacji z takim samym numerem zostaje w kalendarzu: przy wyłączeniu, odwołaniu i rozłączeniu',async t=>{
  for(const [nazwa,pole] of [['pole klienta jest',{oauth_client_id:'inna-aplikacja'}],['pola klienta nie ma',{}]])for(const droga of ['wylacz','odwolaj','rozlacz'])await t.test(nazwa+' · '+droga,async t=>{
    const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
    await x.polacz(ola,'i7')
    const id=await x.zlec(dz(3),'Spokojny bieg',8000)
    await x.wlacz(ola)
    const [nasz]=x.icu.kalendarz('i7'),obcy=x.icu.zaplanuj('i7',{external_id:nasz.external_id,start_date_local:nasz.start_date_local,name:'Plan innej aplikacji',...pole})
    if(droga==='wylacz')assert.equal((await x.zeg(ola,{typ:'planWylacz'})).usuniete,true)
    else if(droga==='odwolaj'){await x.decyzja(id,'odwołano');await x.tura()}
    else{await x.zeg(ola,{typ:'odlacz'});await x.tura()}
    assert.deepEqual(x.icu.kalendarz('i7').map(e=>e.id),[obcy])
  })
})

test('trening wysłany przez 1.4.4 nie ma zapisanego numeru zdarzenia: gdy zwykłe usunięcie nie zadziała, One mówi prawdę i nie kasuje w ciemno',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(3),'Spokojny bieg',8000)
  await x.wlacz(ola)
  const db=new DatabaseSync(x.s.pliki.klub)
  db.exec('PRAGMA busy_timeout=5000; UPDATE intervals_plan SET zdarzenie=NULL')
  db.close()
  const [nasz]=x.icu.kalendarz('i7')
  x.icu.awaria({kod:200,tresc:{eventsDeleted:0}})
  const w=await x.zeg(ola,{typ:'planWylacz'})
  assert.deepEqual([w.usuniete,x.icu.kalendarz('i7').map(e=>e.id)],[false,[nasz.id]])
  await x.tura(16*MIN)
  assert.equal(x.icu.kalendarz('i7').length,0,'następna próba usuwa zwykłą drogą')
})

test('dwa treningi z jednym numerem zdarzenia to nie jest przyjęcie planu',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.wlacz(ola)
  await x.zlec(dz(2),'Spokojny bieg',4100)
  await x.zlec(dz(3),'Spokojny bieg',4200)
  x.icu.awaria({kod:503})
  await x.tura()
  const lista=x.baza(db=>db.prepare('SELECT numer,dzien FROM intervals_plan ORDER BY dzien').all().map(w=>({id:42,external_id:w.numer,start_date_local:w.dzien+'T00:00:00'})))
  x.icu.awaria({kod:200,tresc:lista})
  await x.tura(16*MIN)
  const {plan}=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([lista.length,plan.ile,!!plan.blad,x.kalendarz().length],[2,0,true,0])
  await x.tura(16*MIN)
  assert.deepEqual([x.kalendarz().length,(await x.zeg(ola,{typ:'stan'})).plan.ile],[2,2])
})

test('nieudana zmiana treningu nie gubi numeru zdarzenia, po którym umiemy je usunąć',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.wlacz(ola)
  const id=await x.zlec(dz(3),'Spokojny bieg',8000)
  await x.tura()
  const numer=()=>x.baza(db=>db.prepare('SELECT zdarzenie FROM intervals_plan').get().zdarzenie),[nasz]=x.icu.kalendarz('i7')
  assert.equal(numer(),String(nasz.id))
  x.icu.awaria({kod:503})
  await x.zlec(dz(3),'Spokojny bieg',9000,{id})
  await x.tura()
  assert.ok((await x.zeg(ola,{typ:'stan'})).plan.blad,'wysyłka była i się nie udała')
  assert.equal(numer(),String(nasz.id))
})

test('kadencja nie znika z treningu, a dwa biegi jednego dnia da się odróżnić bez podawania pory',async t=>{
  const jeden=naZegarek({data:'2027-01-12',typ:'Interwały',odcinki:[odc('Interwał',{metry:800,powtorzenia:3,tempo:300,strefa:3,kadencja:174}),odc('Schłodzenie',{sekundy:600})]}).description
  assert.match(jeden,/^Kadencja · Interwał, 800 m: 174 kroków\/min\n\n/)
  assert.equal(jeden.split('\n').filter(w=>/^\s*-/.test(w)).length,2,'zdanie o kadencji nie jest krokiem')
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.zlec(dz(2),'Spokojny bieg',5000,{pora:'wieczorem'})
  await x.zlec(dz(2),'Spokojny bieg',5000,{pora:'rano'})
  await x.zlec(dz(3),'Długi bieg',16000,{pora:'rano'})
  await x.wlacz(ola)
  const nazwy=x.icu.kalendarz('i7').map(e=>e.name).sort()
  assert.deepEqual(nazwy,['Długi bieg · BiegaMy','Spokojny bieg (1 z 2) · BiegaMy','Spokojny bieg (2 z 2) · BiegaMy'])
  const wpisy=x.icu.kalendarz('i7')
  assert.ok(wpisy.every(e=>e.start_date_local.endsWith('T00:00:00'))&&!/rano|wieczor/i.test(JSON.stringify(wpisy)),'pory dnia zgoda nie wymienia, więc nie wychodzi')
})

test('INT-09: intervals.icu mówi „zapisane”, a w kalendarzu nic nie ma. One tego nie potwierdza, wysyła jeszcze raz i nie powiela',async t=>{
  for(const odwrotnie of [false,true]){
    const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
    await x.polacz(ola,'i7')
    await x.wlacz(ola)
    await x.zlec(dz(2),'Spokojny bieg',5000);await x.zlec(dz(3),'Spokojny bieg',7000)
    x.icu.awaria({kod:503})
    await x.tura()
    const lista=x.baza(db=>db.prepare('SELECT numer,dzien FROM intervals_plan ORDER BY dzien').all().map((w,i)=>({id:900+i,external_id:w.numer,start_date_local:w.dzien+'T00:00:00'})))
    assert.equal(lista.length,2)
    x.icu.awaria({kod:200,tresc:odwrotnie?lista.toReversed():lista})
    await x.tura(17*MIN)
    let {plan}=await x.zeg(ola,{typ:'stan'})
    assert.deepEqual([x.kalendarz().length,plan.ile],[0,0])
    assert.match(plan.blad,/nie ma go w kalendarzu/)
    await x.restart()
    await x.tura(H+MIN)
    plan=(await x.zeg(await x.wejdz('ola'),{typ:'stan'})).plan
    assert.deepEqual([x.kalendarz().map(w=>w[0]),plan.ile,plan.blad],[[dz(2),dz(3)],2,null])
  }
})

test('INT-09: zapis się udał, a sprawdzić się nie da. Chwilowy błąd ponawiamy bez powielania, brak prawa do odczytu mówimy wprost',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.wlacz(ola)
  await x.zlec(dz(2),'Spokojny bieg',5000)
  x.icu.awaria(null,{kod:503})
  await x.tura()
  let {plan}=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([x.kalendarz().length,plan.ile],[1,0])
  assert.match(plan.blad,/nie udało się sprawdzić/)
  await x.tura(17*MIN)
  plan=(await x.zeg(ola,{typ:'stan'})).plan
  assert.deepEqual([x.kalendarz().length,plan.ile,plan.blad],[1,1,null])
  await x.zlec(dz(3),'Spokojny bieg',7000)
  x.icu.awaria(null,{kod:403})
  await x.tura()
  plan=(await x.zeg(ola,{typ:'stan'})).plan
  assert.deepEqual([x.kalendarz().length,plan.ile],[2,2])
  assert.match(plan.blad,/nie pozwala nam sprawdzić, czy jest w kalendarzu/)
  // Trening, który osoba sama potem usunie, zostaje usunięty.
  x.icu.osoba('i7').kalendarz.delete(x.icu.kalendarz('i7')[0].id)
  await x.tura(H+MIN)
  await x.tura(H+MIN)
  assert.deepEqual(x.kalendarz().map(w=>w[0]),[dz(3)])
})

test('INT-09: w kalendarzu jest nasz numer, ale pod innym dniem. To nie jest potwierdzenie',async t=>{
  const x=await scena(t),{dz}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await x.wlacz(ola)
  await x.zlec(dz(2),'Spokojny bieg',5000)
  x.icu.awaria({kod:503})
  await x.tura()
  const numer=x.baza(db=>db.prepare('SELECT numer FROM intervals_plan').get().numer),wpis=n=>[{id:900,external_id:numer,oauth_client_id:x.icu.klient,start_date_local:dz(n)+'T00:00:00'}]
  x.icu.awaria({kod:200,tresc:wpis(2)},{kod:200,tresc:wpis(4)})
  await x.tura(17*MIN)
  let {plan}=await x.zeg(ola,{typ:'stan'})
  assert.equal(plan.ile,0)
  assert.match(plan.blad,/nie ma go w kalendarzu/)
  await x.tura(17*MIN)
  plan=(await x.zeg(ola,{typ:'stan'})).plan
  assert.deepEqual([x.kalendarz().map(w=>w[0]),plan.ile,plan.blad],[[dz(2)],1,null])
})
