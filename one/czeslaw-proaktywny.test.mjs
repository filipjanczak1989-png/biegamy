// Proaktywny Wiesław (Wiesław Next, etap 10, laboratorium). Dane wyłącznie syntetyczne, bez modeli.
// Pilnowane granice: podpowiedź niczego nie zmienia, nie wysyła i nie decyduje; mówi, skąd się wzięła i co z niej wynika;
// człowiek ją przyjmuje, odrzuca albo odkłada; Wiesław nie zasypuje i nie wraca do tego, co już rozstrzygnięte.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat} from './convergence/swiat-fit.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'
import {wykryj,podpowiedzi,RODZAJE_PODPOWIEDZI,NARAZ,DZIENNIE,ODLOZENIE,SLAD_DECYZJI,ODRZUCEN,WYCISZENIE} from './czeslaw/proaktywny.mjs'

const DZIS='2026-12-23',NR=n=>String(n).padStart(32,'0')   // środa
const tygodnie=dni=>dni.map((d,i)=>{
  const od=new Date(Date.parse('2026-12-21T12:00:00Z')-7*86400000*(dni.length-i)).toISOString().slice(0,10)
  return {od,do:new Date(Date.parse(od+'T12:00:00Z')+6*86400000).toISOString().slice(0,10),trwa:false,punkty:d*30,treningi:d,dni:d,metry:d*10000}
})
const forma=(dni=[4,4,4,4],inne={})=>({forma:{stan:'ok'},tygodnie:[...tygodnie(dni),{od:'2026-12-21',do:'2026-12-27',trwa:true,punkty:0,treningi:0,dni:0,metry:0}],sygnaly:[],...inne})
const plan=jednostki=>({od:'2026-12-21',do:'2026-12-27',dzis:DZIS,jednostki})
const WSZYSTKO={dzis:DZIS,godzina:18,plan:plan([{id:1,data:'2026-12-22',typ:'Interwały',metry:14000,stan:'wykonany',wykonano:{metry:12000,sekundy:3600}},{id:2,data:DZIS,typ:'Spokojny bieg',metry:8000,stan:'plan'}]),
  starty:{dzis:DZIS,starty:[{nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000}]},rekordy:{rekordy:[{dystans:'10 km',czas:2890,dzien:'2026-12-20'}]},
  forma:forma([4,4,4,1],{forma:{stan:'braki',brakow:2},sygnaly:[{rodzaj:'szybki wzrost kilometrów',metry:62000,srednia:41000}]}),odczucie:{plan:1,jest:false}}
const KLUCZE=['klucz','rodzaj','tytul','powod','podstawa','konsekwencje','wygasa','krok']

test('zawodnik: osiem sytuacji z polecenia, każda z powodem, podstawą w danych, konsekwencjami, ważnością i następnym krokiem',()=>{
  const w=wykryj('zawodnik',WSZYSTKO)
  // Środa: siedem sytuacji naraz. Ósma, podsumowanie tygodnia, należy do poniedziałku i wtorku.
  assert.deepEqual(w.map(p=>p.rodzaj),RODZAJE_PODPOWIEDZI.zawodnik.filter(r=>r!=='podsumowanie-tygodnia'))
  assert.deepEqual(w.map(p=>p.klucz),['obciazenie:2026-12-23','trening:2026-12-23','start:2027-01-03:14','rekord:10km:2026-12-20','regularnosc:2026-12-14','dane:2026-12-2','odczucie:2026-12-22:1'])
  const wtorek=wykryj('zawodnik',{...WSZYSTKO,dzis:'2026-12-22'}).find(p=>p.rodzaj==='podsumowanie-tygodnia')
  assert.deepEqual([wtorek.klucz,wtorek.podstawa,wtorek.wygasa,wtorek.krok],['tydzien:2026-12-14',['Tydzień 2026-12-14 do 2026-12-20: 10 km, dni treningowych: 1.'],'2026-12-22',{pytanie:'Podsumuj ostatni tydzień'}])
  assert.match(wtorek.konsekwencje.przyjecie,/Niczego nie publikuję/)
  w.push(wtorek)
  assert.equal(new Set(w.map(p=>p.rodzaj)).size,RODZAJE_PODPOWIEDZI.zawodnik.length,'razem osiem rodzajów z polecenia')
  for(const p of w){
    assert.deepEqual(Object.keys(p),KLUCZE,p.rodzaj)
    assert.ok(p.powod.length>10&&p.podstawa.length>=1&&p.podstawa.every(x=>typeof x==='string'&&x.length>5),p.rodzaj+': powód i podstawa w danych')
    assert.deepEqual(Object.keys(p.konsekwencje),['przyjecie','pominiecie'],p.rodzaj)
    assert.match(p.wygasa,/^\d{4}-\d{2}-\d{2}$/)
    assert.ok(p.wygasa>=(p===wtorek?'2026-12-22':DZIS),p.rodzaj+': podpowiedź nie rodzi się przeterminowana')
    assert.ok(typeof p.krok.pytanie==='string'||['dziennik','trening','zespol'].includes(p.krok.ekran),p.rodzaj)
    // Żadna podpowiedź nie obiecuje, że Wiesław coś zrobi za człowieka.
    assert.doesNotMatch(JSON.stringify(p),/wyślę|wysłałem|zmienię plan|zmieniłem|zapiszę Cię|zapisałem Cię|zdecydowałem/,p.rodzaj)
  }
  const po=r=>Object.fromEntries(w.map(p=>[p.rodzaj,p]))[r]
  assert.deepEqual(po('przypomnienie-o-treningu').podstawa,['Plan na dziś: Spokojny bieg 8 km.','W tym tygodniu wykonane 12 km z 22 km planu.'])
  assert.deepEqual(po('rozmowa-o-obciazeniu').podstawa,['Ostatnie 7 dni: 62 km, średnia z czterech wcześniejszych tygodni: 41 km.'])
  assert.match(po('rozmowa-o-obciazeniu').konsekwencje.przyjecie,/Wiadomość wyślesz samodzielnie/)
  assert.deepEqual([po('zblizajacy-sie-start').tytul,po('zblizajacy-sie-start').podstawa],['Start za 11 dni',['Dycha Zimowa, 2027-01-03, 10 km.']])
  assert.deepEqual(po('rekord').podstawa,['10 km: 48:10, 2026-12-20.'])
  assert.deepEqual(po('zmiana-regularnosci').podstawa,['Tydzień 2026-12-14 do 2026-12-20: dni treningowych 1.','Twoja średnia z wcześniejszych tygodni: 4.'])
  assert.match(po('zmiana-regularnosci').konsekwencje.pominiecie,/nie zarzut/)
  assert.deepEqual(po('brak-odczucia').krok,{ekran:'trening'})
  // Podpowiedź o odczuciu mówi tylko, że go brakuje. Żadnej danej o zdrowiu w niej nie ma.
  assert.doesNotMatch(JSON.stringify(po('brak-odczucia')),/tętn|ciężko|świetnie|bad|great/)
})

test('zawodnik: sytuacja, która nie zachodzi, nie daje podpowiedzi; progi i godziny są jawne',()=>{
  const bez=(zmiana)=>wykryj('zawodnik',{...WSZYSTKO,...zmiana}).map(p=>p.rodzaj)
  const brak=(zmiana,rodzaj)=>assert.ok(!bez(zmiana).includes(rodzaj),rodzaj)
  assert.deepEqual(wykryj('zawodnik',{dzis:DZIS,godzina:18,plan:null,starty:null,rekordy:null,forma:null,odczucie:null}),[],'bez odczytów nie ma podpowiedzi')
  brak({godzina:14},'przypomnienie-o-treningu')
  brak({plan:plan([{id:2,data:DZIS,typ:'Spokojny bieg',metry:8000,stan:'wykonany'}])},'przypomnienie-o-treningu')
  brak({plan:plan([{id:2,data:DZIS,typ:'Wolne',stan:'odpoczynek'}])},'przypomnienie-o-treningu')
  brak({starty:{dzis:DZIS,starty:[{nazwa:'Daleki',dzien:'2027-01-07',metry:10000}]}},'zblizajacy-sie-start')
  brak({starty:{dzis:DZIS,starty:[{nazwa:'Dawny',dzien:'2026-12-01',metry:10000}]}},'zblizajacy-sie-start')
  brak({rekordy:{rekordy:[{dystans:'10 km',czas:2890,dzien:'2026-12-15'}]}},'rekord')
  brak({forma:forma([4,4,4,3])},'zmiana-regularnosci')
  brak({forma:forma([4,0,0,1])},'zmiana-regularnosci')
  brak({forma:forma([4,4,4,4])},'niepelne-dane')
  brak({forma:forma([4,4,4,4])},'rozmowa-o-obciazeniu')
  brak({forma:forma([4,4,4,4],{sygnaly:[{rodzaj:'mało zróżnicowany tydzień',monotonia:2.4}]})},'rozmowa-o-obciazeniu')
  brak({odczucie:{plan:1,jest:true}},'brak-odczucia')
  brak({odczucie:null},'brak-odczucia')
  brak({forma:forma([4,4,4,0])},'podsumowanie-tygodnia')
  // Podsumowanie tygodnia tylko w pierwszych dwóch dniach po jego końcu (tydzień skończył się w niedzielę 20 grudnia).
  assert.ok(wykryj('zawodnik',{...WSZYSTKO,dzis:'2026-12-22'}).some(p=>p.rodzaj==='podsumowanie-tygodnia'))
  assert.ok(!wykryj('zawodnik',{...WSZYSTKO,dzis:'2026-12-24'}).some(p=>p.rodzaj==='podsumowanie-tygodnia'))
  // Start wraca przy kolejnym progu jako nowa sytuacja: 14, 7, 3 i 1 dzień.
  const prog=dzis=>wykryj('zawodnik',{...WSZYSTKO,dzis}).find(p=>p.rodzaj==='zblizajacy-sie-start')?.klucz
  assert.deepEqual(['2026-12-19','2026-12-20','2026-12-27','2026-12-31','2027-01-02','2027-01-03'].map(prog),[undefined,'start:2027-01-03:14','start:2027-01-03:7','start:2027-01-03:3','start:2027-01-03:1','start:2027-01-03:1'])
})

test('trener: podpowiedzi zbiorcze, jedna na rodzaj; klucz nie zawiera żadnego zawodnika, a nazwy pochodzą tylko z bieżącego odczytu',()=>{
  const r={dzis:'2026-12-24',godzina:9,przeglad:{dzis:'2026-12-24',osob:5,planDzis:[],planWczoraj:[{id:'ania',nazwa:'Ania',typ:'Interwały',stan:'brak danych'},{id:'ela',nazwa:'Ela',typ:'Bieg',stan:'wykonany'}],
    starty:[{id:'ania',nazwa:'Ania',start:'Dycha Zimowa',dzien:'2027-01-03'},{id:'ela',nazwa:'Ela',start:'Maraton',dzien:'2027-04-11'}],uwaga:[{id:'ola',nazwa:'Ola',sygnaly:['szybki wzrost kilometrów']}]},
    zalegle:{nowe:3,osoby:[{id:'ania',nazwa:'Ania',nowe:2},{id:'iga',nazwa:'Iga',nowe:1}]},bezPlanu:{tydzien:'2026-12-28',osoby:['Igor','Ola'],sprawdzono:5,pominieto:false}}
  const w=wykryj('trener',r)
  assert.deepEqual(w.map(p=>p.rodzaj),RODZAJE_PODPOWIEDZI.trener)
  assert.deepEqual(w.map(p=>p.klucz),['uwaga:2026-12-24','odpowiedzi:2026-12-24','wczoraj:2026-12-24','bez-planu:2026-12-28','starty:2026-12-21'])
  for(const p of w){
    assert.deepEqual(Object.keys(p),KLUCZE)
    assert.doesNotMatch(p.klucz,/ania|ela|ola|iga|igor/i,'klucz decyzji nie niesie osoby')
    assert.doesNotMatch(JSON.stringify(p.konsekwencje),/wyślę|napiszę do|zmienię plan|zapiszę plan/)
  }
  const po=n=>w.find(p=>p.rodzaj===n)
  assert.deepEqual([po('zawodnicy-do-uwagi').tytul,po('zawodnicy-do-uwagi').podstawa],['1 osoba wymaga uwagi',['Ola: szybki wzrost kilometrów.']])
  assert.deepEqual(po('zalegle-odpowiedzi').podstawa,['Ania, Iga.'])
  assert.match(po('zalegle-odpowiedzi').konsekwencje.przyjecie,/piszesz i wysyłasz samodzielnie/)
  assert.deepEqual(po('pominiete-treningi').podstawa,['Ania.'])
  assert.deepEqual([po('brak-planu').podstawa,po('brak-planu').wygasa],[['Tydzień od 2026-12-28: Igor, Ola.'],'2026-12-27'])
  assert.match(po('brak-planu').konsekwencje.przyjecie,/zapiszesz go samodzielnie/)
  assert.deepEqual(po('zblizajace-sie-starty').podstawa,['Ania: Dycha Zimowa, 2027-01-03.'],'start za ponad dwa tygodnie nie wchodzi')
  // Spokojny dzień: nic. Właściciel i recepcja nie mają podpowiedzi.
  assert.deepEqual(wykryj('trener',{dzis:'2026-12-24',godzina:9,przeglad:{osob:5,planWczoraj:[],starty:[],uwaga:[]},zalegle:{osoby:[]},bezPlanu:{tydzien:'2026-12-28',osoby:[],sprawdzono:5}}),[])
  assert.deepEqual([wykryj('wlasciciel',r),wykryj('pracownik',r)],[[],[]])
})

test('bez zasypywania: trzy naraz, jedna na rodzaj, sześć nowych na dobę; odrzucona i przyjęta nie wracają, odłożona wraca po dobie, trzy odrzucenia wyciszają rodzaj',()=>{
  let t=Date.parse('2026-12-23T17:00:00Z')
  const db=new DatabaseSync(':memory:'),m=podpowiedzi(db,{zegar:()=>t}),ania={org:'bm',konto:'ania',rola:'zawodnik'},ela={org:'bm',konto:'ela',rola:'zawodnik'}
  const p=(klucz,rodzaj=klucz.split(':')[0])=>({klucz,rodzaj,tytul:klucz})
  assert.deepEqual([NARAZ,DZIENNIE,ODLOZENIE,ODRZUCEN],[3,6,86400000,3])
  // Trzy naraz, w kolejności priorytetu, jedna na rodzaj.
  const lista=[p('a:1'),p('a:2'),p('b:1'),p('c:1'),p('d:1')]
  assert.deepEqual(m.wybierz(ania,lista).map(x=>x.klucz),['a:1','b:1','c:1'])
  assert.deepEqual(m.wybierz(ania,lista).map(x=>x.klucz),['a:1','b:1','c:1'],'drugi odczyt pokazuje to samo i niczego nie dopisuje')
  // Decyzje: odrzucona i przyjęta znikają na stałe, odłożona na dobę. Miejsce zajmują następne w kolejce.
  assert.deepEqual(m.rozstrzygnij(ania,'a:1','odrzuc'),{stan:'odrzucona'})
  assert.deepEqual(m.rozstrzygnij(ania,'b:1','przyjmij'),{stan:'przyjeta'})
  assert.deepEqual(m.rozstrzygnij(ania,'c:1','odloz'),{stan:'odlozona',wraca:t+ODLOZENIE})
  assert.deepEqual(m.wybierz(ania,lista).map(x=>x.klucz),['a:2','d:1'])
  for(const [klucz,decyzja,kod] of [['a:1','przyjmij',409],['b:1','odrzuc',409],['nie-ma','odrzuc',404],['a:2','usun',400]])assert.throws(()=>m.rozstrzygnij(ania,klucz,decyzja),{kod},klucz+' '+decyzja)
  // Cudza decyzja nie istnieje: Ela nie rozstrzygnie podpowiedzi Ani i ma własną listę.
  assert.throws(()=>m.rozstrzygnij(ela,'a:2','odrzuc'),{kod:404})
  assert.deepEqual(m.wybierz(ela,lista).map(x=>x.klucz),['a:1','b:1','c:1'])
  // Odłożona wraca dokładnie po dobie i można ją odłożyć ponownie albo rozstrzygnąć.
  t+=ODLOZENIE-1
  assert.ok(!m.wybierz(ania,lista).some(x=>x.klucz==='c:1'))
  t+=1
  assert.ok(m.wybierz(ania,lista).some(x=>x.klucz==='c:1'))
  assert.equal(m.rozstrzygnij(ania,'c:1','odrzuc').stan,'odrzucona')
  // Dzienny limit nowych: szósta nowa sytuacja tej doby jest ostatnia, siódma czeka do jutra.
  const db2=new DatabaseSync(':memory:'),m2=podpowiedzi(db2,{zegar:()=>t}),duzo=Array.from({length:10},(_,i)=>p('r'+i+':1'))
  const widziane=new Set()
  for(let i=0;i<5;i++)for(const x of m2.wybierz(ania,duzo)){widziane.add(x.klucz);m2.rozstrzygnij(ania,x.klucz,'przyjmij')}
  assert.equal(widziane.size,DZIENNIE)
  t+=86400000+1
  assert.equal(m2.wybierz(ania,duzo).length,NARAZ,'następnego dnia limit się odnawia')
  // Trzy odrzucenia tego samego rodzaju w 30 dni: rodzaj milknie, inne rodzaje nie. Po 30 dniach wraca.
  const db3=new DatabaseSync(':memory:'),m3=podpowiedzi(db3,{zegar:()=>t})
  for(let i=1;i<=ODRZUCEN;i++){
    assert.deepEqual(m3.wybierz(ania,[p('trening:'+i),p('start:x')]).map(x=>x.klucz),['trening:'+i,'start:x'])
    m3.rozstrzygnij(ania,'trening:'+i,'odrzuc')
    t+=86400000+1
  }
  assert.deepEqual(m3.wybierz(ania,[p('trening:9'),p('start:x')]).map(x=>x.klucz),['start:x'],'czwartego przypomnienia o treningu nie ma')
  t+=WYCISZENIE
  assert.deepEqual(m3.wybierz(ania,[p('trening:10'),p('start:y')]).map(x=>x.klucz),['trening:10','start:y'])
  // Zapisana jest decyzja i klucz, nigdy treść. Kopia danych oddaje decyzje bez klucza; ślad znika po 60 dniach i z kontem.
  assert.deepEqual(Object.keys({...db.prepare('SELECT * FROM czeslaw_podpowiedzi LIMIT 1').get()}),['org','konto','rola','klucz','rodzaj','stan','pokazano','rozstrzygnieto','odlozono_do'])
  assert.deepEqual(Object.keys({...m.kopia('ania')[0]}),['org','rola','rodzaj','stan','pokazano','rozstrzygnieto'])
  assert.equal(m.usunKonto('ela'),3)
  assert.deepEqual(m.kopia('ela'),[])
  t+=SLAD_DECYZJI
  assert.ok(m.sprzataj()>0)
  assert.deepEqual(m.kopia('ania'),[])
})

// Silnik na podanych odczytach: sprawdza, co Wiesław czyta, i że decyzja niczego nie wykonuje.
function silnik({rola='zawodnik',dane={},teraz=Date.parse('2026-12-23T17:00:00Z')}={}){
  const kto={konto:rola==='trener'?'piotr':rola==='wlasciciel'?'ewa':'ania',org:'bm',rola},wolania=[]
  let czas=teraz
  const wykonaj=async(s,typ,q)=>{
    wolania.push(typ+(q?.plan?'#'+q.plan:'')+(q?.cel?':'+q.cel:''))
    const j=typ==='kontekst'?kto:typeof dane[typ]==='function'?dane[typ](q):dane[typ]
    return j?{s:200,j:structuredClone(j)}:{s:403,j:null}
  }
  const cz=czeslaw({db:new DatabaseSync(':memory:'),wykonaj,zegar:()=>czas})
  return {cz,wolania,dane,czas:ms=>{czas+=ms}}
}
const PLAN_DZIS={od:'2026-12-21',do:'2026-12-27',dzis:DZIS,typy:[],wersje:{},jednostki:[{id:2,wersja:1,data:DZIS,typ:'Spokojny bieg',metry:8000,stan:'plan',autor:'trener'}]}

test('silnik, zawodnik: przyjęcie oddaje następny krok i niczego nie wykonuje; sytuacja, która zniknęła z danych, nie da się przyjąć',async()=>{
  const s=silnik({dane:{tydzienPlanu:PLAN_DZIS,mojeStarty:{dzis:DZIS,starty:[{nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000}]}}})
  const lista=await s.cz.podpowiedzi('s')
  assert.deepEqual(lista.map(p=>[p.id,p.rodzaj,p.wazneDo]),[['trening:2026-12-23','przypomnienie-o-treningu','2026-12-23'],['start:2027-01-03:14','zblizajacy-sie-start','2026-12-25']])
  assert.deepEqual(Object.keys(lista[0]),['id','rodzaj','tytul','powod','podstawa','konsekwencje','wazneDo'],'następny krok przychodzi dopiero z przyjęciem')
  // Wykrywanie to same odczyty. Żadnego polecenia zapisu, żadnej wiadomości.
  const ZAPISY=/^(wlasnyTrening|przesunTrening|zlecBieg|zapiszStart|celTygodnia|wyslij|zapisz|czeslawPamietaj|ocenaBiegu)/
  assert.deepEqual(s.wolania.filter(x=>ZAPISY.test(x)),[])
  const przed=s.wolania.length
  assert.deepEqual(await s.cz.rozstrzygnijPodpowiedz('s',{id:'start:2027-01-03:14',decyzja:'przyjmij'}),{stan:'przyjeta',krok:{pytanie:'Jak wygląda moja forma przed startem?'}})
  assert.deepEqual(s.wolania.slice(przed).filter(x=>ZAPISY.test(x)),[],'przyjęcie niczego w One nie zapisuje')
  assert.deepEqual(await s.cz.propozycje('s'),[],'i nie tworzy propozycji zmiany')
  assert.deepEqual((await s.cz.podpowiedzi('s')).map(p=>p.id),['trening:2026-12-23'])
  // Trening wykonany w międzyczasie: podpowiedź znika, a spóźnione „przyjmij” dostaje „nieaktualna” i nie zostawia jej w zawieszeniu.
  s.dane.tydzienPlanu={...PLAN_DZIS,jednostki:[{...PLAN_DZIS.jednostki[0],stan:'wykonany'}]}
  assert.deepEqual(await s.cz.rozstrzygnijPodpowiedz('s',{id:'trening:2026-12-23',decyzja:'przyjmij'}),{stan:'nieaktualna'})
  await assert.rejects(s.cz.rozstrzygnijPodpowiedz('s',{id:'trening:2026-12-23',decyzja:'odloz'}),{kod:409})
  // Zmyślony klucz, zła decyzja, złe pola.
  for(const decyzja of ['odrzuc','przyjmij','odloz'])assert.deepEqual(await s.cz.rozstrzygnijPodpowiedz('s',{id:'rekord:x:1',decyzja}),{stan:'nieaktualna'})
  await assert.rejects(s.cz.rozstrzygnijPodpowiedz('s',{id:'start:2027-01-03:14',decyzja:'wykonaj'}),{kod:400})
  await assert.rejects(s.cz.rozstrzygnijPodpowiedz('s',{id:7,decyzja:'odrzuc'}),{kod:400})
  // Odczucie: jeden odczyt zdrowotny, tylko dla treningu z dziś albo z wczoraj. Starszy trening nie jest w ogóle czytany.
  const wczoraj={...PLAN_DZIS,jednostki:[{id:5,wersja:1,data:'2026-12-22',typ:'Interwały',metry:12000,stan:'wykonany',autor:'trener'},{id:4,wersja:1,data:'2026-12-21',typ:'Bieg',metry:8000,stan:'wykonany',autor:'trener'}]}
  const o=silnik({dane:{tydzienPlanu:wczoraj,pomiary:{wpisy:[],serie:[],bilans:{},ocena:null}}})
  assert.deepEqual((await o.cz.podpowiedzi('s')).map(p=>p.rodzaj),['brak-odczucia'])
  assert.deepEqual(o.wolania.filter(x=>x.startsWith('pomiary')),['pomiary#5'])
  const zOdczuciem=silnik({dane:{tydzienPlanu:wczoraj,pomiary:{wpisy:[],serie:[],bilans:{},ocena:{feel:'good',comment:''}}}})
  assert.deepEqual(await zOdczuciem.cz.podpowiedzi('s'),[])
  const stary=silnik({dane:{tydzienPlanu:{...PLAN_DZIS,jednostki:[wczoraj.jednostki[1]]},pomiary:{wpisy:[],serie:[],bilans:{},ocena:null}}})
  assert.deepEqual([await stary.cz.podpowiedzi('s'),stary.wolania.filter(x=>x.startsWith('pomiary'))],[[],[]])
})

test('silnik, trener: brak planu na przyszły tydzień sprawdzany od czwartku, sesją trenera i tylko u osób, które pozwalają mu czytać plan',async()=>{
  const zespol={dzis:'2026-12-24',liczba:3,bezZgody:0,osoby:[{id:'ania',nazwa:'Ania',sygnaly:[]},{id:'ela',nazwa:'Ela',sygnaly:[]},{id:'iga',nazwa:'Iga',sygnaly:[]}]}
  const dalej=q=>q.cel==='iga'?null:{od:'2026-12-28',do:'2027-01-03',dzis:'2026-12-24',typy:[],wersje:{},jednostki:q.cel==='ela'?[]:[{id:9,wersja:1,data:'2026-12-29',typ:'Bieg',metry:8000,stan:'plan'}]}
  const dane={porannyBrief:{dzis:'2026-12-24',osob:3,planDzis:[],planWczoraj:[],starty:[],uwaga:[]},rozmowy:{nowe:0,podopieczni:[]},panelTrenera:zespol,tydzienPlanu:dalej}
  const czw=silnik({rola:'trener',dane,teraz:Date.parse('2026-12-24T09:00:00Z')})
  const lista=await czw.cz.podpowiedzi('s')
  assert.deepEqual(lista.map(p=>[p.id,p.podstawa]),[['bez-planu:2026-12-28',['Tydzień od 2026-12-28: Ela.']]])
  // Iga nie dała trenerowi zakresu planu: serwer odmawia, więc Wiesław o niej milczy, zamiast zgadywać, że nie ma planu.
  assert.doesNotMatch(JSON.stringify(lista),/Iga|Ania/)
  assert.deepEqual(czw.wolania.filter(x=>x.startsWith('tydzienPlanu')),['tydzienPlanu:ania','tydzienPlanu:ela','tydzienPlanu:iga'])
  // W środę plan na przyszły tydzień nie jest jeszcze tematem: żadnego odczytu planów zawodników.
  const sr=silnik({rola:'trener',dane,teraz:Date.parse('2026-12-23T09:00:00Z')})
  assert.deepEqual([await sr.cz.podpowiedzi('s'),sr.wolania.filter(x=>x.startsWith('tydzienPlanu')||x.startsWith('panelTrenera'))],[[],[]])
  // Duży zespół: najwyżej dwanaście odczytów, a podpowiedź mówi, ilu osób dotyczy.
  const wielu={...zespol,osoby:Array.from({length:20},(_,i)=>({id:'z'+i,nazwa:'Zawodnik '+i,sygnaly:[]}))}
  const duzy=silnik({rola:'trener',dane:{...dane,panelTrenera:wielu,tydzienPlanu:()=>({od:'2026-12-28',do:'2027-01-03',dzis:'2026-12-24',typy:[],wersje:{},jednostki:[]})},teraz:Date.parse('2026-12-24T09:00:00Z')})
  const d=await duzy.cz.podpowiedzi('s')
  assert.equal(duzy.wolania.filter(x=>x.startsWith('tydzienPlanu')).length,12)
  assert.match(d[0].podstawa.at(-1),/^Sprawdzonych zawodników: 12\./)
  // Właścicielka nie dostaje podpowiedzi i niczego dla niej nie czytamy.
  const ewa=silnik({rola:'wlasciciel',dane})
  assert.deepEqual([await ewa.cz.podpowiedzi('s'),ewa.wolania],[[],['kontekst']])
})

test('prawdziwy serwer: podpowiedzi idą przez sesję i zgody; decyzja należy do jednej osoby, nie zmienia planu ani startów i jest w kopii danych',async t=>{
  const x=await swiat(t,{zakresy:['plan','treningi','odczucia','tetno'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await s.ok('zapiszStart',{id:NR(1),wersja:0,nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000,cel:null},ania)
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:0,data:DZIS,typ:'Spokojny bieg',metry:8000},piotr)
  const lista=(await s.ok('czeslawPodpowiedzi',{},ania)).podpowiedzi
  assert.deepEqual(lista.map(p=>p.rodzaj),['przypomnienie-o-treningu','zblizajacy-sie-start'])
  assert.deepEqual(lista[0].podstawa,['Plan na dziś: Spokojny bieg 8 km.','W tym tygodniu wykonane 0 km z 8 km planu.'])
  for(const p of lista)assert.deepEqual(Object.keys(p),['id','rodzaj','tytul','powod','podstawa','konsekwencje','wazneDo'])
  const stan=async()=>JSON.stringify([await s.ok('tydzienPlanu',{},ania),await s.ok('mojeStarty',{},ania),(await s.ok('czeslawPropozycje',{},ania)).propozycje])
  const przed=await stan()
  // Ela i trener nie rozstrzygną podpowiedzi Ani. Bez sesji i ze złym żądaniem serwer odmawia.
  const ela=await x.wejdz('ela')
  for(const sesja of [ela,piotr])assert.deepEqual(await s.ok('czeslawPodpowiedz',{id:lista[1].id,decyzja:'odrzuc'},sesja),{stan:'nieaktualna'},'cudzy klucz niczego nie rozstrzyga')
  assert.equal((await s.ok('czeslawPodpowiedzi',{},ania)).podpowiedzi.length,2,'podpowiedzi Ani zostały nietknięte')
  assert.equal((await s.post('czeslawPodpowiedz',{id:lista[1].id,decyzja:'odrzuc'},'nie-ma-sesji')).s,401)
  for(const q of [{},{id:lista[1].id},{id:lista[1].id,decyzja:'wykonaj'},{id:lista[1].id,decyzja:'odrzuc',cel:'ania'},{id:'x'.repeat(121),decyzja:'odrzuc'}])assert.equal((await s.post('czeslawPodpowiedz',q,ania)).s,400,JSON.stringify(q).slice(0,60))
  assert.equal((await s.post('czeslawPodpowiedzi',{cel:'ania'},piotr)).s,400)
  // Trzy decyzje Ani: przyjęcie oddaje pytanie, odłożenie datę powrotu. Plan, starty i propozycje zostają bez zmian.
  assert.deepEqual(await s.ok('czeslawPodpowiedz',{id:lista[1].id,decyzja:'przyjmij'},ania),{stan:'przyjeta',krok:{pytanie:'Jak wygląda moja forma przed startem?'}})
  const odlozona=await s.ok('czeslawPodpowiedz',{id:lista[0].id,decyzja:'odloz'},ania)
  assert.deepEqual([odlozona.stan,odlozona.wraca-Date.now()],['odlozona',ODLOZENIE])
  assert.deepEqual((await s.ok('czeslawPodpowiedzi',{},ania)).podpowiedzi,[])
  assert.equal(await stan(),przed,'decyzje o podpowiedziach niczego nie zmieniły w planie, startach ani propozycjach')
  // Trener ma własne podpowiedzi z własnych odczytów. Nie widzi w nich decyzji Ani.
  const trenera=(await s.ok('czeslawPodpowiedzi',{},piotr)).podpowiedzi
  assert.doesNotMatch(JSON.stringify(trenera),/przyjeta|odlozona|Jak wygląda moja forma/)
  for(const p of trenera)assert.ok(['zawodnicy-do-uwagi','zalegle-odpowiedzi','pominiete-treningi','brak-planu','zblizajace-sie-starty'].includes(p.rodzaj),p.rodzaj)
  // Po cofnięciu zgód trener nie dostaje w podpowiedziach niczego o Ani.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi']},'cofniecie-proba')
  assert.doesNotMatch(JSON.stringify((await s.ok('czeslawPodpowiedzi',{},await x.wejdz('piotr','trener'))).podpowiedzi),/Ania|Dycha Zimowa/)
  // Właścicielka nie ma podpowiedzi: odmowa, zanim serwer przeczyta treść żądania.
  const ewa=await x.wejdz('ewa','wlasciciel')
  for(const [typ,q] of [['czeslawPodpowiedzi',{}],['czeslawPodpowiedz',{}],['czeslawPodpowiedz',{id:'x',decyzja:'odrzuc'}]])assert.equal((await s.post(typ,q,ewa)).s,403,typ)
})
