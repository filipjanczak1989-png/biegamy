// Jedno konto, jeden profil i jedne uprawnienia na całym wydaniu: jedna osoba przechodzi przez plan, społeczność, studio, World, Czesława i Moje konto.
// Każdy moduł ma własne testy. Ten sprawdza to, czego żaden z nich nie widzi: że zmiana w jednym miejscu działa we wszystkich naraz.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {basename,dirname,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from './genesis/genesis.mjs'
import {swiat,klucz,DZIS,dzien} from './studio/swiat-testowy.mjs'

const SLAD='a'.repeat(32)
// Ania (k1) jest zawodniczką z trenerem Tomkiem i klientką studia Wioli. Ela (k2) jest jej znajomą.
async function dom(t,opcje={}){
  const x=await swiat(t,{osoby:2,nazwy:{k1:'Ania Pierwsza',k2:'Ela Druga'},...opcje}),{s,os}=x
  await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'polacz',zawodnik:'k1',trener:'tomek',klucz:'para'})
  await s.cmd(x.z.k1,'las','zawodnik',{typ:'udziel',odbiorca:'tomek',zakresy:['plan','treningi'],klucz:'zgoda'})
  x.odNowa()
  const stanowisko=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id
  await x.karnet('k1')
  x.zajecia1=await x.zajecia({prowadzacy:'tomek'})
  await x.zapisz('k1',x.zajecia1)
  x.stanowisko=stanowisko
  await os('k1','zarezerwujStanowisko',{klucz:klucz(),stanowisko,dzien:dzien(1),od:'12:00',minuty:60})
  const ja=await x.sesja('k1'),ela=await x.sesja('k2')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:DZIS,typ:'Spokojny bieg',metry:5000},ja)
  await s.ok('zapiszReczny',{utc:Date.now()-7200000,metry:4000,czas:1500,wersja:0,potwierdzam:true},ja)
  await s.ok('zapiszStart',{id:SLAD,wersja:0,nazwa:'Start Ani',dzien:dzien(5),metry:10000,cel:null},ja)
  await s.her(ja,{typ:'profil',nazwa:'Ania Pierwsza',widok:'publiczny',klucz:'p'})
  await s.her(ela,{typ:'profil',nazwa:'Ela Druga',widok:'publiczny',klucz:'p'})
  return x
}
const osoba=async(x,kto)=>(await x.s.her(await x.sesja(kto),{typ:'stan'})).osoby.find(o=>o.id==='k1')?.nazwa

test('jedna nazwa: zmiana w Moim koncie jest od razu u trenera, w studiu, w społeczności i w kopii danych, a własnego pseudonimu nie rusza',async t=>{
  const x=await dom(t),{s,os}=x,wszedzie=async()=>[(await s.ok('panelTrenera',{},await x.sesja('tomek'))).osoby.find(o=>o.id==='k1').nazwa,
    (await os('rita','klienci')).find(o=>o.konto==='k1').nazwa,(await os('tomek','uczestnicy',{zajecia:x.zajecia1})).lista.map(o=>o.nazwa).join(),await osoba(x,'k2')]
  assert.deepEqual(await wszedzie(),Array(4).fill('Ania Pierwsza'))
  assert.equal((await s.her(await x.sesja('k1'),{typ:'stan'})).nazwaKonta,'Ania Pierwsza','nowy profil dostaje nazwę z konta')
  assert.equal((await s.cmd(x.z.k1,'las','zawodnik',{typ:'nazwa',nazwa:'Ania Nowa',klucz:'n1'})).pseudonim,null)
  x.odNowa()
  assert.deepEqual(await wszedzie(),Array(4).fill('Ania Nowa'))
  // Społeczność nie przyjmuje nazwy bez liter i cyfr. Zostaje tam dotychczasowa, a osoba się o tym dowiaduje.
  assert.equal((await s.cmd(x.z.k1,'las','zawodnik',{typ:'nazwa',nazwa:'---',klucz:'n1b'})).pseudonim,'Ania Nowa')
  await s.cmd(x.z.k1,'las','zawodnik',{typ:'nazwa',nazwa:'Ania Nowa',klucz:'n1c'})
  // „ą” wpisane jako dwa znaki to nadal ta sama nazwa: przy tej i przy następnej zmianie.
  for(const [n,klucz] of [['Ania Ząb'.normalize('NFD'),'n1d'],['Ania Nowa','n1e']])assert.equal((await s.cmd(x.z.k1,'las','zawodnik',{typ:'nazwa',nazwa:n,klucz})).pseudonim,null,n)
  x.odNowa()
  assert.deepEqual(await wszedzie(),Array(4).fill('Ania Nowa'))
  const kopia=JSON.stringify((await s.wejscie({typ:'kopiaDanych',zeton:x.z.k1,konto:'k1',dostawca:'test',dowod:s.dowod('sub-k1')})).j)
  assert.ok(kopia.includes('Ania Nowa'))
  // Pseudonim w społeczności to osobny wybór: organizacja nie pozna dzięki niemu nazwy, pod którą zna ją trener, i odwrotnie.
  await s.her(await x.sesja('k1'),{typ:'profil',nazwa:'Szybka Sowa',widok:'publiczny',klucz:'p2'})
  assert.equal((await s.cmd(x.z.k1,'las','zawodnik',{typ:'nazwa',nazwa:'Ania Trzecia',klucz:'n2'})).pseudonim,'Szybka Sowa')
  x.odNowa()
  assert.deepEqual(await wszedzie(),['Ania Trzecia','Ania Trzecia','Ania Trzecia','Szybka Sowa'])
})

test('jeden kalendarz i jeden dziennik: ten sam bieg, trening i start widzi zawodniczka, jej trener i Czesław, a cofnięta zgoda zamyka je naraz',async t=>{
  const x=await dom(t),{s,os}=x,ja=await x.sesja('k1'),tomek=await x.sesja('tomek')
  assert.deepEqual((await s.ok('mojKalendarz',{},ja)).wpisy.map(w=>[w.co,w.nazwa]),[['trening','Spokojny bieg'],['zajecia','Interwały'],['stanowisko','Bieżnia 1'],['start','Start Ani']])
  const trenera=async tomek=>[(await s.post('tydzienPlanu',{cel:'k1'},tomek)),(await s.post('mojeStarty',{cel:'k1'},tomek)),(await s.post('treningi',{cel:'k1'},tomek))]
  const przed=await trenera(tomek)
  assert.deepEqual(przed.map(r=>r.s),[200,200,200])
  assert.deepEqual([przed[0].j.jednostki.map(j=>j.metry),przed[1].j.starty.map(w=>w.nazwa),przed[2].j.wpisy.map(w=>w.metry)],[[5000],['Start Ani'],[4000]])
  await s.cmd(x.z.k1,'las','zawodnik',{typ:'cofnij',odbiorca:'tomek',zakresy:['plan','treningi'],klucz:'koniec'})
  assert.deepEqual((await trenera(tomek)).map(r=>r.s),[401,401,401],'otwarty ekran trenera traci dostęp od razu')
  x.odNowa()
  const po=await trenera(await x.sesja('tomek'))
  assert.ok(po.every(r=>r.s!==200||!/Start Ani|5000|4000/.test(JSON.stringify(r.j))),JSON.stringify(po.map(r=>r.s)))
  assert.doesNotMatch(JSON.stringify(await s.ok('panelTrenera',{},await x.sesja('tomek'))),/Start Ani|"metry":4000/)
  // Studio prowadzi dalej to, co należy do studia: zapis na zajęcia nie zależy od zgody dla trenera na plan i treningi.
  assert.deepEqual((await os('tomek','uczestnicy',{zajecia:x.zajecia1})).lista.map(o=>o.konto),['k1'])
  assert.equal((await s.ok('mojKalendarz',{},await x.sesja('k1'))).wpisy.length,4,'zawodniczka nie traci niczego')
})

test('jeden kalendarz w dwóch organizacjach: trener w jednej, studio w drugiej, a każda widzi tylko swoje',async t=>{
  const x=await dom(t,{drugie:true}),{s}=x
  await s.cmd(x.z.wera,'bor','wlasciciel',{typ:'zapros',konto:'k1',rola:'zawodnik',klucz:'bor-k1'})
  await s.toz(x.z.k1,{typ:'odpowiedz',org:'bor',rola:'zawodnik',tak:true,klucz:'bor-k1'})
  x.odNowa()
  const {wzor}=await x.os('wera','zaplanuj',{nazwa:'Joga w Borze',godzina:'19:00',miejsce:'a',limit:3,rodzaj:'grupowe',minuty:60,od:dzien(3),tygodnie:1})
  await x.os('wera','wydajKarnet',{klucz:klucz(),konto:'k1',produkt:(await x.os('wera','produkt',{nazwa:'Miesiąc',rodzaj:'czasowy',dni:30,obejmuje:'wszystko'})).id})
  const las=await x.sesja('k1'),bor=await x.sesja('k1','bor','zawodnik')
  await s.ok('zapiszMnie',{zajecia:wzor+'-'+dzien(3),cykl:0},bor)
  const skrot=k=>k.wpisy.map(w=>[w.co,w.nazwa,w.organizacja??null])
  const wLesie=[['trening','Spokojny bieg'],['zajecia','Interwały'],['stanowisko','Bieżnia 1']],start=['start','Start Ani'],joga=['zajecia','Joga w Borze']
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},las)),[...wLesie.map(w=>[...w,null]),[...joga,'Studio Bór'],[...start,null]])
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},bor)),[...wLesie.map(w=>[...w,'Studio Las']),[...joga,null],[...start,'Studio Las']])
  // Druga organizacja nie dowiaduje się niczego: ani trener z Lasu o studiu w Borze, ani Bór o planie i starcie z Lasu.
  assert.doesNotMatch(JSON.stringify([await s.ok('tydzienPlanu',{cel:'k1'},await x.sesja('tomek')),await s.ok('panelTrenera',{},await x.sesja('tomek'))]),/Joga w Borze|Bór/)
  assert.doesNotMatch(JSON.stringify([await x.os('wera','klienci'),await x.os('wera','kartoteka',{konto:'k1'}).catch(()=>null)]),/Start Ani|Spokojny bieg|Studio Las/)
  // Dziesięć otwartych ekranów tej osoby: kalendarz nie zamyka żadnego, choć zagląda do drugiej organizacji.
  const ekrany=[],ekran=async()=>ekrany.push((await s.toz(x.z.k1,{typ:'wejdz',org:'las',rola:'zawodnik'})).sesja)
  for(let i=0;i<7;i++)await ekran()
  for(let i=0;i<3;i++)await s.ok('mojKalendarz',{},bor)
  await ekran()
  for(const e of [las,bor,...ekrany])assert.equal((await s.post('kontekst',{},e)).s,200)
  // Trener z Lasu, który w Borze ćwiczy, ma w kalendarzu tylko to, co robi jako zawodnik.
  await s.cmd(x.z.wera,'bor','wlasciciel',{typ:'zapros',konto:'tomek',rola:'zawodnik',klucz:'bor-t'})
  await s.toz(x.z.tomek,{typ:'odpowiedz',org:'bor',rola:'zawodnik',tak:true,klucz:'bor-t'})
  x.odNowa()
  assert.deepEqual((await s.ok('mojKalendarz',{},await x.sesja('tomek','bor','zawodnik'))).wpisy,[])
  // Koniec członkostwa w Borze: w Lesie zostaje reszta kalendarza.
  await s.cmd(x.z.k1,'bor','zawodnik',{typ:'opusc',klucz:'o'})
  x.odNowa()
  assert.deepEqual(skrot(await s.ok('mojKalendarz',{},await x.sesja('k1'))),[...wLesie.map(w=>[...w,null]),[...start,null]])
})

test('porównanie z koleżanką działa w każdej organizacji i podaje te same kilometry co dziennik',async t=>{
  const x=await dom(t),{s}=x,ja=await x.sesja('k1'),ela=await x.sesja('k2')
  await s.ok('zapiszReczny',{utc:Date.now()-7200000,metry:6000,czas:2100,wersja:0,potwierdzam:true},ela)
  await s.her(ja,{typ:'zapros',id:'k2',klucz:'z'})
  await s.her(ela,{typ:'akceptuj',id:'k1',klucz:'a'})
  for(const k of [ja,ela])await s.ok('ustawPorownania',{wersja:0,kategorie:['kilometry']},k)
  assert.deepEqual((await s.ok('porownanie',{z:'k2'},ja)).strony.map(o=>o.okresy.at(-1).metry),[4000,6000])
})

test('jedne uprawnienia: zawieszone konto i odebrana rola zamykają wszystkie moduły jednym ruchem',async t=>{
  const x=await dom(t,{serwer:{docelowy:false}}),{s}=x
  const wolania=[['mojKalendarz',{}],['treningi',{}],['studioOs',{typ:'mojeStudio'}],['heritage',{typ:'stan'}],['atlas',{op:'stan'}],['czeslawStart',{miejsce:'ogolne'}],['genesis',{typ:'ja'}],['mojeWizyty',{grafik:true}],['rozmowy',{}]]
  const kody=async sesja=>{const l=[];for(const [typ,q] of wolania)l.push((await s.post(typ,q,sesja)).s);return l}
  let ja=await x.sesja('k1')
  assert.deepEqual(await kody(ja),wolania.map(()=>200))
  x.g.zawiesKonto(SYSTEM,{id:'k1',powod:'zgubiony telefon'},'z1')
  assert.deepEqual(await kody(ja),wolania.map(()=>401),'żaden moduł nie zna starej sesji')
  assert.notEqual((await s.toz(x.z.k1,{typ:'wejdz',org:'las',rola:'zawodnik'}).catch(e=>e)).sesja?.length,48)
  x.g.przywrocKonto(SYSTEM,{id:'k1'},'z2')
  x.odNowa()
  x.z.k1=await s.zetonDla('sub-k1')
  ja=await x.sesja('k1')
  // Kto traci dostęp, oddaje miejsce na zajęciach i stanowisko. Plan, dziennik i start są jego i czekają.
  assert.ok((await x.os('rita','stanowiskaDnia',{dzien:dzien(1)})).every(st=>!st.zajete.length))
  assert.deepEqual((await s.ok('mojKalendarz',{},ja)).wpisy.map(w=>w.co),['trening','start'])
  // Odebrana rola w studiu: koniec wszędzie w tej organizacji, a obsługa nie widzi już tej osoby na liście klientów.
  x.g.odbierzRole(SYSTEM,{org:'las',konto:'k1',rola:'zawodnik',powod:'koniec członkostwa'})
  assert.deepEqual(await kody(ja),wolania.map(()=>401))
  assert.ok(!(await x.os('rita','klienci')).some(o=>o.konto==='k1'))
})

test('kto odchodzi, oddaje tylko to, co przed nim: wczorajsza rezerwacja i zapis zostają w historii studia',async t=>{
  const x=await dom(t)
  await x.os('k1','zarezerwujStanowisko',{klucz:klucz(),stanowisko:x.stanowisko,dzien:DZIS,od:'20:00',minuty:60})
  await x.czas(dzien(1),'09:00')
  x.g.zawiesKonto(SYSTEM,{id:'k1',powod:'przerwa'},'z1')
  assert.ok((await x.os('rita','stanowiskaDnia',{dzien:dzien(1)})).every(st=>!st.zajete.length))
  const db=new DatabaseSync(x.s.pliki.klub,{readOnly:true})
  try{assert.deepEqual(db.prepare('SELECT dzien,stan FROM studio_rezerwacje ORDER BY dzien').all().map(r=>[r.dzien,r.stan]),[[DZIS,'rezerwacja'],[dzien(1),'odwolana']])}finally{db.close()}
})

test('jedno usunięcie: po skasowaniu konta nie zna go żaden moduł, a w plikach baz nie ma jego nazwy',async t=>{
  const x=await dom(t),{s,os}=x
  assert.equal((await s.wejscie({typ:'usunKonto',zeton:x.z.k1,konto:'k1',dostawca:'test',dowod:s.dowod('sub-k1'),potwierdzenie:'USUŃ KONTO',klucz:'usun'})).s,200)
  x.odNowa()
  assert.equal(await osoba(x,'k2'),undefined)
  assert.ok(!(await os('rita','klienci')).some(o=>o.konto==='k1'))
  assert.deepEqual((await os('tomek','uczestnicy',{zajecia:x.zajecia1})).lista,[])
  assert.ok(!(await s.ok('panelTrenera',{},await x.sesja('tomek'))).osoby.some(o=>o.id==='k1'))
  for(const [nazwa,p] of Object.entries(s.pliki).filter(([,p])=>typeof p==='string'))for(const n of readdirSync(dirname(p)).filter(n=>n.startsWith(basename(p))))
    for(const co of ['Ania Pierwsza','Start Ani'])assert.ok(!readFileSync(join(dirname(p),n)).includes(co),nazwa+'/'+n+' nadal zawiera '+co)
})
