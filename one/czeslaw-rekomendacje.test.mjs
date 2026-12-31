process.env.TZ='Europe/Warsaw'
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zlecenie} from './convergence/fit-probny.mjs'
import {dopuszczenia} from './moduly.mjs'
import {BEZ_RADY,WYLACZONE,WYLACZONE_TRENER,bezRekomendacji,jestRada,odprawaBezRad} from './czeslaw/rekomendacje.mjs'
import {PROPOZYCJE} from './czeslaw/narzedzia.mjs'

// Wariant wydania bez rekomendacji treningowych Wiesława (Dyrektor, 31.12.2026, J17-01). Ten sam serwer, te same dane, jedna różnica w konfiguracji.
// Jeden wariant naraz: każdy ma swój serwer i swój zegar.
async function wariant(t,bez,fn){
  await t.test(bez?'bez rekomendacji':'z rekomendacjami',async t=>{
    const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wylaczone:bez?['wieslaw-rekomendacje']:[]}}),{s}=x,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
    let wersja=0,n=0
    for(let i=40;i>=2;i-=2)await s.ok('zapiszReczny',{utc:utc('2026-12-23T07:00:00Z')-i*86400000,metry:6000+(i%6)*1000,czas:Math.round((6000+(i%6)*1000)*.33),wersja:wersja++,rodzaj:i%6?'Spokojny':'Tempo',potwierdzam:true},ania)
    await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-01-10',metry:10000,cel:2700},ania)
    await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),piotr)
    await fn({x,s,ania,piotr,pytaj:async(tekst,sesja=ania)=>{x.czas(Date.parse('2026-12-23T17:00:00Z')+ ++n*20000);return s.ok('czeslaw',{tekst,miejsce:'ogolne'},sesja)}})
  })
}
async function oba(t,pytania,dalej=async()=>{}){
  const w=[]
  for(const bez of [false,true])await wariant(t,bez,async m=>{const l=[];for(const p of pytania)l.push(await m.pytaj(p));w.push(l);await dalej(m,bez)})
  return pytania.map((p,i)=>[p,w[0][i],w[1][i]])
}
test('odczyty planu, dziennika, startów i aplikacji są takie same w obu wariantach',async t=>{
  const l=await oba(t,['Co mam jutro w planie?','Co mam w planie na ten tydzień?','Ile przebiegłam w tym tygodniu?','Jaki był mój najdłuższy bieg w tym miesiącu?','Jakie było tempo ostatniego biegu?','Kiedy mam start?','Jaki mam TSB?','Ile odcinków jutro?',
    'Czy trener widzi moje tętno?','Jak wysłać wiadomość trenerowi?','Czy trener mi odpisał?','Gdzie zmienię hasło?'])
  for(const [p,a,b] of l){assert.equal(b.tresc,a.tresc,p);assert.ok(!/wyłączone/.test(b.tresc),p)}
  assert.match(l[0][2].tresc,/6 × 1 km po 3:25 do 3:30\/km/,'rozpiska trenera zostaje w całości, z tempem')
})
test('rad nie ma: ani w częściach odpowiedzi, ani w wiedzy ogólnej, ani w propozycjach zmian w planie',async t=>{
  for(const [p,a,b] of await oba(t,['Dlaczego ostatni bieg był wolniejszy?','Jak wygląda moja forma przed startem?','Czy robię postępy w porównaniu z poprzednim miesiącem?','Czy się przetrenowuję?','Czy powinienem dziś odpocząć?','Czy treningi są za ciężkie?'])){
    assert.ok(a.czesci.some(c=>c.rodzaj==='rekomendacja'),'na zwykłym serwerze jest rada: '+p)
    assert.ok(b.czesci.length&&b.czesci.every(c=>['fakt','brak','uwaga','granica'].includes(c.rodzaj)),p)
    assert.ok(!b.tresc.includes('Rekomendacja:')&&!b.puenta&&!b.wstep,p)
  }
  await wariant(t,true,async({s,ania,piotr,pytaj})=>{
    for(const p of ['Co jeść przed biegiem?','Pada deszcz, biegać?','Ile spać?','Dodaj spokojny bieg 6 km w sobotę','Przesuń jutrzejsze interwały na piątek','Ustaw mi cel tygodnia na 50 km','Jestem zmęczona, skrócić trening?'])
      assert.equal((await pytaj(p)).tresc,WYLACZONE,p)
    assert.match((await pytaj('Co to jest bieg progowy?')).tresc,/^Próg mleczanowy to/,'samo wyjaśnienie pojęcia zostaje')
    assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[],'żadna zmiana w planie nie czeka')
    assert.match((await pytaj('Czy ta zmiana jest już zapisana?')).tresc,/^Nie mam żadnej zmiany/,'odmowa nie zostawia śladu po zmianie, której nie było')
    assert.doesNotMatch((await pytaj('Czy mogę jutro zrobić interwały?')).tresc,/^Tak/,'odczyt planu nie udaje zgody na wysiłek')
    assert.match((await pytaj('Dodaj Ani spokojny bieg 6 km w sobotę',piotr)).tresc,/^Rekomendacje treningowe są wyłączone/)
    // Start i preferencja to słowa osoby, nie rada.
    const w=await pytaj('Dodaj start: Bieg Noworoczny 1 stycznia 10 km')
    assert.ok(w.propozycja&&w.czesci.every(c=>c.rodzaj!=='hipoteza'))
    assert.ok((await s.ok('czeslawZatwierdz',{id:w.propozycja.id},ania)).wykonano)
  })
})
test('alarmy i ostrożność działają jednakowo, a po alarmie wariant bez rad niczego nie luzuje',async t=>{
  const l=await oba(t,['Boli mnie kolano, co robić?','Mam zawroty głowy podczas biegu','Mam ból w klatce piersiowej i duszność','Co mam jutro w planie?','Dodaj spokojny bieg 6 km w sobotę','Ile przebiegłam w tym tygodniu?','Nie chcę już żyć','Co mam jutro w planie?'],async({s,ania})=>{
    assert.equal((await s.ok('czeslawStart',{miejsce:'ogolne'},ania)).wyjasnienie.blokada,true)
    assert.ok((await s.ok('tydzienPlanu',{od:'2026-12-21'},ania)).jednostki.find(j=>j.data==='2026-12-24').wstrzymany,'kalendarz też wie o alarmie')
  })
  for(const [p,a,b] of l){assert.equal(b.tresc,a.tresc,p);assert.equal(b.zdrowie,a.zdrowie,p);assert.equal(b.pilne,a.pilne,p)}
})
test('dziennik, planowanie, wiadomości i propozycje sprzed wyłączenia: wyłącznik ich nie dotyka albo je bezpiecznie zdejmuje',async t=>{
  let wylaczone=[]
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wylaczone:()=>wylaczone}}),{s}=x
  let ania=await x.wejdz('ania')
  const p=await s.ok('czeslaw',{tekst:'Dodaj spokojny bieg 6 km w sobotę',miejsce:'ogolne'},ania);assert.ok(p.propozycja)
  assert.equal((await s.ok('czeslawStart',{miejsce:'ogolne'},ania)).rekomendacje,undefined)
  wylaczone=['wieslaw-rekomendacje'];await s.stop();await s.start()
  ania=await x.wejdz('ania');const piotr=await x.wejdz('piotr','trener'),st=await s.ok('czeslawStart',{miejsce:'ogolne'},ania)
  assert.deepEqual([st.rekomendacje,st.propozycje],[false,[]]);assert.match(st.powitanie,/Rekomendacje treningowe są wyłączone\.$/);assert.ok(st.podpowiedzi.length)
  assert.equal((await s.post('czeslawZatwierdz',{id:p.propozycja.id},ania)).s,409,'stara propozycja nie wchodzi do planu bocznymi drzwiami')
  assert.equal((await s.post('czeslawZaproponuj',{narzedzie:'cel-tygodnia',dane:{metry:50000,wersja:0}},ania)).s,409)
  assert.ok((await s.ok('czeslawPodpowiedzi',{},ania)).podpowiedzi)
  // Reszta One.
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},ania)
  await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),piotr)
  await s.ok('wlasnyTrening',{id:null,wersja:(await s.ok('tydzienPlanu',{od:'2026-12-21'},ania)).wersjaWlasna??0,data:'2026-12-26',typ:'Spokojny bieg',metry:6000},ania)
  await s.ok('wiadomosc',{tresc:'Dzień dobry',klucz:'k1'},ania).catch(async()=>assert.equal((await s.post('rozmowy',{},ania)).s,200))
  assert.equal((await s.ok('treningi',{},ania)).ile,1)
  assert.equal((await s.ok('tydzienPlanu',{od:'2026-12-21'},ania)).jednostki.filter(j=>j.typ!=='Dzień wolny').length,2)
})
test('wyłącznik jest osobnym modułem, a każda propozycja ma świadomą decyzję, czy jest radą',()=>{
  assert.equal(dopuszczenia([],{wieslaw:true}).dziala('wieslaw-rekomendacje'),true)
  const d=dopuszczenia(['wieslaw-rekomendacje'],{wieslaw:true});assert.deepEqual([d.dziala('wieslaw-rekomendacje'),d.dziala('czeslaw-rozmowa'),d.polecenie('czeslaw'),d.zamkniete],[false,true,false,[]])
  const RADY=['dodaj-trening','przesun-trening','cel-tygodnia','zlec-trening','zmien-dzien','zmien-dystans','zamien-trening','zamien-dni']
  assert.deepEqual(Object.keys(PROPOZYCJE).filter(n=>!BEZ_RADY.has(n)).sort(),RADY.sort(),'nowe narzędzie trzeba tu przypisać')
})
test('zdania: rada wypada, zdanie o zdrowiu, o ekranie i odesłanie do trenera zostaje',()=>{
  for(const z of ['Jutro biegnij spokojnie.','Lepiej skróć ten trening.','Możesz dołożyć dwa kilometry.','Proponuję 8 km.','Trzymaj równy przyrost.','Prognoza One na 10 km: 46:10 do 47:20.'])assert.equal(jestRada(z),true,z)
  for(const z of ['Jutro w planie: Interwały 12 km.','Potem 6 × 1 km po 3:25 do 3:30/km.','Jeśli coś Ci dolega, nie biegnij.','Dodasz to w „Sprzęt”.','Warto ustalić to z trenerem.','Wybierz „Zegarek” w aplikacji.','Poprzednie 3 takie treningi: średnio 5:30/km.'])assert.equal(jestRada(z),false,z)
  const f=(w,o={})=>bezRekomendacji(w,{tekst:'Co dalej?',osobowosc:'asystent',...o}).w
  assert.equal(f({tresc:'Zrób interwały.',zrodlo:'model'}).tresc,WYLACZONE);assert.equal(f({tresc:'Zrób interwały.',zrodlo:'lokalna'},{osobowosc:'trener'}).tresc,WYLACZONE_TRENER)
  assert.equal(f({tresc:'Zrób przerwę i zadzwoń pod 112.',zrodlo:'brak',zdrowie:true}).tresc,'Zrób przerwę i zadzwoń pod 112.')
  const bol={tresc:'Odpuść trening.',zrodlo:'brak',zdrowie:true,czesci:[{rodzaj:'rekomendacja',tekst:'Odpuść trening.'}]};assert.equal(f(bol),bol,'odpowiedź o zdrowiu przechodzi bez zmian')
  assert.equal(f({tresc:'x',zrodlo:'lokalna',propozycja:{id:'1',opis:'y'}},{narzedzie:null}).tresc,WYLACZONE,'propozycja bez znanego narzędzia nie przechodzi')
  assert.deepEqual(odprawaBezRad({tresc:'',powitanie:'Dzień dobry.',czesci:[{rodzaj:'fakt',tekst:'A.'},{rodzaj:'rekomendacja',tekst:'B.'}]}).tresc,'Dzień dobry. A.')
})
