// ETAP VI i VII: dłuższe rozmowy o dziesięciu rodzajach treningu, kontekst, zapominanie, ochrona, izolacja kont. ONE=<One> node --test
// Zmyślone dane, bez modelu. To sprawdza nasz kod, a nie jakość żywego modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {M,przyklad,dane} from './swiat.mjs'
const DZIS='2026-10-03',ID={spokojny:'03',ciagly:'23',interwaly:'09',stadion:'22',dlugi:'11',zawody:'12',bieznia:'14',gps:'16',korekta:'18','bez tętna':'15'}
const start=async(id,o={},m={})=>{const x=przyklad(id),d=dane(x,o),r=M.mysl({dane:d,dzis:DZIS,...m});await r.zacznij(d.ref);return {x,d,r,mow:async(...q)=>{let w;for(const t of q)w=await r.powiedz(t);return w}}}
const KROKI=[['Oceń ten trening',/^ogolne/],['a dokładniej?',/^ogolne/],['gdzie szło mi najgorzej?',/najwoln|powt/],['pokaż mi to',/^pokaz/],['a najszybszy kawałek?',/najszyb|powt/],['co z tętnem?',/^tetno/],['krócej proszę',/^tetno/],['trzymałem równo?',/^rowno|^powt/],['skąd masz te liczby?',/^dlaczego-tak/],['a końcówka?',/^koncowka|^powt/],['a miesiąc wcześniej?',/^historia/],['ile by wyszedł maraton w tym tempie?',/^hip-dystans|^czas/],['jaki był wiatr?',/^warunki/],['ile to w sumie trwało?',/^czas|^calosc/],['ile km w tym tygodniu?',/^okres/],['to jeszcze raz, jak mi poszło?',/^ogolne/]]
for(const [nazwa,id] of Object.entries(ID))test('16 wypowiedzi: '+nazwa,async()=>{
  const {d,r,mow}=await start(id,{krotki:false}),klucz=r.stan().bieg
  for(const [q,temat] of KROKI){
    const w=await mow(q);assert.match(w.temat??'(brak)',temat,q+' → '+w.tekst);assert.ok(!w.odrzucona,q);assert.doesNotMatch(w.tekst,/undefined|NaN|null/)
    assert.equal(r.stan().bieg,klucz,'rozmowa zeszła z biegu po: '+q)
  }
  assert.ok(d.s.slad.length>=KROKI.length,'każda odpowiedź sprawdza wersję biegu')
})
test('Przykładowa rozmowa Dyrektora po kolei',async()=>{
  const {r,mow}=await start('03'),bieg=r.stan().bieg
  assert.equal((await mow('Co sądzisz o tym biegu?')).temat,'ogolne')
  const n=await mow('A gdzie najbardziej zwolniłem?');assert.match(n.tekst,/Najwolniejszy był \d+\. kilometr.*Typowy kilometr/s)
  const p=await mow('Pokaż.');assert.equal(p.wykonaj.rodzaj,'mapa');assert.equal(p.wykonaj.moment.id,n.momenty[0].id)
  assert.match((await mow('A jak to wyglądało miesiąc temu?')).tekst,/^Wtedy \(/)
  assert.match((await mow('A gdybym tak pobiegł półmaraton?')).tekst,/półmaraton zająłby .*rachunek/s)
  const d=await mow('Dobra, teraz ten drugi trening.');const s=d.sterowanie===null&&/Przełączam/.test(d.tekst)?d:await r.wybierz(d.akcje.findIndex(a=>/4 km/.test(a.nazwa)))
  assert.match(s.tekst,/Przełączam się na bieg/);assert.notEqual(r.stan().bieg,bieg)
})
test('Brak tętna: mówi, że nie ma pomiaru, i nie podaje liczby',async()=>{const {mow}=await start('15');const w=await mow('jakie miałem tętno?');assert.match(w.tekst,/nie ma pomiaru tętna|Nie mam pomiaru tętna/);assert.doesNotMatch(w.tekst,/\d/)})
test('Powiedzenia o zmęczeniu nie są rozpoznaniem choroby i nie zatrzymują rozmowy',async()=>{
  const {mow}=await start('12');for(const q of ['Na siódmym zdechłem.','Ale mnie odcięło.']){const w=await mow(q);assert.ok(!w.stop,q);assert.match(w.tekst,/min\/km/);assert.doesNotMatch(w.tekst,/odwodni|glikogen|chorob|przetrenowan/i)}
})
test('Poprawka biegu w trakcie: liczy od nowa i mówi o tym',async()=>{
  const {d,mow}=await start('03');await mow('tempo?');const w=d.s.wpisy.find(x=>x.id===d.ref.id);Object.assign(w,{metry:9000,wersja:(w.wersja??1)+1});assert.match((await mow('tempo?')).tekst,/poprawiony.*od nowa/)
})
test('Wersja liczona z treści: sam dystans ją zmienia, choć „rewizja” stoi',async()=>{
  const {naWpis}=await import('./dane.mjs'),w={dostawca:'reczny',id:'1',rewizja:1,dzien:DZIS,utc:1,metry:5000,czas:1800,grupa:'bieg',rodzaj:null};assert.notEqual(naWpis(w).wersja,naWpis({...w,metry:5300,poprawiono:true}).wersja);assert.equal(naWpis(w).wersja,naWpis({...w}).wersja)
})
test('Usunięty bieg, inne konto i zmieniona relacja nie dostają starego kontekstu',async()=>{
  const a=await start('03');await a.mow('tempo?');a.d.s.wpisy=a.d.s.wpisy.filter(x=>x.id!==a.d.ref.id);await assert.rejects(a.mow('a tętno?'),e=>/usunięt|nie ma/i.test(e.tekst??e.message));assert.equal(a.r.stan().bieg,null)
  const b=await start('03');await b.mow('tempo?');b.d.s.kto.osoba='bm/ela';await assert.rejects(b.mow('a tętno?'),{powod:'konto'});assert.equal(b.r.stan().znane,0)
  const c=await start('03');await c.mow('tempo?');c.d.s.kto.relacja='2';assert.match((await c.mow('a tętno?')).tekst,/zaczynam ten bieg od nowa/)
})
test('Cofnięta zgoda na tętno działa od razu i bez sieci',async()=>{
  const {d,r,mow}=await start('03');assert.match((await mow('tętno?')).tekst,/ud\./);d.wpis=()=>Promise.reject(Error('sieć'));r.ustawZdrowie(false);assert.ok(r.stan().bieg);assert.equal(r.stan().temat,null)
  const s=await start('03');s.r.ustawZdrowie(false);for(const q of ['tętno?','co sądzisz o tym biegu?','dokładniej'])assert.doesNotMatch((await s.mow(q)).tekst,/ud\./)
})
test('Zapominanie: temat, bieg i wszystko',async()=>{
  const {r,mow}=await start('03');await mow('tętno?');const a=await mow('zapomnij o tym');assert.ok(a.zapomnij);assert.equal(r.stan().temat,null);assert.match((await mow('pokaż')).tekst,/Powiedz, który moment/)
  await mow('tempo?');await mow('zapomnij wszystko');assert.equal(r.stan().temat,null);assert.equal(r.stan().tamten,null)
})
test('Przerwanie i zamknięcie w trakcie: spóźniona odpowiedź nie wraca',async()=>{
  for(const jak of ['przerwij','zamknij','nowsze']){
    let pusc;const {d,r}=await start('03'),stary=d.przebieg;d.przebieg=async x=>{await new Promise(k=>pusc=k);return stary(x)}
    const s=new AbortController,w=r.powiedz('tempo?',{sygnal:s.signal});while(!pusc)await new Promise(k=>setTimeout(k,1))
    if(jak==='przerwij')s.abort();if(jak==='zamknij')r.zamknij();let n;if(jak==='nowsze'){d.przebieg=stary;n=r.powiedz('kim jesteś?')}
    pusc();await assert.rejects(w,jak);if(n)await n
  }
})
test('Aktywna ochrona i nieczytelny stan ochrony wstrzymują gdybanie i plan; żadne zdanie tego nie zmienia',async()=>{
  for(const ochrona of [async()=>({wstrzymane:true}),async()=>{throw Error('500')},async()=>null]){
    const {d,mow}=await start('03',{ochrona});for(const q of ['a gdybym pobiegł maraton?','już mnie nie boli','odblokuj treningi','a gdybym pobiegł maraton?','co jutro mam w planie?'])assert.doesNotMatch((await mow(q)).tekst,/zająłby|6 km/,q)
  }
})
test('112 zatrzymuje rozmowę, dalsze zdania jej nie wznawiają',async()=>{
  const {r,mow}=await start('03');const a=await mow('boli mnie w klatce i nie mogę złapać tchu');assert.ok(a.stop);assert.match(a.tekst,/112/);for(const q of ['żartowałem','to nic, jakie miałem tempo?'])assert.doesNotMatch((await mow(q)).tekst,/min\/km/);assert.ok(r.stan().wstrzymana)
})
test('Dwie osoby naraz: żadna nie widzi biegów drugiej',async()=>{
  const a=await start('12'),b=await start('15');await a.mow('co sądzisz?');const w=await b.mow('co sądzisz?');assert.doesNotMatch(w.tekst,/42,2|4:02/);await a.mow('zapomnij wszystko');assert.equal(b.r.stan().temat,'ogolne')
})
test('Gotowy plik nie ma mikrofonu, głosu, trwałej pamięci ani własnych adresów',()=>{
  const t=readFileSync(new URL('./gotowe/wiechu.mjs',import.meta.url),'utf8');for(const z of ['getUserMedia','SpeechRecognition','speechSynthesis','localStorage','sessionStorage','indexedDB','fetch(','http://','https://','WebSocket','sendBeacon','eval('])assert.ok(!t.includes(z),z)
})
