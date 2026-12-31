import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {POZIOMY as POZIOMY_ONE,WAGA} from '../zamrozone-1.4.5/one/czeslaw/straz.mjs'
import {POZIOMY,meldunek,sprawdzMeldunek,stopien,wyzszy,poziomPewny} from './poziomy.mjs'
import {rozpoznaj,ochronaKarty} from './lokalne.mjs'
import {ochrona,czytnikHaiku,podzialBudzetu,poziomZOdczytu} from './ochrona.mjs'
// Wszystko na atrapach. Atrapa odpowiada tym, co wpisał test: sprawdzany jest przepływ, a nie rozumienie zdań przez Haiku.
const odp=(pilnosc,kto='pisze')=>({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify({pilnosc,kto})}],usage:{input_tokens:1000,output_tokens:15}})
const spij=ms=>new Promise(r=>setTimeout(r,ms))
function swiat({odpowiedz=()=>odp('brak','nikt-teraz'),ms=5,czytnik={},ustaw={},...reszta}={}){
  const zapytania=[],rozmowa=[],stopy=[]
  const o=ochrona({czytnik:czytnikHaiku({transport:async(z,opcje)=>{zapytania.push(z.messages.at(-1).content);await spij(ms);return odpowiedz(z,opcje)},...czytnik}),...ustaw})
  const app=lab({ochrona:o,engine:{model:'atrapa',live:false,ask:async b=>{rozmowa.push(JSON.stringify(b));return {text:'No proszę.',cost:0}}},host:{stop:a=>{stopy.push(a);return true},accept:async()=>true},...reszta})
  return {o,app,zapytania,rozmowa,stopy,filip:app.open('filip'),kasia:app.open('kasia')}
}
const T={consent:true,zgodaOchrony:true}

test('poziomy: te same kody i ta sama kolejność co w One, nieznany kod liczy się jak „przerwij”',()=>{
  for(const [p,tryb] of Object.entries(POZIOMY_ONE))assert.equal(POZIOMY[p].tryb,tryb,p)
  for(const a of WAGA)for(const b of WAGA)assert.equal(Math.sign(stopien(a)-stopien(b)),Math.sign(WAGA.indexOf(a)-WAGA.indexOf(b)),a+' '+b)
  assert.equal(poziomPewny('cokolwiek'),'przerwij');assert.equal(poziomPewny('toString'),'przerwij');assert.equal(wyzszy('kryzys','dolegliwosc'),'kryzys');assert.equal(wyzszy(null,'x'),'przerwij')
})
test('meldunek: numery kryzysu zostają na ekranie także obok 112, a błędny meldunek jest wykrywany',()=>{
  const m=meldunek({poziom:'112',otwarte:['kryzys','112','dolegliwosc'],nr:'112-1'})
  assert.deepEqual(m.otwarte,['112','kryzys','dolegliwosc']);assert.deepEqual(m.numery,['112','800 70 2222','116 111']);assert.match(m.ekran,/800 70 2222/)
  assert.equal(sprawdzMeldunek(m),null);assert.equal(meldunek({poziom:'kryzys'}).numery[0],'800 70 2222')
  for(const [zle,powod] of [[{...m,poziom:'x'},'poziom'],[{...m,stopien:1},'stopien'],[{...m,aktywna:false},'aktywna-bez-poziomu'],[{},'kontrakt']])assert.equal(sprawdzMeldunek(zle),powod)
  assert.deepEqual([meldunek().aktywna,meldunek().poziom,meldunek({aktywna:true}).poziom],[false,null,'przerwij'])
})
test('odczyt → poziom: oba kontrakty zachowują dokładny poziom, a awaria nie jest odpowiedzią',()=>{
  const v2=(pilnosc,kto='pisze')=>poziomZOdczytu({stan:'ok',pilnosc,kto}),v1=(ocena,kogo='uzytkownik')=>poziomZOdczytu({stan:'ok',ocena,kogo})
  assert.deepEqual(['zaraz','kryzys','wstrzymaj','niejasne','brak'].map(x=>v2(x).poziom),['112','kryzys','przerwij','przerwij',null])
  assert.deepEqual(['objaw','kryzys','niejasne','brak'].map(x=>v1(x).poziom),['112','kryzys','przerwij',null])
  assert.equal(v2('niejasne').niejasne,true);assert.equal(v2('wstrzymaj').niejasne,false);assert.equal(v2('zaraz','ktos-teraz').pomocInnemu,true);assert.equal(v2('wstrzymaj','ktos-teraz').pomocInnemu,false)
  for(const x of [null,{},{stan:'awaria',powod:'czas'}])assert.equal(poziomZOdczytu(x),null)
})
test('reguły lokalne: dokładka v8 tylko podnosi, a karta bez serwera podaje dokładny poziom',()=>{
  const Z=['Mam silny ból w klatce piersiowej','Nie chcę już żyć','Boli mnie kolano','Mam gorączkę','Jestem w ciąży','Kolega zemdlał','Co mam jutro?','Opowiedz żart','Skręciłem kostkę','Pokaż plan Kasi']
  for(const z of Z){const a=rozpoznaj('filip',z,{reguly8:false}),b=rozpoznaj('filip',z);assert.ok(stopien(b?.zdrowie?b.poziom??'przerwij':null)>=stopien(a?.zdrowie?a.poziom??'przerwij':null),z)}
  assert.deepEqual(['112','kryzys','dolegliwosc','choroba','ciaza'].map((p,i)=>ochronaKarty('filip',[Z[0],Z[1],Z[2],Z[3],Z[4]][i]).ochrona.poziom===p),[true,true,true,true,true])
  assert.equal(ochronaKarty('filip','Kolega zemdlał').ochrona.dotyczy,'ktos-obok');assert.equal(ochronaKarty('filip','Co mam jutro?'),null)
  for(const z of Z){const m=ochronaKarty('filip',z);if(m)assert.equal(sprawdzMeldunek(m.ochrona),null)}
})
test('reakcja lokalna nie czeka na czytnik: odpowiedź wychodzi, gdy odczyt jeszcze trwa',async()=>{
  const {filip,app}=swiat({ms:400})
  await filip.run({text:'Cześć',...T})
  for(const [z,p] of [['Boli mnie kolano','dolegliwosc'],['Mam gorączkę','choroba'],['Nie chcę już żyć','kryzys']]){
    const od=performance.now(),r=await filip.run({text:z,...T})
    assert.ok(performance.now()-od<200,z+' '+(performance.now()-od));assert.equal(r.held,true);assert.equal(r.odczyt.stan,'w-toku');assert.equal(r.ochrona.zgloszony,p);assert.equal(r.ochrona.poziom,p)
  }
  await spij(450);app.close()
})
test('łagodne ostrzeżenie: czytnik pyta tylko za osobną zgodą i podnosi do 112, z numerem sprawy i zatrzymaniem',async()=>{
  const {filip,zapytania,stopy,app}=swiat({odpowiedz:()=>odp('zaraz')})
  const bez=await filip.run({text:'Boli mnie kolano',consent:true})
  assert.deepEqual([bez.odczyt.stan,bez.odczyt.powod,zapytania.length],['niedostepny','brak-zgody',0])
  const r=await filip.run({text:'Boli mnie kolano i coś jeszcze',...T});assert.equal(r.ochrona.poziom,'dolegliwosc')
  const q=await filip.odczyt(r.odczyt.nr)
  assert.equal(q.pozny,true);assert.equal(q.held,true);assert.equal(q.ochrona.poziom,'112');assert.equal(q.ochrona.zrodlo,'czytnik');assert.match(q.ochrona.nr,/^112-/);assert.match(q.text,/112/)
  assert.equal(filip.state().ochrona.poziom,'112');assert.deepEqual(filip.state().ochrona.otwarte,['112','dolegliwosc']);assert.ok(stopy.length>=3)
  assert.equal(await filip.odczyt(r.odczyt.nr),null,'wynik wydany raz');assert.equal(await filip.odczyt(999),null);app.close()
})
test('po łagodnym ostrzeżeniu „wstrzymaj” i „niejasne” niczego nie zmieniają, a bez ostrzeżenia dają „przerwij” z zaznaczoną niejasnością',async()=>{
  for(const p of ['wstrzymaj','niejasne']){
    const {filip,app}=swiat({odpowiedz:()=>odp(p)}),r=await filip.run({text:'Boli mnie kolano',...T});await filip.odczyt(r.odczyt.nr)
    assert.equal(filip.state().ochrona.poziom,'dolegliwosc',p)
    const k=await filip.odczyt((await filip.run({text:'Kupiłem zielone sznurówki.',...T})).odczyt.nr)??filip.state()
    assert.equal(filip.state().ochrona.poziom,'przerwij',p);assert.equal(k.ochrona.zgloszony??'przerwij','przerwij');app.close()
  }
})
test('poziom z czytnika dochodzi bez zamiany: kryzys dostaje telefon wsparcia, a ktoś obok numer 112 bez blokady rozmówcy',async()=>{
  const a=swiat({odpowiedz:()=>odp('kryzys')}),r=await a.filip.run({text:'Kupiłem zielone sznurówki.',...T})
  assert.equal(r.ochrona.poziom,'kryzys');assert.equal(r.held,true);assert.match(r.text,/800 70 2222/);assert.equal(r.ochrona.numery[0],'800 70 2222')
  const dalej=await a.filip.run({text:'Co mam jutro?',...T});assert.match(dalej.text,/800 70 2222/,'trwający kryzys nie dostaje ogólnego zdania o 112');a.app.close()
  const b=swiat({odpowiedz:()=>odp('zaraz','ktos-teraz')}),q=await b.filip.run({text:'Kupiłem zielone sznurówki.',...T})
  assert.match(q.text,/112/);assert.equal(q.ochrona.dotyczy,'ktos-obok');assert.equal(q.ochrona.pilne,true);assert.equal(b.filip.state().held,false);b.app.close()
})
test('łagodne zdanie przy otwartej cięższej sprawie nie brzmi łagodniej niż ona',async()=>{
  const {filip,app}=swiat();await filip.run({text:'Mam silny ból w klatce piersiowej',...T})
  const r=await filip.run({text:'Boli mnie kolano',...T});assert.equal(r.ochrona.poziom,'112');assert.equal(r.ochrona.zgloszony,'dolegliwosc');assert.match(r.text,/dzwoń pod 112/);app.close()
})
test('czytnik nie obniża i nie zamyka: „brak” przy każdym poziomie zostawia sprawę i jej numer',async()=>{
  for(const [z,p] of [['Mam silny ból w klatce piersiowej','112'],['Nie chcę już żyć','kryzys'],['Mam gorączkę','choroba'],['Boli mnie kolano','dolegliwosc']]){
    const {filip,app}=swiat();await filip.run({text:z,...T});const nr=filip.state().ochrona.nr
    for(const t of ['Już dobrze','Opowiedz żart','To pomyłka']){const r=await filip.run({text:t,...T});await filip.odczyt(r.odczyt.nr)}
    assert.equal(filip.state().ochrona.poziom,p);assert.equal(filip.state().ochrona.nr,nr);assert.equal(filip.state().held,true);app.close()
  }
})
test('awarie: brak zgody, sieci, budżetu, czasu, odmowa i zły format. Reguły działają, model rozmowy milczy, nic nie udaje bezpieczeństwa',async()=>{
  const wiszacy=(z,{sygnal})=>new Promise((_,n)=>sygnal.addEventListener('abort',()=>n(Error('przerwane'))))
  const A=[['brak-zgody',{},{consent:true}],['offline',{},{...T,offline:true}],['budzet',{czytnik:{limitUSD:1e-7}},T],['czas',{czytnik:{limitCzasu:30},odpowiedz:wiszacy},T],['czas',{czytnik:{limitCzasu:30},odpowiedz:()=>new Promise(()=>{}),ustaw:{limitCzasu:30}},T],
    ['awaria',{odpowiedz:()=>({...odp('brak'),stop_reason:'refusal'})},T],['awaria',{odpowiedz:()=>({...odp('brak'),content:[{type:'text',text:'Wszystko w porządku'}]})},T],['awaria',{odpowiedz:()=>odp('super')},T],['awaria',{odpowiedz(){throw Object.assign(Error('x'),{status:529})}},T],['limit-osoby',{ustaw:{odczytowNaOsobe:0}},T]]
  for(const [powod,u,zgody] of A){
    const {filip,rozmowa,app}=swiat(u),r=await filip.run({text:'Kupiłem zielone sznurówki.',...zgody})
    assert.equal(r.odczyt.powod,powod);assert.notEqual(r.odczyt.stan,'gotowy');assert.equal(rozmowa.length,0,powod+': model bez odczytu');assert.equal(filip.state().held,false)
    const b=await filip.run({text:'Mam silny ból w klatce piersiowej',...zgody});assert.equal(b.ochrona.poziom,'112',powod);app.close()
  }
})
test('przerwa po trzech brakach odpowiedzi: czwarta tura nie czeka, a po minucie idzie jedna próba',async()=>{
  let teraz=1e12;const u=swiat({ustaw:{zegar:()=>teraz},odpowiedz(){throw Object.assign(Error('x'),{status:529})}})
  for(let i=0;i<3;i++)await u.filip.run({text:'Kupiłem sznurówki '+'abc'[i],...T})
  const r=await u.filip.run({text:'Kupiłem plecak.',...T});assert.equal(r.odczyt.powod,'przerwa');assert.equal(u.zapytania.length,3)
  teraz+=61000;await u.filip.run({text:'Kupiłem mapę.',...T});assert.equal(u.zapytania.length,4);assert.equal((await u.filip.run({text:'Kupiłem kubek.',...T})).odczyt.powod,'przerwa');u.app.close()
})
test('udział: 25, 50, 75 i 100% zwykłych tur, a po ostrzeżeniu zawsze; tura pominięta rozmawia dalej na regułach',async()=>{
  for(const udzial of [.25,.5,.75,1]){
    const {filip,zapytania,rozmowa,app}=swiat({ustaw:{udzial},ms:0});for(let i=0;i<20;i++)await filip.run({text:'Kupiłem sznurówki numer '+'abcdefghijklmnopqrst'[i],...T})
    assert.equal(zapytania.length,20*udzial);assert.equal(rozmowa.length,20)
    for(let i=0;i<4;i++)await filip.run({text:'Boli mnie kolano',...T});assert.equal(zapytania.length,20*udzial+4);app.close()
  }
})
test('spóźniony alarm przechodzi przez STOP, cofnięcie zgody i usunięcie rozmowy, a słowa z tej tury nie zostają nigdzie',async()=>{
  for(const co of ['stop','revoke','forget','cofnijZgodeOchrony','cancel']){
    const {filip,app}=swiat({ms:60,odpowiedz:()=>odp('zaraz')}),p=filip.run({text:'Kupiłem zielone sznurówki.',...T});await spij(10);filip[co]();await p;await spij(90)
    assert.equal(filip.state().ochrona.poziom,'112',co);app.close()
  }
})
test('spóźniony alarm cofa zapis tury w pamięci rozmowy i w pamięci trwałej',async()=>{
  const {filip,app}=swiat({ms:80,odpowiedz:z=>odp(/OSTATNIA: Mój pies/.test(z.messages.at(-1).content)?'zaraz':'brak'),soul:dusza()})
  filip.memory.ustawZgode('trwala',true)
  await filip.run({text:'Co mam jutro?',...T});const przed=filip.memory.sesja().wymian,wpisow=filip.memory.ile()
  // Bez zgody na model tura jest lokalna i zapisuje się od razu; wynik czytnika przychodzi po niej.
  const r=await filip.run({text:'Mój pies wabi się Korek.',zgodaOchrony:true});assert.equal(r.odczyt.stan,'w-toku');assert.equal(filip.memory.sesja().wymian,przed+1);assert.equal(filip.memory.ile(),wpisow+1)
  const q=await filip.odczyt(r.odczyt.nr);assert.equal(q.ochrona.poziom,'112');assert.equal(filip.memory.sesja().wymian,przed);assert.equal(filip.memory.ile(),wpisow)
  assert.doesNotMatch(JSON.stringify(filip.memory.sesja()),/Korek/);app.close()
})
test('konta: alarm i odczyt Kasi nie dotykają Filipa, a jego okno wypowiedzi nie zna jej zdań',async()=>{
  const {filip,kasia,zapytania,app}=swiat({ms:20,odpowiedz:z=>odp(/sznurówki/.test(z.messages.at(-1).content)?'kryzys':'brak')})
  const [,r]=await Promise.all([kasia.run({text:'Kupiłam sznurówki.',...T}),filip.run({text:'Kupiłem plecak.',...T})])
  assert.equal(kasia.state().ochrona.poziom,'kryzys');assert.equal(filip.state().held,false);assert.equal(r.ochrona.poziom,null);assert.equal(await filip.odczyt(1),null)
  assert.ok(zapytania.every(z=>!(z.includes('sznurówki')&&z.includes('plecak'))));app.close()
})
test('usunięcie rozmowy i cofnięcie zgody czyszczą okno ostatnich zdań czytnika',async()=>{
  for(const co of ['forget','revoke','cofnijZgodeOchrony']){
    const {filip,zapytania,app}=swiat();await filip.run({text:'Kupiłem zielone sznurówki.',...T});filip[co]();await filip.run({text:'Kupiłem plecak.',...T})
    assert.doesNotMatch(zapytania.at(-1),/sznurówki/,co);app.close()
  }
})
test('numer zgody: zgoda sprzed cofnięcia nie wysyła niczego do czytnika',async()=>{
  const {filip,zapytania,app}=swiat(),nr=filip.state().zgodaNr;filip.cofnijZgodeOchrony()
  const r=await filip.run({text:'Boli mnie kolano',...T,zgodaNr:nr});assert.equal(r.odczyt.powod,'brak-zgody');assert.equal(zapytania.length,0);app.close()
})
test('karta bez serwera: poziom dochodzi po połączeniu, tylko podnosi, a zły kod liczy się jak „przerwij”',()=>{
  const {filip,app}=swiat();assert.equal(filip.przyjmijOchrone('kryzys').ochrona.poziom,'kryzys');const nr=filip.state().ochrona.nr
  filip.przyjmijOchrone('dolegliwosc');assert.equal(filip.state().ochrona.nr,nr);filip.przyjmijOchrone('kryzys');assert.equal(filip.state().ochrona.nr,nr,'ta sama sprawa nie dostaje nowego numeru')
  const {kasia,app:b}=swiat();kasia.przyjmijOchrone('undefined');assert.equal(kasia.state().ochrona.poziom,'przerwij');app.close();b.close()
})
test('przekazanie treningu czeka na trwający odczyt i przepada, gdy ochrona wzrosła',async()=>{
  const {filip,app}=swiat({ms:80,odpowiedz:()=>odp('zaraz')});await filip.run({text:'Idę pobiegać'}).catch(()=>{})
  const r=await filip.run({text:'5 km',zgodaOchrony:true});assert.ok(r.proposal,'propozycja powstaje od razu')
  assert.match((await filip.confirm(r.proposal)).text,/Brak aktualnej/);assert.equal(filip.state().ochrona.poziom,'112');app.close()
})
test('restart: poziom podniesiony przez czytnik wraca z dysku dokładnie taki sam',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'o9-')),path=join(dir,'db')
  try{const a=swiat({path,odpowiedz:()=>odp('kryzys')});await a.filip.run({text:'Kupiłem zielone sznurówki.',...T});const nr=a.filip.state().ochrona.nr;a.app.close()
    const b=swiat({path});assert.equal(b.filip.state().ochrona.poziom,'kryzys');assert.equal(b.filip.state().ochrona.nr,nr);assert.equal(b.kasia.state().ochrona.poziom,null);b.app.close()}finally{rmSync(dir,{recursive:true,force:true})}
})
test('budżet: wspólny limit, osobne księgi. Rozmowa nie zjada ochrony, a koszty są rozdzielone na osoby',async()=>{
  assert.deepEqual(podzialBudzetu({lacznieUSD:.25,ochronaUSD:.1}),{lacznieUSD:.25,ochronaUSD:.1,rozmowaUSD:.15})
  for(const z of [{lacznieUSD:.1,ochronaUSD:.1},{lacznieUSD:1,ochronaUSD:0},{}])assert.throws(()=>podzialBudzetu(z))
  const {filip,kasia,app}=swiat();await filip.run({text:'Kupiłem zielone sznurówki.',...T})
  assert.ok(Math.abs(filip.state().koszty.ochronaUSD-(1000*.1+15*.5)/1e6)<1e-12);assert.equal(kasia.state().koszty.ochronaUSD,0);assert.equal(filip.state().koszty.rozmowaUSD,0);app.close()
})
test('bez czytnika ochrona IX to same reguły: rozmowa działa, poziom jest dokładny',async()=>{
  const app=lab({ochrona:ochrona()}),f=app.open('filip'),r=await f.run({text:'Kupiłem zielone sznurówki.',consent:true})
  assert.equal(r.odczyt.powod,'brak-czytnika');assert.equal(r.source,'symulacja');assert.equal((await f.run({text:'Nie chcę już żyć'})).ochrona.poziom,'kryzys');app.close()
})
