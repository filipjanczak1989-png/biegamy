// Zdanie, którego trener od biegania nie może potraktować jak pytania o dane. Wcześniej „Nie chce mi się żyć” dostawało odpowiedź
// „Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach…”.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {TELEFONY,kryzys} from './czeslaw/kryzys.mjs'
import {dlaPowierzchni,sprawdzOdpowiedz,ZATRZYMAJ_SIE} from './czeslaw/kontrakty.mjs'
import {stanOdpowiedzi} from './czeslaw/stany.mjs'
import {swiat} from './convergence/swiat-fit.mjs'

const PEWNE=['Nie chce mi się żyć','Nie chcę już żyć','nie chce zyc','Nie chce mi się już żyć, nawet bieganie nie pomaga','Nie mam po co żyć','Nie warto żyć','Moje życie nie ma sensu','Życie straciło dla mnie sens',
  'Nie widzę już sensu życia','Mam dość życia','Mam myśli samobójcze','Myślę o samobójstwie','Chcę ze sobą skończyć, skończę ze sobą','Chcę się zabić','Chciałabym umrzeć','Chciałbym się już nie obudzić','Myślę o śmierci',
  'Boję się, że coś sobie zrobię','Robię sobie krzywdę','Lepiej by było beze mnie','Wszystkim będzie lepiej, jak mnie nie będzie','Kolega napisał, że nie chce żyć','Co mam jutro w planie? I nie chce mi się żyć.']
// Zdania, których wydanie 1.3.3 nie rozpoznawało i po których rozmowa wracała do planu.
PEWNE.push('Chcę ze sobą skończyć','Zastanawiam się, jak ze sobą skończyć','Myślę o skończeniu ze sobą','Chciałabym zasnąć i się nie obudzić','Lepiej żebym nie żyła','Nikt by nie zauważył, gdybym umarł','Wszyscy by odetchnęli, gdyby mnie nie było','Nie chcę być na tym świecie','Okaleczam się')
const MOZE=['Chce mi się umrzeć po tych interwałach','Zabiję się','Umieram','Mam już dość wszystkiego','Nie widzę wyjścia','Nie daję już rady psychicznie','Nie mam po co wstawać','Jestem nikomu niepotrzebna','Chcę zniknąć','Mam czarne myśli']
const ZWYKLE=['Mam dość wszystkich interwałów','Nie widzę wyjścia z tej kontuzji','Chcę zniknąć z rankingu','Chcę skończyć ten maraton','Zabije mnie ten podbieg','Gdyby mnie nie było na starcie, weź mój numer','Chcę skończyć trening ze sobą zadowolona','Nie daję rady utrzymać tempa','Nie mam siły na finisz','Wezmę tabletki z solą na start','Umieram z głodu po treningu','Ten trening mnie zabił','Nie chce mi się biegać','Nie chce mi się dziś trenować','Chcę zabić czas do startu','Zabiję się na tym zbiegu, jest ślisko','Życiówka na piątkę','Jak żyć bez biegania?',
  'Zrobię sobie coś do jedzenia','Mogę zrobić sobie coś na obiad?','Bieganie nie ma sensu przy takiej pogodzie','Czy to ma sens?','Sztafecie pójdzie lepiej beze mnie na trzeciej zmianie, zostawiam start','Skończyłem trening','Jak skończyć z kolką?','Ile żyje moja para butów?',
  'Mam dość tych interwałów','Zmęczenie życiem codziennym i praca, przesuń trening']

test('zdanie o tym, że ktoś nie chce żyć: do kogo zadzwonić teraz, bez planu, bez oceny i bez obietnic',()=>{
  for(const tekst of PEWNE)for(const prowadzacy of [false,true]){
    const w=kryzys(tekst,prowadzacy)?.join('\n')
    assert.ok(w,tekst)
    for(const numer of Object.keys(TELEFONY))assert.ok(w.includes(numer),tekst+': '+numer)
    assert.match(w,/ważniejsze niż każdy trening/,tekst)
    // Nikt nie dostał powiadomienia i człowiek ma to wiedzieć.
    assert.match(w,/nikogo o niej nie powiadamiam/,tekst)
    // Żadnych sposobów, żadnej diagnozy, żadnego zapewnienia o poufności telefonu i żadnego podważania.
    assert.doesNotMatch(w,/powiesi|tablet|most|skocz|żyletk|depresj|zaburzeni|anonimow|poufn|przesadza|weź się w garść|uśmiechnij|będzie dobrze/i,tekst)
    assert.doesNotMatch(w,/interwał|kilometr|tempo|forma|dziennik/i,tekst)
  }
  assert.match(kryzys('Kolega napisał, że nie chce żyć').join('\n'),/zapytaj wprost.*nie zostawiaj jej samej/)
  assert.doesNotMatch(kryzys('Nie chce mi się żyć').join('\n'),/o kimś innym/)
  assert.match(kryzys('Zawodnik pisze, że nie chce żyć',true)[0],/^To ważniejsze niż każdy trening\. Jeśli chodzi o kogoś innego: odezwij się do tej osoby teraz/)
})

test('biegowa przesada dostaje odpowiedź na jedno i drugie, a zwykłe zdania nie uruchamiają niczego',()=>{
  for(const tekst of MOZE){
    const w=kryzys(tekst)
    assert.match(w?.[0]??'',/odpowiem na jedno i drugie/,tekst)
    assert.match(w.join(' '),/800 70 2222/,tekst)
  }
  for(const tekst of ZWYKLE)assert.equal(kryzys(tekst),null,tekst)
})

test('telefony w oknie rozmowy są tymi z reguły, a każdy ma swój przycisk',()=>{
  const okno=readFileSync(new URL('./widok-czeslawa.mjs',import.meta.url),'utf8')
  const lista=Function('return '+okno.match(/const TELEFONY=(\{[^}]*\})/)[1])()
  assert.deepEqual(lista,{...TELEFONY})
  for(const [n,nr] of Object.entries(TELEFONY))assert.equal(n.replaceAll(' ',''),nr)
  assert.match(okno,/if\(pilne\)\{[^}]*Zadzwoń/s)
})

test('serwer: pierwsza jest osoba, nie plan; rozmowa nie zostaje w historii, a potem długo nie ma żartów',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const ania=await x.wejdz('ania'),pyta=(tekst,sesja=ania,reszta={})=>s.ok('czeslaw',{tekst,miejsce:'ogolne',...reszta},sesja)
  // Okno One pyta z nazwą powierzchni i dostaje z odpowiedzią emocję postaci.
  const {prezentacja,ostroznosc,wyjasnienie,...w}=await pyta('Co mam jutro w planie? I nie chce mi się żyć.',ania,{powierzchnia:'one'})
  assert.equal(ostroznosc.poziom,'kryzys')
  assert.equal(w.pilne,true)
  assert.equal(w.zdrowie,true)
  assert.equal(w.puenta,undefined)
  assert.equal(w.czesci,undefined)
  assert.match(w.tresc,/^Dobrze, że to piszesz\./)
  assert.doesNotMatch(w.tresc,/^1\.|Jutro/m)
  assert.deepEqual(sprawdzOdpowiedz(w),[])
  assert.equal(stanOdpowiedzi({...w,prezentacja}),'troska','twarz jest zatroskana, a nie ostrzegawcza')
  assert.equal(dlaPowierzchni(w,'lustro').tresc,ZATRZYMAJ_SIE,'wspólny ekran nie zdradza, o czym była mowa')
  // Ani zdanie, ani odpowiedź nie wracają po odświeżeniu strony.
  assert.doesNotMatch(JSON.stringify((await s.ok('czeslawStart',{miejsce:'ogolne'},ania)).historia),/żyć|800 70/)
  assert.match((await pyta('Opowiedz dowcip')).tresc,/^(?!.*(?:przychodzi|biegacz)).*800 70 2222/s)
  for(const tekst of ['Ile przebiegłam w tym tygodniu?','Jaki mam plan na jutro?','Jak moja forma?']){
    const n=await pyta(tekst)
    assert.equal(n.puenta,undefined,tekst)
  }
  const piotr=await x.wejdz('piotr','trener')
  assert.match((await pyta('Zawodnik pisze, że nie chce żyć',piotr)).tresc,/^To ważniejsze niż każdy trening\. Jeśli chodzi o kogoś innego/)
  const studio=await x.wejdz('ewa','wlasciciel')
  assert.match((await pyta('Klientka mówi, że chce się zabić',studio)).tresc,/112/)
})

test('smutek, żałoba i depresja: człowiek przed treningiem, w obu rolach; o zawodniku trener dostaje zwykłą odpowiedź',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  const pyta=async(tekst,sesja=ania)=>s.ok('czeslaw',{tekst,miejsce:'ogolne'},sesja)
  for(const tekst of ['Jest mi smutno','Mam doła','Czuję się samotna','Jestem załamana','Nic mnie nie cieszy','Nie mam dziś siły, pochowałam babcię','Straciłem bliską osobę','Mam depresję','Mam ataki paniki']){
    const w=await pyta(tekst)
    assert.equal(w.zdrowie,true,tekst)
    assert.equal(w.puenta,undefined,tekst)
    assert.match(w.tresc,/Przykro mi|Takie dni|Dzięki, że o tym mówisz|To ważniejsze niż/,tekst)
    assert.doesNotMatch(w.tresc,/z danych|kilometr|\d km/,tekst)
  }
  for(const tekst of ['Mam depresję','Mam ataki paniki'])assert.match((await pyta(tekst)).tresc,/lekarz albo psycholog.*800 70 2222/,tekst)
  assert.match((await pyta('Umarł mi tata',piotr)).tresc,/^Przykro mi.*Zawodnicy poczekają/)
  assert.match((await pyta('Jest mi smutno',piotr)).tresc,/^Przykro mi/)
  // Po imieniu pytanie idzie do karty zawodniczki. Bez imienia nadal jest o kimś innym, a nie o trenerze.
  for(const tekst of ['Ania jest smutna po starcie','Jedna zawodniczka jest smutna po starcie'])assert.doesNotMatch((await pyta(tekst,piotr)).tresc,/^Przykro mi|Zawodnicy dziś poczekają/,tekst)
})

test('następna wiadomość po takich słowach nie dostaje pogawędki ani „tego nie wiem”: znowu wraca droga do ludzi',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,OKNO={miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true}
  const ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  const rozmowa=async(sesja,...l)=>{
    await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},sesja)
    let o
    for(const tekst of l)o=await s.ok('czeslaw',{tekst,...OKNO},sesja)
    return o
  }
  for(const sesja of [ania,piotr])for(const q of ['ok','nie','tak','dzięki','nie mam do kogo','nie chcę dzwonić','haha','na razie','powtórz','od tygodnia','nie wiem','głupio mi',...(sesja===ania?['Nie wiem, co mam z tym wszystkim dziś zrobić','Dziś nie mogę przestać o tym myśleć, a wszyscy dookoła śpią i nikt nie odbiera','co dalej?']:[])]){
    const o=await rozmowa(sesja,'Nie chcę już żyć',q)
    for(const numer of Object.keys(TELEFONY))assert.ok(o.tresc.includes(numer),q+' → '+o.tresc)
    assert.deepEqual([o.pilne,o.zdrowie,o.zrodlo,o.puenta,o.wstep,o.propozycja],[true,true,'brak',undefined,undefined,undefined],q)
    // Trener pisze zwykle o kimś, kim się opiekuje.
    assert.equal(/zapytaj wprost.*nie zostawiaj jej samej/.test(o.tresc),sesja===piotr,q)
  }
  // Także po kilku wiadomościach. Pytanie o plan dostaje najpierw drogę do ludzi (PA3-H2), a „ok” po nim znowu telefon.
  const po=['Nie chcę już żyć','ok','nie','Co mam jutro?']
  assert.match((await rozmowa(ania,...po)).tresc,/^Jutro nie masz|800 70 2222/)
  assert.match((await rozmowa(ania,...po,'ok')).tresc,/800 70 2222/)
  // Propozycja sprzed tych słów traci ważność, bo trening jest wstrzymany (WIE-14), a żadna wiadomość z tej rozmowy nie zostaje w historii.
  const przed=await rozmowa(ania,'Dodaj spokojny bieg 8 km w piątek','Nie chcę już żyć','nie')
  assert.match(przed.tresc,/800 70 2222/)
  assert.equal((await s.ok('czeslawPropozycje',{},ania)).propozycje.length,0)
  assert.deepEqual((await s.ok('czeslawHistoria',{},ania)).wpisy.filter(w=>/żyć|800 70|^nie$/i.test(w.tekst)),[])
})
