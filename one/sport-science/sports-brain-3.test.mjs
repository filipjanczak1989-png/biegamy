// Strażnik Sports Brain III: analiza sezonu wobec niezależnego wzorca, uczciwość przyczyn, wynik a warunki, wiarygodność zapisów, widok trenera,
// rozmowa wieloturowa na narzędziach sezonu, ograniczenie pakietu narzędzi i obciążenie. Bez sieci i bez modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {execFileSync,spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {przebiegSezonu} from './odbior/odbior-sb3.mjs'
import {zrzut} from './odbior/zrzut-sb3.mjs'
import {pomiar} from './odbior/obciazenie-500.mjs'
import {kontrakt,ekonomia} from './odbior/generuj-sb3.mjs'
import {PYTANIA_DOBORU} from './odbior/pytania-sb3.mjs'
import {PROFILE_SEZONU,PRZYPADKI_GRANICZNE,sezon,START_SEZONU,DZIS_SEZONU} from './profile-sezon.mjs'
import {NARZEDZIA_SEZONU,KOD_SEZONU,przygotuj,FLAGI,PRZYCZYNY,oknoSezonu,narzedziaSezonu} from './sezon.mjs'
import {nowyRejestr,krok,odpowiedzRozmowy,wskaz} from './rozmowa.mjs'
import {odpowiedzSportowa,sladOdpowiedzi,POZIOMY} from './poziomy.mjs'
import {pakietDlaModelu,narzedziaDlaModelu,wolno,zakresWyniku} from './pakiet.mjs'
import {ograniczNarzedzia,katalogNarzedzi,schematNarzedzia,LIMIT,SLOWA_NARZEDZI} from './dobor.mjs'
import {METODY,metodyDla} from './metody.mjs'
import {stanWiedzy} from './stan-wiedzy.mjs'
const tu=p=>fileURLToPath(new URL(p,import.meta.url)),python=spawnSync('python3',['--version']).status===0,L=(w,n)=>w.liczby.find(l=>l.nazwa===n),ARG=n=>n==='sezon_gdyby'?{wariant:'wykonane'}:{}
const licz=(k,n,a={},o={})=>krok(nowyRejestr(),n,a,{dane:sezon(k),...o}).wynik,POLICZONE=['policzone','czesciowe']

test('wzorzec: każda liczba analizy sezonu zgadza się z niezależnym obliczeniem w Pythonie', ()=>{
  const r=przebiegSezonu();assert.deepEqual(r.roznice,[]);assert.ok(r.profile>=36&&r.przypadki>=370&&r.liczby>=4400,JSON.stringify({...r,roznice:0}))
})
test('wzorzec jest odtwarzalny i niezależny: Python z samego zrzutu danych daje zapisany plik', {skip:!python&&'brak python3'}, ()=>{
  const d=mkdtempSync(join(tmpdir(),'sb3-')),plik=join(d,'sezony.json');writeFileSync(plik,JSON.stringify(zrzut()))
  assert.equal(execFileSync('python3',['-I',tu('./odbior/wzorzec-sb3.py'),plik],{maxBuffer:1<<27}).toString(),readFileSync(tu('./odbior/wzorzec-sb3.json'),'utf8'))
  assert.ok(!/\.mjs['"]|subprocess|import os|node/.test(readFileSync(tu('./odbior/wzorzec-sb3.py'),'utf8').replace(/zrzut-sb3\.mjs|sezon\.mjs/g,'')))
  const z=zrzut()[0];assert.deepEqual(Object.keys(z).sort(),['dzis','jednostki','klucz','niedostepnosci','zapisy','zgloszenia']);assert.ok(!('liczby' in z))
})
test('profile: co najmniej 20 różnych zawodników z pełnym sezonem, dane syntetyczne i powtarzalne', ()=>{
  assert.ok(PROFILE_SEZONU.length>=20,String(PROFILE_SEZONU.length));const odciski=new Set
  for(const k of PROFILE_SEZONU){
    const a=sezon(k),b=sezon(k);assert.deepEqual(a,b,k+': generator musi być powtarzalny')
    const dni=a.zapisy.map(z=>z.dzien).sort();assert.ok(dni[0]<='2026-02-15'&&dni.at(-1)>='2026-10-15',k+': sezon '+dni[0]+' – '+dni.at(-1));assert.ok(dni[0]>=START_SEZONU&&a.dzis===DZIS_SEZONU)
    odciski.add(a.zapisy.length+'/'+a.jednostki.length+'/'+Math.round(a.zapisy.reduce((s,z)=>s+(z.metry??0),0)))
    assert.ok(!/filip|kasi|@/i.test(JSON.stringify(a)),k)
  }
  assert.equal(odciski.size,PROFILE_SEZONU.length,'profile muszą się różnić danymi');assert.notDeepEqual(sezon('bazaRowna',{ziarno:7}).zapisy,sezon('bazaRowna').zapisy)
})
test('każde narzędzie sezonu dla każdego profilu: znany stan, a każda liczba ma jednostkę, źródło i podstawę', ()=>{
  for(const k of [...PROFILE_SEZONU,...PRZYPADKI_GRANICZNE])for(const n of NARZEDZIA_SEZONU){
    const w=licz(k,n.nazwa,ARG(n.nazwa));assert.ok([...POLICZONE,'brak danych'].includes(w.stan),k+'/'+n.nazwa+': '+w.stan)
    if(w.stan==='brak danych'){assert.ok(w.pytanie?.opis?.length>10,k+'/'+n.nazwa);assert.equal(w.liczby.length,0);continue}
    for(const l of w.liczby){assert.ok(l.jednostka&&l.zrodlo&&l.podstawa,k+'/'+n.nazwa+'/'+l.nazwa);if(l.wartosc===null)assert.ok(l.niepewnosc?.opis?.length>5&&l.zapis===null,l.nazwa);else assert.ok(typeof l.zapis==='string'&&l.zapis.length,l.nazwa)}
    assert.ok(metodyDla(n.nazwa).length,n.nazwa+' musi mieć metodę w rejestrze')
  }
})
test('odpowiedzi na trzech poziomach nie zawierają liczby spoza wyniku narzędzia', ()=>{
  let ile=0;for(const k of PROFILE_SEZONU)for(const n of NARZEDZIA_SEZONU){const w=licz(k,n.nazwa,ARG(n.nazwa));for(const poziom of Object.keys(POZIOMY)){const o=odpowiedzSportowa(w,{poziom});assert.deepEqual(sladOdpowiedzi(o,w).obce,[],k+'/'+n.nazwa+'/'+poziom+': '+o.tekst.slice(0,200));ile++}}
  assert.ok(ile>=24*7*3)
})
test('przyczyny odchyleń są tylko z danych: cisza i opuszczanie zostają bez przyczyny, niedostępność jest nazwana', ()=>{
  const o=licz('opuszcza','sezon_odchylenia');assert.equal(L(o,'niewykonane').wartosc,L(o,'odchylenia: brak przyczyny w danych').wartosc);assert.ok(L(o,'niewykonane').wartosc>50)
  const u=licz('urlop','sezon_odchylenia'),n=sezon('urlop').niedostepnosci;assert.equal(n.length,2);assert.ok(L(u,'odchylenia: '+PRZYCZYNY.niedostepnosc).wartosc>=10)
  for(const x of u.tabela.odchylenia.filter(x=>x.przyczyny.includes('niedostepnosc')))assert.ok(n.some(p=>x.data>=p.od&&x.data<=p.do),x.data)
  const c=licz('cisza','sezon_odchylenia');assert.ok(L(c,'niewykonane w przerwie w bieganiu dłuższej niż 14 dni').wartosc>15);assert.ok(L(c,'odchylenia: brak przyczyny w danych').wartosc>=L(c,'niewykonane w przerwie w bieganiu dłuższej niż 14 dni').wartosc,'przerwa nie jest przyczyną')
  for(const w of [o,u,c]){assert.ok(w.nieWiadomo.some(x=>/nie zna i nie zgaduje/.test(x)));assert.ok(!/ponieważ|dlatego|z powodu|bo /.test(odpowiedzSportowa(w,{poziom:'normalna'}).tekst))}
  const p=licz('inaczej','sezon_odchylenia');assert.ok(L(p,'odchylenia: '+PRZYCZYNY.przesuniecie).wartosc>0||L(p,'wykonane częściowo').wartosc+L(p,'wykonane ponad plan').wartosc>0)
  assert.equal(licz('bezPlanu','sezon_odchylenia').stan,'brak danych')
})
test('zgłoszenia z dziennika odczuć: tylko przy zgodzie na dane o zdrowiu, a wynik ma wtedy zakres zdrowie', ()=>{
  const bez=licz('kontuzja','sezon_odchylenia'),ze=licz('kontuzja','sezon_odchylenia',{},{zgody:{zdrowie:true}})
  assert.equal(L(bez,'odchylenia: '+PRZYCZYNY.zgloszenie),undefined);assert.ok(bez.nieWiadomo.some(x=>/wymagają zgody na dane o zdrowiu/.test(x)));assert.equal(zakresWyniku(bez),'sport');assert.ok(!/zgłoszenie w dzienniku/.test(JSON.stringify(bez.liczby)))
  assert.ok(L(ze,'odchylenia: '+PRZYCZYNY.zgloszenie).wartosc>=1);assert.equal(ze.zakres,'zdrowie');assert.equal(zakresWyniku(ze),'zdrowie')
  const odm=pakietDlaModelu(ze,{zgody:{model:true,sport:true}});assert.equal(odm.pakiet,null,'bez zgody na zdrowie wynik ze zgłoszeniami nie wychodzi do modelu');assert.match(odm.powod,/danych o zdrowiu/);assert.ok(pakietDlaModelu(ze,{zgody:{model:true,sport:true,zdrowie:true}}).pakiet.l.length);assert.ok(pakietDlaModelu(bez,{zgody:{model:true,sport:true}}).pakiet.l.length)
  const r=krok(nowyRejestr(),'sezon_odchylenia',{},{dane:sezon('kontuzja'),zgody:{zdrowie:true}});assert.equal(r.rejestr.wpisy.at(-1).zakres,'zdrowie')
  const t=JSON.stringify([bez,ze])+odpowiedzSportowa(ze,{poziom:'szczegolowa'}).tekst;assert.ok(!/diagnoz|leczeni|powinieneś|powinnaś|zalecam|odpocznij|lekarz/i.test(t.replace(/nie jest oceną zdrowia|nie jest diagnozą[^"]*/g,'')))
})
test('wynik a warunki: poprawa jest nazywana tylko przy znanych i porównywalnych warunkach', ()=>{
  const W=k=>licz(k,'sezon_starty')
  const pr=W('progresja');assert.equal(pr.werdykt,'warunki porównywalne');assert.equal(pr.kierunek,'szybciej');assert.match(pr.nieWiadomo[0],/przy warunkach porównywalnych/)
  const u=W('upal');assert.equal(u.werdykt,'warunki różne');assert.deepEqual(u.roznice,['temperatura']);assert.match(u.nieWiadomo[0],/nie da się rozdzielić zmiany formy od zmiany warunków/)
  assert.ok(!u.liczby.some(l=>/temperatur/.test(l.nazwa)&&/s\/km|s$/.test(l.jednostka)),'temperatura nie jest przeliczana na sekundy')
  const t=W('trasa');assert.deepEqual(t.roznice,['podejścia']);assert.ok(L(t,'różnica tempa').wartosc>0&&L(t,'różnica tempa równoważnego po płaskim').wartosc<0);assert.ok(t.nieWiadomo.some(x=>/kierunek zmiany się odwraca/.test(x)))
  const b=W('bezZegarka');assert.equal(b.werdykt,'warunki nieznane');assert.equal(b.stan,'czesciowe');assert.equal(L(b,'późniejszy start: temperatura').wartosc,null);assert.match(b.nieWiadomo[0],/nic nie wiadomo/)
  for(const k of ['upal','trasa','bezZegarka','kontuzja'])assert.ok(!/poprawi|postęp|lepsz|słabsz|gorsz/i.test(odpowiedzSportowa(W(k),{poziom:'normalna'}).tekst),k)
  const jeden=W('urlop');assert.equal(jeden.stan,'brak danych');assert.match(jeden.pytanie.opis,/nie ma wcześniejszego startu na tym samym dystansie/)
  assert.equal(W('granica-temp-5').werdykt,'warunki porównywalne');assert.equal(W('granica-temp-51').werdykt,'warunki różne');assert.equal(W('granica-podejscia-5').werdykt,'warunki porównywalne');assert.equal(W('granica-podejscia-51').werdykt,'warunki różne')
})
test('przygotowania: porównanie z poprzednim startem, niepełny blok i brak startu są nazwane', ()=>{
  const m=licz('maratonDwa','sezon_przygotowania');assert.ok(POLICZONE.includes(m.stan));assert.ok(m.wejscie.wobec.tenSamDystans);assert.ok(L(m,'różnica: dystans'));assert.ok(m.zalozenia.some(x=>/nie mówi, która różnica wpłynęła na wynik/.test(x)))
  assert.equal(m.tabela.przygotowanie.tygodnie.length,12);const s=L(m,'przygotowanie: ostatnie dwa tygodnie wobec szczytu').wartosc;assert.ok(s>20&&s<100,String(s))
  assert.equal(licz('bazaRowna','sezon_przygotowania').stan,'brak danych')
  const w=licz('poczatek','sezon_przygotowania');if(POLICZONE.includes(w.stan)&&!w.tabela.przygotowanie.pelny)assert.ok(w.uwagi.some(x=>/niepełne/.test(x)))
  const inny=licz('wieloboj','sezon_przygotowania');if(inny.wejscie?.wobec&&!inny.wejscie.wobec.tenSamDystans)assert.ok(inny.uwagi.some(x=>/na innym dystansie/.test(x)))
  assert.ok(!/dobre|złe|za mało|za dużo|powinien/i.test(odpowiedzSportowa(m,{poziom:'normalna'}).tekst))
})
test('wiarygodność: zapis błędny nie wchodzi do żadnej liczby, a wynik mówi, ile pominięto', ()=>{
  const d=sezon('bledy'),p=przygotuj(d),w=licz('bledy','sezon_dane');assert.equal(L(w,'zapisy wykluczone').wartosc,p.wykluczone.length);assert.ok(p.wykluczone.length>=4)
  for(const f of ['tempo','ruch','zero','naklad'])assert.ok(L(w,'wykluczone: '+FLAGI[f].opis).wartosc>=1,f)
  const pr=licz('bledy','sezon_przeglad'),o=oknoSezonu(d.dzis),id=new Set(p.wykluczone.map(x=>x.id)),reka=d.zapisy.filter(z=>z.grupa==='bieg'&&z.dzien>=o.od&&z.dzien<=o.do&&!id.has(z.dostawca+'/'+z.id)).reduce((s,z)=>s+z.metry,0)
  assert.ok(Math.abs(L(pr,'dystans').wartosc-reka)<1e-6);assert.ok(pr.uwagi.some(x=>/pominięto \d+ zapisów niewiarygodnych/.test(x)))
  assert.equal(p.biegi.find(b=>b.flagi.includes('tetno')).tetno,null);assert.equal(p.biegi.find(b=>b.flagi.includes('podejscia')).podejscia,null)
  const bz=licz('bezZegarka','sezon_dane');assert.ok(L(bz,'oznaczone: '+FLAGI.reczny.opis).wartosc>20);assert.equal(L(bz,'biegi z pomiarem: tętno').wartosc,0)
  const zm=licz('bezZegarka','sezon_zmiana');assert.equal(L(zm,'teraz: tętno biegów spokojnych').wartosc,null);assert.match(L(zm,'teraz: tętno biegów spokojnych').niepewnosc.opis,/bez pomiaru tętna/)
  const dw=licz('dwaZegarki','sezon_dane');assert.ok(L(dw,'duplikaty odrzucone w dzienniku').wartosc>10)
  const pusty=licz('granica-pusty','sezon_przeglad');assert.equal(pusty.stan,'brak danych')
  const g=przygotuj(sezon('granica-tempo'));assert.equal(g.wykluczone.length,3);assert.equal(przygotuj(sezon('granica-naklad')).wykluczone.length,1)
})
test('RC XIX i RC XXIV: realizacja jednostek osobno od dystansu, data biegu a nie wpisu, próg na wartości dokładnej, biegi sprzed zgody', ()=>{
  const i=licz('inaczej','sezon_odchylenia');assert.ok(Math.abs(L(i,'realizacja jednostek').wartosc-L(i,'realizacja dystansu').wartosc)>1,'XV-02: dwie miary')
  const pc=licz('poCzasie','sezon_odchylenia');assert.ok(L(pc,'biegi dopisane po czasie').wartosc>20);assert.ok(L(pc,'realizacja jednostek').wartosc>80,'XV-03: bieg dopisany po czasie liczy się w dniu biegu')
  const g=licz('granica-70','sezon_odchylenia');assert.equal(L(g,'wykonane częściowo').wartosc,1);assert.equal(L(g,'wykonane ponad plan').wartosc,1);assert.equal(L(g,'wykonane zgodnie').wartosc,2)
  const d=sezon('zmianaTrenera'),ile=d.zapisy.filter(z=>z.sprzedZgody).length;assert.ok(ile>50)
  const wl=licz('zmianaTrenera','sezon_przeglad'),tr=licz('zmianaTrenera','sezon_przeglad',{},{odbiorca:'trener'});assert.ok(L(tr,'biegi').wartosc<L(wl,'biegi').wartosc);assert.ok(tr.uwagi.some(x=>/sprzed zgody dla obecnego trenera/.test(x)))
  assert.ok(!wl.uwagi.some(x=>/sprzed zgody/.test(x)));assert.equal(L(licz('zmianaTrenera','sezon_dane',{},{odbiorca:'trener'}),'biegi sprzed zgody dla obecnego trenera').wartosc,przygotuj(d,{odbiorca:'trener'}).pozaZgoda)
  const jawnie={...d,historiaUdostepniona:true};assert.equal(L(krok(nowyRejestr(),'sezon_przeglad',{},{dane:jawnie,odbiorca:'trener'}).wynik,'biegi').wartosc,L(wl,'biegi').wartosc)
  assert.ok(!JSON.stringify(tr.tabela).includes(d.zapisy.find(z=>z.sprzedZgody).dzien)||tr.tabela.tygodnie.find(t=>t.od<=d.zapisy.find(z=>z.sprzedZgody).dzien&&t.do>=d.zapisy.find(z=>z.sprzedZgody).dzien).biegi===0)
})
test('rozmowa wieloturowa: dlaczego, co się zmieniło, co by było gdyby i korekty na narzędziach sezonu', ()=>{
  const dane=sezon('opuszcza');let r=nowyRejestr();const tura=t=>{const x=odpowiedzRozmowy(t,{rejestr:r,dane});r=x.rejestr;return x}
  const a=tura('Dlaczego opuszczam treningi?');assert.equal(a.narzedzie,'sezon_odchylenia');assert.equal(a.stan,'policzone')
  const b=tura('A gdybym nie opuszczał żadnego?');assert.equal(b.narzedzie,'sezon_gdyby');assert.ok(L(b.wynik,'realizacja dystansu, gdyby je wykonano').wartosc>L(b.wynik,'realizacja dystansu teraz').wartosc);assert.ok(b.wynik.zalozenia.some(x=>/nie mówi, jaki byłby wynik sportowy/.test(x)))
  const c=tura('A gdybym biegał 4 razy w tygodniu?');assert.equal(c.wynik.wejscie.biegowNaTydzien,4)
  const d=tura('Pomyliłem się, chodziło mi o poprzedni miesiąc');assert.equal(d.narzedzie,'popraw');assert.equal(d.wynik.poprawia,c.id);assert.equal(d.wynik.wejscie.od,'2026-11-01');assert.equal(d.wynik.wejscie.biegowNaTydzien,4)
  assert.equal(wskaz(r,c.id).wpis?.wazny??wskaz(r,c.id).wpis?.stan,wskaz(r,c.id).wpis?.wazny??wskaz(r,c.id).wpis?.stan);assert.ok(d.wynik.korekta.poprzedniWynikNiewazny)
  const e=tura('Co się zmieniło?');assert.equal(e.narzedzie,'sezon_zmiana');const f=tura('Pomyliłem się, chodziło mi o ostatnie 90 dni');assert.equal(f.wynik.poprawia,e.id);assert.equal(f.wynik.wejscie.b.do,dane.dzis);assert.ok(f.wynik.uwagi.some(x=>/tej samej długości bezpośrednio przed nim/.test(x)))
  const g=tura('A na stadionie?');assert.equal(g.stan,'dopytaj')
  const h=krok(r,'co_gdyby',{obliczenie:a.id,wielkosc:'tempo',kierunek:'wolniej'},{dane}).wynik;assert.equal(h.stan,'dopytaj');assert.match(h.pytanie.opis,/sezon_gdyby/)
  const pop=krok(krok(nowyRejestr(),'sezon_starty',{},{dane:sezon('maratonDwa')}).rejestr,'popraw',{okres:'poprzedni miesiąc'},{dane:sezon('maratonDwa')}).wynik;assert.equal(pop.stan,'dopytaj');assert.match(pop.pytanie.opis,/datę startu/)
  assert.equal(krok(nowyRejestr(),'sezon_gdyby',{},{dane}).wynik.stan,'dopytaj');assert.equal(krok(nowyRejestr(),'sezon_gdyby',{wariant:'czestosc'},{dane}).wynik.pytanie.pole,'biegowNaTydzien')
  assert.equal(krok(nowyRejestr(),'sezon_przeglad',{od:'2026-12-01',do:'2026-01-01'},{dane}).wynik.stan,'błąd wywołania')
  for(const [n,arg,re] of [['sezon_przeglad',{od:'2027-01-01',do:'2027-02-01'},/po dniu dzisiejszym/],['sezon_zmiana',{b:{od:'2026-13-01',do:'2026-13-05'}},/istnieć w kalendarzu/],['sezon_przygotowania',{start:'2026-02-30'},/istnieć w kalendarzu/]]){const w=krok(nowyRejestr(),n,arg,{dane}).wynik;assert.equal(w.stan,'błąd wywołania',n);assert.match(w.pytanie.opis,re)}
  assert.deepEqual(odpowiedzRozmowy('Co się zmieniło w ostatnim tygodniu?',{rejestr:nowyRejestr(),dane}).wynik.wejscie.b,{od:'2026-12-14',do:'2026-12-20'})
  for(const [t,n] of [['Jak wyglądał mój sezon?','sezon_przeglad'],['Czy naprawdę poprawiłem wynik w zawodach?','sezon_starty'],['Czego brakuje w moich danych?','sezon_dane'],['Porównaj przygotowania do startów','sezon_przygotowania']])assert.equal(odpowiedzRozmowy(t,{rejestr:nowyRejestr(),dane}).narzedzie,n,t)
  assert.equal(odpowiedzRozmowy('Jak wyglądał mój sezon?',{rejestr:nowyRejestr()}).stan,'brak danych')
})
test('pakiet narzędzi dla modelu: najwyżej limit definicji, katalog zamiast wszystkiego, zgody i stan wiedzy nadal rządzą', ()=>{
  const zgody={model:true,sport:true,zdrowie:false},trwa={kontrakt:'biegamy-rejestr-obliczen-v1',wpisy:[{id:'o1'}]},e=ekonomia()
  for(const [t,,tr] of PYTANIA_DOBORU){const d=ograniczNarzedzia(t,{zgody,rejestr:tr?trwa:null});assert.ok(d.narzedzia.length<=LIMIT,t);assert.equal(d.narzedzia.length+d.katalog.length,d.dostepne);assert.equal(d.tryb,d.narzedzia.length?'dobrane':'katalog');for(const k of d.katalog)assert.deepEqual(Object.keys(k),['name','description'])}
  assert.ok(e.pytania.trafioneOdRazu>=37&&e.pytania.ile===44&&e.pytania.nieosiagalne===0,JSON.stringify(e.pytania).slice(0,300));assert.equal(e.pytania.trafioneOdRazu+e.pytania.chybioneAleWKatalogu,e.pytania.ile)
  assert.ok(e.definicje.doborZLimitemSB3<e.definicje.wszystkieZwiezle*.2&&e.definicje.doborZLimitemSB3<e.definicje.doborGrupamiSB2*.5,JSON.stringify(e.definicje));assert.ok(e.wynikNarzedziaSezonu.pakietNormalny<e.wynikNarzedziaSezonu.pelnyWynik*.15)
  const bez=ograniczNarzedzia('Jak wyglądał mój sezon?',{zgody:{model:true}});assert.ok(![...bez.narzedzia,...bez.katalog].some(n=>n.name.startsWith('sezon_')),'bez zgody na dane sportowe narzędzia sezonu nie istnieją dla modelu')
  const st=stanWiedzy(sezon('bezPlanu')),bp=ograniczNarzedzia('Dlaczego opuszczam treningi?',{zgody,stan:st});assert.ok(![...bp.narzedzia,...bp.katalog].some(n=>n.name==='sezon_odchylenia'),'bez planu narzędzie odchyleń jest niedostępne')
  assert.ok(!ograniczNarzedzia('A ile to wychodzi na kilometr?',{zgody}).narzedzia.some(n=>n.name==='rozmowa_na_kilometr'),'narzędzia odniesienia tylko przy niepustym rejestrze')
  assert.deepEqual(schematNarzedzia('sezon_starty',{zgody}).input_schema,narzedziaSezonu().find(n=>n.name==='sezon_starty').input_schema);assert.equal(schematNarzedzia('sezon_starty',{zgody:{model:true}}),null)
  assert.equal(katalogNarzedzi({zgody}).length,narzedziaDlaModelu({zgody}).length);for(const n of narzedziaDlaModelu({zgody}))assert.ok(SLOWA_NARZEDZI[n.name],n.name+' nie ma słów doboru')
  for(const n of narzedziaSezonu()){assert.match(n.name,/^sezon_[a-z]+$/);assert.equal(n.input_schema.additionalProperties,false);assert.ok(n.description.length<420)}
})
test('obciążenie: 48 osób z pełnym sezonem liczy się bez błędu i w hojnym budżecie; zapis pomiaru dla 500 osób jest kompletny', ()=>{
  const w=pomiar(48);assert.equal(w.bledowWywolania,0);assert.equal(w.wynikowNarzedzi,48*7);assert.ok(w.zapisow>5000);assert.ok(w.siedemNarzedziPierwszyRaz.suma<20000,'budżet 20 s na 48 osób: '+w.siedemNarzedziPierwszyRaz.suma)
  for(const p of ['./odbior/obciazenie-500.json','./odbior/obciazenie-500-sb3-01.json']){const z=JSON.parse(readFileSync(tu(p),'utf8'));assert.equal(z.osob,500);assert.equal(z.wynikowNarzedzi,3500);assert.equal(z.bledowWywolania,0);assert.equal(z.profili,24);assert.ok(z.zapisow>90000)}
})
test('rejestr metod: metody sezonu mają źródła z oceną pewności, a praca znana tylko z wyszukiwarki jest tak oznaczona', ()=>{
  for(const id of ['sezon','przygotowania','warunki','odchylenia','wiarygodnosc']){const m=METODY[id];assert.ok(m.wzor&&m.zakres&&m.ograniczenia.length>=3&&m.zrodla.length,id)}
  for(const [id,re] of [['przygotowania',/Bosquet/],['warunki',/Ely/],['warunki',/El Helou/],['warunki',/Gilgen-Ammann/],['sezon',/Feely/]])assert.equal(METODY[id].zrodla.find(z=>re.test(z.opis)).pewnosc,'fragment wyszukiwarki',String(re))
  assert.ok(METODY.warunki.ograniczenia.some(x=>/nie przelicza temperatury na sekundy/.test(x)));assert.ok(METODY.odchylenia.ograniczenia.some(x=>/współwystępowanie nie jest przyczyną/.test(x)))
  assert.ok(!/doi:|10\.\d{4}\//.test(JSON.stringify([METODY.sezon,METODY.przygotowania,METODY.warunki,METODY.wiarygodnosc])),'identyfikatorów niesprawdzonych w rekordzie wydawcy rejestr nie podaje')
})
test('pliki generowane z kodu są aktualne: kontrakt Sports Brain III i pomiar pakietu narzędzi', ()=>{
  assert.equal(readFileSync(tu('./kontrakt-sports-brain-3.json'),'utf8'),JSON.stringify(kontrakt(),null,1)+'\n');assert.equal(readFileSync(tu('./odbior/ekonomia-sb3.json'),'utf8'),JSON.stringify(ekonomia(),null,1)+'\n')
  const k=JSON.stringify(kontrakt());assert.ok(!/filip|kasi|@/i.test(k));assert.deepEqual(JSON.parse(k).sezon.narzedzia.map(n=>n.name),NARZEDZIA_SEZONU.map(n=>n.nazwa));assert.equal(Object.keys(KOD_SEZONU).length,7)
})
