// MOVE IN VI i VII: dwa warianty, które czekają na decyzję Dyrektora, obok dzisiejszego działania.
// 1. Trening sprzed obecnej zgody, zapisany już po niej: „widoczne” (dziś) albo „prywatne”. 2. Pomiar do wyjaśnienia: odznaki i akcja „liczy” (dziś) albo „czeka”.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swiat} from './convergence/swiat-fit.mjs'
import {klub} from './klub.mjs'
const D=d=>Date.parse(d),H=3600000,lap=(utc,m,s)=>[[(utc-Date.UTC(1989,11,31))/1000,s*1000,null,m*100,null,null,null,null,null]]

// Osiem sytuacji. data: kiedy był bieg, zapis: kiedy trafił do One. Zgoda na treningi: 5.12 (Piotr), cofnięta 10.12, od nowa 15.12, a od 20.12 inny trener (Tola).
const BIEGI=[
  ['przed zgodą, zapisany po niej','2026-12-03','2026-12-06',{dzis:'Piotr',ochrona:null}],
  ['w trakcie zgody','2026-12-07','2026-12-07',{dzis:'Piotr',ochrona:'Piotr'}],
  ['bez zgody, zapisany bez zgody','2026-12-11','2026-12-11',{dzis:null,ochrona:null}],
  ['bez zgody, zapisany po ponownej','2026-12-12','2026-12-16',{dzis:'Piotr2',ochrona:null}],
  ['po ponownej zgodzie','2026-12-17','2026-12-17',{dzis:'Piotr2',ochrona:'Piotr2'}],
  ['za Piotra, zapisany przy Toli','2026-12-18','2026-12-22',{dzis:'Tola',ochrona:null}],
  ['za Toli','2026-12-21','2026-12-22',{dzis:'Tola',ochrona:'Tola'}]
]
for(const przedZgoda of ['widoczne','prywatne'])test('zgoda a historia, wariant „'+przedZgoda+'”: dla każdego treningu wiadomo, kto go widzi, a ekran zawodnika mówi to samo',async t=>{
  const x=await swiat(t,{teraz:D('2026-12-01T10:00:00Z'),zakresy:['plan'],srodowisko:{beta:'Zamknięta Beta',przedZgoda}}),q={org:'bm',odbiorca:'piotr',zakresy:['treningi']},klucz=przedZgoda==='widoczne'?'dzis':'ochrona'
  const zdarzenia=[['2026-12-05',()=>x.g.udzielZgody('ania',{...q,tekst:'proba-zgody'})],['2026-12-10',()=>x.g.cofnijZgody('ania',q)],['2026-12-15',()=>x.g.udzielZgody('ania',{...q,tekst:'proba-zgody'})],
    ['2026-12-20',()=>{x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'});x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'});x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})}]]
  const kroki=[...zdarzenia.map(([d,f])=>[D(d+'T08:00:00Z'),f]),...BIEGI.map(([,data,zapis],i)=>[D(zapis+'T18:00:00Z')+i*60000,async()=>{const s=await x.wejdz('ania');await x.s.ok('zapiszReczny',{utc:D(data+'T07:00:00Z'),metry:5001+i,czas:1800,wersja:(await x.dziennik(s)).wersja,potwierdzam:true},s)}])].sort((a,b)=>a[0]-b[0])
  const widzi=async kto=>{const s=await x.wejdz(kto,'trener');const r=await x.s.post('treningi',{cel:'ania'},s);return r.s===200?r.j.wpisy.map(w=>w.metry-5001).sort():r.s}
  let piotr2=null
  for(const [czas,f] of kroki){x.czas(czas);if(czas===D('2026-12-20T08:00:00Z'))piotr2=await widzi('piotr');await f()
    if(czas===D('2026-12-10T08:00:00Z'))assert.equal(await widzi('piotr'),403,'cofnięcie działa od razu, także dla treningów, które trener już widział')}
  const dla=k=>BIEGI.flatMap((b,i)=>b[3][klucz]===k?[i]:[])
  assert.deepEqual(piotr2,dla('Piotr2'),'po ponownej zgodzie trener nie odzyskuje dawnych treningów')
  assert.deepEqual(await widzi('tola'),dla('Tola'),'nowy trener')
  assert.equal(await widzi('piotr'),403,'dawny trener')
  await x.restart()
  const moje=(await x.s.ok('treningi',{},await x.wejdz('ania'))).wpisy,opis=w=>w.tylkoMoj?'tylko ja':w.sprzedZgody?'trener widzi, choć sprzed zgody':'trener widzi'
  assert.equal(moje.length,BIEGI.length,'zawodniczka ma całą własną historię')
  for(const w of moje){const i=w.metry-5001;assert.equal(opis(w)!=='tylko ja',dla('Tola').includes(i),BIEGI[i][0])}
  assert.deepEqual(moje.filter(w=>w.sprzedZgody).map(w=>w.metry-5001),przedZgoda==='widoczne'?[5]:[],'ostrzeżenie znika, gdy nie ma przed czym ostrzegać')
  // Panel trenera i kalendarz korzystają z tej samej zasady co lista.
  const panel=JSON.stringify(await x.s.ok('panelTrenera',{},await x.wejdz('tola','trener')))
  for(const [i] of BIEGI.entries())if(!dla('Tola').includes(i))assert.ok(!panel.includes(String(5001+i)),BIEGI[i][0])
})

test('zgoda a historia, wariant „prywatne”: plik, poprawka dystansu i zamiana pomiaru nie otwierają dawnego biegu trenerowi',async t=>{
  const x=await swiat(t,{teraz:D('2026-12-10T10:00:00Z'),fit:true,srodowisko:{beta:'Zamknięta Beta',przedZgoda:'prywatne'}});let s=await x.wejdz('ania');const wersja=async()=>(await x.dziennik(s)).wersja,utc=D('2026-12-08T07:00:00Z')
  const trener=async()=>(await x.s.ok('treningi',{cel:'ania'},await x.wejdz('piotr','trener'))).wpisy.map(w=>w.metry)
  const r=await x.s.ok('zapiszGpx',{lapy:lap(utc,8000,2400),wersja:await wersja(),zrodlo:'fit',potwierdzam:true},s);assert.deepEqual(await trener(),[])
  await x.s.ok('koryguj',{operacja:'dystans',dostawca:'gpx',id:r.id,wersja:await wersja(),metry:8100},s);assert.deepEqual(await trener(),[])
  await x.s.ok('zapiszGpx',{lapy:lap(utc+5000,8200,2410),wersja:await wersja(),zrodlo:'fit',potwierdzam:true,zamiast:true},s);assert.deepEqual(await trener(),[])
  assert.deepEqual((await x.s.ok('treningi',{},s)).wpisy.map(w=>[w.metry,w.tylkoMoj]),[[8200,true]])
  // Bieg z dnia zgody, gdy znamy tylko dzień, nie jest sprzed niej. Nowy bieg trener dostaje.
  x.czas(D('2026-12-11T10:00:00Z'));s=await x.wejdz('ania');await x.s.ok('zapiszReczny',{utc:D('2026-12-11T07:00:00Z'),metry:6000,czas:1800,wersja:await wersja(),potwierdzam:true},s);assert.deepEqual(await trener(),[6000])
})

const ULICA={org:'bm',id:'ulica-f16',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
for(const niepewnyPomiar of ['liczy','czeka'])test('pomiar do wyjaśnienia, wariant „'+niepewnyPomiar+'”: dziennik i tydzień od razu, rekord po wyjaśnieniu, odznaka i akcja według wariantu, zdobyta odznaka zostaje',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',ulica:ULICA,niepewnyPomiar}}),{ok}=x.s,s=await x.wejdz('ania'),wersja=async()=>(await x.dziennik(s)).wersja,utc=D('2026-12-23T08:00:00Z'),od=niepewnyPomiar==='liczy'
  await x.s.her(s,{typ:'profil',nazwa:'Biegaczka',widok:'publiczny',klucz:'prof'});await ok('udzialUlica',{op:'dolacz',id:ULICA.id,zgoda:true},s)
  const stan=async()=>{const a=await ok('analiza',{},s),h=await x.s.her(s,{typ:'sport'});return [a.tygodnie.at(-1).metry,!!a.rekordy.find(r=>r.dystans==='10 km')?.wyniki[0],h.historia.some(o=>o.id==='dwucyfrowy'&&o.stan==='ważna'),(await x.s.her(s,{typ:'akcje'})).wklad.metry]}
  const q={lapy:lap(utc,12000,3600),zrodlo:'fit',potwierdzam:true,slad:true},r=await ok('zapiszGpx',{...q,wersja:await wersja()},s)
  assert.deepEqual(await stan(),[12000,false,od,od?12000:0])
  assert.equal((await ok('treningi',{},s)).wpisy[0].czekaOdznaka,od?undefined:true,'ekran wie, co czeka')
  await x.restart();const s2=await x.wejdz('ania');assert.ok(s2)
  await ok('koryguj',{operacja:'potwierdz',dostawca:'gpx',id:r.id,wersja:(await x.dziennik(s2)).wersja},s2)
  const po=async()=>{const a=await ok('analiza',{},s2),h=await x.s.her(s2,{typ:'sport'});return [a.tygodnie.at(-1).metry,h.historia.filter(o=>o.id==='dwucyfrowy'&&o.stan==='ważna').length,(await x.s.her(s2,{typ:'akcje'})).wklad.metry]}
  assert.deepEqual(await po(),[12000,1,12000],'po wyjaśnieniu oba warianty dają to samo')
  // Poprawka w dół: suma i akcja idą za nią, a zdobyta odznaka zostaje.
  await ok('koryguj',{operacja:'dystans',dostawca:'gpx',id:r.id,wersja:(await x.dziennik(s2)).wersja,metry:9000},s2)
  assert.deepEqual(await po(),[9000,1,9000])
})

test('pomiar do wyjaśnienia, wariant „czeka”: wątpliwość dopisana później nie zabiera zdobytej odznaki, a wkład do akcji czeka',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',ulica:ULICA,niepewnyPomiar:'czeka'}}),{ok}=x.s,s=await x.wejdz('ania'),wersja=async()=>(await x.dziennik(s)).wersja,q={lapy:lap(D('2026-12-23T08:00:00Z'),12000,3600),zrodlo:'fit',potwierdzam:true}
  await x.s.her(s,{typ:'profil',nazwa:'Biegaczka',widok:'publiczny',klucz:'prof'});await ok('udzialUlica',{op:'dolacz',id:ULICA.id,zgoda:true},s)
  const stan=async()=>[(await x.s.her(s,{typ:'sport'})).historia.filter(o=>o.id==='dwucyfrowy'&&o.stan==='ważna').length,(await x.s.her(s,{typ:'akcje'})).wklad.metry]
  await ok('zapiszGpx',{...q,wersja:await wersja()},s);assert.deepEqual(await stan(),[1,12000])
  await ok('zapiszGpx',{...q,slad:true,wersja:await wersja()},s);assert.deepEqual(await stan(),[1,0])
})

test('trzy zegarki, jeden bieg: pytanie przy każdym następnym pliku, jeden trening w tygodniu, a przesunięta godzina, podróż i późny import niczego nie dublują ani nie gubią',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',niepewnyPomiar:'czeka'}}),{ok,post}=x.s,s=await x.wejdz('ania'),wersja=async()=>(await x.dziennik(s)).wersja,U=D('2026-12-22T06:00:00Z')
  const dodaj=async(l,o={})=>post('zapiszGpx',{lapy:l,wersja:await wersja(),zrodlo:'fit',potwierdzam:true,...o},s),metry=async()=>(await ok('treningi',{},s)).wpisy.map(w=>w.metry),tydzien=async()=>(await ok('analiza',{},s)).tygodnie.at(-1).metry
  assert.equal((await dodaj(lap(U,10000,3000))).s,200)
  for(const [m,c,d] of [[10120,3010,4000],[9940,2995,-9000]]){assert.equal((await dodaj(lap(U+d,m,c))).s,409,'pytanie, a nie drugi trening');assert.deepEqual(await metry(),[10000])}
  // Osoba wybiera pomiar drugiego zegarka. Dalej jest jeden trening, a ten sam plik wczytany jeszcze raz niczego nie dodaje.
  assert.equal((await dodaj(lap(U+4000,10120,3010),{zamiast:true})).s,200);assert.deepEqual([await metry(),await tydzien()],[[10120],10120])
  assert.equal((await dodaj(lap(U-9000,9940,2995))).s,409);assert.deepEqual(await metry(),[10120])
  // Zegarek ze złą strefą pokazuje ten sam bieg godzinę później. Nie nakłada się na pierwszy, więc One nie udaje, że wie. Wpis da się usunąć i przywrócić.
  const pozniej=await dodaj(lap(U+H,10060,3005));assert.ok([200,409].includes(pozniej.s))
  if(pozniej.s===200){await ok('koryguj',{operacja:'ukryj',dostawca:'gpx',id:pozniej.j.id,wersja:await wersja()},s);assert.deepEqual([await metry(),await tydzien()],[[10120],10120])}
  // Bieg w Tokio 21 grudnia po 23:30 tamtejszego czasu to w Polsce 21 grudnia 15:30. Późny import sprzed dwóch tygodni trafia do swojego tygodnia.
  assert.equal((await dodaj(lap(D('2026-12-21T14:30:00Z'),5000,1500))).s,200);assert.equal(await tydzien(),15120)
  assert.equal((await dodaj(lap(D('2026-12-08T17:00:00Z'),7000,2100))).s,200);assert.equal(await tydzien(),15120)
  const dni=(await ok('treningi',{},s)).wpisy.map(w=>[w.dzien,w.metry]);assert.deepEqual(dni,[['2026-12-22',10120],['2026-12-21',5000],['2026-12-08',7000]])
  await x.restart();const s2=await x.wejdz('ania');assert.deepEqual((await ok('treningi',{},s2)).wpisy.map(w=>[w.dzien,w.metry]),dni,'po ponownym starcie')
})

test('bez podania zasad wszystko działa jak w 1.4.8, tryb domowy ma obie ochrony, a literówka zatrzymuje start',()=>{
  for(const o of [{przedZgoda:'x'},{niepewnyPomiar:true}])assert.throws(()=>klub(':memory:',o),e=>e.kod===503)
  const k=klub(':memory:');assert.deepEqual({...k.zasady},{przedZgoda:'widoczne',niepewnyPomiar:'liczy'});k.zamknij()
  const start=readFileSync(new URL('./prywatne/start.mjs',import.meta.url),'utf8');assert.match(start,/przedZgoda='prywatne',niepewnyPomiar='czeka'/)
})
