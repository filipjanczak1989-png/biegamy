// Dziennik taki, jaki ma większość ludzi: dystans i czas, bez okrążeń z zegarka. Na „Przeanalizuj mój ostatni trening” Wiesław odpowiadał,
// że nie widzi okrążeń, chociaż miał plan, siedem wcześniejszych takich samych biegów i odczucie zapisane pod wpisem.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {sprawdzOdpowiedz} from './czeslaw/kontrakty.mjs'

const id=n=>String(n).padStart(32,'0'),DZIS='2026-12-26'
const przed=n=>new Date(Date.parse(DZIS+'T12:00:00Z')-n*86400000).toISOString().slice(0,10)
const odcinek=(rodzaj,metry,powtorzenia=1,tempo=null,tempoDo=null,przerwa=0)=>({rodzaj,metry,powtorzenia,tempo,...(tempoDo?{tempoDo}:{}),przerwa})
const RYTMY=[odcinek('Rozgrzewka',3000),odcinek('Interwał',100,10,240,null,100),odcinek('Schłodzenie',1500)]
const INTERWALY=[odcinek('Rozgrzewka',2000),odcinek('Interwał',1000,5,282,null,400),odcinek('Schłodzenie',1000)]
// Jednostka bez rozgrzewki w planie: jeden odcinek, ale powtarzany. Średnia z całości nadal nie jest tempem powtórzeń.
const SAME_POWTORZENIA=[odcinek('Interwał',1000,8,282,null,200)]
// [ile dni temu, typ, metry w planie, odcinki, metry zrobione, sekundy, odczucie, słowa]
const TYDZIEN=[[1,'Rytmy',6400,RYTMY,6500,2035,'bad','Ciężko od początku.'],[3,'Spokojny bieg',6500,[odcinek('Bieg',6500,1,335,350)],6570,2139,'mid',''],[4,'Interwały',9600,INTERWALY,9520,2849,'great','Równo.'],
  [6,'Długi bieg',14500,null,12930,4255,'mid',''],[8,'Rytmy',6400,RYTMY,6520,2052,null,''],[10,'Spokojny bieg',6500,null,6500,2210,null,''],[11,'Interwały',9400,SAME_POWTORZENIA,9600,2900,null,''],[13,'Długi bieg',14500,null,14600,4810,null,''],
  [15,'Rytmy',6400,RYTMY,6400,2040,null,''],[17,'Spokojny bieg',6500,null,6400,2180,null,''],[20,'Długi bieg',13000,null,13100,4320,null,''],[24,'Spokojny bieg',6500,null,6500,2300,null,''],[31,'Spokojny bieg',6500,null,6500,2340,null,''],[38,'Spokojny bieg',6500,null,6500,2360,null,''],[45,'Spokojny bieg',6500,null,6500,2380,null,'']]
export async function dziennik(t,{odczucia=true}={}){
  const x=await swiat(t,{teraz:Date.parse('2026-10-01T06:00:00Z'),srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  let wersja=0,planu=0
  for(const [n,typ,metry,odcinki,zrobione,czas,feel,comment] of [...TYDZIEN].reverse()){
    const dzien=przed(n)
    x.czas(Date.parse(dzien+'T06:00:00Z'))
    await s.ok('zlecBieg',{cel:'ania',data:dzien,typ,metry,...(odcinki?{odcinki}:{}),id:null,wersja:planu++},await x.wejdz('piotr','trener'))
    x.czas(Date.parse(dzien+'T10:00:00Z'))
    const ania=await x.wejdz('ania')
    await s.ok('zapiszReczny',{utc:utc(dzien+'T07:00:00Z'),metry:zrobione,czas,wersja:wersja++,potwierdzam:true},ania)
    if(odczucia&&feel){
      const w=(await s.ok('treningi',{},ania)).wpisy[0]
      await s.ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel,comment,wersja:0,dlaTrenera:false},ania)
    }
  }
  x.czas(Date.parse(DZIS+'T09:00:00Z'))
  await s.ok('zlecBieg',{cel:'ania',data:przed(-1),typ:'Długi bieg',metry:14500,opis:'Jedz i pij jak na zawodach.',id:null,wersja:planu++},await x.wejdz('piotr','trener'))
  const ania=await x.wejdz('ania')
  let n=0
  const pyta=async(tekst,sesja=ania,reszta={})=>{x.czas(Date.parse(DZIS+'T09:00:00Z')+ ++n*15000);return s.ok('czeslaw',{tekst,miejsce:'ogolne',...reszta},sesja)}
  return {x,s,ania,pyta,piotr:()=>x.wejdz('piotr','trener')}
}
const czesc=(w,rodzaj)=>(w.czesci??[]).filter(c=>c.rodzaj===rodzaj).map(c=>c.tekst).join(' '),fakty=w=>w.czesci?czesc(w,'fakt'):w.tresc
// Każda odpowiedź: zgodna z kontraktem, bez śladów kodu i bez długich myślników w zdaniach.
const zdrowa=(w,p)=>{
  const {notatka,...k}=w
  assert.deepEqual(sprawdzOdpowiedz(k),[],p)
  assert.doesNotMatch(w.tresc,/undefined|null|NaN|\[object| [—–] /,p)
  assert.equal(w.zrodlo,'lokalna',p+': '+w.tresc)
}

test('jeden trening bez okrążeń: plan, tempo, poprzednie takie same, odczucie i następny krok, każda liczba z zapisu',async t=>{
  const {pyta}=await dziennik(t),w=await pyta('Przeanalizuj mój ostatni trening')
  zdrowa(w,'ostatni')
  assert.equal(fakty(w),'Rytmy z 2026-12-25: 6,5 km, 33:55, 5:13/km. Plan: 6,4 km, czyli zrobione zgodnie z nim. Poprzednie 2 takie treningi: średnio 5:17/km. Ten o 4 s/km szybszy. Twoje odczucie: ciężko.')
  assert.match(czesc(w,'hipoteza'),/^Tempo było szybsze niż zwykle, więc ciężej też ma prawo być\./)
  assert.match(czesc(w,'brak'),/rozgrzewkę i przerwy.*okrążeń z zegarka/)
  assert.match(czesc(w,'rekomendacja'),/^Następny w planie: jutro Długi bieg 14,5 km\. Zacznij spokojniej, niż planujesz\..*napisz trenerowi\.$/)
  assert.equal(w.zdrowie,true,'odpowiedź z odczuciem jest odpowiedzią o zdrowiu')
  // Dzień i rodzaj ze zdania wskazują trening. Zadany zakres tempa liczy się tylko tam, gdzie cały bieg jest jednym odcinkiem.
  const srodowy=await pyta('Przeanalizuj spokojny bieg ze środy')
  zdrowa(srodowy,'środa')
  assert.match(fakty(srodowy),/^Spokojny bieg z 2026-12-23: 6,6 km, 35:39, 5:26\/km\..*Zadane tempo: 5:35 do 5:50\/km\. Średnia wyszła o 9 s\/km szybsza\. Poprzednie 3 takie treningi: średnio 5:45\/km\. Ten o 19 s\/km szybszy\./)
  assert.match(czesc(srodowy,'hipoteza'),/^Spokojny bieg wyszedł szybciej, niż był zadany\./)
  const wtorek=await pyta('Jak poszły interwały we wtorek?')
  assert.match(fakty(wtorek),/^Interwały z 2026-12-22: 9,5 km, 47:29, 4:59\/km\..*Poprzedni taki trening \(2026-12-15\): 5:02\/km\. Ten w podobnym tempie\. Twoje odczucie: świetnie\.$/)
  assert.doesNotMatch(fakty(wtorek),/Zadane tempo/,'średnia z rozgrzewką i przerwami to nie tempo powtórzeń')
  assert.doesNotMatch((await pyta('Przeanalizuj trening z 15 grudnia')).tresc,/Zadane tempo/)
  // „Jak poszły” to krótka odpowiedź, bez ogólnych zastrzeżeń z rozbioru.
  assert.equal(czesc(wtorek,'granica'),'')
  assert.match(fakty(await pyta('Co poszło dobrze, a co źle w długim biegu?')),/^Długi bieg z 2026-12-20: 12,9 km.*Plan: 14,5 km, zrobione 89%, o 1,6 km mniej\./)
})

test('bieg spoza planu porównuje się z wcześniejszymi tego samego rodzaju, a nie z tymi, które przyszły po nim',async t=>{
  const x=await swiat(t,{teraz:Date.parse(DZIS+'T09:00:00Z'),srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania')
  for(const [i,[dzien,czas]] of [['2026-12-10',2100],['2026-12-14',2040],['2026-12-18',1980]].entries()){
    await s.ok('zapiszReczny',{utc:utc(dzien+'T07:00:00Z'),metry:6000,czas,wersja:i,potwierdzam:true},ania)
    const w=(await s.ok('treningi',{},ania)).wpisy.find(w=>w.dzien===dzien)
    await s.ok('rodzajBiegu',{dostawca:w.dostawca,id:w.id,rodzaj:'Spokojny',wersja:w.rewizja},ania)
  }
  const w=await s.ok('czeslaw',{tekst:'Przeanalizuj trening z 14 grudnia',miejsce:'ogolne'},ania)
  assert.match(fakty(w),/^Spokojny bieg z 2026-12-14: 6 km, 34:00, 5:40\/km\. Nie było go w planie\. Poprzedni taki trening \(2026-12-10\): 5:50\/km\. Ten o 10 s\/km szybszy\.$/)
})

test('różnica w zdaniu zgadza się z liczbami, które stoją obok: człowiek odejmie to samo i wyjdzie mu to samo',async t=>{
  const {pyta}=await dziennik(t),sek=x=>{const [m,s]=x.split(':').map(Number);return m*60+s}
  let sprawdzone=0
  for(const p of ['Przeanalizuj mój ostatni trening','Przeanalizuj spokojny bieg ze środy','Przeanalizuj trening z 18 grudnia','Przeanalizuj trening z 16 grudnia','Przeanalizuj długi bieg','Przeanalizuj trening z 13 grudnia']){
    const w=fakty(await pyta(p)),swoje=/^[^:]*: [^,]+,\d* ?[^,]*, [\d:]+, (\d:\d\d)\/km/.exec(w)?.[1]??/(\d:\d\d)\/km/.exec(w)[1],inne=/(?:średnio|\)): (?:średnio )?(\d:\d\d)\/km\. Ten (?:o (\d+) s\/km (szybszy|wolniejszy)|w podobnym tempie)/.exec(w)??/średnio (\d:\d\d)\/km\. Ten (?:o (\d+) s\/km (szybszy|wolniejszy)|w podobnym tempie)/.exec(w)
    if(!inne)continue
    const r=sek(swoje)-sek(inne[1])
    if(inne[2])assert.equal(r,inne[3]==='szybszy'?-Number(inne[2]):Number(inne[2]),p+': '+w)
    else assert.ok(Math.abs(r)<=3,p+': '+w)
    sprawdzone++
  }
  assert.ok(sprawdzone>=4,'sprawdzone '+sprawdzone)
})

test('trening, którego nie ma: dzień bez wpisu, rodzaj bez wpisu i inny rodzaj tego dnia. Wiesław nie bierze po cichu innego',async t=>{
  const {pyta}=await dziennik(t)
  assert.equal((await pyta('Przeanalizuj trening z 21 grudnia')).tresc,'Z dnia 2026-12-21 nie masz wpisu w dzienniku. Ostatni wpis: 2026-12-25, Rytmy, 6,5 km, 33:55, 5:13/km.')
  assert.equal((await pyta('Przeanalizuj podbiegi')).tresc,'W ostatnich 15 wpisach nie widzę podbiegów. Ostatni wpis: 2026-12-25, Rytmy, 6,5 km, 33:55, 5:13/km.')
  const inny=await pyta('Przeanalizuj rytmy z wtorku')
  assert.equal(czesc(inny,'uwaga'),'W dzienniku z tego dnia nie widzę rytmów, jest za to inny trening.')
  assert.match(fakty(inny),/^Interwały z 2026-12-22/)
  assert.equal((await pyta('Kiedy ostatnio robiłam podbiegi?')).tresc,'W ostatnich 15 wpisach dziennika nie widzę podbiegów.')
  assert.equal((await pyta('Kiedy ostatnio robiłam rytmy?')).tresc,'Ostatnio 2026-12-25: rytmy, 6,5 km, 33:55, 5:13/km.')
  assert.match(fakty(await pyta('Czy zrobiłam wczoraj trening zgodnie z planem?')),/^Tak\. Rytmy z 2026-12-25/)
  assert.match(fakty(await pyta('Czy długi bieg z niedzieli był zgodny z planem?')),/^Nie do końca\. Długi bieg z 2026-12-20/)
})

test('porównania i tempo: dwa ostatnie, jeden rodzaj, spokojne za szybko i zmiana tempa',async t=>{
  const {pyta}=await dziennik(t),dwa=await pyta('Porównaj dwa ostatnie biegi')
  zdrowa(dwa,'dwa')
  assert.match(fakty(dwa),/^Rytmy z 2026-12-25: 6,5 km, 33:55, 5:13\/km\. Spokojny bieg z 2026-12-23: 6,6 km, 35:39, 5:26\/km\. Nowszy był tak samo długi i o 13 s\/km szybszy\./)
  assert.match(czesc(dwa,'uwaga'),/dwa różne rodzaje treningu/)
  assert.equal(fakty(await pyta('Porównaj moje długie biegi')),'2026-12-20: 12,9 km, 1:10:55, 5:29/km. 2026-12-13: 14,6 km, 1:20:10, 5:29/km. 2026-12-06: 13,1 km, 1:12:00, 5:30/km. Ostatni wobec średniej z poprzednich: podobne tempo.')
  const spokojne=await pyta('Czy biegam za szybko spokojne biegi?')
  assert.equal(fakty(spokojne),'Ostatnie 7 spokojnych biegów: średnio 5:50/km, od 5:26/km do 6:06/km. Zadane tempo zaczyna się od 5:35/km. Szybciej było 1 z 7.')
  assert.equal(czesc(spokojne,'hipoteza'),'','jeden szybszy z siedmiu to nie nawyk')
  assert.match(fakty(await pyta('Jak zmienia się moje tempo?')),/średnio 5:40\/km\. Wcześniejsze 3 \(od 2026-11-11\): średnio 6:03\/km\. Spokojne biegi są o 23 s\/km szybsze\.$/)
})

test('interwały bez okrążeń: Wiesław zestawia całe treningi i mówi, czego z nich nie widać',async t=>{
  const {pyta,piotr}=await dziennik(t),w=await pyta('Które interwały wyszły najlepiej?')
  zdrowa(w,'interwały')
  assert.equal(fakty(w),'Ostatnie treningi: Interwały: 2026-12-22 9,5 km w 4:59/km; 2026-12-15 9,6 km w 5:02/km. W całości najszybciej: 2026-12-22, 4:59/km.')
  assert.match(czesc(w,'granica'),/razem z rozgrzewką i przerwami/)
  assert.match(fakty(await pyta('Które rytmy wyszły najlepiej?')),/^Ostatnie treningi: Rytmy: 2026-12-25 6,5 km w 5:13\/km; 2026-12-18 /)
  // Rodzaj, którego nie ma, nie dostaje cudzych liczb.
  assert.doesNotMatch((await pyta('Które podbiegi wyszły najlepiej?')).tresc,/Interwały|Rytmy|4:59/)
  const trener=await pyta('Które interwały wyszły najlepiej?',await piotr(),{miejsce:'zawodnik',cel:'ania'})
  assert.equal(fakty(trener),fakty(w))
})

test('odczucia: własna rozmowa mówi o nich wprost, słów z notatki nie powtarza, a niczego z tego nie zapisuje',async t=>{
  const {pyta,s,ania}=await dziennik(t)
  const ciezko=await pyta('Po którym treningu było mi ciężko?')
  assert.equal(ciezko.tresc,'Ostatnio ciężko: Rytmy z 2026-12-25, 6,5 km. Twoje słowa o tym treningu są przy wpisie w „Dziennik treningów”.')
  assert.equal((await pyta('Jak się czułam po interwałach?')).tresc,'Interwały z 2026-12-22, 9,5 km: świetnie. Twoje słowa o tym treningu są przy wpisie w „Dziennik treningów”.')
  assert.match(fakty(await pyta('Które treningi są bez odczucia?')),/^W ostatnich 10 wpisach bez odczucia jest 6: .* i jeszcze 1\.$/)
  const odp=[ciezko,await pyta('Przeanalizuj mój ostatni trening'),await pyta('Porównaj dwa ostatnie biegi'),await pyta('Co mam poprawić?')]
  for(const w of odp){assert.equal(w.zdrowie,true,w.tresc);assert.doesNotMatch(JSON.stringify(w),/Ciężko od początku|Równo\./)}
  assert.deepEqual((await s.ok('czeslawHistoria',{},ania)).wpisy,[],'rozmowa o odczuciach nie zostaje w historii')
  // Kontrola dodatnia: zwykłe pytanie o kilometry w historii zostaje.
  await pyta('Ile kilometrów w tym tygodniu?')
  assert.equal((await s.ok('czeslawHistoria',{},ania)).wpisy.length,2)
})

test('trener o zawodniczce: te same fakty w trzeciej osobie, bez odczuć, chociaż są zapisane',async t=>{
  const {pyta,piotr}=await dziennik(t),p=await piotr(),z=tekst=>pyta(tekst,p,{miejsce:'zawodnik',cel:'ania'})
  for(const q of ['Przeanalizuj ostatni trening','Jak poszły interwały we wtorek?','Porównaj dwa ostatnie biegi','Porównaj jej długie biegi','Czy biega za szybko spokojne biegi?','Podsumuj listopad','Podsumuj grudzień','Jak jej idzie ten tydzień?','Co ma poprawić?']){
    const w=await z(q)
    zdrowa(w,q)
    assert.equal(w.zdrowie,undefined,q)
    assert.doesNotMatch(w.tresc,/\b(Twoje|Twój|Twoich|masz|Ciebie|Tobą|Ci)(?![\p{L}])/u,q+': '+w.tresc)
    assert.doesNotMatch(w.tresc,/odczuci|ciężko|świetnie/i,q+': '+w.tresc)
  }
  assert.match(fakty(await z('Przeanalizuj ostatni trening')),/^Rytmy z 2026-12-25: 6,5 km, 33:55, 5:13\/km\. Plan: 6,4 km, czyli zrobione zgodnie z nim\. Poprzednie 2 takie treningi: średnio 5:17\/km\. Ten o 4 s\/km szybszy\.$/)
})

test('tydzień i miesiąc: miesiąc z nazwy to ten miesiąc, a tydzień mówi, na ile wyjdzie wobec celu',async t=>{
  const {pyta}=await dziennik(t),listopad=await pyta('Podsumuj listopad')
  zdrowa(listopad,'listopad')
  assert.equal(fakty(listopad),'Listopad 2026: 3 biegi, 19,5 km. Najdłuższy: 6,5 km (2026-11-11). Z planu zrobione 3 z 3.')
  assert.equal(czesc(listopad,'uwaga'),'W październiku dziennik jest pusty, więc nie mam z czym porównać.')
  assert.equal((await pyta('Jak wyglądał mój poprzedni miesiąc?')).tresc,listopad.tresc)
  assert.equal((await pyta('Podsumuj październik')).tresc,'W październiku 2026 nie masz biegów w dzienniku.')
  // Styczeń, zapytany w grudniu, to styczeń, który minął. Przyszłych miesięcy nie ma czego podsumować.
  assert.equal((await pyta('Podsumuj styczeń')).tresc,'W styczniu 2026 nie masz biegów w dzienniku.')
  assert.match(fakty(await pyta('Podsumuj grudzień')),/^Grudzień 2026 do dziś: 12 biegów, 105,1 km\. Najdłuższy: 14,6 km \(2026-12-13\)\. Z planu zrobione 12 z 12\. W listopadzie w tych samych dniach było 19,5 km, czyli teraz 5,4 razy więcej\.$/)
  const tydzien=await pyta('Jak mi idzie ten tydzień?')
  assert.match(fakty(tydzien),/^W tym tygodniu: 3 biegi, 22,6 km z 30 km celu\. Z planu zrobione 3 z 3\. Przed Tobą: jutro Długi bieg 14,5 km\. Razem wyjdzie 37,1 km, czyli cel zrobiony\. Dwa poprzednie tygodnie: 27,4 km i 35,6 km\.$/)
  assert.match(czesc(tydzien,'hipoteza'),/^One zgłasza: szybki wzrost kilometrów/)
  assert.match((await pyta('Ile zostało do celu tygodnia?')).tresc,/^Do celu tygodnia zostało 7,4 km: masz 22,6 km z 30 km\. W planie do niedzieli stoi jeszcze 14,5 km\.$/)
  // O realizację planu pyta się różnie, a odpowiedź jest jedna: zrobione, opuszczone i to, co jeszcze przed nami.
  for(const q of ['Jak idzie realizacja planu w tym tygodniu?','Ile treningów z planu zrobiłem?','Jak mi idzie plan?'])assert.match(fakty(await pyta(q)),/wykonane 3, niewykonane 0\. Przed Tobą do niedzieli: 1 jednostka\./,q)
})

test('co poprawić: najwyżej trzy rzeczy z liczb, a gdy nic nie odstaje, mówi to wprost',async t=>{
  const {pyta}=await dziennik(t),w=await pyta('Co mam poprawić?')
  zdrowa(w,'poprawić')
  assert.match(fakty(w),/^Obciążenie: One zgłasza szybki wzrost kilometrów .*Odczucia: 6 z ostatnich 10 wpisów ich nie ma\.$/)
  assert.match(czesc(w,'rekomendacja'),/^Zacznij od tego: zatrzymaj kilometry na obecnym poziomie i ustal z trenerem lżejszy tydzień\./)
  assert.match(czesc(w,'granica'),/Techniki biegu z tego nie ocenię/)
})

test('pusty dziennik: Wiesław nie szuka błędów na siłę i nie udaje, że coś policzył',async t=>{
  const x=await swiat(t,{teraz:Date.parse(DZIS+'T09:00:00Z'),srodowisko:{beta:'Zamknięta Beta'}}),ania=await x.wejdz('ania'),z=async tekst=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},ania)).tresc
  assert.equal(await z('Co mam poprawić?'),'W dzienniku nie masz jeszcze żadnego treningu.')
  assert.equal(await z('Przeanalizuj mój ostatni trening'),'W dzienniku nie masz jeszcze żadnego treningu.')
  assert.equal(await z('Podsumuj grudzień'),'W grudniu 2026 nie masz biegów w dzienniku.')
  assert.match(await z('Jak mi idzie ten tydzień?'),/^W tym tygodniu nie ma jeszcze biegu w dzienniku/)
  // Pierwszy bieg w One. Tygodnie sprzed niego to nie przerwa w treningu.
  await x.s.ok('zapiszReczny',{utc:utc('2026-12-25T07:00:00Z'),metry:5000,czas:1650,wersja:0,potwierdzam:true},ania)
  assert.match(await z('Co mam poprawić?'),/^Fakty: W liczbach nic wyraźnie nie odstaje/)
})

for(const odczucia of [true,false])test('podpowiedź „Jak było na treningu?” '+(odczucia?'znika, gdy odczucie stoi już przy wpisie':'jest, gdy odczucia nie ma'),async t=>{
  const {s,ania}=await dziennik(t,{odczucia}),l=await s.ok('czeslawPodpowiedzi',{},ania)
  assert.equal((l.podpowiedzi??l).some(p=>p.rodzaj==='brak-odczucia'),!odczucia)
})

test('sens treningu, który dopiero będzie: zasada, autor planu i opis od trenera, bez zgadywania powodu',async t=>{
  const {pyta}=await dziennik(t),w=await pyta('Dlaczego jutro jest długi bieg?')
  assert.match(w.tresc,/^Jutro w planie: Długi bieg 14,5 km\. .*Dlaczego akurat tego dnia, wie trener, który ułożył plan\.$/)
  assert.deepEqual(w.notatka,{od:'trener',tekst:'Jedz i pij jak na zawodach.'})
})
