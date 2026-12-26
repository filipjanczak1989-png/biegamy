// Jeden kalendarz: trening, start, zajęcia i stanowisko stoją na jednej osi, a każdy wpis nadal mieszka tylko w swoim miejscu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {kalendarzOsoby,kolizje} from './kalendarz-osoby.mjs'
import {DatabaseSync} from 'node:sqlite'
import {kopiaPlikow} from './convergence/dane-osobowe.mjs'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'

test('jeden kalendarz: plan, start, zajęcia, kolejka i rezerwacja stanowiska w jednym tygodniu, po kolei i tylko własne',async t=>{
  let wylaczone=[]
  const x=await swiat(t,{osoby:3,drugie:true,serwer:{wylaczone:()=>wylaczone}}),{s,os}=x
  for(const k of ['k1','k2','k3'])await x.karnet(k)
  const st=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id
  const a=await x.zajecia({godzina:'18:00'}),b=await x.zajecia({nazwa:'Siła',godzina:'19:00',limit:1,od:dzien(2)})
  await x.zapisz('k1',a)
  await x.zapisz('k2',b)
  await s.ok('czekaj',{zajecia:b,cykl:0},await x.sesja('k1'))
  await os('k1','zarezerwujStanowisko',{klucz:klucz(),stanowisko:st,dzien:dzien(1),od:'12:00',minuty:60})
  const ja=await x.sesja('k1')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:DZIS,typ:'Spokojny bieg',metry:5000},ja)
  await s.ok('zapiszStart',{id:'a'.repeat(32),wersja:0,nazwa:'Bieg Trzech Króli',dzien:dzien(2),metry:10000,cel:null},ja)
  await s.ok('zapiszStart',{id:'b'.repeat(32),wersja:0,nazwa:'Za miesiąc',dzien:dzien(30),metry:10000,cel:null},ja)
  const skrot=k=>k.wpisy.map(w=>[w.dzien,w.co,w.godzina,w.nazwa,w.stan])
  const k=await s.ok('mojKalendarz',{},ja)
  assert.deepEqual([k.od,k.do,k.dzis,k.brakuje],[DZIS,dzien(6),DZIS,[]])
  assert.equal(k.wpisy.find(w=>w.nazwa==='Interwały').koniec,'19:00','koniec zajęć zna grafik studia')
  assert.deepEqual(skrot(k),[[DZIS,'trening',null,'Spokojny bieg','zaplanowany'],[DZIS,'zajecia','18:00','Interwały','zapisany'],[dzien(1),'stanowisko','12:00','Bieżnia 1','rezerwacja'],
    [dzien(2),'start',null,'Bieg Trzech Króli','plan'],[dzien(2),'zajecia','19:00','Siła','w kolejce']])
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{od:dzien(30)},ja)).map(w=>w[3]),['Za miesiąc'])
  // Druga klientka widzi tylko swoje. Właścicielka i recepcja nie mają tego widoku.
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},await x.sesja('k2'))),[[dzien(2),'zajecia','19:00','Siła','zapisany']])
  for(const kto of ['wiola','rita'])assert.equal((await s.post('mojKalendarz',{},await x.sesja(kto))).s,403,kto)
  for(const q of [{od:'jutro'},{cel:'k1'},{od:DZIS,cel:'k1'}])assert.equal((await s.post('mojKalendarz',q,ja)).s,400,JSON.stringify(q))
  assert.equal((await s.surowe('mojKalendarz',{},ja,'dawna')).s,409,'pytanie wysłane przed zmianą dostępu')
  // Zmiana w miejscu, w którym wpis mieszka, zmienia kalendarz bez żadnej synchronizacji.
  await os('wiola','odwolajZajecia',{zajecia:a,powod:'Choroba prowadzącego'})
  await s.ok('usunStart',{id:'a'.repeat(32),wersja:1},ja)
  await s.ok('nieCzekaj',{zajecia:b,cykl:0},ja)
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},ja)).map(w=>w[1]),['trening','stanowisko'])
  await x.czas(dzien(1),'09:00')
  await x.restart()
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},await x.sesja('k1'))).map(w=>[w[1],w[4]]),[['trening','brak danych'],['stanowisko','rezerwacja']])
  // Studio OS wyłączone na serwerze: kalendarz nie pokazuje rezerwacji, których nie ma gdzie zmienić, i nie mówi o awarii.
  wylaczone=['studio-os']
  await x.restart()
  const bezStudia=await s.ok('mojKalendarz',{},await x.sesja('k1'))
  assert.deepEqual([bezStudia.wpisy.map(w=>w.co),bezStudia.brakuje],[['trening'],[]])
})

test('jeden kalendarz: brakująca część jest nazwana, a zmiana dostępu zamyka całość',()=>{
  const p={kontekst:()=>({rola:'zawodnik'}),wykonaj:()=>({wpisy:[],terminy:[]})},czesc={plan:()=>({jednostki:[]}),starty:()=>({starty:[]})}
  const rzuc=kod=>()=>{throw Object.assign(Error('x'),kod?{kod}:{})},licz=(zmiany,port=p)=>kalendarzOsoby(port,'s',{},{...czesc,...zmiany})
  assert.deepEqual(licz({}).brakuje,[])
  assert.deepEqual(licz({plan:rzuc(),starty:rzuc(503)}).brakuje,['plan','starty'])
  assert.deepEqual(licz({stanowiska:rzuc(500)}).brakuje,['rezerwacje stanowisk'])
  // Klub bez studia: ta część nie dotyczy osoby, więc nie ma czego brakować.
  assert.deepEqual(licz({},{...p,wykonaj:rzuc(403)}).brakuje,[])
  for(const kod of [401,409])assert.throws(()=>licz({plan:rzuc(kod)}),{kod})
  assert.throws(()=>licz({},{...p,kontekst:()=>({rola:'zawodnik',zablokowane:true})}),{kod:403})
  // Druga organizacja: jej brak jest nazwany razem z nią, a utracony w tej chwili dostęp do niej nie zamyka kalendarza.
  const dwie=(zmiany,kod)=>licz({inne:fn=>[fn('druga')],plan:(_,s)=>{if(s==='druga')rzuc(kod)();return {jednostki:[]}},...zmiany},{...p,kontekst:s=>({rola:'zawodnik',nazwa:s==='druga'?'Studio Bór':'Las'})})
  assert.deepEqual(dwie({},500).brakuje,['plan (Studio Bór)'])
  for(const kod of [401,409])assert.deepEqual([dwie({},kod).brakuje,dwie({},kod).wpisy],[[],[]])
})

test('jeden kalendarz nie ma własnej bazy: czyta, a nie zapisuje',()=>{
  const kod=readFileSync(new URL('kalendarz-osoby.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(kod,/CREATE|INSERT|UPDATE|DELETE|sqlite|prepare\(/i)
})

// Trener w dwóch rolach: prowadzi w Studiu Las, a w Studiu Bór sam trenuje.
async function trener(t,serwer={}){
  const x=await swiat(t,{osoby:3,drugie:true,nazwy:{k1:'Zofia Pilna',k2:'Ola Cicha',tomek:'Tomek Trener'},serwer}),{s,os}=x,ile={n:0},id=()=>(++ile.n).toString(16).padStart(32,'0')
  await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'polacz',zawodnik:'k1',trener:'tomek',klucz:'para'})
  await s.cmd(x.z.k1,'las','zawodnik',{typ:'udziel',odbiorca:'tomek',zakresy:['plan','treningi'],klucz:'zgoda'})
  await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'polacz',zawodnik:'k3',trener:'tomek',klucz:'para3'})
  await s.cmd(x.z.k3,'las','zawodnik',{typ:'udziel',odbiorca:'tomek',zakresy:['plan'],klucz:'zgoda3'})
  await s.cmd(x.z.wera,'bor','wlasciciel',{typ:'zapros',konto:'tomek',rola:'zawodnik',klucz:'gosc'})
  await s.toz(x.z.tomek,{typ:'odpowiedz',org:'bor',rola:'zawodnik',tak:true,klucz:'gosc'})
  x.odNowa()
  return {...x,id,ja:()=>x.sesja('tomek'),gosc:()=>x.sesja('tomek','bor','zawodnik'),kal:async q=>s.ok('mojKalendarz',q??{},await x.sesja('tomek')),
    umow:async(o={},kto='tomek')=>s.post('umowKonsultacje',{id:o.id??id(),wersja:0,zawodnik:'k1',dzien:DZIS,od:12*60,minuty:30,forma:'telefon',...o},await x.sesja(kto))}
}
const wiersz=w=>[w.dzien,w.co,w.godzina,w.koniec??null,w.nazwa,w.stan]

test('kalendarz trenera: zajęcia, grafik studia, zmiana, konsultacja, zawody, wydarzenie i własny trening w jednym tygodniu',async t=>{
  const x=await trener(t),{s,os}=x
  for(const k of ['k1','k2'])await x.karnet(k)
  const moje=await x.zajecia({prowadzacy:'tomek',godzina:'18:00'}),cudze=await x.zajecia({nazwa:'Joga',godzina:'09:00',od:dzien(1)}),solo=await x.zajecia({nazwa:'Technika biegu',godzina:'16:00',od:dzien(1),rodzaj:'indywidualne',limit:1,prowadzacy:'tomek'})
  await x.zapisz('k1',moje)
  await x.zapisz('k2',moje)
  await os('max','dodajZmiane',{konto:'tomek',lokalizacja:'a',dzien:DZIS,od:'17:00',do:'21:00'})
  // Grafik studia pokazuje trenerowi także cudze zmiany. W jego kalendarzu stoi tylko własna.
  await os('max','dodajZmiane',{konto:'rita',lokalizacja:'a',dzien:dzien(1),od:'08:00',do:'12:00'})
  await os('max','dodajWyzwanie',{klucz:klucz(),nazwa:'Sto wejść razem',cel:10,od:DZIS,do:dzien(20)})
  const bieg=x.id()
  await s.ok('zapiszZawody',{id:bieg,wersja:0,nazwa:'Bieg Trzech Króli',dzien:dzien(2),miejsce:'Środa',dystanse:[5000],strona:null,stan:'ogłoszone'},await x.ja())
  await s.ok('zapiszSie',{id:x.id(),zawody:bieg,metry:5000,cel:null},await x.sesja('k1'))
  assert.equal((await x.umow({dzien:dzien(3),od:12*60+30,minuty:45,forma:'wideo'})).s,200)
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:dzien(4),typ:'Spokojny bieg',metry:8000},await x.gosc())
  // Cudzy trening nie ma czego szukać w kalendarzu trenera, nawet gdy trener widzi go w planie zawodniczki.
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:DZIS,typ:'Długi bieg',metry:19000},await x.sesja('k1'))
  const k=await x.kal()
  assert.deepEqual([k.od,k.do,k.brakuje,k.kolizje],[DZIS,dzien(6),[],[]])
  assert.deepEqual(k.wpisy.map(wiersz),[
    [DZIS,'wydarzenie',null,null,'Sto wejść razem','trwa'],[DZIS,'zmiana','17:00','21:00','Zmiana w studiu','zaplanowane'],[DZIS,'prowadze','18:00','19:00','Interwały','zaplanowane'],
    [dzien(1),'grafik','09:00','10:00','Joga','zaplanowane'],[dzien(1),'indywidualny','16:00','17:00','Technika biegu','zaplanowane'],[dzien(2),'zawody',null,null,'Bieg Trzech Króli','zaplanowane'],
    [dzien(3),'konsultacja','12:30','13:15','Konsultacja · Zofia Pilna','umówiona'],[dzien(4),'trening',null,null,'Spokojny bieg','zaplanowany']])
  // Filtr organizacji i roli: każdy wpis mówi, gdzie i w jakiej roli dotyczy tej osoby.
  assert.deepEqual([...new Set(k.wpisy.map(w=>[w.organizacja,w.rola,w.tutaj].join()))],['Studio Las,trener,true','Studio Bór,zawodnik,false'])
  assert.deepEqual([k.wpisy[2].zapisani,k.wpisy[2].limit,k.wpisy[5].zapisani,k.wpisy[0].do],[2,3,1,dzien(20)])
  // Granica dzienników: liczba zapisanych, bez nazwisk, a z cudzych treningów nic.
  const tekst=JSON.stringify(k.wpisy.filter(w=>w.co!=='konsultacja'))
  for(const zakazane of ['Zofia','Ola','k1','k2','Długi bieg','19000'])assert.ok(!tekst.includes(zakazane),zakazane)
  assert.ok(!JSON.stringify(k).includes('Ola'))
  // Rola zawodnika tej samej osoby pokazuje tylko to, w czym sama bierze udział.
  assert.deepEqual((await s.ok('mojKalendarz',{},await x.gosc())).wpisy.map(w=>w.co),['trening'])
  // Zmiana w miejscu, w którym wpis mieszka, zmienia kalendarz: odwołane zajęcia i zdjęte wydarzenie.
  await os('wiola','odwolajZajecia',{zajecia:moje,powod:'Awaria'})
  assert.deepEqual((await x.kal()).wpisy.filter(w=>w.co==='prowadze').map(w=>w.stan),['odwołane'])
  assert.deepEqual((await x.kal({od:dzien(7)})).wpisy.map(w=>w.co),['wydarzenie'])
})

test('kalendarz trenera: nakładające się terminy z dwóch organizacji i start w dniu pracy',async t=>{
  const x=await trener(t),{s}=x
  await x.zajecia({prowadzacy:'tomek',godzina:'18:00'})
  await x.zajecia({nazwa:'Joga',godzina:'18:15',od:DZIS})
  // To samo miejsce i ta sama osoba w drugim studiu: tam jest klientem i ma rezerwację na te same godziny.
  await s.post('studioOs',{typ:'zaplanuj',nazwa:'Sauna',godzina:'18:30',miejsce:'a',limit:3,rodzaj:'grupowe',minuty:60,od:DZIS,tygodnie:1},(await s.toz(x.z.wera,{typ:'wejdz',org:'bor',rola:'wlasciciel'})).sesja)
  const g=await x.gosc(),z=(await s.ok('studioOs',{typ:'kalendarz',od:DZIS,do:DZIS},g))[0]
  const produkt=(await s.ok('studioOs',{typ:'produkt',nazwa:'Wejścia',rodzaj:'czasowy',dni:30,obejmuje:'wszystko'},(await s.toz(x.z.wera,{typ:'wejdz',org:'bor',rola:'wlasciciel'})).sesja)).id
  await s.ok('studioOs',{typ:'wydajKarnet',klucz:klucz(),konto:'tomek',produkt},(await s.toz(x.z.wera,{typ:'wejdz',org:'bor',rola:'wlasciciel'})).sesja)
  await s.ok('zapiszMnie',{zajecia:z.id,cykl:z.cykl},g)
  await s.ok('zapiszStart',{id:x.id(),wersja:0,nazwa:'Parkrun',dzien:dzien(5),metry:5000,cel:null},g)
  await x.umow({dzien:dzien(5),od:18*60})
  const k=await x.kal(),opis=c=>[c.dzien,c.rodzaj,...c.wpisy.map(i=>k.wpisy[i].nazwa+' · '+k.wpisy[i].organizacja)]
  assert.deepEqual(k.kolizje.map(opis),[[DZIS,'godziny','Interwały · Studio Las','Sauna · Studio Bór'],[dzien(5),'start','Parkrun · Studio Bór','Konsultacja · Zofia Pilna · Studio Las']])
  // Odwołanie jednej strony zdejmuje konflikt.
  const c=k.wpisy.find(w=>w.co==='konsultacja')
  await s.ok('odwolajKonsultacje',{id:c.id,wersja:c.wersja},await x.ja())
  assert.deepEqual((await x.kal()).kolizje.map(c=>c.rodzaj),['godziny'])
})

test('kalendarz trenera: własny trening w tym samym studiu i zmiana w drugim, gdzie jest tylko pracownikiem',async t=>{
  const x=await trener(t),{s}=x,wera=async()=>(await s.toz(x.z.wera,{typ:'wejdz',org:'bor',rola:'wlasciciel'})).sesja
  for(const [kto,org,rola] of [['wiola','las','zawodnik'],['wera','bor','pracownik']]){
    await s.cmd(x.z[kto],org,'wlasciciel',{typ:'zapros',konto:'tomek',rola,klucz:'druga-'+org})
    await s.toz(x.z.tomek,{typ:'odpowiedz',org,rola,tak:true,klucz:'druga-'+org})
  }
  x.odNowa()
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:DZIS,typ:'Spokojny bieg',metry:6000},await x.sesja('tomek','las','zawodnik'))
  await s.ok('studioOs',{typ:'zaplanuj',nazwa:'Sauna',godzina:'18:30',miejsce:'a',limit:3,rodzaj:'grupowe',minuty:60,od:DZIS,tygodnie:1},await wera())
  await s.ok('studioOs',{typ:'dodajZmiane',konto:'tomek',lokalizacja:'a',dzien:DZIS,od:'08:00',do:'12:00'},await wera())
  const k=await x.kal()
  // Trening z roli zawodnika w tym samym studiu, zmiana z drugiego. Tamtejszego grafiku pracownik tu nie dostaje.
  assert.deepEqual(k.wpisy.map(w=>[w.co,w.nazwa,w.organizacja,w.rola,w.tutaj]),[['trening','Spokojny bieg','Studio Las','zawodnik',false],['zmiana','Zmiana w studiu','Studio Bór','trener',false]])
  // Ta sama osoba jako trener i pracownik jednego studia: jedna zmiana, a nie dwie.
  await s.cmd(x.z.wera,'bor','wlasciciel',{typ:'zapros',konto:'tomek',rola:'trener',klucz:'trzecia'})
  await s.toz(x.z.tomek,{typ:'odpowiedz',org:'bor',rola:'trener',tak:true,klucz:'trzecia'})
  x.odNowa()
  assert.deepEqual((await s.ok('mojKalendarz',{},await x.sesja('tomek','bor','trener'))).wpisy.filter(w=>w.organizacja==='Studio Bór').map(w=>w.co),['zmiana','grafik'])
  assert.deepEqual((await s.ok('mojKalendarz',{},await x.sesja('tomek','las','zawodnik'))).wpisy.map(w=>w.co),['trening'],'zawodnik nie dostaje swojej pracy')
})

test('kolizje: co jest zobowiązaniem, a co nie',()=>{
  const w=(co,godzina,koniec,o={})=>({co,dzien:'2027-01-04',godzina,koniec,nazwa:co,stan:'zaplanowane',organizacja:'Las',...o}),ile=(...l)=>kolizje(l).map(c=>[c.rodzaj,...c.wpisy])
  assert.deepEqual(ile(w('prowadze','10:00','11:00'),w('konsultacja','10:30','11:00')),[['godziny',0,1]])
  assert.deepEqual(ile(w('prowadze','10:00','11:00'),w('konsultacja','11:00','11:30')),[],'koniec jednego i początek drugiego to nie konflikt')
  assert.deepEqual(ile(w('prowadze','10:00','11:00'),w('konsultacja','10:30','11:00',{dzien:'2027-01-05'})),[])
  for(const stan of ['odwołane','odwołana','w kolejce','bez obecności'])assert.deepEqual(ile(w('prowadze','10:00','11:00'),w('zajecia','10:30','11:00',{stan})),[],stan)
  assert.deepEqual(ile(w('prowadze','10:00','11:00'),w('grafik','10:00','11:00')),[],'cudze zajęcia')
  assert.deepEqual(ile(w('zmiana','08:00','16:00'),w('prowadze','10:00','11:00')),[],'zajęcia w czasie własnej zmiany')
  assert.deepEqual(ile(w('zmiana','08:00','16:00'),w('prowadze','10:00','11:00',{organizacja:'Bór'})),[['godziny',0,1]],'zmiana tu, zajęcia tam')
  assert.deepEqual(ile(w('zmiana','08:00','16:00'),w('konsultacja','10:00','11:00')),[['godziny',0,1]])
  assert.deepEqual(ile(w('zajecia','10:00',undefined),w('konsultacja','09:30','10:30')),[['godziny',0,1]],'bez godziny końca liczy się początek')
  assert.deepEqual(ile(w('start',null,undefined,{stan:'zapisany'}),w('prowadze','10:00','11:00'),w('zajecia','18:00','19:00')),[['start',0,1]])
  assert.deepEqual(ile(w('start',null,undefined,{stan:'rezygnacja'}),w('prowadze','10:00','11:00')),[])
})

test('konsultacja: umawia trener ze swoją osobą, widzą ją dwie osoby, odwołać może każda, a powtórka niczego nie dubluje',async t=>{
  const x=await trener(t),{s}=x,plik=()=>{const db=new DatabaseSync(s.pliki.klub,{readOnly:true});try{return db.prepare("SELECT name FROM sqlite_master WHERE name='konsultacje'").all().length?db.prepare('SELECT konto,trener,dzien,od,minuty,forma,odwolal,wersja FROM konsultacje').all().map(w=>({...w})):null}finally{db.close()}}
  assert.deepEqual((await x.kal()).wpisy,[])
  assert.equal(plik(),null,'bez konsultacji nie ma tabeli, więc poprzednie wydanie otworzy tę bazę')
  const id=x.id(),q={id,dzien:dzien(1)}
  assert.deepEqual([(await x.umow(q)).j,(await x.umow(q)).j],[{wersja:1,ponowienie:false},{wersja:1,ponowienie:true}])
  // Nie swoja osoba, zawodniczka, właścicielka, złe dane, przeszłość i stara wersja.
  assert.equal((await x.umow({zawodnik:'k2'})).s,403)
  for(const kto of ['k1','wiola'])assert.equal((await x.umow({},kto)).s,403,kto)
  for(const o of [{od:7},{od:1440},{minuty:5},{minuty:245},{od:1435,minuty:10},{forma:'kawa'},{dzien:'jutro'},{zawodnik:null},{wersja:-1},{temat:'kolano'}])assert.equal((await x.umow(o)).s,400,JSON.stringify(o))
  assert.equal((await x.umow({dzien:dzien(-1)})).s,409)
  assert.equal((await x.umow({dzien:dzien(400)})).s,409)
  assert.equal((await x.umow({...q,od:600})).s,409,'zmiana wymaga wersji, którą się widziało')
  assert.deepEqual((await x.umow({...q,wersja:1,od:600,minuty:60,forma:'spotkanie'})).j,{wersja:2,ponowienie:false})
  assert.equal((await x.umow({...q,wersja:2,zawodnik:'k3'})).s,403,'konsultacja nie przechodzi na inną osobę')
  const u=async kto=>(await s.ok('mojKalendarz',{},await x.sesja(kto))).wpisy.filter(w=>w.co==='konsultacja')
  assert.deepEqual((await u('k1')).map(w=>[...wiersz(w),w.forma]),[[dzien(1),'konsultacja','10:00','11:00','Konsultacja z trenerem','umówiona','spotkanie']])
  assert.deepEqual([await u('k2'),(await u('tomek')).length],[[],1])
  assert.deepEqual(plik(),[{konto:'k1',trener:'tomek',dzien:dzien(1),od:600,minuty:60,forma:'spotkanie',odwolal:null,wersja:2}])
  // Odwołuje zawodniczka. Obie strony widzą, kto odwołał. Drugi raz i cudza ręka niczego nie zmienią.
  const odwolaj=async(kto,wersja=2)=>s.post('odwolajKonsultacje',{id,wersja},await x.sesja(kto))
  // k3 ma tego samego trenera, k2 żadnego, a Wiola prowadzi studio.
  for(const kto of ['k2','k3','wiola'])assert.ok([403,404].includes((await odwolaj(kto)).s),kto)
  assert.deepEqual([(await odwolaj('k1')).j,(await odwolaj('k1')).j],[{wersja:3,ponowienie:false},{wersja:3,ponowienie:true}])
  assert.equal((await odwolaj('tomek',3)).s,409)
  assert.deepEqual([(await u('tomek')).map(w=>[w.stan,w.odwolal]),(await u('k1')).map(w=>[w.stan,w.odwolal])],[[['odwołana','zawodnik']],[['odwołana','zawodnik']]])
  assert.equal((await x.umow({...q,wersja:3})).s,409,'odwołanej się nie wskrzesza, umawia się nową')
})

test('konsultacje po rozstaniu i po usunięciu konta: były trener ich nie widzi, kopia danych je zna, a wiersze znikają',async t=>{
  const x=await trener(t),{s}=x
  const id=x.id()
  await x.umow({dzien:DZIS})
  await x.umow({id,dzien:dzien(2)})
  await x.czas(dzien(1))
  const u=async kto=>(await s.ok('mojKalendarz',{},await x.sesja(kto))).wpisy.filter(w=>w.co==='konsultacja').map(w=>w.dzien)
  assert.deepEqual([await u('tomek'),await u('k1')],[[DZIS,dzien(2)],[DZIS,dzien(2)]])
  await s.cmd(x.z.k1,'las','zawodnik',{typ:'cofnij',odbiorca:'tomek',zakresy:['plan','treningi'],klucz:'koniec'})
  x.odNowa()
  assert.deepEqual([await u('tomek'),await u('k1')],[[],[DZIS]],'przyszła znika u obojga, miniona zostaje w historii zawodniczki')
  // Ekran sprzed rozstania nie odwoła już niczego, bo dla obojga tej konsultacji nie ma.
  for(const kto of ['tomek','k1'])assert.equal((await s.post('odwolajKonsultacje',{id,wersja:1},await x.sesja(kto))).s,404,kto)
  // Kopia danych: obie strony mają swoje konsultacje, a druga osoba jest rolą, nie nazwiskiem.
  const etykieta='Konsultacje: dzień, godzina i forma',kopia=kto=>kopiaPlikow(s.pliki,kto),w=JSON.stringify(kopia('k1'))
  assert.ok(w.includes(etykieta)&&w.includes('trener 1')&&!w.includes('tomek')&&!w.includes('Tomek'))
  const z=JSON.stringify(kopia('tomek'))
  assert.ok(z.includes(etykieta)&&z.includes('zawodnik 1')&&!z.includes('Zofia')&&!z.includes('"k1"'))
  assert.ok(!JSON.stringify(kopia('k2')).includes(etykieta))
  assert.equal((await s.wejscie({typ:'usunKonto',zeton:x.z.k1,konto:'k1',dostawca:'test',dowod:s.dowod('sub-k1'),potwierdzenie:'USUŃ KONTO',klucz:'u'})).s,200)
  const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
  try{assert.equal(db.prepare('SELECT count(*) n FROM konsultacje').get().n,0)}finally{db.close()}
})
