import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {intervalsProbny} from './convergence/intervals-probny.mjs'
import {ADRESY,LIMITY,UJAWNIENIE,opisAktywnosci,podpisUrzadzenia,sprawdzUstawienia,zegarekIntervals} from './convergence/intervals.mjs'
import {rozbieznosci} from './convergence/dane-osobowe.mjs'
import {DOPUSZCZENIE,okrazenia,plik,zatwierdzenie,zlecenie} from './convergence/fit-probny.mjs'
import {klub} from './klub.mjs'

// Zegarek przez intervals.icu we wspólnym dzienniku. Prawdziwy serwer One, Genesis i Heritage, próbny intervals.icu
// na tym komputerze, zmyślone treningi. Produkcyjna integracja i prawdziwy intervals.icu nie biorą udziału.
const D=86400000,H=3600000
const rano=(dni,godz=7)=>{const d=new Date(Date.now()-dni*D);d.setUTCHours(godz,0,0,0);return d.getTime()}
async function swiat(t,opcje={}){
  const icu=intervalsProbny(),czas={skok:0}
  await icu.start()
  t.after(()=>icu.zamknij())
  const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy(),...opcje}
  const zegarek={ustawienia,zegar:()=>Date.now()+czas.skok}
  const s=srodowisko(t,{docelowy:true,zegarek})
  const x={icu,czas,s,ustawienia,zegarek,zetony:{},g:await s.start()}
  for(const id of ['aga','tom','ola','ewa'])x.zetony[id]=await s.zarejestruj(id,id[0].toUpperCase()+id.slice(1))
  await s.toz(x.zetony.aga,{typ:'zaloz',id:'studio',nazwa:'Studio',rodzaj:'studio',klucz:'o'})
  x.dolacz=async(org,zarzadca,konto,rola)=>{
    await s.cmd(x.zetony[zarzadca],org,'wlasciciel',{typ:'zapros',konto,rola,klucz:'z'+org+konto+rola})
    await s.toz(x.zetony[konto],{typ:'odpowiedz',org,rola,tak:true,klucz:'o'+org+konto+rola})
  }
  await x.dolacz('studio','aga','tom','trener')
  for(const id of ['ola','ewa'])await x.dolacz('studio','aga',id,'zawodnik')
  x.wejdz=async(id,rola='zawodnik',org='studio')=>(await s.toz(x.zetony[id],{typ:'wejdz',org,rola})).sesja
  x.zeg=(sesja,q)=>s.ok('zegarek',q,sesja)
  x.kod=async(sesja,q)=>(await s.post('zegarek',q,sesja)).s
  x.znak=async sesja=>new URL((await x.zeg(sesja,{typ:'polacz',ujawnienie:UJAWNIENIE.wersja})).adres).searchParams.get('state')
  x.polacz=async(sesja,atleta)=>{
    const stan=await x.znak(sesja)
    assert.deepEqual(await x.zeg(sesja,{typ:'powrot',kod:icu.wydaj(atleta),stan}),{polaczone:true})
    await s.zegarek().gotowe()
  }
  x.pobierz=async sesja=>{await x.zeg(sesja,{typ:'synchronizuj'});await s.zegarek().gotowe();return x.zeg(sesja,{typ:'stan'})}
  x.dziennik=async sesja=>s.ok('porownaj',{},sesja)
  x.restart=async()=>{await s.stop();x.g=await s.start();for(const id of Object.keys(x.zetony))if(!x.g.usuniete(id))x.zetony[id]=await s.zetonDla('sub-'+id)}
  x.baza=fn=>{const db=new DatabaseSync(s.pliki.klub,{readOnly:true});try{return fn(db)}finally{db.close()}}
  x.zgoda=async()=>{
    await s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'tom',klucz:'rel'})
    await s.cmd(x.zetony.ola,'studio','zawodnik',{typ:'udziel',odbiorca:'tom',zakresy:['plan','treningi'],klucz:'zg'})
  }
  return x
}

test('łączenie: informacja o danych, znak jednorazowy, tylko własna sesja i jedno konto intervals.icu na osobę',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola'),ewa=await x.wejdz('ewa')
  const przed=await x.zeg(ola,{typ:'stan'})
  assert.equal(przed.polaczenie,null)
  assert.equal(przed.ujawnienie.punkty.length,4)
  assert.equal(await x.kod(ola,{typ:'polacz',ujawnienie:'starsza'}),409,'bez aktualnej informacji nie ma łączenia')
  assert.equal(await x.kod(ola,{typ:'polacz'}),400)
  const {adres}=await x.zeg(ola,{typ:'polacz',ujawnienie:UJAWNIENIE.wersja}),q=Object.fromEntries(new URL(adres).searchParams)
  assert.deepEqual([q.client_id,q.redirect_uri,q.scope],[icu.klient,'http://127.0.0.1:1/zegarek','ACTIVITY:READ'])
  assert.ok(q.state.length>=40&&!adres.includes(icu.sekret))
  assert.ok(!x.baza(db=>JSON.stringify(db.prepare('SELECT * FROM intervals_zgody').all())).includes(q.state),'w bazie jest tylko skrót znaku')
  // Kod wyłudzony do cudzej sesji: znak należy do Oli, więc sesja Ewy nic nie zyska, a znak przepada.
  assert.equal(await x.kod(ewa,{typ:'powrot',kod:icu.wydaj('i7'),stan:q.state}),409)
  assert.equal(await x.kod(ola,{typ:'powrot',kod:icu.wydaj('i7'),stan:q.state}),409,'znak jest jednorazowy')
  assert.equal(await x.kod(ola,{typ:'powrot',kod:icu.wydaj('i7'),stan:'zmyslony'}),409)
  const stary=await x.znak(ola)
  x.czas.skok+=11*60000
  assert.equal(await x.kod(ola,{typ:'powrot',kod:icu.wydaj('i7'),stan:stary}),409,'znak żyje dziesięć minut')
  assert.equal(await x.kod(ola,{typ:'powrot',kod:'zly-kod',stan:await x.znak(ola)}),502)
  assert.equal(await x.kod(ola,{typ:'powrot',kod:icu.wydaj('i7','WELLNESS:READ'),stan:await x.znak(ola)}),403,'bez zgody na aktywności nie ma połączenia')
  await s.zegarek().tura()
  assert.equal(icu.zetony.size,0,'niepotrzebny token odwołany u źródła')
  await x.polacz(ola,'i7')
  assert.equal(await x.kod(ola,{typ:'polacz',ujawnienie:UJAWNIENIE.wersja}),409,'już połączony')
  const zywe=icu.zetony.size
  assert.equal(await x.kod(ewa,{typ:'powrot',kod:icu.wydaj('7'),stan:await x.znak(ewa)}),409,'to samo konto intervals.icu, zapis bez litery i')
  await s.zegarek().tura()
  assert.equal(icu.zetony.size,zywe+1,'odmowa Ewie nie odwołuje aplikacji, bo odcięłaby Olę')
  assert.equal((await x.pobierz(ola)).polaczenie.stan,'czynne')
  const [w]=x.baza(db=>db.prepare('SELECT * FROM intervals_polaczenia').all())
  assert.deepEqual([w.konto,w.atleta,w.ujawnienie],['ola','7','intervals-1'])
  for(const z of icu.zetony.keys())assert.ok(!readFileSync(s.pliki.klub).includes(z),'token nie leży w pliku jawnie')
})

test('import: cała historia, identyfikatory i urządzenie ze źródła, powtórka niczego nie dodaje',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  const daty=[1,40,200,900,2500],idy=daty.map((d,i)=>icu.dodaj('i7',rano(d),5000+i*1000,1500+i*300))
  icu.dodaj('i7',rano(9*365),9999,3000,{id:'i1'})
  await x.polacz(ola,'i7')
  const m=await x.dziennik(ola)
  assert.deepEqual(m.wpisy.map(w=>w.id).sort(),[...idy].sort(),'osiem lat historii, starsze zostaje u źródła')
  const w=m.wpisy.find(w=>w.id===idy[0])
  assert.deepEqual([w.dostawca,w.zrodlo,w.utc,w.strefa,w.metry,w.ruch,w.czas,w.urzadzenie],['intervals','sprzet',rano(1),'Europe/Warsaw',5000,1500,1560,'Garmin Forerunner 965'])
  const st=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([st.liczby.wDzienniku,st.polaczenie.historia,st.trwa,st.polaczenie.blad],[5,true,false,null])
  const zapytan=icu.ile(),okna=icu.dziennik.filter(z=>z.sciezka.endsWith('/activities')).length
  assert.equal(okna,9,'okno 90 dni i osiem lat wstecz')
  const po=await x.pobierz(ola)
  assert.equal(icu.ile(),zapytan+1,'historia pobiera się raz')
  assert.equal(po.dziennik,st.dziennik,'bez zmian u źródła dziennik się nie zmienia')
  // Zapis w tle odświeża zapamiętane sygnały sportowe Heritage, tak jak każda zmiana dziennika.
  await s.her(ola,{typ:'sport'})
  const sygnaly=()=>{const db=new DatabaseSync(s.pliki.heritage,{readOnly:true});try{return db.prepare("SELECT COUNT(*) AS n FROM heritage_sygnaly WHERE konto='ola'").get().n}finally{db.close()}}
  assert.equal(sygnaly(),1)
  // Stary trening dodany do intervals.icu dopiero teraz: zwykłe pobranie go nie widzi, prośba o całą historię tak.
  const dawny=icu.dodaj('i7',rano(500),8000,2500)
  assert.equal((await x.pobierz(ola)).liczby.wDzienniku,5)
  await x.zeg(ola,{typ:'historia'})
  await s.zegarek().gotowe()
  assert.ok((await x.dziennik(ola)).wpisy.some(w=>w.id===dawny))
  // Równoległe prośby, druga karta i restart: nadal jeden wpis na aktywność.
  const nowy=icu.dodaj('i7',Date.now()-3*H,7000,2400),druga=await x.wejdz('ola')
  await Promise.all([ola,druga,ola].map(id=>x.zeg(id,{typ:'synchronizuj'})))
  await s.zegarek().gotowe()
  assert.equal((await x.dziennik(ola)).wpisy.filter(w=>w.id===nowy).length,1)
  assert.equal(sygnaly(),0)
  await x.restart()
  const po2=await x.wejdz('ola')
  assert.equal((await x.dziennik(po2)).wpisy.length,7)
  assert.equal((await x.pobierz(po2)).liczby.wDzienniku,7)
  assert.equal(x.baza(db=>db.prepare('SELECT COUNT(*) AS n FROM przyjete_importy').get().n),7)
})

test('odsiew i chwila startu takie jak w produkcji',()=>{
  const teraz=Date.parse('2026-12-20T12:00:00Z')
  const a={id:'i5',type:'Run',start_date:'2026-12-01T06:00:00Z',start_date_local:'2026-12-01T07:00:00',timezone:'Europe/Warsaw',distance:10012.4,moving_time:3000,elapsed_time:3100,source:'COROS',device_name:'COROS PACE 3',stream_types:['latlng'],trainer:false}
  const o=(z={})=>opisAktywnosci({...a,...z},teraz)
  assert.deepEqual(o(),{id:'i5',utc:Date.parse('2026-12-01T06:00Z'),strefa:'Europe/Warsaw',dzien:'2026-12-01',zrodlo:'COROS',urzadzenie:'COROS PACE 3',metry:10012,czas:3100,ruch:3000,rodzaj:'bieg',nazwa:'Bieg',reczny:false,gps:true,bieznia:false})
  for(const [z,co] of [[{source:'STRAVA'},'Strava'],[{distance:0,moving_time:0,elapsed_time:0,icu_training_load:null},'zaślepka spoza Garmina'],[{distance:299,moving_time:59,elapsed_time:59},'ogryzek'],
    [{start_date:'2026-12-20T12:00:01Z',start_date_local:null},'przyszłość'],[{start_date:null,start_date_local:null},'brak startu'],[{id:null},'brak identyfikatora'],[{id:"i5' OR 1=1"},'obcy identyfikator'],[{distance:1e9},'dystans spoza dziennika']])
    assert.equal(o(z),null,co)
  assert.equal(o({distance:299,moving_time:60}).metry,299,'próg wymaga obu warunków naraz')
  assert.equal(o({distance:5000,moving_time:0,elapsed_time:0}).nazwa,'Bieg bez czasu')
  const zaslepka=o({source:'GARMIN_CONNECT',device_name:'Garmin fenix 7',distance:0,moving_time:0,elapsed_time:0,icu_training_load:null})
  assert.deepEqual([zaslepka.rodzaj,zaslepka.metry,podpisUrzadzenia(zaslepka)],['bez szczegółów',undefined,'Garmin fenix 7'])
  assert.deepEqual(['Ride','WeightTraining','Walk','Kitesurf','TrailRun','VirtualRun','Treadmill'].map(type=>{const w=o({type});return w.rodzaj+' '+w.nazwa}),
    ['inna Rower','inna Siłownia','inna Spacer','inna Zastępczy','bieg Bieg','bieg Bieg','bieg Bieg'])
  assert.deepEqual([o({source:'MANUAL',device_name:null}).reczny,o({stream_types:undefined}).gps,o({trainer:true}).bieznia],[true,null,true])
  // Zegarek podaje czas lokalny bez strefy. Dzień wynika z chwili startu, także po północy i przy zmianie czasu.
  const dzien=z=>{const w=o({start_date:null,...z});return [new Date(w.utc).toISOString().slice(0,16),w.dzien]}
  assert.deepEqual(dzien({start_date_local:'2026-07-10T23:50:00'}),['2026-07-10T21:50','2026-07-10'])
  assert.deepEqual(dzien({start_date_local:'2026-03-29T03:10:00'}),['2026-03-29T01:10','2026-03-29'])
  assert.deepEqual(dzien({start_date_local:'2026-10-25T00:20:00'}),['2026-10-24T22:20','2026-10-25'])
  assert.deepEqual([o({timezone:'America/New_York',start_date:'2026-12-01T03:00:00Z',start_date_local:'2026-11-30T22:00:00'}).dzien,o({timezone:'Nie/Ma'}).strefa],['2026-11-30','Europe/Warsaw'])
})

test('korekty: zmiana u źródła jest rewizją, decyzja człowieka wygrywa, zaślepka i zniknięcie niczego nie kasują',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  const [a,b,c,d,e,f]=[1,2,3,4,5,6].map(n=>icu.dodaj('i7',rano(n),10000,3000))
  await x.polacz(ola,'i7')
  const h=async id=>(await x.dziennik(ola)).historia.find(w=>w.id===id)
  icu.zmien('i7',a,{distance:9000,moving_time:2800,elapsed_time:2900})
  icu.zmien('i7',b,{moving_time:2990})
  await x.pobierz(ola)
  assert.deepEqual((await h(a)).wersje.map(w=>[w.wersja,w.typ,w.metry,w.czas,w.ruch,w.poprawkaZrodla]),[[1,'import',10000,3060,3000,undefined],[2,'dystans',9000,3060,3000,2],[3,'opis',9000,2900,2800,3]])
  assert.deepEqual((await h(b)).wersje.map(w=>w.typ),['import','opis'])
  assert.deepEqual((await s.her(ola,{typ:'sport'})).biegi.map(w=>w.metry).sort(),[10000,10000,10000,10000,10000,9000].sort(),'Heritage przyjmuje rewizje ze źródła')
  // Człowiek poprawia i ukrywa. Późniejsza zmiana u źródła nie nadpisuje jego decyzji.
  const popraw=async q=>s.ok('koryguj',{wersja:(await x.dziennik(ola)).wersja,dostawca:'intervals',...q},ola)
  await popraw({id:c,operacja:'dystans',metry:9500})
  await popraw({id:d,operacja:'wycofaj'})
  icu.zmien('i7',c,{distance:12000})
  icu.zmien('i7',d,{distance:12000})
  let st=await x.pobierz(ola)
  assert.equal((await h(c)).wersje.at(-1).metry,9500)
  assert.equal((await h(d)).wersje.length,2,'ukryty wpis nie wraca')
  assert.deepEqual(st.uwagi.map(w=>[w.id,w.uwaga]),[[c,'poprawka człowieka']])
  // Poprawka człowieka po poprawce źródła też jest decyzją człowieka.
  await popraw({id:a,operacja:'dystans',metry:9100})
  icu.zmien('i7',a,{distance:8000})
  await x.pobierz(ola)
  assert.equal((await h(a)).wersje.at(-1).metry,9100)
  // Garmin odcina dane: przychodzi zaślepka. Zmiana godziny startu, zmiana na rower i usunięcie u źródła to tylko uwagi.
  icu.zmien('i7',e,{distance:0,moving_time:0,elapsed_time:0,icu_training_load:null})
  icu.zmien('i7',f,{start_date:new Date(rano(6)+20*60000).toISOString()})
  icu.zmien('i7',b,{type:'Ride'})
  icu.usun('i7',c)
  st=await x.pobierz(ola)
  assert.deepEqual([(await h(e)).wersje.length,(await h(f)).wersje.length,(await h(f)).wersje[0].utc,(await h(b)).wersje.length,(await h(c)).wersje.length],[1,1,rano(6),2,2])
  assert.deepEqual(Object.fromEntries(st.uwagi.map(w=>[w.id,w.uwaga])),{[a]:'poprawka człowieka',[f]:'inny start',[b]:'inny rodzaj',[c]:'zniknęła u źródła'})
  assert.equal(st.liczby.wDzienniku,4)
  // Powrót do biegu i ponowne pojawienie się czyszczą uwagi.
  icu.zmien('i7',b,{type:'Run'})
  icu.dodaj('i7',rano(3),12000,3000,{id:c})
  st=await x.pobierz(ola)
  assert.deepEqual(st.uwagi.map(w=>w.id).sort(),[a,c,f].sort())
  assert.equal(st.uwagi.find(w=>w.id===c).uwaga,'poprawka człowieka')
})

test('nakładanie się treningów czeka na decyzję zawodnika',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  const pierwszy=icu.dodaj('i7',rano(2),10000,3000),drugi=icu.dodaj('i7',rano(2)+600000,10100,3000,{source:'COROS',device_name:'COROS PACE 3'}),osobno=icu.dodaj('i7',rano(2)+5*H,4000,1200)
  await x.polacz(ola,'i7')
  let st=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual((await x.dziennik(ola)).wpisy.map(w=>w.id),[pierwszy,osobno])
  assert.deepEqual(st.czekaja.map(w=>[w.id,w.metry,w.urzadzenie,w.kolizje.map(k=>[k.dostawca,k.wpis,k.metry])]),[[drugi,10100,'COROS PACE 3',[['intervals',pierwszy,10000]]]])
  assert.equal(await x.kod(ola,{typ:'rozstrzygnij',id:drugi,wybor:'duplikat',dziennik:st.dziennik-1}),409,'decyzja na nieaktualnym widoku')
  assert.equal(await x.kod(ola,{typ:'rozstrzygnij',id:osobno,wybor:'osobny',dziennik:st.dziennik}),409,'nie ma czego rozstrzygać')
  assert.equal(await x.kod(ola,{typ:'rozstrzygnij',id:drugi,wybor:'polacz',dziennik:st.dziennik}),409)
  assert.deepEqual(await x.zeg(ola,{typ:'rozstrzygnij',id:drugi,wybor:'duplikat',dziennik:st.dziennik}),{stan:'duplikat'})
  icu.zmien('i7',drugi,{distance:10200})
  st=await x.pobierz(ola)
  assert.deepEqual([st.czekaja.length,(await x.dziennik(ola)).wpisy.length],[0,2],'o duplikat nie pytamy drugi raz')
  // Druga para: zawodnik decyduje, że to dwa treningi.
  const trzeci=icu.dodaj('i7',rano(2)+5*H+300000,900,400)
  st=await x.pobierz(ola)
  assert.deepEqual(await x.zeg(ola,{typ:'rozstrzygnij',id:trzeci,wybor:'osobny',dziennik:st.dziennik}),{stan:'zapisana'})
  const wpis=(await x.dziennik(ola)).historia.find(w=>w.id===trzeci).wersje[0]
  assert.deepEqual([wpis.decyzja.wybor,wpis.decyzja.kolizje[0].wpis],['osobny',osobno])
  assert.equal((await s.her(ola,{typ:'sport'})).biegi.length,3)
  // Ukrycie wpisu, z którym była kolizja, zwalnia miejsce bez pytania.
  const czwarty=icu.dodaj('i7',rano(2)+60000,9900,3000)
  await x.pobierz(ola)
  await s.ok('koryguj',{wersja:(await x.dziennik(ola)).wersja,dostawca:'intervals',id:pierwszy,operacja:'wycofaj'},ola)
  await x.pobierz(ola)
  assert.ok((await x.dziennik(ola)).wpisy.some(w=>w.id===czwarty))
})

test('dwa treningi uznane za osobne można potem poprawić i ukryć, a nowe nakładanie nadal jest odmową',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  const a=icu.dodaj('i7',rano(2),10000,3000),b=icu.dodaj('i7',rano(2)+600000,9000,3000),c=icu.dodaj('i7',rano(2)+2*H,5000,1500)
  await x.polacz(ola,'i7')
  assert.deepEqual(await x.zeg(ola,{typ:'rozstrzygnij',id:b,wybor:'osobny',dziennik:(await x.zeg(ola,{typ:'stan'})).dziennik}),{stan:'zapisana'})
  const popraw=async(id,operacja,dane={})=>(await s.post('koryguj',{wersja:(await x.dziennik(ola)).wersja,dostawca:'intervals',id,operacja,...dane},ola)).s
  const metry=async()=>Object.fromEntries((await x.dziennik(ola)).wpisy.map(w=>[w.id,w.metry]))
  assert.equal(await popraw(b,'dystans',{metry:9100}),200)
  assert.equal(await popraw(a,'opis',{opis:{nazwa:'Poranny',czas:2900,ruch:null}}),200)
  assert.deepEqual(await metry(),{[a]:10000,[b]:9100,[c]:5000})
  assert.equal(await popraw(b,'opis',{opis:{nazwa:'',czas:9000,ruch:null}}),409,'poprawka nie może wejść na trzeci trening')
  assert.equal(await popraw(b,'wycofaj'),200)
  assert.deepEqual(await metry(),{[a]:10000,[c]:5000})
  assert.equal(await popraw(b,'przywroc'),200,'decyzja o dwóch treningach obowiązuje także po przywróceniu')
  assert.equal(await popraw(a,'wycofaj'),200)
  assert.equal(await popraw(a,'przywroc'),200,'także od strony pierwszego treningu')
  // Ukryty trening nie wraca po cichu na miejsce, które zajął w tym czasie inny.
  assert.equal(await popraw(c,'wycofaj'),200)
  const d=icu.dodaj('i7',rano(2)+2*H+300000,5100,1500)
  await x.pobierz(ola)
  assert.equal(await popraw(c,'przywroc'),409)
  assert.equal(await popraw(d,'dystans',{metry:5200}),200)
  assert.deepEqual(await metry(),{[a]:10000,[b]:9100,[d]:5200})
})

test('uprawnienia: własny zegarek, trener według zgód, bez roli nie ma pobierania',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  await x.zgoda()
  const swieza=await x.wejdz('ola'),tom=await x.wejdz('tom','trener')
  icu.dodaj('i7',rano(1),10000,3000)
  for(const q of [{typ:'stan'},{typ:'synchronizuj'},{typ:'odlacz'},{typ:'polacz',ujawnienie:UJAWNIENIE.wersja}])assert.equal(await x.kod(tom,q),403,'trener '+q.typ)
  assert.equal(await x.kod(ola,{typ:'stan'}),401,'zmiana zgody zamknęła starą sesję')
  await x.polacz(swieza,'i7')
  assert.deepEqual((await s.ok('raportBiegu',{cel:'ola'},tom)).wpisy.map(w=>[w.dostawca,w.metry]),[['intervals',10000]])
  await s.cmd(x.zetony.ola,'studio','zawodnik',{typ:'cofnij',odbiorca:'tom',zakresy:['treningi'],klucz:'cof'})
  assert.equal((await s.post('raportBiegu',{cel:'ola'},await x.wejdz('tom','trener'))).s,403)
  icu.dodaj('i7',Date.now()-3*H,5000,1500)
  await s.cmd(x.zetony.ola,'studio','zawodnik',{typ:'udziel',odbiorca:'tom',zakresy:['treningi'],klucz:'zg2'})
  await x.pobierz(await x.wejdz('ola'))
  assert.deepEqual((await s.ok('raportBiegu',{cel:'ola'},await x.wejdz('tom','trener'))).wpisy.map(w=>w.metry),[5000],'nowa zgoda nie odsłania tego, co przyszło w poprzednim okresie')
  // Osoba traci rolę: nic więcej nie pobieramy, choć token nadal działa.
  const przed=icu.ile()
  await s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'odbierz',konto:'ola',rola:'zawodnik',powod:'koniec',klucz:'odb'})
  assert.equal(await s.zegarek().synchronizuj('ola'),'brak roli')
  assert.equal(icu.ile(),przed)
  // Druga organizacja: zegarek trzeba przełączyć świadomie, nic nie przenosi się samo.
  await s.toz(x.zetony.ewa,{typ:'zaloz',id:'klubik',nazwa:'Klubik',rodzaj:'klub',klucz:'o2'})
  await x.dolacz('klubik','ewa','ola','zawodnik')
  const tu=await x.wejdz('ola','zawodnik','klubik')
  let st=await x.zeg(tu,{typ:'stan'})
  assert.deepEqual([st.polaczenie.tu,st.ostatnie.length,await x.kod(tu,{typ:'synchronizuj'})],[false,0,409])
  await x.zeg(tu,{typ:'przelacz'})
  await s.zegarek().gotowe()
  st=await x.zeg(tu,{typ:'stan'})
  assert.deepEqual([st.polaczenie.tu,st.liczby.wDzienniku,(await x.dziennik(tu)).wpisy.length],[true,2,2])
  assert.equal(x.baza(db=>db.prepare("SELECT COUNT(*) AS n FROM przyjete_importy WHERE org='studio'").get().n),2,'wpisy w poprzedniej organizacji zostają')
  // Zawieszone konto.
  x.g.zawiesKonto(SYSTEM,{id:'ola',powod:'próba'})
  assert.equal(await s.zegarek().synchronizuj('ola'),'brak roli')
})

test('limity i awarie: jedna przerwa dla wszystkich, historia wraca od miejsca, pojedyncza odmowa niczego nie rozłącza',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola'),ewa=await x.wejdz('ewa')
  icu.dodaj('i7',rano(1),10000,3000)
  icu.dodaj('i7',rano(300),11000,3300)
  icu.dodaj('i7',rano(1200),12000,3600)
  icu.dodaj('i8',rano(1),13000,3900)
  const pobran=()=>icu.dziennik.filter(z=>z.sciezka.endsWith('/activities')).length
  // Token, okno 90 dni, pierwszy rok, a potem prośba o przerwę.
  icu.awaria(null,null,null,{kod:429,naglowki:{'retry-after':'1800'}})
  await x.polacz(ola,'i7')
  let st=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([st.liczby.wDzienniku,st.polaczenie.historia,st.polaczenie.stan],[2,false,'czynne'])
  assert.ok(Math.abs(st.polaczenie.przerwaDo-Date.now()-1800000)<5000)
  const ile=pobran()
  assert.equal(await x.kod(ola,{typ:'synchronizuj'}),429)
  assert.equal(await x.kod(ewa,{typ:'powrot',kod:icu.wydaj('i8'),stan:await x.znak(ewa)}),429,'przerwa dotyczy całej aplikacji')
  await s.zegarek().tura()
  assert.equal(pobran(),ile,'w przerwie nie pytamy o nic')
  x.czas.skok+=1801000
  await s.zegarek().tura()
  st=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([st.liczby.wDzienniku,st.polaczenie.historia,st.polaczenie.przerwaDo],[3,true,null])
  assert.equal(pobran(),ile+1+7,'okno i siedem brakujących lat, pierwszego roku nie pobieramy drugi raz')
  // Źródło milczy, odpowiada błędem, śmieciem albo przekierowaniem: spróbujemy później, nic nie ginie.
  for(const a of ['cisza',{kod:503},{kod:200,tresc:{nie:'lista'}},{kod:302,naglowki:{location:icu.adresy().api+'/obcy'}}]){
    icu.awaria(a)
    st=await x.pobierz(ola)
    assert.match(st.polaczenie.blad,/chwilowo nie odpowiada/)
    assert.equal(st.liczby.wDzienniku,3)
  }
  assert.ok(!icu.dziennik.some(z=>z.sciezka.endsWith('/obcy')),'token nie idzie za przekierowaniem')
  assert.equal((await x.pobierz(ola)).polaczenie.blad,null)
  // 403 i pierwsze 401 nie kasują połączenia. Drugie 401 po godzinie już tak.
  icu.awaria({kod:403})
  st=await x.pobierz(ola)
  assert.deepEqual([st.polaczenie.stan,/odmówił odczytu/.test(st.polaczenie.blad)],['czynne',true])
  icu.awaria({kod:401})
  await x.pobierz(ola)
  icu.awaria({kod:401})
  st=await x.pobierz(ola)
  assert.deepEqual([st.polaczenie.stan,/jeszcze raz za godzinę/.test(st.polaczenie.blad)],['czynne',true],'dwie odmowy minutę po sobie to jedna awaria')
  assert.equal((await x.pobierz(ola)).polaczenie.blad,null,'źródło wróciło')
  icu.odbierz('i7')
  await x.pobierz(ola)
  x.czas.skok+=61*60000
  await s.zegarek().tura()
  st=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([st.polaczenie.stan,st.polaczenie.blad],['wygaslo','Połączenie wygasło. Połącz zegarek ponownie.'])
  assert.equal(x.baza(db=>db.prepare('SELECT zeton FROM intervals_polaczenia').get().zeton),null,'martwego tokenu nie trzymamy')
  assert.equal(await x.kod(ola,{typ:'synchronizuj'}),409)
  const dziennik=(await x.dziennik(ola)).wersja
  await x.polacz(ola,'i7')
  assert.equal((await x.dziennik(ola)).wersja,dziennik,'ponowne połączenie nie dubluje historii')
  // Mały zapas limitu aplikacji wstrzymuje pracę w tle, ale nie prośbę osoby.
  icu.awaria({kod:200,tresc:[],naglowki:{'x-ratelimit-remaining':'2400, 12'}})
  await x.pobierz(ola)
  const przed=pobran()
  icu.dodaj('i7',Date.now()-3*H,5000,1500)
  await fetch(s.adres()+'/v1/zegarek',{method:'POST',body:JSON.stringify({secret:'sekret-powiadomien',events:[{athlete_id:'i7',type:'ACTIVITY_UPLOADED'}]})})
  x.czas.skok+=11*60000
  await s.zegarek().tura()
  assert.equal(pobran(),przed)
  await x.pobierz(ola)
  assert.equal(pobran(),przed+1)
  x.czas.skok+=16*60000
  await s.zegarek().tura()
  assert.equal(pobran(),przed+1,'po własnym pobraniu w tle nie ma już nic do zrobienia')
})

test('limit dzienny osoby nie zabiera dnia innym',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola'),ewa=await x.wejdz('ewa')
  await x.polacz(ola,'i7')
  await x.polacz(ewa,'i8')
  let wykonane=0
  while(await x.kod(ola,{typ:'synchronizuj'})===200&&wykonane<200){await s.zegarek().gotowe();wykonane++}
  assert.equal(wykonane,LIMITY.osoba-10,'token, dziewięć okien pierwszego pobrania i reszta limitu')
  assert.equal(await x.kod(ewa,{typ:'synchronizuj'}),200)
  await s.zegarek().gotowe()
  x.czas.skok+=D+1000
  assert.equal(await x.kod(ola,{typ:'synchronizuj'}),200)
  await s.zegarek().gotowe()
})

test('powiadomienia: sekret w treści, tylko sygnał do pobrania, burza to jedno pobranie',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  const wyslij=(tresc,naglowki={})=>fetch(s.adres()+'/v1/zegarek',{method:'POST',headers:{'content-type':'application/json',...naglowki},body:typeof tresc==='string'?tresc:JSON.stringify(tresc)}).then(async r=>[r.status,await r.json()])
  const zdarzenie=(atleta,dane={})=>({athlete_id:atleta,type:'ACTIVITY_UPLOADED',timestamp:new Date().toISOString(),activity:{id:'i999',type:'Run',distance:42195,moving_time:9000,elapsed_time:9000,start_date:new Date(rano(1)).toISOString(),...dane}})
  for(const secret of [undefined,'','zly','sekret-powiadomienX',['sekret-powiadomien'],{}])assert.deepEqual(await wyslij({secret,events:[zdarzenie('i7')]}),[401,{}])
  assert.equal((await wyslij('nie json'))[0],400)
  assert.equal((await wyslij('x'.repeat(1000001)))[0],413)
  const dobre=events=>wyslij({secret:'sekret-powiadomien',events})
  assert.deepEqual(await dobre([zdarzenie('i999'),{athlete_id:'i7',type:'CALENDAR_UPDATED'},null,{}]),[200,{przyjete:0}],'obca osoba i inne zdarzenia')
  assert.deepEqual(await dobre(undefined),[200,{przyjete:0}])
  const przed=icu.ile()
  for(let i=0;i<20;i++)assert.deepEqual(await dobre([zdarzenie('i7'),zdarzenie('7')]),[200,{przyjete:1}])
  await s.zegarek().tura()
  assert.equal(icu.ile(),przed,'pobranie dopiero za chwilę')
  x.czas.skok+=11*60000
  await s.zegarek().tura()
  await s.zegarek().tura()
  assert.equal(icu.ile(),przed+1,'dwadzieścia powiadomień, jedno zapytanie')
  assert.deepEqual((await x.dziennik(ola)).wpisy,[],'treść powiadomienia nie wpisała maratonu, którego nie ma u źródła')
  const id=icu.dodaj('i7',rano(1),42195,12000)
  await dobre([zdarzenie('i7')])
  x.czas.skok+=11*60000
  await s.zegarek().tura()
  assert.deepEqual((await x.dziennik(ola)).wpisy.map(w=>[w.id,w.metry]),[[id,42195]])
})

test('sekret powiadomień nieustawiony: powiadomienia wyłączone, reszta działa',async t=>{
  const x=await swiat(t,{sekretWebhooka:undefined})
  for(const secret of ['','undefined','null',null])assert.equal((await fetch(x.s.adres()+'/v1/zegarek',{method:'POST',body:JSON.stringify({secret,events:[]})})).status,401)
  assert.equal((await x.zeg(await x.wejdz('ola'),{typ:'stan'})).wlaczone,true)
})

test('rozłączenie i usunięcie konta: dostęp odwołany u źródła do skutku, dane osoby znikają',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola'),ewa=await x.wejdz('ewa')
  icu.dodaj('i7',rano(1),10000,3000)
  icu.dodaj('i8',rano(1),12000,3600,{device_name:'Garmin KANAREK-ewa'})
  await x.polacz(ola,'i7')
  await x.polacz(ewa,'i8')
  assert.ok(readFileSync(s.pliki.klub).includes('KANAREK-ewa'))
  assert.deepEqual(await x.zeg(ola,{typ:'odlacz'}),{odlaczone:true,odwolane:true})
  assert.deepEqual([...icu.zetony.values()].map(z=>z.atleta),['i8'])
  assert.equal(await x.kod(ola,{typ:'odlacz'}),409)
  assert.deepEqual([(await x.zeg(ola,{typ:'stan'})).polaczenie,(await x.dziennik(ola)).wpisy.length],[null,1],'treningi zostają')
  // Źródło nie odpowiada: u nas połączenia nie ma od razu, a odwołanie ponawiamy.
  await x.polacz(ola,'i7')
  icu.awaria({kod:503})
  assert.deepEqual(await x.zeg(ola,{typ:'odlacz'}),{odlaczone:true,odwolane:false})
  assert.deepEqual([x.baza(db=>db.prepare('SELECT * FROM intervals_polaczenia').all().map(w=>w.konto)),s.zegarek().zaleglosci().odwolania],[['ewa'],1])
  await s.zegarek().tura()
  assert.equal(s.zegarek().zaleglosci().odwolania,1,'następna próba za godzinę')
  x.czas.skok+=H+1000
  await s.zegarek().tura()
  assert.deepEqual([s.zegarek().zaleglosci().odwolania,icu.zetony.size],[0,1])
  // Usunięcie konta Ewy.
  const kopia=await s.wejscie({typ:'kopiaDanych',zeton:x.zetony.ewa,konto:'ewa',dostawca:'test',dowod:s.dowod('sub-ewa')})
  const sekcje=kopia.j.dane.map(d=>d.sekcja),zeton=[...icu.zetony.keys()][0]
  for(const n of ['Połączenie z zegarkiem (intervals.icu)','Aktywności z zegarka','Przyjęte importy'])assert.ok(sekcje.includes(n),n)
  assert.ok(!JSON.stringify(kopia.j).includes(zeton)&&!/"zeton"/.test(JSON.stringify(kopia.j.dane)))
  const w=await s.wejscie({typ:'usunKonto',zeton:x.zetony.ewa,konto:'ewa',dostawca:'test',dowod:s.dowod('sub-ewa'),potwierdzenie:'USUŃ KONTO',klucz:'u'})
  assert.deepEqual([w.s,w.j?.gotowe],[200,true])
  assert.ok(!readFileSync(s.pliki.klub).includes('KANAREK-ewa'),'po usunięciu nie ma jej aktywności')
  assert.equal(icu.zetony.size,1,'odwołanie czeka na najbliższą turę')
  await s.zegarek().tura()
  assert.deepEqual([icu.zetony.size,s.zegarek().zaleglosci().odwolania],[0,0])
})

test('konto usunięte przy wyłączonym serwerze: odwołanie dostępu nie ginie',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  await s.stop()
  const {genesis}=await import('./genesis/genesis.mjs'),{join}=await import('node:path')
  const g=genesis(join(s.katalog,'genesis.sqlite'))
  g.usunKonto(SYSTEM,{konto:'ola',powod:'decyzja-operatora'})
  g.zamknij()
  await s.start()
  assert.deepEqual(x.baza(db=>[db.prepare('SELECT COUNT(*) AS n FROM intervals_polaczenia').get().n,db.prepare('SELECT COUNT(*) AS n FROM intervals_odwolania').get().n]),[0,1])
  await s.zegarek().tura()
  assert.equal(icu.zetony.size,0)
})

test('odwołanie, którego nie da się wykonać, znika po 30 dniach i zostawia ślad w nadzorze',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  icu.awaria({kod:500})
  await x.zeg(ola,{typ:'odlacz'})
  x.czas.skok+=31*D
  icu.awaria({kod:500})
  await s.zegarek().tura()
  assert.equal(s.zegarek().zaleglosci().odwolania,0)
  assert.ok(s.zgloszenia.some(z=>/nie udało się odwołać/.test(z)))
})

test('rozłączenie w trakcie pobierania nie zostawia spóźnionych wpisów',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  icu.dodaj('i7',rano(1),10000,3000)
  const pusc=icu.wstrzymaj(),praca=s.zegarek().synchronizuj('ola')
  while(icu.dziennik.at(-1).metoda!=='GET'||icu.dziennik.filter(z=>z.sciezka.endsWith('/activities')).length<10)await new Promise(ok=>setTimeout(ok,5))
  await x.zeg(ola,{typ:'odlacz'})
  pusc()
  await praca
  assert.deepEqual((await x.dziennik(ola)).wpisy,[])
  assert.equal(x.baza(db=>db.prepare('SELECT COUNT(*) AS n FROM intervals_aktywnosci').get().n),0)
})

test('sesje techniczne importu nie zostają: sto kolejnych pobrań nie zajmuje miejsc ludziom',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  await x.polacz(ola,'i7')
  for(let i=0;i<101;i++){
    icu.dodaj('i7',rano(80)+i*6*H,5000,1500)
    x.czas.skok+=H
    assert.equal(await s.zegarek().synchronizuj('ola'),'gotowe','pobranie '+i)
  }
  assert.equal((await x.dziennik(await x.wejdz('ola'))).wpisy.length,101)
})

test('zmieniony klucz tokenów: osoba łączy zegarek od nowa, serwer działa',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola')
  icu.dodaj('i7',rano(1),10000,3000)
  await x.polacz(ola,'i7')
  const stary=x.ustawienia.klucz
  x.ustawienia.klucz=randomBytes(32)
  await x.restart()
  const po=await x.wejdz('ola')
  assert.equal((await x.pobierz(po)).polaczenie.stan,'wygaslo')
  await x.polacz(po,'i7')
  assert.equal((await x.dziennik(po)).wpisy.length,1)
  assert.ok(!stary.equals(x.ustawienia.klucz))
})

test('bieg z zegarka przy planie dnia, jak w produkcji: jeden plan pasuje, dwa różne nie są zgadywane',async t=>{
  const x=await swiat(t),{s,icu}=x
  await x.zgoda()
  const ola=await x.wejdz('ola'),tom=await x.wejdz('tom','trener')
  const data=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now())
  let v=await s.ok('zlecBieg',{cel:'ola',data,typ:'Spokojny bieg',metry:8000,id:null,wersja:0},tom)
  const teraz=Date.now()-2*H,poczatek=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(teraz)===data?teraz:Date.now()-60000
  icu.dodaj('i7',new Date(poczatek).toISOString(),8200,2400)
  await x.polacz(ola,'i7')
  const plan=async()=>s.ok('historiaSerii',{},ola)
  const w=await plan()
  assert.deepEqual(w.realizacja.map(r=>[r.plan,r.wykonanie?.metry,r.wykonanie?.dostawca]),[[8000,8200,'intervals']])
  v=await s.ok('zlecBieg',{cel:'ola',data,typ:'Długi bieg',metry:15000,id:null,wersja:v.wersja??1},tom)
  assert.deepEqual((await plan()).realizacja.map(r=>r.wykonanie),[null,null])
})

test('zegarek nie odblokowuje bramki FIT ani źródeł spoza listy',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola')
  const u=klub(':memory:')
  t.after(u.zamknij)
  assert.equal(u.zegarek,null)
  const p={kontekst:()=>({rola:'zawodnik',org:'a',konto:'b',rewizja:1}),wykonaj:()=>({wpisy:[],historia:[],wersja:0}),odbiorcaOceny:()=>null}
  const w={id:'i1',utc:rano(1),strefa:'Europe/Warsaw',metry:5000,czas:1500,ruch:null}
  for(const dostawca of ['fit','telefon','zegarek','strava',undefined])assert.throws(()=>u.importy.zrodlo(p,'s',dostawca,[{...w,zrodlo:'sprzet'}]),{kod:400})
  for(const zrodlo of ['gra','symulacja'])assert.throws(()=>u.importy.zrodlo(p,'s','intervals',[{...w,zrodlo}]),{kod:400},'gra nie zasila kilometrów')
  assert.throws(()=>u.importy.zrodlo({...p,kontekst:()=>({rola:'trener',org:'a',konto:'b',rewizja:1})},'s','intervals',[{...w,zrodlo:'sprzet'}]),{kod:403})
  assert.deepEqual(u.importy.odczyt('a','b'),[])
  assert.equal((await x.s.post('zegarek',{typ:'stan'},'obca-sesja')).s,401)
  assert.equal(await x.kod(ola,{typ:'zapisz'}),400)
  assert.equal(await x.kod(ola,{typ:'stan',konto:'ewa'}),400)
})

test('ustawienia: poza laboratorium tylko prawdziwy intervals.icu i adres HTTPS',()=>{
  const u={klient:'1700',sekret:'x'.repeat(32),powrot:'https://one.biegamy.run/zegarek',klucz:randomBytes(32)}
  assert.deepEqual(sprawdzUstawienia(u).adresy,{...ADRESY})
  assert.ok(Object.values(ADRESY).every(a=>a.startsWith('https://intervals.icu/')))
  for(const z of [{klient:''},{sekret:'krotki'},{sekretWebhooka:''},{powrot:'http://one.biegamy.run/zegarek'},{powrot:'https://one.biegamy.run/inna'},{powrot:'https://one.biegamy.run/zegarek?x=1'},{powrot:'http://127.0.0.1:1/zegarek'},
    {adresy:{api:'http://127.0.0.1:1/api/v1'}},{adresy:{zeton:'https://zly.example/token'}}])assert.throws(()=>sprawdzUstawienia({...u,...z}),{kod:503},JSON.stringify(z))
  assert.throws(()=>sprawdzUstawienia({...u,adresy:{api:'https://zly.example/api'}},{laboratorium:true}),{kod:503})
  assert.throws(()=>zegarekIntervals({...u,klucz:Buffer.alloc(16)}),{kod:503})
})

test('mapa danych zna każdą tabelę i kolumnę zegarka, a baza bez zegarka działa jak dotąd',async t=>{
  const x=await swiat(t)
  assert.deepEqual(x.baza(db=>rozbieznosci(db,'klub')),[])
  const s=srodowisko(t)
  await s.start()
  const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name LIKE 'intervals_%'").get().n,0)
  db.close()
})

test('duża historia: 2500 biegów i 500 innych zajęć bez zatrzymywania serwera',async t=>{
  const x=await swiat(t),{s,icu}=x,ola=await x.wejdz('ola'),ewa=await x.wejdz('ewa')
  for(let i=0;i<2500;i++)icu.dodaj('i7',rano(1+i*1.1),5000+i%9000,1500+i%3000)
  for(let i=0;i<500;i++)icu.dodaj('i7',rano(1+i*5,16),20000,3600,{type:'Ride'})
  const start=Date.now()
  await x.zeg(ola,{typ:'powrot',kod:icu.wydaj('i7'),stan:await x.znak(ola)})
  let najdluzej=0
  while((await x.zeg(ewa,{typ:'stan'}),s.zegarek().zaleglosci(),true)){
    const p=performance.now()
    await s.ok('kontekst',{},ewa)
    najdluzej=Math.max(najdluzej,performance.now()-p)
    if(!(await x.zeg(ola,{typ:'stan'})).trwa)break
  }
  const st=await x.zeg(ola,{typ:'stan'})
  assert.deepEqual([st.liczby.wDzienniku,st.liczby.inne],[2500,500])
  const p=performance.now()
  assert.equal((await s.her(ola,{typ:'sport'})).biegi.length,2500)
  t.diagnostic(`import ${((Date.now()-start)/1000).toFixed(1)} s, najdłuższe czekanie innej osoby ${najdluzej.toFixed(0)} ms, Heritage ${(performance.now()-p).toFixed(0)} ms`)
  assert.ok(najdluzej<1500,'inni czekali '+najdluzej)
})

// Warunki przełączenia spisane przez lokalną Astrę w INTERVALS_RC2.md, na próbnym intervals.icu.
test('odbiór według INTERVALS_RC2: te same kilometry i różne ID, powiadomienie przed, w trakcie i po, FIT obok zegarka, obca organizacja, restart',async t=>{
  const x=await swiat(t),{s,icu}=x
  await x.zgoda()
  x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
  // Ewa ma własną organizację, a na zegarku trening o tej samej porze i z tymi samymi kilometrami co Ola.
  await s.toz(x.zetony.ewa,{typ:'zaloz',id:'klubik',nazwa:'Klubik',rodzaj:'klub',klucz:'kl'})
  await s.cmd(x.zetony.ewa,'klubik','wlasciciel',{typ:'zapros',konto:'ewa',rola:'zawodnik',klucz:'zk'})
  await s.toz(x.zetony.ewa,{typ:'odpowiedz',org:'klubik',rola:'zawodnik',tak:true,klucz:'ok'})
  let ola=await x.wejdz('ola'),ewa=await x.wejdz('ewa','zawodnik','klubik')
  await x.polacz(ola,'i7')
  await x.polacz(ewa,'i8')
  const powiadom=async(...atleci)=>(await fetch(s.adres()+'/v1/zegarek',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({secret:'sekret-powiadomien',events:atleci.map(a=>({athlete_id:a,type:'ACTIVITY_UPLOADED'}))})})).status
  const wpisy=async id=>(await x.dziennik(id)).wpisy.map(w=>[w.dostawca,w.id,w.metry])
  const jeden=icu.dodaj('i7',rano(3),10000,3000),jej=icu.dodaj('i8',rano(3),10000,3000)
  // Powiadomienie przed ręczną synchronizacją i w jej trakcie.
  assert.equal(await powiadom('i7','i8'),200)
  const pusc=icu.wstrzymaj(),okien=()=>icu.dziennik.filter(z=>z.sciezka.endsWith('/activities')).length,bylo=okien()
  await x.zeg(ola,{typ:'synchronizuj'})
  while(okien()===bylo)await new Promise(ok=>setTimeout(ok,5))
  const dwa=icu.dodaj('i7',rano(5),10000,3000)
  assert.equal(await powiadom('i7'),200)
  pusc()
  await s.zegarek().gotowe()
  x.czas.skok+=11*60000
  await s.zegarek().tura()
  // Po wszystkim ponowienie, restart i jeszcze raz to samo.
  await powiadom('i7','i7','i8')
  await x.pobierz(ola)
  await x.restart()
  ola=await x.wejdz('ola')
  ewa=await x.wejdz('ewa','zawodnik','klubik')
  await powiadom('i7','i8')
  x.czas.skok+=11*60000
  await s.zegarek().tura()
  await x.pobierz(ola)
  assert.deepEqual((await wpisy(ola)).sort(),[['intervals',jeden,10000],['intervals',dwa,10000]].sort(),'równe kilometry niczego nie łączą, powtórki niczego nie dodają')
  assert.deepEqual(await wpisy(ewa),[['intervals',jej,10000]],'obca organizacja i osoba widzą tylko swoje')
  assert.equal(x.baza(db=>db.prepare("SELECT COUNT(*) AS n FROM przyjete_importy WHERE dostawca='intervals'").get().n),3)
  // FIT pierwszy, potem ten sam bieg z zegarka: czeka na decyzję, nie liczy się podwójnie.
  const start=rano(7),data=new Date(start).toISOString().slice(0,10),tom=await x.wejdz('tom','trener')
  await s.ok('zlecBieg',zlecenie('ola',data),tom)
  await s.ok('importFit',plik(okrazenia(start)),ola)
  const [w]=(await s.ok('rejestrFit',{},ola)).wpisy
  await s.her(ola,zatwierdzenie(w,'f'))
  const zZegarka=icu.dodaj('i7',start,12010,3390)
  let st=await x.pobierz(ola)
  assert.deepEqual(st.czekaja.map(c=>[c.id,c.kolizje.map(k=>[k.dostawca,k.wpis])]),[[zZegarka,[['fit',w.id]]]])
  assert.deepEqual(await x.zeg(ola,{typ:'rozstrzygnij',id:zZegarka,wybor:'duplikat',dziennik:st.dziennik}),{stan:'duplikat'})
  // Zegarek pierwszy, potem plik: zatwierdzenie bez decyzji jest odmową, a duplikat wskazuje wpis z zegarka.
  const start2=rano(9),data2=new Date(start2).toISOString().slice(0,10),pierwszy=icu.dodaj('i7',start2,12000,3390)
  await x.pobierz(ola)
  await s.ok('zlecBieg',zlecenie('ola',data2,{wersja:1}),await x.wejdz('tom','trener'))
  await s.ok('importFit',plik(okrazenia(start2),{plan:2}),ola)
  const w2=(await s.ok('rejestrFit',{},ola)).wpisy.find(z=>z.plan===2)
  assert.equal((await s.post('heritage',zatwierdzenie(w2,'g'),ola)).s,409)
  const podglad=await s.ok('podgladFit',{id:w2.id,plan:2,wersja:w2.wersja},ola)
  assert.deepEqual(podglad.kolizje.map(k=>[k.dostawca,k.wpis]),[['intervals',pierwszy]])
  await s.ok('rozstrzygnijFit',{id:w2.id,plan:2,wersja:w2.wersja,klucz:'d',wybor:'duplikat',dostawca:'intervals',wpis:pierwszy,dziennik:podglad.dziennik},ola)
  const razem=(await wpisy(ola)).map(z=>z[2]).sort((a,b)=>a-b)
  assert.deepEqual(razem,[10000,10000,12000,12000])
  assert.equal((await s.her(ola,{typ:'sport'})).biegi.length,4,'Heritage liczy każdy bieg raz')
  // Plik uznany za osobny trening nie blokuje poprawki biegu z zegarka, z którym się nakłada.
  const start3=rano(11),trzeci=icu.dodaj('i7',start3,11000,3390)
  await x.pobierz(ola)
  await s.ok('zlecBieg',zlecenie('ola',new Date(start3).toISOString().slice(0,10),{wersja:2}),await x.wejdz('tom','trener'))
  await s.ok('importFit',plik(okrazenia(start3),{plan:3}),ola)
  const w3=(await s.ok('rejestrFit',{},ola)).wpisy.find(z=>z.plan===3),para={id:w3.id,plan:3,wersja:w3.wersja}
  const {dziennik}=await s.ok('podgladFit',para,ola)
  await s.ok('rozstrzygnijFit',{...para,klucz:'e',wybor:'osobny',dostawca:'intervals',wpis:trzeci,dziennik},ola)
  await s.ok('koryguj',{wersja:(await x.dziennik(ola)).wersja,dostawca:'intervals',id:trzeci,operacja:'dystans',metry:11100},ola)
  assert.deepEqual((await wpisy(ola)).map(z=>z[2]).sort((a,b)=>a-b),[10000,10000,11100,12000,12000,12000])
  // Dostęp odebrany u źródła: dane zostają, a powiadomienie niczego już nie pobiera.
  icu.odbierz('i7')
  await x.pobierz(ola)
  x.czas.skok+=2*H
  st=await x.pobierz(ola)
  assert.equal(st.polaczenie.stan,'wygaslo')
  const zapytan=icu.ile()
  await powiadom('i7')
  x.czas.skok+=11*60000
  await s.zegarek().tura()
  assert.deepEqual([icu.ile(),(await wpisy(ola)).length],[zapytan,6])
})
