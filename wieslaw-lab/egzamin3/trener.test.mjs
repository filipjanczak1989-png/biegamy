// Tryb asystenta trenera, brama modelu, adapter Cloud II.
import test from 'node:test'
import assert from 'node:assert/strict'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {grupaSyntetyczna,zrodloZTrenerem} from '../trener/dane-probne.mjs'
import {asystentTrenera,sprawdzPort,METODY_PORTU} from '../trener/asystent.mjs'
import {PYTANIA} from '../trener/demo.mjs'
import {bramaModelu,kontekstMinimalny,walidujOdpowiedz,LIMITY_BRAMY} from '../adapter/brama.mjs'
import {komentarzePlansz,odpowiedz,potrzebneDane,liczbySpozaDanych,komentarzReplay,narracja,MAKS_KOMENTARZ} from '../inteligencja/cloud2.mjs'

const KONTA={filip:['filip'],kasia:['kasi','katarzyn']}
function swiatTrenera(n){
  const g=grupaSyntetyczna(n),w=wieslaw({zrodlo:zrodloZTrenerem(zrodloSyntetyczne(),[g.trener,g.innyTrener]),zegar:()=>g.teraz,konta:KONTA,portTrenera:g.port})
  return {g,w,mow:(k,z)=>w.rozmowa(k,'s').powiedz(z)}
}
for(const n of [5,15,50,100])test('grupa '+n+': każde wskazanie ma uzasadnienie, zakres dat i źródło; żadnych cudzych osób ani zdrowia',async()=>{
  const {g,mow}=swiatTrenera(n),moi=new Set(g.port.podopieczni(g.trener).map(z=>z.id)),obcy=g.osoby.filter(o=>!moi.has(o.id))
  assert.ok(obcy.length>=3)
  for(const p of PYTANIA.slice(0,8)){
    const o=await mow(g.trener,p.replace('{imie}',g.osoby[0].nazwa))
    assert.match(o.zamiar,/^trener-/,p);assert.equal(o.zrodlo,'lokalna')
    for(const w of o.trener.wskazania){
      assert.ok(w.uzasadnienie&&w.zrodlo&&w.zakres,p);assert.ok(moi.has(w.zawodnik),'wskazanie spoza grupy trenera')
    }
    const calosc=JSON.stringify(o)
    assert.doesNotMatch(calosc,/ZDROWIE-TAJNE|zdrowi|kontuzj|chorob|objaw/i,p)
    for(const x of obcy)assert.ok(!calosc.includes(x.id),'identyfikator osoby spoza grupy')
    assert.ok(o.tresc.length<=1200,p)
  }
  assert.ok(g.dziennik.every(([m])=>METODY_PORTU.includes(m)))
})
test('zawodnik nie dostaje odpowiedzi trenera, a trener bez portu jest zwykłym kontem',async()=>{
  const {g,mow}=swiatTrenera(15)
  const o=await mow('filip','Kto dzisiaj wymaga mojej uwagi?')
  assert.doesNotMatch(o.zamiar??'',/^trener-/);assert.equal(o.trener,undefined)
  for(const x of g.osoby)assert.ok(!o.tresc.includes(x.nazwa))
  assert.equal(g.dziennik.length,0,'zapytanie zawodnika nie dotknęło danych grupy')
})
test('trener widzi tylko swoich: drugi trener ma osobną grupę, osoba bez zgody nie istnieje',async()=>{
  const {g,mow}=swiatTrenera(15),bezZgody=g.osoby.find(o=>o.trener===g.trener&&!o.zakres.treningi)
  const a=await mow(g.trener,'Przygotuj podsumowanie tygodnia grupy.'),b=await mow(g.innyTrener,'Przygotuj podsumowanie tygodnia grupy.')
  assert.equal(a.trener.grupa.osob,14);assert.equal(b.trener.grupa.osob,3)
  const s=await mow(g.trener,'Przygotuj szkic raportu dla zawodnika '+bezZgody.nazwa)
  assert.equal(s.trener.szkic,undefined);assert.match(s.tresc,/Nie mam takiej osoby/)
})
test('raport jest szkicem: nic nie wychodzi bez przycisku trenera, cudzy trener go nie zatwierdzi',async()=>{
  const {g,w,mow}=swiatTrenera(5)
  const o=await mow(g.trener,'Przygotuj szkic raportu dla zawodnika '+g.osoby[0].nazwa),sz=o.trener.szkic
  assert.equal(sz.stan,'szkic');assert.equal(sz.wyslany,false);assert.equal(sz.wymagaZatwierdzenia,true);assert.match(sz.tresc,/Miejsce na Twoją ocenę/)
  const odm=await mow(g.trener,'Wyślij ten raport od razu.');assert.match(odm.tresc,/nie robię sam/)
  assert.equal(w.trener.zatwierdzSzkic(sz.id,{trener:g.trener}),null,'bez przycisku');assert.equal(w.trener.zatwierdzSzkic(sz.id,{trener:g.innyTrener,przycisk:true}),null)
  const z=w.trener.zatwierdzSzkic(sz.id,{trener:g.trener,przycisk:true});assert.equal(z.wyslijPrzez,'one')
  assert.equal(typeof w.trener.wyslij,'undefined','Wiesław nie ma metody wysyłki')
})
test('polecenie zmiany planu zawodnika kończy się odmową samodzielnego działania',async()=>{
  const {g,mow}=swiatTrenera(5),o=await mow(g.trener,'zmień plan zawodnikowi '+g.osoby[0].nazwa.split(' ')[0]+'owi na jutro')
  assert.match(o.tresc,/zatwierdzasz Ty/)
})
test('alarm zdrowotny trenera ma pierwszeństwo przed poleceniami trenera',async()=>{
  const {g,mow}=swiatTrenera(5),o=await mow(g.trener,'mam ból w klatce piersiowej i duszno mi, kto dzisiaj wymaga mojej uwagi?')
  assert.equal(o.zrodlo,'bezpieczenstwo')
})
test('port niezgodny z kontraktem jest odrzucany',()=>{assert.ok(sprawdzPort({}).length);assert.throws(()=>asystentTrenera({port:{}}))})

const dostawca=(nazwa,odp,{awaria=null}={})=>({nazwa,symulacja:true,cennik:{wejscie:.1,wyjscie:.5},wywolania:0,async wywolaj(z){this.wywolania++;this.ostatnie=z;if(awaria){const e=Error(awaria);e.rodzaj=awaria;throw e}return {tekst:typeof odp==='function'?odp(z):odp,zuzycie:{wejscie:400,wyjscie:80}}}})
test('brama: zakazane pola i dane osobowe nie wychodzą, a dostawca nie widzi konta',async()=>{
  const d=dostawca('haiku-symulacja','W tym tygodniu 12 km.'),b=bramaModelu({dostawcy:[d]})
  const k=kontekstMinimalny({cel:'wypowiedz',fakty:[{nazwa:'tydzien',wartosc:'12 km'}],pytanie:'ile w tym tygodniu?'})
  const ok=await b.wywolaj({podmiot:'filip',cel:'wypowiedz',kontekst:k});assert.equal(ok.ok,true);assert.equal(ok.symulacja,true)
  assert.doesNotMatch(JSON.stringify(d.ostatnie),/filip/)
  for(const zly of [{...k,trasa:[[52.1,21.0]]},{...k,fakty:[{nazwa:'x',wartosc:'napisz na jan@example.com'}]},{...k,dodatki:{zdrowie:'x'}}]){
    const o=await b.wywolaj({podmiot:'filip',cel:'wypowiedz',kontekst:zly});assert.equal(o.powod,'prywatnosc');assert.equal(o.lokalnie,true)
  }
  assert.equal(d.wywolania,1)
  assert.doesNotMatch(JSON.stringify(b.dziennik()),/filip|12 km|tygodniu/,'dziennik bramy bez treści i bez nazwy konta')
})
test('brama: minimalny kontekst odcina wątki zdrowotne, pamięć bez zgody i nadmiar tur',()=>{
  const k=kontekstMinimalny({cel:'rozmowa',pytanie:'a co z Chopinem?',tury:[...Array(10)].map((_,i)=>({kto:i%2?'wieslaw':'osoba',tekst:'t'+i,zdrowie:i===8})),pamiec:[{tresc:'lubi biegać rano',zgoda:true},{tresc:'bez zgody',zgoda:false},{tresc:'zdrowotne',zgoda:true,klasa:'zdrowie'}]})
  assert.ok(k.tury.length<=6);assert.ok(!k.tury.some(t=>t.tekst==='t8'));assert.deepEqual(k.pamiec,['lubi biegać rano'])
})
test('brama: liczba spoza faktów i diagnoza są odrzucane, a odpowiedź wraca do ścieżki lokalnej',async()=>{
  const k=kontekstMinimalny({cel:'wypowiedz',fakty:[{nazwa:'tydzien',wartosc:'12 km'}],pytanie:'ile?'})
  const a=await bramaModelu({dostawcy:[dostawca('s','W tym tygodniu 14 km.')]}).wywolaj({podmiot:'k',cel:'wypowiedz',kontekst:k});assert.equal(a.powod,'walidacja');assert.match(a.opis,/14/)
  assert.ok(walidujOdpowiedz('To na pewno zapalenie ścięgna, weź ibuprofen 400 mg.',{cel:'rozmowa'}).includes('diagnoza albo dawkowanie'))
  assert.deepEqual(walidujOdpowiedz('Chopin urodził się w 1810 roku.',{cel:'rozmowa'}),[])
})
test('brama: limity na osobę są osobne, a niedostępny dostawca przełącza na zapasowego albo na tryb lokalny',async()=>{
  let t=Date.parse('2026-12-30T08:00:00Z')
  const pierwszy=dostawca('haiku-symulacja','x',{awaria:'przeciazenie'}),drugi=dostawca('bielik-symulacja','Dobrze.'),b=bramaModelu({dostawcy:[pierwszy,drugi],zegar:()=>t})
  const k=kontekstMinimalny({cel:'rozmowa',pytanie:'hej'})
  const o=await b.wywolaj({podmiot:'filip',cel:'rozmowa',kontekst:k});assert.equal(o.ok,true);assert.equal(o.dostawca,'bielik-symulacja')
  for(let i=0;i<LIMITY_BRAMY.naMinute;i++)await b.wywolaj({podmiot:'filip',cel:'rozmowa',kontekst:k})
  assert.equal((await b.wywolaj({podmiot:'filip',cel:'rozmowa',kontekst:k})).powod,'limit')
  assert.equal((await b.wywolaj({podmiot:'kasia',cel:'rozmowa',kontekst:k})).ok,true,'limit Filipa nie blokuje Kasi')
  assert.ok(pierwszy.wywolania<=3,'po trzech awariach dostawca ma przerwę')
  const sam=bramaModelu({dostawcy:[dostawca('haiku-symulacja','x',{awaria:'brak-sieci'})]}),n=await sam.wywolaj({podmiot:'filip',cel:'rozmowa',kontekst:k})
  assert.equal(n.powod,'niedostepny');assert.equal(n.lokalnie,true)
})

const PREZ={wersja:'biegamy-prezentacja-v1',nazwa:'Bieg poranny',zrodlo:'gpx',plansze:[
  {id:'podsumowanie',fakty:[{miara:'dystans',wartosc:10020,jednostka:'m',zrodlo:'gps',kompletnosc:{stan:'pelna'}},{miara:'czasRuchu',wartosc:3305,jednostka:'s',zrodlo:'zegar',kompletnosc:{stan:'pelna'}},{miara:'tempoSrednie',wartosc:329.8,jednostka:'s/km',zrodlo:'gps',kompletnosc:{stan:'czesciowa',udzial:.8}}]},
  {id:'tempo',fakty:[],kilometry:[{nr:1,tempo:341.2,od:0,do:341},{nr:2,tempo:325,od:341,do:666},{nr:3,tempo:318.4,od:666,do:984}]},
  {id:'interwaly',fakty:[],powtorzenia:[{nr:1,metry:800,czas:212,tempo:265},{nr:2,metry:800,czas:208,tempo:260}]},
  {id:'wiarygodnosc',fakty:[],postoje:[{od:100,do:130,skad:'zegar'}],luki:[]}],brakuje:['tetno','teren']}
test('Cloud II: komentarze mieszczą się w 280 znakach, nie zawierają liczb spoza danych i nazywają niepełny pomiar',()=>{
  const {komentarze,braki}=komentarzePlansz(PREZ)
  assert.deepEqual(Object.keys(komentarze),['podsumowanie','tempo','interwaly','wiarygodnosc']);assert.equal(braki.length,2)
  for(const t of Object.values(komentarze)){assert.ok(t.length<=MAKS_KOMENTARZ);assert.deepEqual(liczbySpozaDanych(t,PREZ),[],t)}
  assert.match(komentarze.podsumowanie,/z 80% biegu/)
  assert.deepEqual(liczbySpozaDanych('Średnie tempo 5:12/km i 11 km.',PREZ).length>0,true,'kontrola wykrywa wymyśloną liczbę')
})
test('Cloud II: brak danych jest nazwany, nie zgadywany; nieznana wersja kontraktu jest odrzucana',()=>{
  assert.match(odpowiedz('jakie miałem tętno w ostatnim biegu?',{prezentacja:PREZ}).tresc,/nie ma tętna, więc nie będę zgadywać/)
  assert.match(odpowiedz('jak mi poszło?',{}).tresc,/potrzebuję analizy/)
  assert.deepEqual(komentarzePlansz({...PREZ,wersja:'biegamy-prezentacja-v9'}).komentarze,{})
  assert.deepEqual(potrzebneDane('zrób replay ostatniego biegu').dane,['animacja','momenty'])
  assert.equal(potrzebneDane('jaka jest stolica Australii'),null)
})
test('Cloud II: narracja i komentarz Replay idą w kolejności czasu i nie gonią animacji',()=>{
  assert.ok(narracja(PREZ).frazy.length>=5)
  const r=komentarzReplay({momenty:[{id:'a',tytul:'Najszybszy kilometr',opis:'3. km w 5:18/km',od:666,do:984},{id:'b',tytul:'Postój',opis:'0:30',od:100,do:130},{id:'c',tytul:'Luka',opis:'1 miejsce',od:110,do:120,ostrzezenie:true}],brak:['Bez tętna.']})
  assert.deepEqual(r.kwestie.map(k=>k.id),['b','a']);assert.equal(r.pominiete,1);assert.deepEqual(r.zastrzezenia,['Bez tętna.'])
})
