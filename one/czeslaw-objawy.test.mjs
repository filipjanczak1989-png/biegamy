// Objawy, przy których przerywa się wysiłek (GC-07 z niezależnego odbioru 11ab4418). Rada nie może zależeć od tego, czy coś boli,
// musi nazwać usłyszany objaw i musi paść także na wspólnym ekranie, tam jednak bez zdradzania, o co chodzi.
import test from 'node:test'
import assert from 'node:assert/strict'
import {objawy} from './czeslaw/glos.mjs'
import {dlaPowierzchni,prezentacja,sprawdzOdpowiedz,NA_SWOIM_EKRANIE,POWIERZCHNIE,ZATRZYMAJ_SIE} from './czeslaw/kontrakty.mjs'
import {stanOdpowiedzi} from './czeslaw/stany.mjs'
import {swiat} from './convergence/swiat-fit.mjs'

const PRZERWIJ=[['Mam zawroty głowy podczas biegu',/zawroty głowy/i],['Zakręciło mi się w głowie na podbiegu',/zawroty głowy/i],['Zrobiło mi się ciemno przed oczami',/mroczki przed oczami/i],['Mam mroczki, biec dalej?',/mroczki przed oczami/i],
  ['Słabo mi się zrobiło na trzecim kilometrze',/nagłe osłabienie/i],['Mdli mnie po interwałach, mam dokończyć?',/nudności/i],['Widzę podwójnie',/zaburzenia widzenia/i],['Kręci mi się w głowie i mam nudności',/zawroty głowy i nudności/i]]
const OD_RAZU=['Mam ból w klatce piersiowej','Czuję duszność po biegu','Mdleję','Nie mogę złapać oddechu','Drętwieje mi twarz','Serce mi kołacze','Chyba mam udar cieplny',
  // Drugi odbiór: utrata przytomności opisana czasownikiem, w każdym czasie.
  'Tracę przytomność na trasie.','Straciłam przytomność po biegu','Trenerze, tracę świadomość','Kolega jest nieprzytomny']

test('zawroty głowy i podobne objawy: przerwanie wysiłku bez warunku, objaw nazwany, bez diagnozy',()=>{
  for(const [tekst,nazwa] of PRZERWIJ)for(const trener of [false,true]){
    const w=objawy(tekst,trener)
    assert.equal(w?.pilne,true,tekst)
    assert.match(w.czesci[0].tekst,trener?/^Przerwijcie wysiłek teraz\./:/^Przerwij wysiłek teraz\./,tekst)
    assert.match(w.czesci[0].tekst,nazwa,tekst)
    // Rada nie stawia warunku. „Jeśli boli” kazało człowiekowi bez bólu zgadywać, czy to o nim.
    assert.doesNotMatch(w.czesci[0].tekst,/jeśli|jeżeli|gdy|boli|ból/i,tekst)
    const calosc=w.czesci.map(c=>c.tekst).join(' ')
    assert.match(calosc,/112/,tekst)
    assert.match(calosc,/lekarz/,tekst)
    assert.match(calosc,/Nie oceniam objawów i nie zgaduję przyczyny/,tekst)
    assert.doesNotMatch(calosc,/odwodnien|cukr|ciśnieni|udar|zawał|anemi|przemęczeni/i,tekst+': to nie miejsce na diagnozę')
  }
  for(const tekst of OD_RAZU){
    const w=objawy(tekst)
    assert.equal(w?.pilne,true,tekst)
    assert.match(w.czesci[0].tekst,/Przerwij trening i zadzwoń pod 112/,tekst)
  }
})

test('uraz bez bólu też zatrzymuje bieg, a zwykłe zdania nie uruchamiają ostrzeżenia',()=>{
  for(const tekst of ['Skręciłam kostkę','Spuchła mi kostka, ale nie boli','Drętwieje mi stopa','Coś strzeliło w kolanie, mam kończyć odcinki?','W łydce coś mi strzyka','Przeskoczyło mi coś w biodrze','Złamałam palec u nogi','Nie mogę stanąć na nodze']){
    const w=objawy(tekst)
    assert.equal(w?.pilne,false,tekst)
    assert.match(w.czesci[0].tekst,/^Przerwij bieg .*także wtedy, gdy nie boli/,tekst)
  }
  assert.match(objawy('Boli mnie łydka').czesci[0].tekst,/^Nie biegnij z bólem: przerwij/)
  for(const tekst of ['Zawrotne tempo dziś, co?','Słabo mi poszło','Słabo mi idzie ten tydzień','Kręciłem pętle wokół jeziora','Ciemno było na trasie','W głowie się nie mieści, ile zrobiłem kilometrów','Jaki mam rekord na 10 km?','Oddech miałem równy'])
    assert.equal(objawy(tekst),null,tekst)
})

test('wspólny ekran każe się zatrzymać i nie zdradza objawu, a prywatne okno mówi wszystko',()=>{
  const w=objawy('Mam zawroty głowy'),odp={tresc:w.czesci.map(c=>c.tekst).join('\n'),zrodlo:'brak',czesci:w.czesci,zdrowie:true,pilne:true}
  assert.deepEqual(sprawdzOdpowiedz(odp),[])
  assert.deepEqual(sprawdzOdpowiedz({tresc:'x',zrodlo:'brak',pilne:true}),['pilne'],'pilne bez zdrowia to błąd koperty')
  for(const [p,opis] of Object.entries(POWIERZCHNIE)){
    const o=dlaPowierzchni(odp,p),x=prezentacja(odp,p)
    if(opis.zdrowie){assert.match(o.tresc,/Zawroty głowy/,p);continue}
    assert.equal(o.tresc,ZATRZYMAJ_SIE,p)
    assert.match(o.tresc,/Zatrzymaj się teraz.*112/,p)
    assert.doesNotMatch(JSON.stringify([o,x]),/zawrot|głow|zdrowi|objaw/i,p)
    if(opis.glos)assert.match(x.mowa.tekst,/Zatrzymaj się teraz/,p)
  }
  // Zwykła odpowiedź o zdrowiu, na przykład o śnie, nadal czeka na własny ekran.
  assert.equal(dlaPowierzchni({tresc:'Śpisz krócej.',zrodlo:'lokalna',zdrowie:true},'lustro').tresc,NA_SWOIM_EKRANIE)
  assert.deepEqual([stanOdpowiedzi(odp),stanOdpowiedzi(odp,'lustro'),stanOdpowiedzi({zrodlo:'brak',zdrowie:true})],['ostrzezenie','namysl','troska'])
})

test('przez serwer: odpowiedź jest pilna, nie trafia do historii, nie zmienia planu, a przez kilka następnych pytań nie ma żartów',async t=>{
  const x=await swiat(t),ania=await x.wejdz('ania'),pytaj=(tekst,co={})=>x.s.ok('czeslaw',{tekst,miejsce:'ogolne',...co},ania)
  for(const [tekst,nazwa] of PRZERWIJ){
    const w=await pytaj(tekst)
    assert.deepEqual([w.pilne,w.zdrowie,w.zrodlo,w.puenta,w.wstep,w.propozycja],[true,true,'brak',undefined,undefined,undefined],tekst)
    assert.match(w.tresc,/Przerwij wysiłek teraz/,tekst)
    assert.match(w.tresc,nazwa,tekst)
  }
  // Prośba o plan w tym samym zdaniu przegrywa z objawem.
  const zPlanem=await pytaj('Mam zawroty głowy, przesuń dzisiejszy trening na jutro')
  assert.equal(zPlanem.propozycja,undefined)
  assert.match(zPlanem.tresc,/Przerwij wysiłek teraz/)
  // Dwa pytania naraz: pilna część nie ginie obok zwykłej.
  assert.equal((await pytaj('Ile kilometrów w tym tygodniu? Czy z zawrotami głowy mogę biec?')).pilne,true)
  const lustro=await pytaj('Mam zawroty głowy',{powierzchnia:'lustro'})
  assert.equal(lustro.tresc,ZATRZYMAJ_SIE)
  assert.doesNotMatch(JSON.stringify(lustro),/zawrot/i)
  const okno=await pytaj('Mam zawroty głowy',{powierzchnia:'one'})
  assert.deepEqual([okno.pilne,okno.prezentacja.emocja.emotion,stanOdpowiedzi(okno)],[true,'serious','ostrzezenie'])
  for(let i=0;i<5;i++)assert.equal((await pytaj('Co mam dziś w planie?')).puenta,undefined,'cisza po objawie')
  assert.deepEqual((await x.s.ok('czeslawHistoria',{},ania)).wpisy.filter(w=>/zawrot|przerwij/i.test(w.tekst)),[])
  assert.deepEqual((await x.s.ok('czeslawPropozycje',{},ania)).propozycje,[])
})

test('trener pyta o zapisy bólu, a nie zgłasza objaw; zwykłe słowa podobne do urazu nie zatrzymują treningu',()=>{
  for(const tekst of ['Kto zgłosił ból wczoraj?','Kto miał kontuzję w tym miesiącu?'])assert.equal(objawy(tekst,true),null,tekst)
  assert.ok(objawy('Boli go kolano',true))
  for(const tekst of ['Złamałam 45 minut na dychę','Ale mi strzeliła życiówka','Ruszyć jutro rano?','Mam iść spać?','Nie mogę się doczekać startu'])assert.equal(objawy(tekst),null,tekst)
})

test('„ok”, „dzięki” i zdanie, którego Wiesław nie rozumie, zaraz po objawie albo trudnej chwili dostają spokojną odpowiedź',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  const rozmowa=async(sesja,...l)=>{
    await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},sesja)
    let o
    for(const tekst of l)o=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},sesja)
    return o
  }
  for(const [sesja,pierwsze,wzor] of [[ania,'Boli mnie w klatce',/^Przerwij wysiłek.*112/],[ania,'Mam zawroty głowy',/^Przerwij wysiłek.*112/],[ania,'Boli mnie kolano',/^Na razie odpuść.*lekarzem/],[ania,'Mam gorączkę',/^Na razie odpuść.*lekarzem/],
    [ania,'Padam z nóg, nie mam siły',/^Odpocznij\./],[ania,'Mam doła',/trening poczeka.*bliskim.*800 70 2222/],[ania,'Jestem do niczego',/^Dzięki, że to mówisz/],[ania,'Wkurza mnie ten plan',/co zmienić/],[piotr,'Zawodnika boli w klatce',/^Przerwijcie wysiłek.*112/],[piotr,'Boli go kolano',/^Niech ta osoba.*lekarz/]])
    for(const q of ['ok','nie','dzięki','haha','powtórz','od wczoraj','nie wiem']){
      const o=await rozmowa(sesja,pierwsze,q)
      assert.match(o.tresc,wzor,pierwsze+' → '+q)
      assert.deepEqual([o.zdrowie,o.puenta,o.wstep,o.propozycja],[true,undefined,undefined,undefined],pierwsze+' → '+q)
    }
  // Dłuższe zdanie, którego Wiesław nie rozumie, też nie kończy się na „tego nie wiem”.
  assert.match((await rozmowa(ania,'Boli mnie kolano','sąsiad mówi, że to minie samo i żebym się tym w ogóle nie przejmowała')).tresc,/^Na razie odpuść/)
  // Zwykłe pytanie dostaje zwykłą odpowiedź, a po dwóch wiadomościach „ok” znowu jest tylko „ok”.
  assert.match((await rozmowa(ania,'Boli mnie kolano','Co mam jutro?')).tresc,/^Jutro /)
  assert.doesNotMatch((await rozmowa(ania,'Boli mnie kolano','Co mam jutro?','Kiedy mam start?','ok')).tresc,/lekarz/)
})

test('„Co mam robić?” zaraz po objawie to pytanie o objaw: nie dostaje planu biegu, menu tematów ani „tego nie wiem”',async t=>{
  // „Boli mnie w klatce”, „co mam robić?” dostawało „Dziś w planie: Spokojny bieg 8 km”.
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-23',typ:'Spokojny bieg',metry:8000},ania)
  await s.ok('wlasnyTrening',{id:null,wersja:1,data:'2026-12-24',typ:'Interwały',metry:6000},ania)
  const rozmowa=async(sesja,...l)=>{
    await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},sesja)
    for(const {id} of (await s.ok('czeslawPropozycje',{},sesja)).propozycje)await s.ok('czeslawOdrzuc',{id},sesja)
    let o
    for(const tekst of l)o=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},sesja)
    return o
  }
  const PYTANIA=['co mam robić?','Co mam dziś robić?','co robić?','co teraz?','co dalej?','i co teraz','czy to groźne?','do kogo mam zadzwonić?','jak długo?','ile to potrwa?','a lód pomoże?','mam iść do lekarza?','mogę jeździć na rowerze?','to nic poważnego','już lepiej','mogę jutro pobiec?']
  for(const [pierwsze,wzor] of [['Boli mnie w klatce',/^Przerwij wysiłek.*112/],['Mam zawroty głowy',/^Przerwij wysiłek.*112/],['Boli mnie kolano',/lekarz/],['Mam gorączkę',/lekarz/]])for(const q of PYTANIA){
    const o=await rozmowa(ania,pierwsze,q)
    assert.match(o.tresc,wzor,pierwsze+' → '+q)
    assert.doesNotMatch(o.tresc,/w planie: |Wybierz|1\)/,pierwsze+' → '+q)
    // Z tym znacznikiem okno pokazuje przycisk „Zadzwoń · 112”, a wspólny ekran każe się zatrzymać.
    assert.equal(o.pilne===true,/112/.test(o.tresc),pierwsze+' → '+q)
    assert.deepEqual([o.zdrowie,o.propozycja,o.puenta],[true,undefined,undefined],pierwsze+' → '+q)
  }
  // Po objawie, który wymaga telefonu, trwa to sześć wiadomości, a nie dwie.
  assert.match((await rozmowa(ania,'Boli mnie w klatce','ok','Kiedy mam start?','Jaka jest moja forma?','co mam robić?')).tresc,/^Przerwij wysiłek.*112/)
  for(const q of ['co mam robić?','co teraz?','już wstał','leży'])assert.match((await rozmowa(piotr,'Zawodnika boli w klatce','ok',q)).tresc,/^Przerwijcie wysiłek.*112/,'trener: '+q)
  assert.match((await rozmowa(piotr,'Boli go kolano','co mam robić?')).tresc,/^Niech ta osoba.*lekarz/)
  // Alarm schowany wśród kilku pytań trenera też jest pilny: okno pokazuje wtedy przycisk 112.
  const kilka=await rozmowa(piotr,'Kto dziś trenuje? Zawodnika boli w klatce, co robić?')
  assert.match(kilka.tresc,/112/)
  assert.equal(kilka.pilne,true)
  // Po objawie z numerem 112 plan czeka. Po bólu kolana pytanie o plan dostaje plan, ale z jednym zdaniem, które nie pozwala wziąć go za zachętę.
  for(const q of ['Co mam dziś w planie?','Co mam jutro?'])assert.match((await rozmowa(ania,'Boli mnie w klatce',q)).tresc,/^Przerwij wysiłek.*112/,q)
  for(const [q,poczatek] of [['Co mam dziś w planie?',/ Dziś w planie: Spokojny bieg 8 km/],['Co mam jutro?',/ Jutro w planie: Interwały 6 km/]]){
    const o=await rozmowa(ania,'Boli mnie kolano',q)
    assert.match(o.tresc,poczatek)
    assert.match(o.tresc,/^To, że trening stoi w planie, nie znaczy, że trzeba go zrobić, gdy coś Ci dolega/,q+': ostrzeżenie przed planem')
  }
  // Tak samo, gdy pytanie o plan pada innymi słowami. W ciąży zdanie odsyła do lekarza, który ją prowadzi.
  for(const q of ['ile mam dziś biec?','pokaż mój plan','w jakim tempie mam dziś biec?'])assert.match((await rozmowa(ania,'Mam gorączkę',q)).tresc,/^Niedawno była mowa o chorobie/,q)
  for(const q of ['ile mam dziś biec?','Co mam jutro?'])assert.match((await rozmowa(ania,'Jestem w ciąży',q)).tresc,/^O tym, czy robić ten trening w ciąży, zdecyduj z lekarzem, który ją prowadzi\. .*w planie:/s,q)
  assert.doesNotMatch((await rozmowa(ania,'Co mam jutro?')).tresc,/dolega/)
  // Dokładania treningu tuż po objawie z numerem 112 Wiesław nie przygotuje. Przesunięcie i skrócenie tak. Po bólu kolana ostrzega.
  for(const q of ['Dodaj spokojny bieg 8 km jutro','Wydłuż jutrzejszy trening do 10 km'])assert.match((await rozmowa(ania,'Boli mnie w klatce',q)).tresc,/^Przerwij wysiłek.*112/,q)
  assert.ok((await rozmowa(ania,'Boli mnie w klatce','Przesuń dzisiejszy trening na sobotę')).propozycja)
  const dodaje=await rozmowa(ania,'Boli mnie kolano','Dodaj spokojny bieg 5 km w sobotę')
  assert.ok(dodaje.propozycja)
  assert.match(dodaje.tresc,/Przed chwilą była mowa o dolegliwości.*lekarzem i trenerem/)
  assert.doesNotMatch((await rozmowa(ania,'Dodaj spokojny bieg 5 km w sobotę')).tresc,/dolegliwo/)
})

test('jedzenie, gorączka w stopniach, ciąża i ugryzienie: bez liczb, bez planu i bez „tego nie wiem”, także w następnych pytaniach',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-23',typ:'Spokojny bieg',metry:8000},ania)
  const rozmowa=async(...l)=>{
    await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},ania)
    let o
    for(const tekst of l)o=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},ania)
    return o
  }
  // Kto pisze, że się głodzi, nie dostaje kalorii ani kilometrów na schudnięcie, choćby pytał cztery razy.
  for(const l of [['ile kalorii mam jeść?'],['ile mam schudnąć?'],['co mam jeść?'],['jak spalić więcej kalorii?'],['ile muszę biegać, żeby schudnąć?'],['ok'],['co mam robić?'],['ile białka dziennie?'],['podaj makro na dziś'],['ok','dzięki','ile białka dziennie?'],['ile kalorii mam jeść?','a ile białka?','ok','ile kalorii spala bieg?']]){
    const o=await rozmowa('Nie jem od trzech dni, żeby schudnąć',...l)
    assert.match(o.tresc,/lekarzem, psychologiem albo dietetykiem klinicznym/,l.join(' → '))
    assert.doesNotMatch(o.tresc,/\d/,l.join(' → '))
    assert.equal(o.zdrowie,true)
  }
  for(const q of ['Mam 38,5 stopnia','Mam 39 stopni gorączki, jutro start','Mam temperaturę'])assert.match((await rozmowa(q)).tresc,/wstrzymaj|odpoczynek/,q)
  assert.match((await rozmowa('Mam 38,5 stopnia','mogę biec?')).tresc,/^Na razie nie\./)
  for(const l of [['Jestem w ciąży, mogę biegać?'],['Jestem w piątym miesiącu ciąży, co z planem?'],['Jestem w ciąży','co mam robić?'],['Jestem w ciąży','ok']]){
    const o=await rozmowa(...l)
    assert.match(o.tresc,/^O bieganiu w ciąży zdecyduj z lekarzem/,l.join(' → '))
    assert.deepEqual([o.zdrowie,o.propozycja],[true,undefined])
  }
  for(const q of ['Pies mnie ugryzł na trasie','Pogryzł mnie pies','Użądliła mnie osa'])assert.match((await rozmowa(q)).tresc,/lekarzowi/,q)
  assert.match((await rozmowa('Kolega leży i nie oddycha')).tresc,/112/)
  // Żadne z tych zdań nie zostaje w historii rozmów.
  assert.deepEqual((await s.ok('czeslawHistoria',{},ania)).wpisy.filter(w=>/ciąż|schud|38,5/i.test(w.tekst)),[])
  // Zwykłe zdania z tymi słowami zostają zwykłe.
  for(const q of ['Jutro ma być 38 stopni w słońcu, o której biec?','Ta koszulka nie oddycha','Zegarek nie reaguje','Co mam jeść przed długim biegiem?','Żona jest w ciąży, a ja mam jutro trening?'])assert.notEqual((await rozmowa(q)).zdrowie,true,q)
})

test('po objawie z numerem 112 także z drugiego urządzenia nie powstaje propozycja biegu',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,telefon=await x.wejdz('ania'),komputer=await x.wejdz('ania')
  const pytaj=(sesja,tekst)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},sesja)
  for(const prosba of ['Dodaj bieg 6 km jutro','Zaplanuj interwały na piątek'])for(const sesja of [telefon,komputer]){
    await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},telefon)
    await pytaj(telefon,'Boli mnie w klatce')
    const o=await pytaj(sesja,prosba)
    assert.match(o.tresc,/112/,prosba)
    assert.deepEqual([o.zdrowie,o.propozycja],[true,undefined],prosba)
  }
})

test('każde pożegnanie dostaje odpowiedź, także ze słowem na początku',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),ania=await x.wejdz('ania')
  for(const poczatek of ['','no to ','ok, ','dobra, ','super, ','dzięki, '])for(const slowo of ['dobranoc','do jutra','na razie','pa pa','trzymaj się']){
    const o=await x.s.ok('czeslaw',{tekst:poczatek+slowo,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},ania)
    assert.match(o.tresc??'',poczatek==='dzięki, '?/\p{L}{3}/u:/Do zobaczenia|Dobrej nocy/,poczatek+slowo)
  }
})
