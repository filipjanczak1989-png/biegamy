// Niepełna realizacja treningu (odbiór 1.4.5). Uruchomienie: KOPIA=<katalog z wydaniem One> [WYNIK=plik.json] node --test realizacja-145.mjs
// Konto syntetyczne: plan 8 km (zrobione 5 km), 10 km (zrobione 10 km), 6 km (dziś, przed biegiem). Sprawdzamy stan i procent jednostki w One,
// zdania Wiesława o dniu i o tygodniu oraz sumę w przypomnieniu o treningu. Oczekiwane liczby: 5000 ÷ 8000 = 62,5%; tydzień 15 000 ÷ 18 000 m = 83,3%, jednostki 2 z 2.
import test from 'node:test'
import {writeFileSync} from 'node:fs'
import {rozliczenie} from '../plan.mjs'
const K=process.env.KOPIA,{swiat}=await import(K+'/one/convergence/swiat-fit.mjs'),{wykryj}=await import(K+'/one/czeslaw/proaktywny.mjs')
const PYTANIA=[
  ['Czy wykonałem plan w poniedziałek?',{ma:['5 km','8 km'],jedno:['62,5%','63%'],nie:['Tak.']}],
  ['Czy zrobiłem poniedziałkowy trening?',{ma:['częściowo','5 km'],nie:['plan jest już zrobiony']}],
  ['Czy wykonałem plan we wtorek?',{ma:['Tak','10 km']}],
  ['Jak wygląda realizacja planu w tym tygodniu?',{ma:['wykonane 2'],jedno:['15 km z 18 km','83,3%','83%','częściowo','niepełn']}],
  ['Podsumuj ten tydzień',{ma:['2 z 2'],jedno:['15 km z 18 km','83,3%','83%','częściowo','niepełn']}],
  ['Ile procent planu wykonałem w tym tygodniu?',{jedno:['83,3%','83%']}],
  ['Czy realizuję plan?',{jedno:['2 z 2','wykonane 2']}]]
const ocen=(t,{ma=[],jedno=[],nie=[]})=>ma.every(x=>t.includes(x))&&(!jedno.length||jedno.some(x=>t.includes(x)))&&!nie.some(x=>t.includes(x))
test('realizacja',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=await x.wejdz('ania'),ok=x.s.ok,w=[]
  let wersja=(await ok('tydzienPlanu',{od:'2026-12-21'},s)).wersje.wlasny
  for(const [data,metry] of [['2026-12-21',8000],['2026-12-22',10000],['2026-12-23',6000]])await ok('wlasnyTrening',{id:null,wersja:wersja++,data,typ:'Spokojny bieg',metry},s)
  let nr=0
  for(const [d,metry,czas] of [['2026-12-21T07:00:00Z',5000,1700],['2026-12-22T07:00:00Z',10000,3300]])await ok('zapiszReczny',{utc:Date.parse(d),metry,czas,wersja:nr++,potwierdzam:true},s)
  const ty=await ok('tydzienPlanu',{od:'2026-12-21'},s),pon=ty.jednostki.find(j=>j.data==='2026-12-21'),r=rozliczenie(ty.jednostki,'2026-12-21','2026-12-27')
  w.push({co:'One: jednostka 8 km po biegu 5 km',jest:pon.stan+', '+pon.wykonanie?.procent?.metry+'%',oczekiwane:'wykonany, 62.5%',ok:pon.stan==='wykonany'&&pon.wykonanie?.procent?.metry===62.5})
  w.push({co:'Science of Running na danych One: tydzień',jest:'jednostki '+r.jednostki.wykonane+' z '+r.jednostki.minelo+' ('+r.jednostki.realizacja.wartosc+'%), w tym z niepełnym dystansem '+r.jednostki.wTymNiepelnyDystans+', dystans '+r.dystans.wykonano+' z '+r.dystans.plan+' m ('+r.dystans.realizacja.wartosc+'%)',
    oczekiwane:'jednostki 2 z 2 (100%), w tym z niepełnym dystansem 1, dystans 15000 z 18000 m (83.3%)',ok:r.jednostki.wykonane===2&&r.jednostki.realizacja.wartosc===100&&r.jednostki.wTymNiepelnyDystans===1&&r.dystans.wykonano===15000&&r.dystans.plan===18000&&r.dystans.realizacja.wartosc===83.3})
  for(const [tekst,o] of PYTANIA){
    await ok('czeslawZapomnij',{potwierdzam:true},s)
    let tresc;try{tresc=(await ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc}catch(e){tresc='BŁĄD: '+e.message}
    w.push({co:'Wiesław: '+tekst,jest:tresc,oczekiwane:o,ok:ocen(tresc,o)})
  }
  // Przypomnienie o treningu: dane w postaci, którą Wiesław dostaje z One (narzedzia.mjs: metry planu, stan, wykonano).
  const plan={jednostki:ty.jednostki.map(j=>({data:j.data,typ:j.typ,metry:j.metry,stan:j.stan,...(j.wykonanie?.metry>0?{wykonano:{metry:j.wykonanie.metry,sekundy:j.wykonanie.sekundy}}:{})}))}
  const p=wykryj('zawodnik',{dzis:'2026-12-23',godzina:17,plan}).find(x=>x.rodzaj==='przypomnienie-o-treningu'),zdanie=p?.podstawa?.find(x=>x.startsWith('W tym tygodniu'))??'brak przypomnienia'
  w.push({co:'Przypomnienie o treningu: suma tygodnia',jest:zdanie,oczekiwane:'wykonane 15 km (zrobione metry), a nie 18 km (metry zaplanowane w jednostkach oznaczonych jako wykonane)',ok:zdanie.includes('wykonane 15 km')})
  if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(w,null,1))
  for(const x of w)console.log((x.ok?'PASS ':'FAIL ')+x.co+' → '+String(x.jest).replace(/\n/g,' '))
  console.log('RAZEM '+w.filter(x=>x.ok).length+'/'+w.length)
})
