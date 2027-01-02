import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PRZYKLADY,zbudujPrzyklad} from './przyklady-biegu.mjs'
import {PYTANIE,dlaTrenera,panelBiegu,zWpisu,dziennikDo,wersjeZPlanu,trzymajPrzebieg,trzymanyPrzebieg,zapomnijPrzebiegi} from './panel-biegu.mjs'
// Najmniejszy możliwy ekran: tyle elementów, ile potrzebuje panel. Prawdziwą przeglądarkę sprawdza egzamin/proba-ekranu.mjs.
class Wezel{constructor(t,v=''){this.t=t;this.v=v;this.dzieci=[];this.dataset={};this.atr={};this.isConnected=true}append(...x){this.dzieci.push(...x)}replaceChildren(){this.dzieci=[]}setAttribute(k,v){this.atr[k]=v}get tekst(){return [this.v,...this.dzieci.map(x=>x.tekst)].join(' ')}szukaj(f){return [...(f(this)?[this]:[]),...this.dzieci.flatMap(x=>x.szukaj(f))]}}
const el=(p,t,v='')=>{const n=new Wezel(t,v);p.append(n);return n},przycisk=(p,v,a)=>{const b=el(p,'button',v);b.klik=a;return b}
const X=Object.fromEntries(PRZYKLADY.slice(0,12).map(x=>[x.id,zbudujPrzyklad(x)])),x=X['09-6x1km'],{wersja,klucz:_,...goly}=x.wpis,wpis={...goly,rewizja:wersja}
const api=(o={})=>async(typ,q={})=>{api.slad.push(typ);if(o[typ])return o[typ](q);if(typ==='kontekst')return {org:'bm',konto:'ania',rola:'zawodnik'};if(typ==='tydzienPlanu')return {jednostki:[]};if(typ==='treningi')return {wpisy:q.id?[wpis]:x.dziennik.map(w=>({...w,rewizja:1})).reverse()};throw Error('400')}
api.slad=[]
const panel=(w,o={},a=api())=>{const r=new Wezel('div');return {r,p:panelBiegu(r,{el,przycisk,api:a},{wpis:w,...o})}},klik=(r,n)=>r.szukaj(y=>y.t==='button'&&y.v===n)[0].klik()
test('przycisk odpowiada o tym biegu, a każda liczba ma źródło',async()=>{const {r}=panel(wpis,{przebieg:x.przebieg,pokaz(){},odtworz(){}});await klik(r,PYTANIE);assert.match(r.tekst,/10,9\u00a0km|10,9 km/);assert.match(r.tekst,/6 powtórzeń/);assert.match(r.tekst,/Źródło: .+ Sposób: /)})
test('działa bez Wiesława i bez modelu: pyta wyłącznie dziennik i plan',async()=>{api.slad=[];const {r}=panel(wpis,{przebieg:x.przebieg});await klik(r,PYTANIE);assert.deepEqual([...new Set(api.slad)].sort(),['treningi','tydzienPlanu'])})
test('przycisków mapy i powtórki nie ma, gdy ekran ich nie daje; z położeniem prowadzą do właściwej chwili',async()=>{const bez=panel(wpis,{przebieg:x.przebieg});await bez.p.zapytaj('które powtórzenie było najszybsze');assert.equal(bez.r.szukaj(y=>/Pokaż na|Odtwórz/.test(y.v)).length,0);let m=null,t=null;const z=panel(wpis,{przebieg:x.przebieg,pokaz:y=>{m=y},odtworz:y=>{t=y}});await z.p.zapytaj('które powtórzenie było najszybsze');await klik(z.r,'Pokaż na mapie');await klik(z.r,'Odtwórz ten fragment');assert.equal(m.typ,'powtorzenie');assert.equal(t,m.odS);assert.ok(!/"(lat|lon)"/.test(JSON.stringify(m)))})
test('bez położenia nie ma przycisku mapy',async()=>{const y=PRZYKLADY.find(q=>q.prawda.slad===false);const z=zbudujPrzyklad(y),{r,p}=panel({...z.wpis,rewizja:1},{przebieg:z.przebieg,pokaz(){},odtworz(){}},api({treningi:q=>({wpisy:q.id?[{...z.wpis,rewizja:1}]:[]})}));await p.zapytaj('który kilometr był najszybszy');assert.equal(r.szukaj(q=>q.v==='Pokaż na mapie'||q.v==='Odtwórz ten fragment').length,0);assert.equal(r.szukaj(q=>q.v==='Pokaż na wykresie').length>0,true)})
test('bieg poprawiony albo usunięty w innej karcie: panel nie powtarza starej analizy',async()=>{const inny=panel(wpis,{przebieg:x.przebieg},api({treningi:q=>({wpisy:q.id?[{...wpis,rewizja:9}]:[]})}));await klik(inny.r,PYTANIE);assert.doesNotMatch(inny.r.tekst,/6 powtórzeń/);const brak=panel(wpis,{przebieg:x.przebieg},api({treningi:()=>{throw Error('404')}}));await klik(brak.r,PYTANIE);assert.doesNotMatch(brak.r.tekst,/6 powtórzeń/);const siec=panel(wpis,{przebieg:x.przebieg},api({treningi:()=>{throw Error('503')}}));await klik(siec.r,PYTANIE);assert.match(siec.r.tekst,/Nie udało się sprawdzić/)})
test('plik wskazany później: ta sama odpowiedź liczy się od nowa',async()=>{const {r,p}=panel(wpis,{plik(){}});await klik(r,PYTANIE);assert.match(r.tekst,/Otwórz plik tego biegu/);await p.ustawPrzebieg(x.przebieg);assert.match(r.tekst,/6 powtórzeń/);assert.doesNotMatch(r.tekst,/Otwórz plik/)})
test('przebieg zostaje tylko przy tym samym koncie, klubie i roli, najwyżej cztery naraz',async()=>{zapomnijPrzebiegi();const a=api(),p=x.przebieg;await trzymajPrzebieg(a,wpis,p);assert.equal(await trzymanyPrzebieg(a,wpis),p);for(const k of [{org:'bm',konto:'ela',rola:'zawodnik'},{org:'inny',konto:'ania',rola:'zawodnik'},{org:'bm',konto:'ania',rola:'trener'}]){await trzymajPrzebieg(a,wpis,p);assert.equal(await trzymanyPrzebieg(api({kontekst:()=>k}),wpis),null);assert.equal(await trzymanyPrzebieg(a,wpis),null,'po zmianie konta nic nie wraca')}for(let i=0;i<5;i++)await trzymajPrzebieg(a,{dostawca:'fit',id:'n'+i},p);assert.equal(await trzymanyPrzebieg(a,{dostawca:'fit',id:'n0'}),null);assert.equal(await trzymanyPrzebieg(a,{dostawca:'fit',id:'n4'}),p);await trzymajPrzebieg(a,wpis,p);const wylog=api({kontekst:()=>{throw Error('401')}});assert.equal(await trzymanyPrzebieg(wylog,wpis),null)})
test('rodzaj wzięty z planu nie udaje słów osoby, a wpis bez godziny jest po planie z tego dnia',()=>{assert.equal(zWpisu({...wpis,rodzaj:'Interwały',skad:'plan'}).rodzaj,null);assert.equal(zWpisu({...wpis,rodzaj:'Interwały'}).rodzaj,'Interwały');assert.equal(zWpisu({...wpis,utc:null}).utc,Date.parse(wpis.dzien+'T20:00:00Z'))})
test('plan: bierze tylko jednostkę połączoną z tym biegiem, każdą wersję z jej odcinkami',()=>{const od=[{rodzaj:'Interwał',metry:1000,powtorzenia:6,przerwa:200,tempo:235}],t={jednostki:[{id:1,wersja:3,data:wpis.dzien,typ:'Interwały',metry:9000,odcinki:od,wykonanie:{dostawca:wpis.dostawca,id:wpis.id},historia:[{wersja:3,czas:30,data:wpis.dzien,typ:'Interwały',metry:9000,odcinki:od,autor:'trener'},{wersja:2,czas:20,data:wpis.dzien,typ:'Interwały',metry:null,minuty:50,odcinki:[],autor:'zawodnik'}]},{id:2,wersja:1,data:wpis.dzien,typ:'Spokojny bieg',metry:5000}]},w=wersjeZPlanu(t,wpis);assert.deepEqual(w.map(y=>[y.wersja,y.kiedy,y.metry,y.sekundy,y.odcinki.length,y.autor]),[[3,30,9000,null,1,'trener'],[2,20,null,3000,0,'zawodnik']]);assert.deepEqual(wersjeZPlanu(t,{dostawca:'fit',id:'inny'}),[])})
test('dziennik czyta tylko tyle stron, ile trzeba, i mówi, od kiedy ma dane',async()=>{let n=0;const dzien=i=>new Date(Date.parse('2026-10-03')-i*864e5).toISOString().slice(0,10),a=async(t,q)=>{n++;const od=q.od??0;return {wpisy:Array.from({length:10},(_,i)=>({dostawca:'fit',id:String(od+i),dzien:dzien((od+i)*2),utc:1,grupa:'bieg',metry:1,czas:1})),dalej:od+10}};const d=await dziennikDo(a,{},'2026-10-03',100);assert.equal(d.od,dzien(100));assert.ok(d.wpisy.every(w=>w.dzien>=d.od));assert.ok(n<=7,n+' stron');const maly=await dziennikDo(async()=>({wpisy:[{dostawca:'fit',id:'1',dzien:'2020-01-01',utc:1,grupa:'bieg',metry:1,czas:1}]}),{},'2026-10-03');assert.deepEqual([maly.od,maly.wpisy.length],[null,1])})
test('panel nie wkłada danych jako HTML i niczego nie zapisuje w przeglądarce',()=>{const k=readFileSync(new URL('./panel-biegu.mjs',import.meta.url),'utf8');assert.doesNotMatch(k,/innerHTML|insertAdjacent|localStorage|sessionStorage|indexedDB|fetch\(|zapisz[A-Z]/)})
test('tryb zawodów odpowiada z pliku bez dziennika i planu',async()=>{
  const {r}=panel(wpis,{przebieg:x.przebieg,zDziennika:false},null)
  await klik(r,PYTANIE)
  assert.match(r.tekst,/6 powtórzeń/)
  assert.doesNotMatch(r.tekst,/Czy robię postępy|Czy wykonałem plan/)
})
// ── Trener ──
const uTrenera=(w,o,a)=>{const r=new Wezel('div');return {r,p:panelBiegu(r,{el,przycisk,api:a,zakres:{cel:'ania'}},{wpis:w,...o})}}
const PYTANIA_TRENERA=[PYTANIE,'Jakie było tętno?','Czy był dryf tętna?','Czy na podbiegach trzymał wysiłek?','Jakie były przerwy?','Jak wyglądały powtórzenia?','Czy ostatnie powtórzenia były słabsze?','Czy plan został wykonany?','Czy są postępy?','Czy bieg był równy?','Gdzie uciekło najwięcej czasu?','Co poszło lepiej niż poprzednio?','Najważniejsze','Jaki to był trening?']
test('trener pyta serwer tylko o swojego zawodnika, a każde polecenie ma cel',async()=>{
  const q=[],zwykle=api(),a=async(t,x)=>{q.push([t,x]);return zwykle(t,x)},{p}=uTrenera(wpis,{przebieg:x.przebieg},a)
  for(const y of PYTANIA_TRENERA)await p.zapytaj(y)
  assert.ok(q.length>5);assert.ok(q.every(([t,y])=>['treningi','tydzienPlanu'].includes(t)&&y.cel==='ania'),JSON.stringify(q.find(([,y])=>y?.cel!=='ania')))
})
test('trener nie dostaje żadnej liczby z tętna, także z otwartego pliku, a zawodnik dostaje ją nadal',async()=>{
  let sprawdzone=0
  for(const id of Object.keys(X)){const y=X[id],{wersja,klucz:_k,...w}=y.wpis,wp={...w,rewizja:wersja},a=api({treningi:q=>({wpisy:q.id?[wp]:(y.dziennik??[]).map(z=>({...z,rewizja:1}))})}),t=uTrenera(wp,{przebieg:y.przebieg},a)
    for(const z of PYTANIA_TRENERA){await t.p.zapytaj(z);assert.doesNotMatch(t.r.tekst,/\d[\s\u00a0]*(ud\.?\/min|uderze)/,id+': '+z);sprawdzone++}}
  assert.equal(sprawdzone,12*PYTANIA_TRENERA.length)
  const z=panel(wpis,{przebieg:x.przebieg});await z.p.zapytaj('Jakie było tętno?');assert.match(z.r.tekst,/\d[\s\u00a0]*(ud\.?\/min|uderze)/)
})
test('trener nie czyta zwrotów do zawodnika',async()=>{
  for(const id of Object.keys(X)){const y=X[id],{wersja,klucz:_k,...w}=y.wpis,wp={...w,rewizja:wersja}
    for(const przebieg of [y.przebieg,null]){const t=uTrenera(wp,{przebieg},api({treningi:q=>({wpisy:q.id?[wp]:(y.dziennik??[]).map(z=>({...z,rewizja:1}))})}))
      for(const z of [...PYTANIA_TRENERA,'Czy byłem już na tej trasie?','W jakiej strefie?']){await t.p.zapytaj(z);assert.doesNotMatch(t.r.tekst,/Tw(ój|oj)|moje|wykonałem|robię|biegłem równo/,id+': '+z+' '+t.r.tekst.slice(0,300))}}}
  assert.equal(dlaTrenera('10,9 km'),'10,9 km')
})
test('zawodnik cofa zgodę przy otwartym panelu: następne pytanie nie pokazuje żadnej liczby',async()=>{
  let zgoda=true;const zwykle=api(),a=async(t,q)=>{if(!zgoda)throw Error('403');return zwykle(t,q)},{r,p}=uTrenera(wpis,{},a)
  await p.zapytaj(PYTANIE);assert.match(r.tekst,/10,9/);zgoda=false;await p.zapytaj('Czy są postępy?');assert.match(r.tekst,/nie udostępnia Ci już/);assert.doesNotMatch(r.tekst,/10,9|\d:\d\d/)
})
test('bez zgody na plan trener widzi bieg, ale nic o planie',async()=>{
  const {r,p}=uTrenera(wpis,{przebieg:x.przebieg},api({tydzienPlanu:()=>{throw Error('403')}}));await p.zapytaj('Czy plan został wykonany?');assert.doesNotMatch(r.tekst,/Plan miał/);await p.zapytaj(PYTANIE);assert.match(r.tekst,/6 powtórzeń/)
})
