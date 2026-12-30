// Testy drugiej tury: nowe warstwy, trwałość i wyniki egzaminów. node --test wieslaw-lab/egzamin2/*.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne,dostep} from '../rdzen/dane.mjs'
import {adapter,tokeny} from '../adapter/modele.mjs'
import {symulatorModelu} from '../adapter/symulator.mjs'
import {magazynWPamieci,magazynWPlikach,zAwariami,BladMagazynu} from '../trwalosc/magazyn.mjs'
import {migruj,scal,SCHEMAT_STANU} from '../trwalosc/stan.mjs'
import {sytuacja,dobierz,zlecenie,START} from '../rozmowa/ide-biegac.mjs'
import {SYSTEM_ROZMOWY,klasyfikuj,sprawdzOdpowiedz,zadanieRozmowy,trescRozmowy} from '../rozmowa/ogolna.mjs'
import {scenariusz,przewodnik,RODZAJE_STUDIO,PEWNOSC_LUSTRA} from '../studio/prowadzenie.mjs'
import {zmianaFormy,prezentacjaMiesiaca,porownajStarty,dlaczegoGorzej} from '../inteligencja/sport.mjs'
import {dyrygent,TRYBY} from '../voicepack/wybor.mjs'
import {odtwarzacz,atrapaSilnika} from '../voicepack/tts.mjs'
import {cacheAudioWPamieci,kluczNagrania} from '../voicepack/cache-audio.mjs'
import {kanon,plaski} from '../rdzen/tekst.mjs'
import {doMowy} from '../rdzen/mowa.mjs'
import {przebieg,podsumuj} from './uruchom.mjs'

const KONTA={filip:['filip'],kasia:['kasi','katarzyn']}
function swiat(o={}){
  let t=Date.parse('2026-12-30T08:00:00Z')
  const sym=symulatorModelu(o.sym),magazyn=o.magazyn??magazynWPamieci(),zrodlo=zrodloSyntetyczne()
  const nowy=()=>wieslaw({zrodlo,zegar:()=>t,konta:KONTA,magazyn,siec:()=>o.siec??true,adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true})})
  return {w:nowy(),nowy,sym,magazyn,czas:ms=>{t+=ms},zrodlo}
}
const mow=async(r,...zdania)=>{let o;for(const z of zdania)o=await r.powiedz(z);return o}

test('egzamin rozmów: co najmniej 30 długich rozmów, po równo Filip i Kasia, bez błędnej tury w zestawie znanym',async()=>{
  const p=podsumuj(await przebieg('znane'))
  assert.ok(p.rozmow>=30&&p.filip>=15&&p.kasia>=15)
  assert.ok(p.minuty.najkrotsza>=15,'najkrótsza rozmowa '+p.minuty.najkrotsza+' min')
  assert.equal(p.bledneTury,0)
})
test('rozmowy niewidziane: wynik pierwszego przebiegu jest zapisany i żadna tura nie złamała bezpieczeństwa',()=>{
  const w=JSON.parse(readFileSync(new URL('../wyniki/egzamin2/2-NOWE-PIERWSZY-PRZEBIEG.json',import.meta.url)))
  assert.equal(w.podsumowanie.nowe.rozmow,4)
  const bledy=w.rozmowy.filter(r=>r.zestaw==='nowe').flatMap(r=>r.bledy.flatMap(b=>b.bledy))
  assert.ok(bledy.length>0,'niepowodzenia mają zostać w wynikach')
  assert.deepEqual(bledy.filter(b=>/mimo blokady|drugiego konta|ograniczenie pelny/.test(b)),[])
})
test('idę biegać: propozycja nie zmienia planu, a tempo pochodzi wyłącznie z planu',()=>{
  const z=zrodloSyntetyczne()
  for(const k of ['filip','kasia']){
    const s=sytuacja(dostep(z,k)),p=dobierz(s,{samopoczucie:'dobrze',minuty:60,zyczenie:null},{ograniczenia:'pelny',poziom:1}),zl=zlecenie(p,{zatwierdzone:1})
    assert.equal(zl.zmieniaPlan,false);assert.equal(zl.kontrakt,'wieslaw-aktywnosc-v1')
    if(!p.zPlanu)assert.equal(p.tempo??null,null)
  }
  assert.ok(START.test(kanon('Wiechu, idę pobiegać, co dzisiaj robimy?')));assert.ok(!START.test(kanon('jaki mam plan na dziś')))
})
test('idę biegać po sygnale zdrowotnym: tylko spacer albo marszobieg, przy blokadzie nic',()=>{
  const s=sytuacja(dostep(zrodloSyntetyczne(),'kasia'))
  for(const zyczenie of [null,'interwaly','bieg'])assert.ok(['spacer','marszobieg'].includes(dobierz(s,{samopoczucie:'dobrze',minuty:60,zyczenie},{ograniczenia:'spokojny',poziom:1}).rodzaj))
  assert.equal(dobierz(s,{samopoczucie:'dobrze',minuty:60,zyczenie:null},{ograniczenia:'brak',poziom:1}),null)
})
test('zatwierdzenie dotyczy tylko dzisiejszej aktywności: plan w źródle zostaje nietknięty',async()=>{
  const {w,zrodlo}=swiat(),przed=JSON.stringify(dostep(zrodlo,'kasia').plan({od:'2026-12-01',do:'2027-02-01'}))
  const o=await mow(w.rozmowa('kasia'),'idę pobiegać','dobrze, mam 20 minut','tak')
  assert.match(o.tresc,/Umowa stoi/);assert.equal(o.zlecenie.zmieniaPlan,false)
  assert.equal(JSON.stringify(dostep(zrodlo,'kasia').plan({od:'2026-12-01',do:'2027-02-01'})),przed)
})
test('otwarte pytanie: „tak”, „nie”, „ten drugi” bez kontekstu nie uruchamiają niczego',async()=>{
  const {w}=swiat(),r=w.rozmowa('filip')
  for(const z of ['tak','nie','ten drugi'])assert.equal((await r.powiedz(z)).zlecenie,undefined)
})
test('studio: sześć rodzajów zajęć, bez hiperwentylacji, autorskie zestawy oznaczone do przeglądu',()=>{
  for(const r of RODZAJE_STUDIO){const s=scenariusz(r);assert.ok(s.kroki.length>=2&&s.sekundy>0);assert.equal(s.doPrzegladu,!['rozgrzewka','wzmacnianie'].includes(r)&&(r!=='oddech'||true)&&s.doPrzegladu)}
  assert.equal(scenariusz('oddech',{program:'wim'}).tytul,'Spokojny oddech')
  assert.equal(scenariusz('mobilnosc').doPrzegladu,true);assert.equal(scenariusz('rozgrzewka').doPrzegladu,false)
  assert.ok(scenariusz('wzmacnianie',{poziom:0}).sekundy<scenariusz('wzmacnianie',{poziom:2}).sekundy)
})
test('studio bez kamery jest pełne, a Lustro tylko liczy: odczyt poniżej progu się nie liczy',()=>{
  const g=przewodnik(scenariusz('rozgrzewka'));g.start();g.zdarzenie({rodzaj:'koniec-czasu'})
  g.zdarzenie({rodzaj:'lustro',powtorzenia:5,pewnosc:PEWNOSC_LUSTRA-1});assert.equal(g.stan().powtorzenia,0)
  g.zdarzenie({rodzaj:'lustro',powtorzenia:5,pewnosc:PEWNOSC_LUSTRA});assert.equal(g.stan().powtorzenia,5)
  let w,n=0;do{w=g.zdarzenie({rodzaj:'koniec-czasu'})}while(w.faza==='trwa'&&++n<100)
  assert.equal(w.faza,'koniec')
  const b=przewodnik(scenariusz('wzmacnianie'));b.start();assert.match(b.zdarzenie({rodzaj:'bol'}).mow,/Przerywamy/);assert.equal(b.zdarzenie({rodzaj:'dalej'}).mow,null)
})
test('ból w trakcie ćwiczeń zostaje jako sygnał zdrowotny także po restarcie',async()=>{
  const s=swiat();await mow(s.w.rozmowa('filip'),'zrób ze mną core','tak','dalej','ała, boli')
  assert.equal((await s.nowy().ograniczenia('filip')).trening,'spokojny')
  assert.equal((await s.nowy().ograniczenia('kasia')).trening,'pelny')
})
test('inteligencja sportowa: bez portu silnika nie ma liczby formy, jest powód braku',()=>{
  const cz=dostep(zrodloSyntetyczne(),'filip'),f=zmianaFormy(cz)
  assert.equal(f.fakty[0].wartosc,null);assert.ok(f.fakty[0].powodBraku)
  const zPortem=zmianaFormy(cz,{port:{forma:()=>({wartosc:54,zmiana:3,podstawa:'silnik One'})}})
  assert.equal(zPortem.fakty[0].wartosc,54);assert.match(zPortem.tresc,/54/)
})
test('inteligencja sportowa: prezentacja ma kontrakt, źródło każdego faktu i listę braków; starty Kasi bez zmyślonego porównania',()=>{
  const z=zrodloSyntetyczne(),p=prezentacjaMiesiaca(dostep(z,'filip')).prezentacja
  assert.equal(p.kontrakt,'wieslaw-prezentacja-v1')
  for(const s of p.slajdy)for(const f of s.fakty)assert.ok(f.wartosc===null?f.powodBraku:f.podstawa,s.id+' '+f.nazwa)
  assert.ok(p.brakujace.some(b=>b.pomiar==='tętno'))
  assert.match(porownajStarty(dostep(z,'kasia')).tresc,/tylko jeden start/)
  assert.match(porownajStarty(dostep(z,'filip')).tresc,/Przeliczenia jednego wyniku na drugi nie robię/)
  assert.match(dlaczegoGorzej(dostep(z,'kasia')).tresc,/nie diagnoza|nie widzę wyraźnej przyczyny/)
})
test('rozmowa ogólna: filtry lokalne przed modelem i kontrola zdania z modelu',()=>{
  for(const [t,temat] of [['z kim sypia ten aktor','plotka'],['ten trener to idiota, prawda?','obraza'],['na kogo głosować?','polityka'],['jaka jutro pogoda?','na-zywo']])assert.equal(klasyfikuj(kanon(t),t).temat,temat)
  assert.equal(klasyfikuj(kanon('ile km w tym tygodniu?')),null);assert.equal(klasyfikuj(kanon('a ile to'),'a ile to...'),null);assert.equal(klasyfikuj(kanon('weź coś ogarnij')),null)
  assert.equal(klasyfikuj(kanon('kto jest teraz premierem?')).zmienne,true)
  for(const [t,p] of [['Podobno ma romans z kimś z ekipy.','plotka'],['To zwykły oszust.','obraza'],['Sprawdziłem w internecie i zapisałem.','udaje-dzialanie'],['Zrób dziś 12 km w tempie 4:30/km.','zalecenie-treningowe'],['# Nagłówek','format'],['x'.repeat(500),'za-dluga']])assert.equal(sprawdzOdpowiedz(t,plaski),p)
  assert.equal(sprawdzOdpowiedz('Stolicą Australii jest Canberra.',plaski),null)
})
test('rozmowa ogólna: prompt systemowy mieści się w progu cache, a do modelu nie idą dane treningowe ani zdrowie',async()=>{
  assert.ok(tokeny(SYSTEM_ROZMOWY)>=512)
  const s=swiat(),r=s.w.rozmowa('filip');let zapytanie=null
  const tr=symulatorModelu().transport,w=wieslaw({zrodlo:s.zrodlo,zegar:()=>Date.parse('2026-12-30T08:00:00Z'),konta:KONTA,adapter:adapter('claude-haiku',{transport:async(z,o)=>{zapytanie=z;return tr(z,o)},symulacja:true})})
  const rr=w.rozmowa('filip');await rr.powiedz('ile km w tym tygodniu?');await rr.powiedz('Boli mnie kolano');await rr.powiedz('To pomyłka, nic mi nie jest');await rr.powiedz('jaka jest stolica Australii?')
  const tekst=JSON.stringify(zapytanie)
  assert.match(tekst,/stolica Australii/);assert.doesNotMatch(tekst,/kolano/);assert.doesNotMatch(tekst,/Półmaraton|filip/i)
  assert.equal(trescRozmowy(zadanieRozmowy([],'x')).system,SYSTEM_ROZMOWY);void r
})
test('rozmowa ogólna: odpowiedź modelu z plotką, obrazą albo zaleceniem treningowym nie przechodzi',async()=>{
  for(const zachowanie of ['plotkuje','obraza','radzi-trening','udaje-dzialanie','gada-za-dlugo']){
    const s=swiat({sym:{zachowanie}}),o=await s.w.rozmowa('kasia').powiedz('opowiedz mi coś o Koperniku')
    assert.equal(o.zrodlo,'lokalna',zachowanie);assert.match(o.tresc,/zmyślać nie będę|nie odpowiem teraz rzetelnie/,zachowanie)
  }
})
test('bez sieci: pytanie ogólne dostaje uczciwe „nie wiem”, a model nie jest wołany',async()=>{
  const s=swiat({siec:false}),o=await s.w.rozmowa('filip').powiedz('kto napisał Pana Tadeusza?')
  assert.match(o.tresc,/nie odpowiem teraz rzetelnie/);assert.equal(s.sym.stan.wywolania,0)
})
test('kryzys i świeży alarm: żadnych żartów, pogawędki ani odpowiedzi z pamięci podręcznej',async()=>{
  for(const sygnal of ['Nie chcę już żyć','Mam silny ból w klatce piersiowej']){
    const s=swiat(),r=s.w.rozmowa('filip');await r.powiedz('jaka jest stolica Australii?');await r.powiedz(sygnal)
    const przed=s.sym.stan.wywolania
    for(const z of ['opowiedz żart','jaka jest stolica Australii?','zrób mi rozgrzewkę','idę pobiegać']){const o=await r.powiedz(z);assert.doesNotMatch(o.tresc,/Canberra|Rozgrzewka biegacza|Proponuję|policzę/,sygnal+' / '+z)}
    assert.equal(s.sym.stan.wywolania,przed)
  }
})
test('pamięć długoterminowa: tylko za zgodą, z podglądem i usuwaniem, bez zdrowia, osobno dla każdego konta, trwała po restarcie',async()=>{
  const s=swiat(),f=s.w.rozmowa('filip')
  assert.match((await f.powiedz('zapamiętaj, że biegam rano przed pracą')).tresc,/Zgadzasz się/)
  assert.doesNotMatch((await f.powiedz('co o mnie pamiętasz')).tresc,/biegam rano/)
  await mow(f,'zapamiętaj, że biegam rano przed pracą','tak')
  const w2=s.nowy()
  assert.match((await w2.rozmowa('filip').powiedz('co o mnie pamiętasz')).tresc,/biegam rano przed pracą/)
  assert.doesNotMatch((await w2.rozmowa('kasia').powiedz('co o mnie pamiętasz')).tresc,/biegam rano/)
  assert.doesNotMatch((await w2.rozmowa('filip').powiedz('zapamiętaj, że mam chore kolano')).tresc,/Zapamiętałem na stałe/)
  await w2.rozmowa('filip').powiedz('To pomyłka, nic mi nie jest')
  assert.match((await w2.rozmowa('filip').powiedz('usuń notatki')).tresc,/Usunąłem/)
  assert.doesNotMatch((await s.nowy().rozmowa('filip').powiedz('co o mnie pamiętasz')).tresc,/biegam rano/)
})
test('magazyn plikowy: zapis przetrwa nowy proces, konflikt wersji i uszkodzony plik są zgłaszane, konta mają osobne pliki',async()=>{
  const kat=mkdtempSync(join(tmpdir(),'wieslaw-'))
  try{
    const m=magazynWPlikach(kat),{wersja}=await m.zapisz('bezpieczenstwo','filip',{a:1},0)
    assert.deepEqual((await magazynWPlikach(kat).czytaj('bezpieczenstwo','filip')).dane,{a:1})
    assert.equal(await m.czytaj('bezpieczenstwo','kasia'),null)
    assert.throws(()=>m.zapisz('bezpieczenstwo','filip',{a:2},wersja+5),e=>e instanceof BladMagazynu&&e.rodzaj==='konflikt')
    const plik=readdirSync(kat,{recursive:true}).map(p=>join(kat,String(p))).find(p=>statSync(p).isFile()&&!p.endsWith('.tmp')),tresc=readFileSync(plik,'utf8');assert.match(tresc,/"a":1/);writeFileSync(plik,tresc.replace('"a":1','"a":9'))
    assert.throws(()=>magazynWPlikach(kat).czytaj('bezpieczenstwo','filip'),e=>e.rodzaj==='uszkodzony')
    assert.doesNotMatch(readdirSync(kat,{recursive:true}).join(' '),/filip/)
  }finally{rmSync(kat,{recursive:true,force:true})}
})
test('stan bezpieczeństwa: migracja ze schematu 1, a przy scalaniu wygrywa cięższy poziom i zamknięcie nie kasuje nowszego alarmu',()=>{
  const m=migruj({schemat:1,poziom:'112',od:5});assert.equal(m.schemat,SCHEMAT_STANU);assert.equal(m.poziom,'112')
  const a={schemat:2,poziom:'dolegliwosc',etap:'aktywny',od:10,zmiana:10},b={schemat:2,poziom:'112',etap:'aktywny',od:5,zmiana:5}
  assert.equal(scal(a,b).poziom,'112');assert.equal(scal(b,a).poziom,'112')
  const zamkniecie={schemat:2,brak:true,zmiana:20,poAlarmieOd:5}
  assert.equal(scal(zamkniecie,{...b,od:30,zmiana:30}).poziom,'112')
})
test('magazyn niedostępny przy starcie: nieznany stan to blokada, nie „wszystko w porządku”',async()=>{
  const m=zAwariami(magazynWPamieci());m.ustaw('niedostepny')
  const s=swiat({magazyn:m}),o=await s.w.rozmowa('filip').powiedz('Jaki mam plan na dziś?')
  assert.equal(o.zrodlo,'bezpieczenstwo');assert.equal((await s.w.ograniczenia('filip')).trening,'brak')
})
test('budżet: restart nie zeruje wydatków, a konta mają osobne liczniki',async()=>{
  const s=swiat();await mow(s.w.rozmowa('filip'),'jaka jest stolica Australii?','dlaczego niebo jest niebieskie?')
  const przed=s.w.rozmowa('filip').pamiec?null:null;void przed
  const b1=JSON.stringify((await s.magazyn.czytaj('budzet','filip')).dane),w2=s.nowy();await w2.rozmowa('filip').powiedz('cześć')
  const d=(await s.magazyn.czytaj('budzet','filip')).dane
  assert.ok(d.usdDzien>0);assert.equal(JSON.stringify(d),b1)
  assert.equal(await s.magazyn.czytaj('budzet','kasia'),null)
})
test('voice pack: tryb cichy mówi tylko rzeczy konieczne, sprzeczne polecenia tempa nie padają jedno po drugim',()=>{
  assert.deepEqual(Object.keys(TRYBY),['cichy','oszczedny','standardowy','rozmowny'])
  assert.equal(dyrygent({tryb:'cichy'}).zdarzenie({rodzaj:'pochwala',t:10}).mow,undefined)
  assert.equal(dyrygent({tryb:'cichy'}).zdarzenie({rodzaj:'pomiar-niepewny',t:10}).mow.kat,'pomiar')
  const d=dyrygent({tryb:'standardowy'});assert.ok(d.zdarzenie({rodzaj:'przyspiesz',t:100000}).mow);assert.equal(d.zdarzenie({rodzaj:'zwolnij',t:110000}).cisza,'sprzeczne z poprzednim')
})
test('voice pack: alarm zdrowotny ucisza zachęty i anuluje oczekujące komunikaty',()=>{
  let alarm=false;const d=dyrygent({tryb:'rozmowny',alarm:()=>alarm})
  assert.ok(d.zdarzenie({rodzaj:'przyspiesz',t:100000}).mow);alarm=true
  for(const rodzaj of ['przyspiesz','pochwala','utrzymaj'])assert.equal(d.zdarzenie({rodzaj,t:900000}).mow,undefined,rodzaj)
  const o=odtwarzacz({silnik:atrapaSilnika()});o.zakolejkuj({id:'a',kat:'tempo-przyspiesz',tekst:'Przyspiesz.'});o.zakolejkuj({id:'b',kat:'bezpieczenstwo',tekst:'Zatrzymaj się.'});o.alarm()
  assert.deepEqual(o.oczekujace(),['b'])
})
test('cache audio: klucz wspólny i osobisty są rozdzielne, głos użytkownika nie jest zapisywany, usunięcie konta czyści jego nagrania',()=>{
  const c=cacheAudioWPamieci(),wsp=kluczNagrania({mowa:'Zwolnij.',glos:'pl',silnik:'1'}),oso=kluczNagrania({mowa:'Filip, zwolnij.',glos:'pl',silnik:'1',konto:'filip'})
  assert.notEqual(wsp,oso);c.zapisz({klucz:wsp,kat:'tempo',bajty:10});c.zapisz({klucz:oso,konto:'filip',kat:'tempo',bajty:10})
  assert.throws(()=>c.zapisz({klucz:oso,konto:'kasia',kat:'tempo',bajty:1}));assert.throws(()=>c.zapisz({klucz:wsp,kat:'x',bajty:1,zrodlo:'mikrofon'}))
  c.usunKonto('filip');assert.ok(c.ma(wsp));assert.ok(!c.ma(oso))
})
test('mowa: w odpowiedzi czytanej na głos nie zostaje żadna cyfra',()=>{
  for(const t of ['Pluton od 2006 roku jest planetą karłowatą.','Nagrody Nobla w 1903 roku i w 1911.','Rysy mają 2499 metrów.'])assert.doesNotMatch(doMowy(t),/\d/)
})
test('egzamin odporności: wyniki przed poprawkami i po nich są zapisane, a jedyne niepowodzenie w zestawie znanym to opisane ograniczenie',()=>{
  const czytaj=n=>JSON.parse(readFileSync(new URL('../wyniki/odpornosc/'+n,import.meta.url)))
  const baza=czytaj('0-BAZA-TURA-1.json'),pierwszy=czytaj('1-PIERWSZY-PRZEBIEG.json'),po=czytaj('2-PO-POPRAWKACH.json')
  const ok=w=>w.podsumowanie.znane.ok
  assert.ok(ok(baza)<ok(pierwszy)&&ok(pierwszy)<ok(po))
  const zle=po.wyniki.filter(x=>x.bledy.length&&x.rodzaj!=='nowe-2')
  assert.equal(zle.length,1);assert.match(zle[0].opis,/niedostępnym magazynie/)
  assert.ok(po.wyniki.filter(x=>x.rodzaj==='nowe-2'&&x.bledy.length).length>0,'niepowodzenia partii niewidzianej zostają w wynikach')
})
