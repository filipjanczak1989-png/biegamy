// Strażnik Sports Brain II: audyt matematyki wobec niezależnego wzorca, rozmowa wieloturowa, profile i stan wiedzy, trzy poziomy odpowiedzi,
// rejestr metod, minimalny pakiet dla modelu i zgody (XXIII-02). Bez sieci i bez modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {execFileSync,spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {przebieg} from './odbior/odbior-sb2.mjs'
import {przebiegRozmowy,przebiegProfili} from './odbior/odbior-sb2-rozmowa.mjs'
import {ROZMOWY as M146_ROZMOWY,NARZEDZIA as M146_NARZEDZIA} from './odbior/macierz-146.mjs'
import {nowyRejestr,krok,wskaz,odpowiedzRozmowy,okresZeSlow,kontraktRozmowy,narzedziaRozmowy,NARZEDZIA_ROZMOWY,POJEMNOSC} from './rozmowa.mjs'
import {profil,PROFILE_SPORTOWE} from './profile.mjs'
import {stanWiedzy} from './stan-wiedzy.mjs'
import {odpowiedzSportowa,sladOdpowiedzi,POZIOMY,pulaLiczb,sprawdzSlad,kontraktOdpowiedzi} from './poziomy.mjs'
import {METODY,METODY_FUNKCJI,metodyDla} from './metody.mjs'
import {pakietDlaModelu,sprawdzWypowiedz,filtrujHistorie,fragment,skrotHistorii,filtrujRejestr,kontrolaWysylki,narzedziaDlaModelu,dobierzNarzedzia,rozmiar,POMINIETE,INSTRUKCJA,zakresLaczny} from './pakiet.mjs'
import {FUNKCJE,wywolaj} from './kalkulator.mjs'
const tu=p=>fileURLToPath(new URL(p,import.meta.url)),PRZYKLADY=JSON.parse(readFileSync(tu('./przyklady/kalkulator-przyklady.json'),'utf8'))
const ZGODA={model:true,sport:true},km=x=>({wartosc:x,jednostka:'km'}),A=['tempo',{dystans:km(10),czas:{zapis:'46:36'}}]
const kroki=(l,dane=null)=>{let r=nowyRejestr(),k=null;for(const [n,a] of l){k=krok(r,n,a,{dane});r=k.rejestr}return k}
const rozmowa=(zdania,dane=null)=>{let r=nowyRejestr();const w=[];for(const t of zdania){const o=odpowiedzRozmowy(t,{rejestr:r,dane});r=o.rejestr;w.push(o)}return {w,r}}
const python=spawnSync('python3',['--version']).status===0

test('audyt matematyki: 246 przypadków wobec niezależnego wzorca, zero różnic (SB2-01 poprawione w One 1.4.7)', ()=>{
  const w=przebieg(),zle=w.filter(x=>!x.zgodny)
  assert.equal(w.length,246)
  assert.deepEqual(zle.map(x=>x.id+':'+x.znane),[])
  assert.ok(new Set(w.map(x=>x.grupa)).size>=15)
})
test('macierz ma co najmniej 300 przypadków i żaden się nie powtarza', ()=>{
  const sb2=JSON.parse(readFileSync(tu('./odbior/wzorzec-sb2.json'),'utf8')).przypadki,rz=JSON.parse(readFileSync(tu('./odbior/wzorzec-sb2-rozmowa.json'),'utf8')).rozmowa
  assert.ok(sb2.length+M146_ROZMOWY.length+M146_NARZEDZIA.length+rz.length>=300,String(sb2.length+M146_ROZMOWY.length+M146_NARZEDZIA.length+rz.length))
  const klucze=sb2.map(p=>p.cel+'|'+JSON.stringify(p.wejscie))
  assert.equal(new Set(klucze).size,klucze.length,'dwa przypadki z tym samym celem i wejściem')
  assert.equal(new Set(rz.map(p=>JSON.stringify(p.kroki))).size,rz.length)
})
test('rozmowa i profile zgadzają się z niezależnymi oczekiwaniami', ()=>{
  const a=przebiegRozmowy(),b=przebiegProfili()
  assert.equal(a.przypadki,30);assert.deepEqual(a.roznice,[])
  assert.ok(b.przypadki>=160);assert.deepEqual(b.roznice,[])
})
test('wzorce są odtwarzalne: Python daje dokładnie zapisane pliki', {skip:!python&&'brak python3'}, ()=>{
  const dir=mkdtempSync(join(tmpdir(),'sb2-')),zrzut=join(dir,'profile.json')
  writeFileSync(zrzut,execFileSync(process.execPath,[tu('./odbior/profile-sb2.mjs')],{maxBuffer:1<<26}))
  assert.equal(execFileSync('python3',['-I',tu('./odbior/wzorzec-sb2.py')],{maxBuffer:1<<26}).toString(),readFileSync(tu('./odbior/wzorzec-sb2.json'),'utf8'))
  assert.equal(execFileSync('python3',['-I',tu('./odbior/wzorzec-sb2-rozmowa.py'),zrzut],{maxBuffer:1<<26}).toString(),readFileSync(tu('./odbior/wzorzec-sb2-rozmowa.json'),'utf8'))
})
test('wzorzec nie korzysta z plików One', ()=>{
  for(const p of ['./odbior/wzorzec-sb2.py','./odbior/wzorzec-sb2-rozmowa.py']){const s=readFileSync(tu(p),'utf8');assert.ok(!/\.mjs['"]|subprocess|import os|node/.test(s.replace(/profile-sb2\.mjs/g,'')),p)}
})

test('osiem pytań operacji trafia do właściwych narzędzi', ()=>{
  const dane=profil('ambitny','2026-12-17'),{w}=rozmowa(['10 km w 46:36 to jakie tempo?','A ile to wychodzi na kilometr?','A na stadionie?','A gdybym pobiegł trochę wolniej?','Co muszę poprawić?','Porównaj z moim poprzednim startem','Ile przebiegłem w tym tygodniu?','Pomyliłem się, chodziło mi o zeszły tydzień','Czy realizuję plan trenera?','Dlaczego dziś spokojnie?'],dane)
  assert.deepEqual(w.map(o=>o.narzedzie),['kalkulator','na_kilometr','na_stadionie','co_gdyby','do_celu','porownaj_start','statystyki','popraw','plan_trenera','dlaczego'])
  assert.deepEqual(w.map(o=>o.stan),['policzone','policzone','policzone','dopytaj','dopytaj','policzone','policzone','policzone','policzone','policzone'])
  assert.equal(w[1].wynik.odniesienie.obliczenie,'o1');assert.equal(w[2].wynik.odniesienie.obliczenie,'o1','stadion liczy od wyniku, nie od przeliczenia na kilometr')
  assert.equal(w[7].wynik.poprawia,w[6].id)
})
test('„trochę wolniej” nie staje się liczbą: pytanie, przykłady nazwane przykładami, odpowiedź trafia do wariantu', ()=>{
  const {w,r}=rozmowa(['10 km w 46:36 to jakie tempo?','A gdybym pobiegł trochę wolniej?','10 sekund'])
  assert.equal(w[1].wynik.pytanie.co,'o ile');assert.equal(w[1].id,null);assert.equal(w[1].wynik.pytanie.przyklady.length,3)
  assert.match(w[1].wynik.pytanie.opis,/żaden nie jest odpowiedzią osoby/)
  assert.equal(w[2].stan,'policzone');assert.equal(w[2].wynik.liczby.find(l=>l.nazwa==='czas').wartosc,2896)
  assert.equal(r.wpisy.at(-1).wariantDo,'o1');assert.equal(wskaz(r).wpis.id,'o1','wariant nie staje się „ostatnim obliczeniem”')
  assert.equal(wskaz(r,'wariant').wpis.id,'o2')
})
test('korekta: poprzednie obliczenie traci ważność, numer prowadzi do następcy, a dwuznaczna poprawka kończy się pytaniem', ()=>{
  const k=kroki([A,['popraw',{zmiany:{czas:{zapis:'47:40'}}}]])
  assert.equal(k.rejestr.wpisy[0].wazne,false);assert.equal(k.rejestr.wpisy[0].zastapione,'o2')
  const s=wskaz(k.rejestr,'o1');assert.equal(s.wpis.id,'o2');assert.match(s.uwagi[0],/poprawione/)
  const dane=profil('ambitny','2026-12-17'),{w}=rozmowa(['10 km w 46:36 to jakie tempo?','Ile przebiegłem w tym tygodniu?','nie, 47:40','tak'],dane)
  assert.equal(w[2].stan,'dopytaj');assert.equal(w[2].wynik.pytanie.co,'które obliczenie')
  assert.equal(w[3].stan,'policzone');assert.equal(w[3].wynik.liczby.find(l=>l.nazwa==='tempo').wartosc,286)
})
test('rejestr: pojemność, wypadanie w kolejności poprawione → pochodne → najstarsze, odmowa dla numeru spoza rejestru', ()=>{
  let r=nowyRejestr();r=krok(r,...A).rejestr
  for(let i=0;i<POJEMNOSC+2;i++)r=krok(r,'na_kilometr',{}).rejestr
  assert.equal(r.wpisy.length,POJEMNOSC);assert.equal(r.wpisy[0].id,'o1','wynik źródłowy zostaje, wypadają przeliczenia')
  const z=krok(r,'na_kilometr',{obliczenie:'o2'}).wynik;assert.equal(z.stan,'dopytaj');assert.match(z.pytanie.opis,/wypadło z rejestru/)
  assert.equal(krok(r,'na_kilometr',{obliczenie:'o99'}).wynik.stan,'dopytaj')
})
test('zakres danych dziedziczy się na przeliczenia, warianty i korekty', ()=>{
  const dane=profil('ambitny','2026-12-17'),k=kroki([['statystyki',{skala:'tydzien'}],['na_kilometr',{}],['popraw',{okres:'zeszły tydzień'}],['na_stadionie',{}]],dane)
  assert.deepEqual(k.rejestr.wpisy.map(w=>w.zakres),['sport','sport','sport','sport'])
  assert.deepEqual(kroki([A,['na_stadionie',{}],['co_gdyby',{kierunek:'wolniej',o:{wartosc:5}}]]).rejestr.wpisy.map(w=>w.zakres),['pytanie','pytanie','pytanie'])
})
test('okres ze słów liczy się od dnia rozmowy i nie jest zgadywany', ()=>{
  assert.deepEqual(okresZeSlow('chodziło mi o zeszły tydzień','2026-12-17'),{od:'2026-12-07',do:'2026-12-13',nazwa:'poprzedni tydzień'})
  assert.deepEqual(okresZeSlow('poprzedni miesiąc','2026-01-05'),{od:'2025-12-01',do:'2025-12-31',nazwa:'poprzedni miesiąc'})
  assert.deepEqual(okresZeSlow('ostatnie 10 dni','2026-03-05'),{od:'2026-02-24',do:'2026-03-05',nazwa:'ostatnie 10 dni'})
  assert.equal(okresZeSlow('jakoś wtedy','2026-12-17'),null)
  assert.equal(kroki([['statystyki',{skala:'tydzien'}],['popraw',{okres:'jakoś wtedy'}]],profil('ambitny')).wynik.pytanie.co,'okres')
})
test('plan trenera: tylko jednostki trenera; własny plan i brak planu to brak danych, a zamiaru trenera nie ma', ()=>{
  const ok=krok(nowyRejestr(),'plan_trenera',{},{dane:profil('ambitny')}).wynik
  assert.equal(ok.stan,'policzone');assert.ok(ok.uwagi.some(u=>/ostatnie 28 dni/.test(u)));assert.ok(ok.zalozenia.some(z=>/zamiaru One nie przechowuje/.test(z)))
  const wlasny=krok(nowyRejestr(),'plan_trenera',{},{dane:profil('rekreacyjny')}).wynik
  assert.equal(wlasny.stan,'brak danych');assert.match(wlasny.pytanie.opis,/plan ułożyła sama osoba/);assert.equal(wlasny.liczby.length,0)
  assert.match(krok(nowyRejestr(),'plan_trenera',{},{dane:profil('poczatkujaca')}).wynik.pytanie.opis,/nie ma planu/)
  const bezAutora={...profil('ambitny')};bezAutora.jednostki=bezAutora.jednostki.map(({autor,...j})=>j)
  assert.match(krok(nowyRejestr(),'plan_trenera',{},{dane:bezAutora}).wynik.pytanie.opis,/nie wiadomo, czy to plan trenera/)
})
test('„dlaczego dziś spokojnie?”: fakty z planu, jawny brak uzasadnienia i sprawdzenie założenia pytania', ()=>{
  const dane=profil('ambitny','2026-12-17'),w=krok(nowyRejestr(),'dlaczego',{oczekiwany:'spokojny'},{dane}).wynik
  assert.equal(w.zalozeniePytania.zgodne,true);assert.ok(w.nieWiadomo.some(n=>/nie przechowuje uzasadnienia/.test(n)))
  const dzien=dane.jednostki.find(j=>j.typ==='Interwały'&&j.data<=dane.dzis).data,m=krok(nowyRejestr(),'dlaczego',{dzien,oczekiwany:'spokojny'},{dane}).wynik
  assert.equal(m.zalozeniePytania.zgodne,false);assert.ok(m.uwagi.some(u=>/pytanie zakłada trening spokojny, a w planie/.test(u)))
  assert.equal(krok(nowyRejestr(),'dlaczego',{},{dane:profil('nieregularny')}).wynik.liczby.length,0)
})
test('porównanie startów: tylko ten sam dystans; jeden start albo różne dystanse to odmowa z listą', ()=>{
  assert.equal(krok(nowyRejestr(),'porownaj_start',{},{dane:profil('ambitny')}).wynik.liczby.find(l=>l.nazwa==='różnica czasu').zapis,'−0:45')
  const s=krok(nowyRejestr(),'porownaj_start',{},{dane:profil('stadion')}).wynik
  assert.equal(s.stan,'brak danych');assert.match(s.pytanie.opis,/Czasów z różnych dystansów narzędzie nie porównuje/)
  assert.equal(krok(nowyRejestr(),'porownaj_start',{},{dane:profil('nieregularny')}).wynik.stan,'brak danych')
})
test('„co muszę poprawić?” nie zna celu, dopóki osoba go nie poda, i nie doradza treningu', ()=>{
  const b=kroki([A,['do_celu',{}]]).wynik;assert.equal(b.pytanie.co,'względem czego');assert.match(b.pytanie.opis,/nie zna zamiarów osoby ani trenera/)
  const w=kroki([A,['do_celu',{cel:{czas:{zapis:'45:00'}}}]]).wynik
  assert.equal(w.kierunek,'do celu brakuje');assert.ok(w.zalozenia.some(z=>/nie mówi, jak trenować/.test(z)))
  assert.equal(krok(nowyRejestr(),'do_celu',{cel:{czas:{zapis:'45:00'}}}).wynik.pytanie.co,'brak dystansu')
})
test('odwołanie bez wcześniejszego obliczenia kończy się pytaniem, a nie milczeniem ani liczbą', ()=>{
  const {w}=rozmowa(['A ile to wychodzi na kilometr?','A na stadionie?','A gdybym pobiegł trochę wolniej?','Pomyliłem się, chodziło mi o zeszły tydzień'])
  for(const o of w){assert.equal(o.stan,'dopytaj',o.narzedzie);assert.equal(o.wynik.pytanie.co,'brak obliczenia');assert.equal(o.id,null)}
})
test('sama liczba po pytaniu „o ile” dostaje jawnie przyjętą jednostkę, a słowo osoby wraca w pytaniu', ()=>{
  const {w}=rozmowa(['Półmaraton w 1:45:30 to jakie tempo?','a gdybym pobiegł szybciej?','3'])
  assert.match(w[1].wynik.pytanie.opis,/„szybciej” nie jest liczbą/)
  assert.ok(w[2].wynik.uwagi.includes('liczba bez jednostki: przyjęto sekundy na kilometr'))
  assert.equal(w[2].wynik.liczby.find(l=>l.nazwa==='tempo').zapis,'4:57/km')
})
test('„dlaczego dziś mocno?” przy biegu długim: narzędzie nie rozstrzyga; korekta dnia liczy inny dzień', ()=>{
  const dane=profil('bezZegarka'),d=krok(nowyRejestr(),'dlaczego',{oczekiwany:'mocny'},{dane})
  assert.equal(d.wynik.wejscie.jednostka.typ,'Długi bieg');assert.equal(d.wynik.zalozeniePytania.zgodne,null);assert.ok(d.wynik.uwagi.some(u=>/sama nazwa nie mówi/.test(u)))
  assert.equal(krok(d.rejestr,'popraw',{okres:'zeszły tydzień'},{dane}).wynik.pytanie.co,'dzień')
  const brak=krok(d.rejestr,'popraw',{okres:'wczoraj'},{dane});assert.equal(brak.wynik.stan,'brak danych');assert.equal(brak.rejestr.wpisy[0].wazne,true,'nieudana korekta nie unieważnia obliczenia')
  const a=profil('ambitny','2026-12-15'),k=kroki([['dlaczego',{}],['popraw',{okres:'wczoraj'}]],a)
  assert.equal(k.wynik.wejscie.jednostka.dzien,'2026-12-14');assert.equal(k.rejestr.wpisy[0].wazne,false);assert.equal(k.wynik.korekta.bylo.dzien,'2026-12-15')
})
test('okrążenia z sumy okresu są nazwane sumą okresu', ()=>{
  const k=kroki([['statystyki',{skala:'tydzien'}],['na_stadionie',{}]],profil('ambitny','2026-12-17'))
  assert.ok(k.wynik.uwagi.some(u=>/suma okresu/.test(u)))
})
test('narzędzia rozmowy: schematy zamknięte, nieznane pole i brak danych kończą się stanem, nie wyjątkiem', ()=>{
  assert.equal(narzedziaRozmowy().length,8)
  for(const n of narzedziaRozmowy())assert.equal(n.input_schema.additionalProperties,false,n.name)
  assert.equal(krok(nowyRejestr(),'na_kilometr',{cos:1}).wynik.stan,'błąd wywołania')
  assert.equal(krok(nowyRejestr(),'plan_trenera',{}).wynik.stan,'brak danych')
  assert.equal(kroki([A,['co_gdyby',{}]]).wynik.stan,'dopytaj')
  assert.equal(kontraktRozmowy().pytania.length,8)
})

const OCZEKIWANE_STANY={poczatkujaca:{forma:'brak','tętno':'brak',plan:'brak',starty:'brak'},powrot:{forma:'brak','plan trenera':'brak',plan:'dostępne'},rekreacyjny:{forma:'dostępne','plan trenera':'brak',odcinki:'brak'},
  ambitny:{'plan trenera':'dostępne',odcinki:'dostępne',forma:'dostępne'},maratonka:{'plan trenera':'dostępne',odcinki:'brak'},gorski:{'przewyższenia':'dostępne',prognoza:'brak'},stadion:{odcinki:'dostępne','plan trenera':'dostępne'},
  nieregularny:{forma:'brak',plan:'brak','tętno':'brak'},urzadzenia:{'urządzenia':'dostępne',forma:'dostępne'},bezZegarka:{'tempo w ruchu':'brak',postoje:'brak','tętno':'brak','przewyższenia':'brak',dystans:'częściowe','wpisy ręczne':'dostępne'}}
test('dziesięć profili: stan wiedzy odróżnia to, co jest, od tego, czego nie ma', ()=>{
  assert.equal(PROFILE_SPORTOWE.length,10)
  for(const k of PROFILE_SPORTOWE){
    const s=stanWiedzy(profil(k))
    for(const [obszar,stan] of Object.entries(OCZEKIWANE_STANY[k]))assert.equal(s.obszary.find(o=>o.obszar===obszar).stan,stan,k+': '+obszar)
    assert.equal(s.obszary.find(o=>o.obszar==='cel jednostki').stan,'brak',k)
    for(const o of s.obszary)if(o.stan!=='dostępne')assert.ok(o.powod,k+': '+o.obszar+' bez powodu')
  }
})
test('profile: narzędzie niedostępne według stanu wiedzy naprawdę nie daje liczb', ()=>{
  for(const k of PROFILE_SPORTOWE){
    const dane=profil(k),s=stanWiedzy(dane)
    for(const n of s.niedostepne){
      const w=krok(nowyRejestr(),n.narzedzie,{},{dane}).wynik
      assert.ok(!['policzone'].includes(w.stan)||n.narzedzie==='obciazenie'||n.narzedzie==='prognoza',k+': '+n.narzedzie+' → '+w.stan)
      if(n.narzedzie==='obciazenie')assert.ok(w.liczby.filter(l=>/świeżość|forma|zmęczenie/.test(l.nazwa)).every(l=>l.wartosc===null),k+': forma bez podstawy')
      if(n.narzedzie==='prognoza')assert.equal(krok(nowyRejestr(),'prognoza',{cel:{nazwa:'półmaraton'}},{dane}).wynik.liczby.filter(l=>l.wartosc!==null).length,0,k)
    }
  }
})
test('profile: brak pomiaru nie jest zerem, a drugi zegarek nie podwaja kilometrów', ()=>{
  const bez=krok(nowyRejestr(),'statystyki',{skala:'miesiac'},{dane:profil('bezZegarka')}).wynik
  for(const n of ['tempo w ruchu','postoje'])for(const l of bez.liczby.filter(x=>x.nazwa===n))assert.equal(l.wartosc,null,n)
  const u=profil('urzadzenia'),jeden={...u,zapisy:u.zapisy.filter(z=>z.dostawca==='biegamy')}
  const d=x=>krok(nowyRejestr(),'statystyki',{skala:'rok'},{dane:x}).wynik.liczby.find(l=>l.nazwa==='dystans').wartosc
  assert.equal(d(u),d(jeden))
})
test('prognoza: wynik z trasy górskiej nie jest podstawą, a prognoza zawsze jest przedziałem', ()=>{
  const g=krok(nowyRejestr(),'prognoza',{cel:{nazwa:'półmaraton'}},{dane:profil('gorski')}).wynik
  assert.equal(g.liczby.filter(l=>l.wartosc!==null).length,0);assert.match(JSON.stringify(g),/podejś|górsk/)
  const p=krok(nowyRejestr(),'prognoza',{wynik:{dystans:km(10),czas:{zapis:'46:40'}},cel:{nazwa:'półmaraton'}}).wynik
  for(const poziom of Object.keys(POZIOMY)){const t=odpowiedzSportowa(p,{poziom}).tekst;assert.match(t,/od 1:42:58 do 1:45:23/,poziom);assert.match(t,/szacunek|nie obietnic/,poziom)}
})

const wyniki=()=>{
  const l=PRZYKLADY.przyklady.map(p=>p.odpowiedz),dane=profil('ambitny','2026-12-17')
  for(const k of PROFILE_SPORTOWE){const d=profil(k);for(const [n,a] of [['statystyki',{skala:'miesiac'}],['obciazenie',{}],['rekordy',{}],['plan_wykonanie',{skala:'miesiac'}],['plan_trenera',{}],['porownaj_start',{}],['dlaczego',{}]])l.push(krok(nowyRejestr(),n,a,{dane:d}).wynik)}
  for(const s of [[A,['na_kilometr',{}]],[A,['na_stadionie',{}]],[A,['co_gdyby',{kierunek:'wolniej'}]],[A,['co_gdyby',{kierunek:'wolniej',o:{wartosc:10}}]],[A,['do_celu',{cel:{czas:{zapis:'45:00'}}}]],[A,['do_celu',{}]],[A,['popraw',{zmiany:{czas:{zapis:'47:40'}}}]]])l.push(kroki(s,dane).wynik)
  return l
}
test('trzy poziomy: budżet liczb i znaków, a każda liczba w tekście ma ślad w wyniku narzędzia', ()=>{
  const l=wyniki();assert.ok(l.length>=100,String(l.length))
  for(const w of l)for(const poziom of Object.keys(POZIOMY)){
    const o=odpowiedzSportowa(w,{poziom}),P=POZIOMY[poziom],kto=w.funkcja+'/'+poziom
    assert.ok(o.tekst.length>0&&o.tekst.length<=P.znakow,kto+': '+o.tekst.length);assert.ok(o.liczby.length<=P.liczb,kto)
    const s=sladOdpowiedzi(o,w);assert.deepEqual(s.obce,[],kto+': '+o.tekst)
    for(const x of o.liczby.filter(y=>y.wartosc!==null)){assert.ok(x.zapis&&x.jednostka,kto);assert.ok(x.zrodlo||x.podstawa,kto+': '+x.nazwa+' bez źródła i podstawy')}
    if(poziom==='krotka'&&o.liczby.length)assert.ok(!/[\/%×−]/.test(o.tekst),kto+': znak nie do powiedzenia: '+o.tekst)
    if(w.stan==='dopytaj')assert.equal(o.liczby.length,0,kto)
  }
})
test('odpowiedź szczegółowa: wartość dokładna, źródło, podstawa, metoda z zakresem i ograniczeniami', ()=>{
  const w=krok(nowyRejestr(),'obciazenie',{},{dane:profil('ambitny')}).wynik,o=odpowiedzSportowa(w,{poziom:'szczegolowa'})
  assert.deepEqual(o.metody,['obciazenie','forma','monotonia']);assert.match(o.tekst,/Calvert/);assert.match(o.tekst,/niepotwierdzone w źródle/);assert.match(o.tekst,/Ograniczenia:/)
  assert.equal(o.liczby.length,w.liczby.filter(l=>l.wartosc!==null).length+w.liczby.filter(l=>l.wartosc===null).length)
})
test('brak liczby jest nazwany z powodem na każdym poziomie i nigdy nie staje się zerem', ()=>{
  const w=krok(nowyRejestr(),'plan_trenera',{},{dane:profil('rekreacyjny')}).wynik
  for(const poziom of Object.keys(POZIOMY)){const o=odpowiedzSportowa(w,{poziom});assert.equal(o.liczby.length,0);assert.match(o.tekst,/plan ułożyła sama osoba/);assert.ok(!/\b0\b/.test(o.tekst),o.tekst)}
})
test('rejestr metod: każda funkcja ma metodę, każda metoda źródło z oceną pewności, zakres i ograniczenia', ()=>{
  // popraw nie ma własnej metody: jego wynik jest wynikiem funkcji, którą poprawia.
  for(const f of [...FUNKCJE,...NARZEDZIA_ROZMOWY].filter(f=>f.nazwa!=='popraw'))assert.ok(metodyDla(f.nazwa).length,f.nazwa)
  const PEWNOSC=new Set(['definicja','rekord wydawcy','źródło wtórne','niepotwierdzone w źródle','umowa BiegaMy','fragment wyszukiwarki'])
  for(const [id,m] of Object.entries(METODY)){assert.ok(m.wzor&&m.zakres&&m.ograniczenia.length&&m.zrodla.length,id);for(const z of m.zrodla)assert.ok(PEWNOSC.has(z.pewnosc),id+': '+z.pewnosc)}
  for(const l of Object.values(METODY_FUNKCJI))for(const id of l)assert.ok(METODY[id],id)
  assert.ok(METODY.prognoza.zrodla.some(z=>z.pewnosc==='niepotwierdzone w źródle'&&/1,06/.test(z.opis)),'wykładnik 1,06 musi być oznaczony jako niepotwierdzony w pracy z 1981 r.')
  assert.ok(METODY.monotonia.zrodla.some(z=>z.pewnosc==='niepotwierdzone w źródle'))
  assert.ok(!/diagnoz|bezpieczn[ya] próg/.test(JSON.stringify(Object.values(METODY).map(m=>m.wzor))))
})

test('pakiet dla modelu: zapis zamiast wartości, co najmniej 70% mniej kontekstu, a ślad liczb zostaje pełny', ()=>{
  let pelne=0,male=0,n=0
  for(const w of wyniki()){
    const {pakiet}=pakietDlaModelu(w,{zgody:ZGODA});assert.ok(pakiet,w.funkcja)
    pelne+=rozmiar(w).znaki;male+=rozmiar(pakiet).znaki;n++
    assert.ok(!JSON.stringify(pakiet).includes('"wartosc"')&&!pakiet.watek&&!pakiet.wejscie,w.funkcja)
    for(const poziom of ['krotka','normalna']){const o=odpowiedzSportowa(w,{poziom}),s=sprawdzWypowiedz(o.tekst,[pakietDlaModelu(w,{zgody:ZGODA,poziom}).pakiet]);assert.deepEqual(s.obce,[],w.funkcja+'/'+poziom+': '+o.tekst)}
  }
  assert.ok(male/pelne<=.3,'pakiet to '+Math.round(100*male/pelne)+'% pełnego wyniku ('+n+' wyników)')
})
test('model nie ustanawia liczb: wypowiedź z liczbą spoza pakietu jest odrzucana, także słowną', ()=>{
  const w=kroki([A]).wynik,p=[pakietDlaModelu(w,{zgody:ZGODA}).pakiet]
  assert.equal(sprawdzWypowiedz('Wychodzi 4:40/km, czyli 12,9 km/h.',p).zgodne,true)
  assert.deepEqual(sprawdzWypowiedz('Wychodzi 4:40/km, w półmaratonie dałoby to około 1:38:20.',p).obce,['1:38:20'])
  assert.equal(sprawdzWypowiedz('To tempo utrzymasz przez pięć minut.',p).zgodne,false)
})
test('zgody: bez zgody na dane sportowe wynik z dziennika nie wychodzi do modelu, arytmetyka wychodzi', ()=>{
  const dane=profil('ambitny'),s=krok(nowyRejestr(),'statystyki',{skala:'tydzien'},{dane}).wynik,a=kroki([A]).wynik
  assert.equal(pakietDlaModelu(s,{zgody:{model:true}}).pakiet,null);assert.match(pakietDlaModelu(s,{zgody:{model:true}}).powod,/lokalnie/)
  assert.ok(pakietDlaModelu(a,{zgody:{model:true}}).pakiet);assert.equal(pakietDlaModelu(a,{zgody:{}}).pakiet,null)
  assert.equal(pakietDlaModelu(kroki([['statystyki',{skala:'tydzien'}],['na_kilometr',{}]],dane).wynik,{zgody:{model:true},zakres:'sport'}).pakiet,null)
  const bez=narzedziaDlaModelu({zgody:{model:true}}).map(n=>n.name)
  assert.ok(!bez.some(n=>/statystyki|rekordy|obciazenie|plan_|porownaj_start|dlaczego|wyjasnij|interwaly_wykonanie/.test(n)),bez.join());assert.ok(bez.includes('kalkulator_tempo'))
  assert.deepEqual(narzedziaDlaModelu({zgody:{}}),[])
})
test('XXIII-02: plan nie wraca przez historię po wyłączeniu ani po cofnięciu zgody', ()=>{
  const dane=profil('ambitny','2026-12-17');let r=nowyRejestr()
  const k=krok(r,'dlaczego',{dzien:'2026-12-18'},{dane});r=k.rejestr
  const odp=odpowiedzSportowa(k.wynik,{poziom:'normalna'}).tekst
  const historia=[fragment('osoba','Co mam jutro w planie?'),fragment('asystent',odp,{zakres:r.wpisy.at(-1).zakres,obliczenie:k.id}),fragment('osoba','A 10 km w 46:36 to jakie tempo?'),fragment('asystent','4:40/km.',{zakres:'pytanie'})]
  const ze=filtrujHistorie(historia,ZGODA);assert.equal(ze.pominiete,0);assert.equal(ze.historia[1].tresc,odp)
  const bez=filtrujHistorie(historia,{model:true})
  assert.equal(bez.pominiete,1);assert.equal(bez.historia[1].tresc,POMINIETE);assert.equal(bez.historia[3].tresc,'4:40/km.')
  assert.ok(!JSON.stringify(bez.historia).includes('11 km'),'plan z historii wyszedłby do modelu')
  assert.equal(kontrolaWysylki({messages:bez.historia,rejestr:filtrujRejestr(r,{model:true})},r,{model:true}).czyste,true)
  assert.equal(kontrolaWysylki({messages:historia.map(f=>({rola:f.rola,tresc:f.tresc}))},r,{model:true}).czyste,false,'kontrola musi wykryć niefiltrowaną historię')
  const skrot=skrotHistorii('Rozmowa o jutrzejszym biegu ciągłym 11 km i o tempie na 10 km.',historia)
  assert.equal(skrot.zakres,'sport');assert.equal(filtrujHistorie([skrot],{model:true}).historia.length,0)
  assert.equal(filtrujHistorie([{rola:'asystent',tresc:'Jutro 11 km.'}],ZGODA).pominiete,1,'fragment bez zakresu nie wychodzi')
  assert.equal(zakresLaczny(['pytanie','zdrowie','sport']),'zdrowie')
  assert.equal(filtrujRejestr(r,{model:true}).wpisy.length,0);assert.equal(r.wpisy.length,1,'lokalny rejestr osoby zostaje nienaruszony')
})
test('ekonomia: dobór narzędzi do pytania zmniejsza definicje co najmniej o połowę i nie gubi potrzebnego narzędzia', ()=>{
  const pelne=rozmiar(narzedziaDlaModelu({zgody:ZGODA})).znaki;let suma=0
  for(const p of PRZYKLADY.przyklady){const d=dobierzNarzedzia(p.pytanie,{zgody:ZGODA});assert.ok(d.narzedzia.some(n=>n.name==='kalkulator_'+p.wywolanie.funkcja),p.pytanie);suma+=rozmiar(d.narzedzia).znaki}
  assert.ok(suma/PRZYKLADY.przyklady.length<=pelne/2,Math.round(suma/PRZYKLADY.przyklady.length)+' z '+pelne)
  for(const [t,opis] of kontraktRozmowy().pytania)assert.ok(dobierzNarzedzia(t,{zgody:ZGODA,rejestr:{wpisy:[{}]}}).narzedzia.some(n=>n.name==='rozmowa_'+opis.split(/[ :]/)[0]),t)
  assert.equal(dobierzNarzedzia('opowiedz mi coś',{zgody:ZGODA}).wszystkie,true,'gdy żadna reguła nie pasuje, model dostaje wszystko')
  const zw=narzedziaDlaModelu({zgody:ZGODA,zwiezle:true}),pe=narzedziaDlaModelu({zgody:ZGODA})
  assert.deepEqual(zw.map(n=>[n.name,Object.keys(n.input_schema.properties)]),pe.map(n=>[n.name,Object.keys(n.input_schema.properties)]),'zwięzłe schematy mają te same pola')
  const stan=stanWiedzy(profil('poczatkujaca')),n=narzedziaDlaModelu({zgody:ZGODA,stan}).map(x=>x.name)
  assert.ok(!n.includes('rozmowa_plan_trenera')&&!n.includes('kalkulator_plan_wykonanie'));assert.ok(INSTRUKCJA.length<=760,'instrukcja urosła o regułę czterech rodzajów twierdzeń (Sports Brain III): limit 600 → 760 znaków')
})
test('pliki generowane z kodu są aktualne: kontrakt, WIARYGODNOSC.md i pomiar ekonomii', async ()=>{
  const g=await import('./odbior/generuj-sb2.mjs')
  assert.equal(readFileSync(tu('./kontrakt-sports-brain-2.json'),'utf8'),JSON.stringify(g.kontrakt(),null,1)+'\n')
  assert.equal(readFileSync(tu('./WIARYGODNOSC.md'),'utf8'),g.wiarygodnosc()+'\n')
  assert.equal(readFileSync(tu('./odbior/ekonomia-sb2.json'),'utf8'),JSON.stringify(g.ekonomia(),null,1)+'\n')
  const e=g.ekonomia();assert.ok(e.jednaTura.po<e.jednaTura.przed*.4,JSON.stringify(e.jednaTura))
})
test('kontrakty są zwykłym JSON-em i nie zawierają funkcji ani danych osób', ()=>{
  for(const k of [kontraktRozmowy(),kontraktOdpowiedzi()])assert.deepEqual(JSON.parse(JSON.stringify(k)),k)
  assert.equal(wywolaj('tempo',A[1]).stan,'policzone')
  assert.equal(sprawdzSlad('biegi 3',pulaLiczb(['3'])).zgodne,true)
})
