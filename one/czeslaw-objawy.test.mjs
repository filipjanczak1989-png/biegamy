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
    await s.ok('czeslawZapomnij',{potwierdzam:true},sesja)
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
