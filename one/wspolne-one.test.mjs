import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dokumenty} from './convergence/dokumenty.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {okrazenia,plik} from './convergence/fit-probny.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {poleceniaSerwera} from './convergence/polecenia-serwera.mjs'
import {raport} from './okres.mjs'

// Wspólne złożenie One: zachowanie na styku dostaw, którego żadna z nich sama nie sprawdza.
const DZIS='2026-12-23',nr=n=>String(n).repeat(32).slice(0,32)
const zrodlo=p=>readFileSync(new URL(p,import.meta.url),'utf8')

const HERITAGE=['stan','strona','sport','skrzynka','akcje','starty','profil']
// Te polecenia zmieniają wejście, sesję albo rolę, a danych o treningu nie oddają.
const WEJSCIA=['wyjdz','zmien','demo','wejscie','obserwuj','odwolaj']
// Każde polecenie z każdym rozsądnym adresem. Zwraca, co odpowiedziało i z jaką treścią.
async function wszystko(x,sesja){
  const odpowiedzi=[],adresy=[{},{cel:'ania'},{cel:'ania',plan:1},{cel:'ania',data:DZIS},{cel:'ania',kalendarz:true},{cel:'ania',od:0},{cel:'ania',od:'2026-12-01',do:DZIS},{od:'2026-12-01',do:DZIS},{data:DZIS},{plan:1},{konto:'ania'},{id:'ania'}]
  const {rewizja}=await x.s.ok('kontekst',{},sesja)
  const pytaj=async(typ,q)=>{const r=await x.s.surowe(typ,q,sesja,rewizja);if(r.s===200)odpowiedzi.push([typ,JSON.stringify(r.j)])}
  for(const typ of poleceniaSerwera())if(!WEJSCIA.includes(typ))for(const q of adresy)await pytaj(typ,q)
  for(const typ of HERITAGE)for(const q of [{typ},{typ,id:'ania'},{typ,lista:'wpisy'},{typ,osoba:'ania'}])await pytaj('heritage',q)
  for(const typ of ['ja','zgody','podopieczni','zdrowie'])for(const q of [{typ},{typ,konto:'ania'},{typ,zawodnik:'ania'}])await pytaj('genesis',q)
  assert.equal((await x.s.ok('kontekst',{},sesja)).rewizja,rewizja,'próba niczego nie zmieniła')
  return odpowiedzi
}
const gdzie=(odp,wzor)=>[...new Set(odp.filter(([,t])=>wzor.test(t)).map(([typ])=>typ))].sort()

test('dane o zdrowiu nie wychodzą do trenera ani do nikogo innego żadnym poleceniem serwera, dopóki zawodnik sam ich nie pokaże',{timeout:300000},async t=>{
  const x=await swiat(t,{srodowisko:{dokumenty}}),{s}=x,{ok}=s,zeton={}
  for(const k of ['ania','piotr'])x.g.powiazKonto(SYSTEM,{konto:k,dostawca:'test',podmiot:'sub-'+k})
  for(const k of ['ania','piotr']){
    zeton[k]=await s.zetonDla('sub-'+k)
    if((await s.toz(zeton[k],{typ:'ja'})).regulamin===false)await s.toz(zeton[k],{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  }
  for(const {kategoria,wersja} of (await s.toz(zeton.ania,{typ:'zdrowie'})).kategorie)await s.toz(zeton.ania,{typ:'udzielZdrowie',kategoria,wersja,klucz:'u-'+kategoria})
  let ania=await x.wejdz('ania')
  // Bieg z pliku z tętnem, bieg z ręki o rozpoznawalnym dystansie i rower, każdy z prywatną notatką, do tego posiłek i własny produkt.
  await x.bieg('ania',ania,utc(DZIS+'T07:00:00Z'))
  await ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:7391,czas:2400,wersja:0,potwierdzam:true},ania)
  await ok('zapiszAktywnosc',{id:nr(1),wersja:0,rodzaj:'Rower',dzien:'2026-12-21',minuty:47,metry:21573},ania)
  const zapis=(await ok('treningi',{},ania)).wpisy
  const notatka=(w,wersja,dlaTrenera)=>ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:'bad',comment:'KANAREK-NOTATKA-'+w.dostawca,wersja,dlaTrenera},ania)
  for(const w of zapis)if(!w.odcinki)await notatka(w,0,false)
  await ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'bad',comment:'KANAREK-ODCINKI',dlaTrenera:false},ania)
  await ok('posilek',{data:DZIS,pora:1,kcal:1234,klucz:nr(2)},ania)
  await ok('kuchnia',{title:'KANAREK-PRODUKT',kcal:100,bialko:10,tluszcz:5,wegle:20,data:DZIS,wersja:0},ania)
  await ok('wpisPosilku',{data:DZIS,klucz:nr(5),wersja:null,pora:2,nazwa:'KANAREK-POSILEK',kcal:650,etykieta:null,mikro:null},ania)
  // Dystanse 7391 i 21573 to osobne liczby. Losowy numer zdarzenia (64 znaki 0-9a-f) potrafi mieć takie cyfry w środku i nie jest wyciekiem.
  const tajne=/KANAREK|"tetno":\d|"kcal":1234/,cudze=/KANAREK|"tetno":\d|"kcal":1234|(?<![0-9a-f])(7391|21573)(?![0-9a-f])/
  const moje=await wszystko(x,ania)
  assert.ok(moje.length>=40&&['dzien','kuchnia','pomiary','treningi'].every(n=>gdzie(moje,tajne).includes(n)),'próba widzi dane tam, gdzie są: '+gdzie(moje,tajne))
  const piotr=()=>x.wejdz('piotr','trener')
  // Warsztat trenera: notatka o zawodniczce, grupa i szkic są tylko dla niego. Zawodniczka dostaje notatkę w kopii swoich danych, nie na ekranie.
  const p=await piotr(),PRYWATNE=/TYLKO-DLA-PIOTRA/
  await ok('zapiszNotatke',{cel:'ania',id:nr(3),wersja:0,dzien:DZIS,tekst:'TYLKO-DLA-PIOTRA notatka'},p)
  await ok('ustawGrupe',{cel:'ania',grupa:'TYLKO-DLA-PIOTRA grupa',nalezy:true},p)
  await ok('nowySzkic',{id:nr(4),nazwa:'TYLKO-DLA-PIOTRA szkic'},p)
  let u=await wszystko(x,p)
  assert.deepEqual(gdzie(u,PRYWATNE),['notatkiTrenera','panelTrenera','warsztat'])
  assert.deepEqual(gdzie(await wszystko(x,await x.wejdz('ania')),PRYWATNE),[],'zawodniczka')
  for(const typ of ['treningi','raportTreningow','tydzienPlanu'])assert.ok(gdzie(u,/21573/).includes(typ),'trener ze zgodą na treningi widzi same treningi: '+typ)
  assert.deepEqual(gdzie(u,tajne),[],'trener')
  // Trzy oceny „ciężko” nie są pokazane trenerowi, więc nie może ich zdradzić także wniosek z nich. Zawodniczka swój sygnał widzi.
  assert.deepEqual([gdzie(moje,/kilka ciężkich treningów/),gdzie(u,/kilka ciężkich treningów/)],[['analiza'],[]])
  for(const [kto,rola] of [['tola','trener'],['ela','zawodnik'],['ewa','wlasciciel']]){
    const o=await wszystko(x,await x.wejdz(kto,rola))
    assert.ok(o.length>0,kto)
    assert.deepEqual([gdzie(o,cudze),gdzie(o,PRYWATNE)],[[],[]],rola+' '+kto)
  }
  // Pokazana notatka dociera do trenera jedną drogą, a cofnięcie zgody zamyka także ją.
  const reczny=(await ok('treningi',{},ania)).wpisy.find(w=>w.dostawca==='reczny')
  await notatka(reczny,1,true)
  u=await wszystko(x,await piotr())
  assert.deepEqual(gdzie(u,tajne),['treningi'])
  assert.deepEqual([...new Set(u.flatMap(([,t])=>t.match(/KANAREK-[A-Z]+-?[a-z]*/g)??[]))],['KANAREK-NOTATKA-reczny'],'tylko ta jedna notatka')
  await s.toz(zeton.ania,{typ:'cofnijZdrowie',kategoria:'odczucia'})
  assert.deepEqual(gdzie(await wszystko(x,await piotr()),tajne),[])
  ania=await x.wejdz('ania')
  assert.deepEqual(gdzie(await wszystko(x,ania),/KANAREK-(NOTATKA|ODCINKI)/),[],'cofnięcie usuwa notatki także właścicielce')
  assert.deepEqual((await ok('treningi',{},ania)).wpisy.map(w=>w.metry),[7391,21573],'treningi zostają')
})

test('dwa zadane biegi, wybór zawodnika, rozmowa pod biegiem, wycofanie i zmiana trenera działają razem',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,D='2026-12-22'
  let ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await ok('zlecBieg',{cel:'ania',id:null,wersja:0,data:D,metry:8000,typ:'Spokojny bieg'},piotr)
  await ok('zlecBieg',{cel:'ania',id:null,wersja:1,data:D,metry:6000,typ:'Interwały'},piotr)
  // Kolejność w dzienniku jest odwrotna niż w planie, więc dopasowanie po kolejności dałoby zły wynik.
  for(const [i,[g,metry,czas]] of [['06',6000,1700],['16',8000,2700]].entries())await ok('zapiszReczny',{utc:utc(D+'T'+g+':00:00Z'),metry,czas,wersja:i,potwierdzam:true},ania)
  const historia=()=>ok('historiaSerii',{},ania),dziennik=async()=>(await ok('porownaj',{},ania)).wpisy
  const przypisz=async(metry,plan)=>{const w=(await dziennik()).find(w=>w.metry===metry),o=(await historia()).wybory.find(o=>o.id===w.id);await ok('koryguj',{operacja:'przypisz',dostawca:w.dostawca,id:w.id,wersja:o.wersja,plan,stan:o.stan},ania);return w}
  const wykonane=async h=>(h??await historia()).realizacja.map(r=>[r.typ,r.wykonanie?.metry??null])
  assert.deepEqual(await wykonane(),[['Spokojny bieg',null],['Interwały',null]],'One nie zgaduje')
  const szybki=await przypisz(6000,2)
  await przypisz(8000,1)
  assert.deepEqual(await wykonane(),[['Spokojny bieg',8000],['Interwały',6000]])
  assert.deepEqual(await wykonane(await ok('historiaSerii',{cel:'ania'},piotr)),[['Spokojny bieg',8000],['Interwały',6000]],'trener widzi to samo')
  const wpis=async(kto,q={})=>(await ok('treningi',q,kto)).wpisy.find(w=>w.id===szybki.id)
  await ok('ocenaTreningu',{dostawca:'reczny',id:szybki.id,feel:'good',comment:'Równo',wersja:0,dlaTrenera:true},ania)
  await ok('odpowiedzTreningu',{cel:'ania',dostawca:'reczny',id:szybki.id,znacznik:(await wpis(piotr,{cel:'ania'})).znacznik,tekst:'Za tydzień dłuższe odcinki'},piotr)
  // Rozmowa jest przy biegu, a nie przy jednostce planu: zmiana wyboru jej nie gubi.
  await przypisz(6000,null)
  assert.deepEqual([(await wpis(ania)).ocena.comment,(await wpis(ania)).odpowiedzi.map(o=>o.tekst)],['Równo',['Za tydzień dłuższe odcinki']])
  const koryguj=async operacja=>ok('koryguj',{operacja,dostawca:'reczny',id:szybki.id,wersja:(await ok('porownaj',{},ania)).wersja},ania)
  await koryguj('wycofaj')
  const po=await ok('treningi',{},ania)
  assert.deepEqual(po.wycofane.map(w=>[w.id,w.comment,w.odpowiedzi.map(o=>o.tekst)]),[[szybki.id,'Równo',['Za tydzień dłuższe odcinki']]],'słowa obojga zostają przy wycofanym biegu')
  assert.equal(await wpis(piotr,{cel:'ania'}),undefined,'trener nie widzi wycofanego biegu')
  await koryguj('przywroc')
  assert.deepEqual((await wpis(ania)).odpowiedzi.map(o=>o.tekst),['Za tydzień dłuższe odcinki'])
  x.g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  ania=await x.wejdz('ania')
  assert.notEqual(await x.st('treningi',{cel:'ania'},await x.wejdz('piotr','trener')),200,'poprzedni trener')
  assert.deepEqual((await ok('treningi',{cel:'ania'},await x.wejdz('tola','trener'))).wpisy,[],'nowa trenerka nie dostaje treningów ani rozmowy z poprzedniej współpracy')
  assert.deepEqual([(await wpis(ania)).ocena.comment,(await wpis(ania)).odpowiedzi.map(o=>o.tekst)],['Równo',['Za tydzień dłuższe odcinki']],'zawodniczka zachowuje całą rozmowę')
})

test('Historia, raport okresu i „Plan i wykonanie” mówią to samo o każdym biegu z planu, zawodnikowi i trenerowi',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,PON='2026-12-21',WT='2026-12-22',SR='2026-12-23'
  const ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  const plan=[[PON,'Długi bieg',{metry:10000}],[WT,'Spokojny bieg',{metry:5000}],[WT,'Interwały',{metry:6000}],[SR,'Bieg ciągły',{metry:8000}],['2026-12-16','Spokojny bieg',{metry:null,odcinki:[{rodzaj:'Bieg',sekundy:2700,powtorzenia:1,przerwa:0,tempo:null}]}],['2026-12-17','Spokojny bieg',{metry:7000}]]
  for(const [wersja,[data,typ,o]] of plan.entries())await ok('zlecBieg',{cel:'ania',id:null,wersja,data,typ,...o},piotr)
  const wersja=async()=>(await ok('porownaj',{},ania)).wersja
  const reczny=async(d,metry,czas,wiecej={})=>{const {id}=await ok('zapiszReczny',{utc:utc(d+':00Z'),metry,czas,wersja:await wersja(),potwierdzam:true,...wiecej},ania);return id}
  const gpx=async(d,metry,czas)=>(await ok('zapiszGpx',{lapy:[[utc(d+':00Z')/1000-Date.UTC(1989,11,31)/1000,czas*1000,null,metry*100,null,null,null,null,null]],potwierdzam:true,wersja:await wersja()},ania)).id
  // Oba ekrany, obie osoby. Zwraca wspólną odpowiedź: numer jednostki, stan i bieg, który ją wykonał.
  const prawda=async()=>{
    const wynik=[]
    for(const [kto,cel] of [[ania,{}],[piotr,{cel:'ania'}]]){
      const h=await ok('historiaSerii',cel,kto),tygodnie=[]
      for(const od of [PON,'2026-12-14'])tygodnie.push(...(await ok('tydzienPlanu',{...cel,od},kto)).jednostki)
      const zPlanu=tygodnie.filter(j=>j.autor==='trener').sort((a,b)=>a.id-b.id).map(j=>[j.id,j.stan==='niewykonany',j.wykonanie?.id??null,j.wykonanie?.metry??null])
      const zHistorii=[...h.realizacja].sort((a,b)=>a.id-b.id).map(r=>{const w=r.wykonanie??r.naCzas;return [r.id,!!r.niewykonany,w?.id??null,w?.metry??null]})
      assert.deepEqual(zHistorii,zPlanu,cel.cel?'trener':'zawodnik')
      wynik.push(zPlanu)
    }
    assert.deepEqual(wynik[0],wynik[1],'zawodnik i trener')
    return wynik[0].map(w=>w[1]?'nie':w[2])
  }
  const srodowy=await reczny(SR+'T06:00',8050,2400),dlugi=await reczny(WT+'T05:00',10100,3400),krotki=await reczny(WT+'T15:00',5100,1700)
  assert.deepEqual(await prawda(),[null,null,null,srodowy,null,null])
  // Wybór jednego z dwóch wtorkowych biegów nie dopasowuje po cichu drugiego.
  const {wybory}=await ok('historiaSerii',{},ania),w=wybory.find(o=>o.id===krotki)
  await ok('koryguj',{operacja:'przypisz',dostawca:'reczny',id:krotki,wersja:w.wersja,plan:2,stan:w.stan},ania)
  assert.deepEqual(await prawda(),[null,krotki,null,srodowy,null,null])
  // Wtorkowe 10 km było poniedziałkowym długim biegiem. Wybór dnia sięga dalej niż bramka importów.
  const jednostka=async id=>(await ok('tydzienPlanu',{},ania)).jednostki.find(j=>j.id===id)
  const zdecyduj=async(id,o)=>{const j=await jednostka(id);await ok('wykonanieTreningu',{id,wersja:j.wersja,nr:j.decyzja,dostawca:null,wpis:null,...o},ania)}
  await zdecyduj(1,{stan:'wykonany',dostawca:'reczny',wpis:dlugi})
  assert.deepEqual(await prawda(),[dlugi,krotki,null,srodowy,null,null])
  await zdecyduj(4,{stan:'niewykonany'})
  assert.deepEqual(await prawda(),[dlugi,krotki,null,'nie',null,null])
  // Jednostka na czas: wynik w minutach, bez udawania dystansu. Plik dodany bez planu zostaje bez planu.
  const naCzas=await reczny('2026-12-16T06:00',7600,2640)
  await gpx('2026-12-17T06:00',7000,2300)
  assert.deepEqual(await prawda(),[dlugi,krotki,null,'nie',naCzas,null])
  const h=await ok('historiaSerii',{},ania),czasowa=h.realizacja.find(r=>r.id===5)
  assert.deepEqual([czasowa.wykonanie,czasowa.naCzas.sekundy,czasowa.naCzas.procent],[null,2640,97.8])
  const r=raport(h.realizacja,PON,'miesiac')
  assert.deepEqual([r.liczba,r.powiazane,r.powiazanyPlanMetry,r.wykonanoMetry],[6,3,15000,15200],'raport okresu liczy to samo, a biegu na czas nie dodaje do kilometrów')
})

test('zatwierdzanie i cofanie planu w całości nie rusza treningów, które zawodnik już zrobił',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,JUTRO='2026-12-24'
  const ania=await x.wejdz('ania')
  let piotr=await x.wejdz('piotr','trener')
  const szkic=async(id,jednostki)=>{let w=await ok('nowySzkic',{id,nazwa:'Blok'},piotr);for(const jednostka of jednostki)w=await ok('jednostkaSzkicu',{id,wersja:w.wersja,nr:null,jednostka},piotr);return w}
  const a=await szkic(nr(1),[{dzien:0,typ:'Spokojny bieg',metry:8000},{dzien:1,typ:'Długi bieg',metry:15000},{dzien:2,typ:'Rower',metry:null,minuty:60}])
  const wdroz=async(w,klucz,od,osoby,kolizje)=>ok('wdrozPlan',{klucz,id:w.id,wersja:w.wersja,od,osoby,kolizje},piotr)
  await wdroz(a,nr(5),DZIS,[{cel:'ania',wersja:0},{cel:'ela',wersja:0}],'dodaj')
  // Dzisiejszy bieg rozpoznaje automat, a jutrzejszy długi Ania zrobiła wczoraj i sama to wskazała.
  await ok('zapiszReczny',{utc:utc(DZIS+'T06:00:00Z'),metry:8100,czas:2500,wersja:0,potwierdzam:true},ania)
  await ok('zapiszReczny',{utc:utc('2026-12-22T06:00:00Z'),metry:15100,czas:5000,wersja:1,potwierdzam:true},ania)
  const tydzien=async(kto=ania,q={})=>(await ok('tydzienPlanu',q,kto)).jednostki.map(j=>[j.typ,j.stan,j.wykonanie?.metry??null])
  const jutrzejszy=(await ok('tydzienPlanu',{},ania)).jednostki[1],wpis=(await ok('treningi',{},ania)).wpisy.find(w=>w.metry===15100)
  await ok('wykonanieTreningu',{id:jutrzejszy.id,wersja:jutrzejszy.wersja,nr:jutrzejszy.decyzja,stan:'wykonany',dostawca:'reczny',wpis:wpis.id},ania)
  const zrobione=[['Spokojny bieg','wykonany',8100],['Długi bieg','wykonany',15100]]
  assert.deepEqual(await tydzien(),[...zrobione,['Rower','zaplanowany',null]])
  // Zamiana planu omija zrobiony dzień, a podgląd mówi o tym przed zatwierdzeniem.
  const b=await szkic(nr(2),[{dzien:0,typ:'Spokojny bieg',metry:5000},{dzien:1,typ:'Fartlek',metry:7000}])
  const podglad=(await ok('podgladWdrozenia',{id:b.id,od:JUTRO,osoby:['ania','ela'],kolizje:'zastap'},piotr)).osoby.map(o=>[o.cel,o.wstaw,o.odwolaj,o.pominiete,o.zostaja])
  assert.deepEqual(podglad,[['ania',1,1,1,[JUTRO]],['ela',2,2,0,[]]])
  await wdroz(b,nr(6),JUTRO,[{cel:'ania',wersja:3}],'zastap')
  assert.deepEqual(await tydzien(),[...zrobione,['Fartlek','zaplanowany',null]])
  assert.deepEqual(await ok('cofnijWdrozenie',{nr:2},piotr),{odwolano:1,przywrocono:1,zostalo:0,ponowienie:false})
  // Cofnięcie całego planu zabiera tylko to, czego nikt jeszcze nie zrobił.
  x.g.cofnijZgody('ela',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  piotr=await x.wejdz('piotr','trener')
  assert.deepEqual(await ok('cofnijWdrozenie',{nr:1},piotr),{odwolano:2,przywrocono:0,zostalo:4,ponowienie:false})
  assert.deepEqual([await tydzien(),await tydzien(piotr,{cel:'ania'})],[[...zrobione,['Rower','zaplanowany',null]],[...zrobione,['Rower','zaplanowany',null]]])
  // Trener bez zgody na treningi nie dowie się z tej operacji, co Ela zrobiła: dzisiejszy dzień zostaje zawsze.
  assert.deepEqual([await tydzien(await x.wejdz('ela')),await x.st('tydzienPlanu',{cel:'ela'},piotr)],[[['Spokojny bieg','zaplanowany',null]],403])
})

// Lekcja ze starej aplikacji: dane potrafią wyjść do nowego dostawcy razem z nową funkcją, zanim ktokolwiek zapyta o zgodę.
// Dopisanie adresu poniżej jest decyzją o danych: kto je dostaje, za jaką zgodą i co o tym mówi polityka prywatności.
const DOSTAWCY=new Map([['intervals.icu','zegarek, po połączeniu przez zawodnika'],['biegamy.run','stara aplikacja: konto i odnośniki'],['www.w3.org','przestrzeń nazw SVG, bez połączenia'],['schema.org','nazwa słownika w opisie stron publicznych, bez połączenia'],['www.sitemaps.org','przestrzeń nazw mapy stron, bez połączenia'],['www.topografix.com','przestrzeń nazw GPX, bez połączenia']])
// Narzędzia, których używa się przed uruchomieniem One. Nie mają dostępu do danych osób.
const NARZEDZIA=/^(instaluj\.mjs|syntetyczny-fit\.mjs|android\/build\.mjs|supabase-test\/)/
test('One nie łączy się z żadnym zewnętrznym dostawcą spoza listy, także z modelami sztucznej inteligencji',()=>{
  const katalog=fileURLToPath(new URL('./',import.meta.url)),obce=[]
  const pliki=readdirSync(katalog,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&/\.(mjs|js|html|css)$/.test(f.name)).map(f=>(f.parentPath+'/'+f.name).slice(katalog.length).replaceAll('\\','/').replace(/^\//,''))
    .filter(p=>!/node_modules|^next-lokalny|\.test\.mjs$|(^|\/)(proba|proby|mutacje|odbior|audyt|qa|swiat-|[a-z-]*-prob(ny|na)|black-box)/.test(p)&&!NARZEDZIA.test(p))
  assert.ok(pliki.length>150&&['serwer.mjs','world/start.mjs','convergence/intervals.mjs'].every(p=>pliki.includes(p)))
  // Tylko ten jeden napis jest przestrzenią nazw formatu TCX. Host producenta zegarków zostaje poza listą, więc prawdziwe połączenie z nim nadal zatrzyma test.
  const TCX='http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2'
  for(const p of pliki){
    const kod=p==='lapy.mjs'?zrodlo(p).replace("'"+TCX+"'",''):zrodlo(p)
    for(const [,host] of kod.matchAll(/https?:\/\/([a-z0-9.-]+)/gi))if(![...DOSTAWCY.keys()].some(d=>host===d||host.endsWith('.'+d))&&!/^(127\.0\.0\.1|localhost)$|\.example(\.|$)|\.test$/.test(host))obce.push(p+' '+host)
    // Dwa pliki nazywają model po imieniu: opis dostawców i kalkulator kosztu. Wolno im to tylko bez adresu, sieci i klucza, a podłączenie odmawia wszystkiemu poza atrapą.
    if(['modele/dostawcy.mjs','modele/koszt.mjs'].includes(p)){
      if(/https?:\/\/|\bfetch\(|node:https?|x-api-key|process\.env|\bimport\(/i.test(kod))obce.push(p+' prawdziwe połączenie z modelem')
      if(p==='modele/dostawcy.mjs'&&!kod.includes("if(atrapa!==true)throw"))obce.push(p+' bez blokady atrapy')
    }else if(/anthropic|openai|generativelanguage|gemini|mistral|x-api-key|claude-(?:haiku|sonnet|opus)|speakleash/i.test(kod))obce.push(p+' model sztucznej inteligencji')
  }
  assert.deepEqual(obce,[],'nowy dostawca: najpierw decyzja, zgoda i polityka prywatności, potem wpis na listę')
})
