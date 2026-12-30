// Egzamin własny The Science of Running. Liczby modułu stoją obok niezależnego kalkulatora (egzamin/wzorzec.py, Python, bez plików One).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {zawodnik,ZAWODNICY,DZIS} from './dane-probne.mjs'
import {aktywne,fakt,srodowisko,dodaj,dni} from './dziennik.mjs'
import {podsumowanie,szereg,porownanie,granice,wobecPoprzedniego,wobecPoprzedniegoSezonu} from './statystyki.mjs'
import {obciazenieIRegeneracja} from './obciazenie.mjs'
import {prognozy,prog,trendWydolnosci,biegCiagly,CELE} from './wydolnosc.mjs'
import {analizaTreningu,zOdcinkow} from './odcinki.mjs'
import {zIntervals,POLA} from './intervals.mjs'
import {daneDlaWieslawa,portyWieslawa,PYTANIA,KONTRAKT} from './wieslaw.mjs'
import {okresStory,sprawdziany,kartaInterwalow} from './most.mjs'
import {dane,odpowiedzi} from './egzamin/odpowiedzi.mjs'
import {zbuduj} from '../sports-story/prezentacje.mjs'
import {modelKarty} from '../sports-story/karty.mjs'
import {pomiarTempa} from '../rodzaje.mjs'
const tu=import.meta.dirname,wzorzec=JSON.parse(fs.readFileSync(path.join(tu,'egzamin/wzorzec.json'),'utf8')),D=dane()
const fakty=x=>x&&typeof x==='object'?(Array.isArray(x)?x.flatMap(fakty):'kompletnosc' in x&&'jednostka' in x?[x]:Object.values(x).flatMap(fakty)):[]
const liczby=x=>x&&typeof x==='object'?Object.values(x).flatMap(liczby):typeof x==='number'?[x]:[]

test('egzamin: historia ma co najmniej 180 dni dla każdego z czterech zawodników',()=>{
  assert.equal(ZAWODNICY.length,4)
  for(const k of ZAWODNICY){const w=aktywne(D[k].zapisy).wpisy;assert.ok(dni(w[0].dzien,DZIS)>=180,k)}
})
test('egzamin: moduł zgadza się z niezależnym kalkulatorem referencyjnym w każdej liczbie',()=>{
  for(const k of ZAWODNICY)assert.deepEqual(odpowiedzi(D[k]),wzorzec[k],k)
  assert.ok(liczby(wzorzec).length>600)
})
test('egzamin: zapisany wzorzec naprawdę pochodzi z kalkulatora referencyjnego',t=>{
  if(spawnSync('python3',['-I','-c','import zoneinfo;zoneinfo.ZoneInfo("Europe/Warsaw")']).status!==0)return t.skip('brak python3 z bazą stref czasowych')
  const kat=fs.mkdtempSync(path.join(os.tmpdir(),'sor-')),plik=path.join(kat,'dane.json')
  fs.writeFileSync(plik,JSON.stringify(D))
  const r=spawnSync('python3',['-I',path.join(tu,'egzamin/wzorzec.py'),plik],{encoding:'utf8',maxBuffer:1<<26})
  fs.rmSync(kat,{recursive:true})
  assert.equal(r.status,0,r.stderr)
  assert.deepEqual(JSON.parse(r.stdout),wzorzec)
})
test('egzamin: porównanie umie się nie udać (zmieniony dystans zmienia odpowiedź)',()=>{
  const z=structuredClone(D.ola);z.zapisy.at(-1).metry+=1000
  assert.notDeepEqual(odpowiedzi(z),wzorzec.ola)
})
test('dziennik: poprawka, usunięcie, duplikat i ten sam bieg z dwóch źródeł',()=>{
  const z=D.piotr,a=aktywne(z.zapisy)
  assert.deepEqual(a.pominiete,{starszeWersje:2,usuniete:1,duplikaty:1,tenSamBieg:1,bezDnia:0})
  const poprawiony=z.zapisy.filter(x=>x.wersja===2&&x.aktywny!==false)[0]
  assert.equal(a.wpisy.find(x=>x.id===poprawiony.id).metry,poprawiony.metry)
  assert.equal(a.wpisy.filter(x=>x.dostawca==='intervals').length,0)
  // Bieg o 23:30 w Nowym Jorku należy do dnia miejscowego, choć w Polsce jest już następny dzień.
  assert.equal(a.wpisy.find(x=>x.id==='ny').dzien,'2026-11-03')
  assert.equal(new Date(a.wpisy.find(x=>x.id==='ny').utc).toISOString().slice(0,10),'2026-11-04')
})
test('statystyki: skale, granice sezonu i noc zmiany czasu',()=>{
  assert.deepEqual(granice('sezon','2026-10-31'),['2025-11-01','2026-10-31'])
  assert.deepEqual(granice('sezon','2026-11-01'),['2026-11-01','2027-10-31'])
  assert.deepEqual(granice('tydzien','2026-12-20'),['2026-12-14','2026-12-20'])
  assert.deepEqual(granice('miesiac','2026-02-10'),['2026-02-01','2026-02-28'])
  const w=aktywne(D.marek.zapisy).wpisy
  // Noc zmiany czasu: bieg o 1:30 i niedzielne wybieganie należą do tego samego dnia miejscowego.
  assert.equal(podsumowanie(w,'2026-10-25','2026-10-25').biegow,w.filter(x=>x.dzien==='2026-10-25').length)
  assert.ok(w.some(x=>x.id==='dst'&&x.dzien==='2026-10-25'))
  // Bieg o 23:20 ostatniego dnia sezonu zostaje w starym sezonie.
  const stary=podsumowanie(w,...granice('sezon','2026-10-31')),nowy=podsumowanie(w,'2026-11-01',DZIS)
  assert.ok(w.some(x=>x.id==='sezon'&&x.dzien==='2026-10-31'))
  assert.equal(stary.biegow+nowy.biegow,w.filter(x=>x.grupa==='bieg'&&srodowisko(x)!=='world').length)
  for(const skala of ['dzien','tydzien','miesiac','sezon','rok']){const s=szereg(w,{skala,dzis:DZIS,ile:5});assert.ok(s.length>=2,skala);assert.ok(s.at(-1).trwa)}
  assert.equal(szereg(w,{skala:'sezon',dzis:DZIS,ile:5}).length,2)
})
test('statystyki: World, spacer i trening siłowy nie wchodzą do kilometrów biegowych, bieżnia i stadion stoją osobno',()=>{
  const w=aktywne(D.marek.zapisy).wpisy,p=podsumowanie(w,'2026-12-01',DZIS)
  assert.equal(p.srodowiska.world.ile,1)
  assert.equal(p.srodowiska.spacer.ile,1)
  assert.ok(p.srodowiska['bieżnia'].ile>=2&&p.srodowiska.stadion.ile>=2&&p.srodowiska.inne.ile>=2)
  const recznie=w.filter(x=>x.dzien>='2026-12-01'&&x.dzien<=DZIS&&x.grupa==='bieg'&&srodowisko(x)!=='world').reduce((n,x)=>n+x.metry,0)
  assert.equal(p.dystans.wartosc,recznie)
  assert.equal(p.biegow+p.srodowiska.world.ile+p.srodowiska.spacer.ile+p.srodowiska.inne.ile,p.treningow)
})
test('statystyki: tempo okresu to suma czasów przez sumę dystansów, a porównanie ma jedną podstawę',()=>{
  const wpisy=[{dostawca:'a',id:'1',dzien:'2026-12-01',grupa:'bieg',rodzaj:'Spokojny',metry:10000,czas:3000,ruch:3000},{dostawca:'a',id:'2',dzien:'2026-12-02',grupa:'bieg',rodzaj:'Spokojny',metry:1000,czas:600,ruch:null}]
  const p=podsumowanie(wpisy,'2026-12-01','2026-12-02')
  assert.equal(p.tempoCalkowite.wartosc,327)
  assert.notEqual(p.tempoCalkowite.wartosc,450)
  assert.equal(p.tempoWRuchu.wartosc,300)
  assert.equal(p.tempoWRuchu.kompletnosc.stan,'częściowe')
  const q=podsumowanie(wpisy.map(x=>({...x,dzien:dodaj(x.dzien,-7),ruch:x.czas})),'2026-11-24','2026-11-25'),por=porownanie(p,q)
  assert.equal(por.tempo.podstawa,'calosc')
  assert.equal(por.tempo.zmiana.kierunek,'bez zmiany')
  assert.equal(p.tempoCalkowite.wartosc,pomiarTempa(wpisy).calkowite.tempo)
})
test('statystyki: brak tętna, kadencji i podejść to brak z powodem, nigdy zero',()=>{
  const w=aktywne(D.piotr.zapisy).wpisy,p=podsumowanie(w,dodaj(DZIS,-89),DZIS)
  for(const pole of ['tetnoSrednie','tetnoMaks','kadencja','podejscia','czasRuchu','tempoWRuchu']){assert.equal(p[pole].wartosc,null,pole);assert.equal(p[pole].kompletnosc.stan,'brak');assert.ok(p[pole].powodBraku)}
  assert.equal(p.strefy.tetno.sekundy,null)
  assert.ok(p.wiarygodnosc.bezDystansu+p.wiarygodnosc.bezPomiaruRuchu>0)
  const pusty=podsumowanie([],'2026-01-01','2026-01-31')
  assert.deepEqual(fakty(pusty).map(f=>f.wartosc),fakty(pusty).map(()=>null))
})
test('statystyki: plan kontra wykonanie i porównanie z poprzednim sezonem',()=>{
  const z=D.marek,w=aktywne(z.zapisy).wpisy,p=podsumowanie(w,dodaj(DZIS,-27),DZIS,{jednostki:z.jednostki})
  assert.equal(p.plan.wykonane+p.plan.niewykonane+p.plan.brakDanych,p.plan.minelo)
  assert.equal(p.plan.realizacja,Math.round(p.plan.wykonane/p.plan.minelo*100))
  const s=wobecPoprzedniegoSezonu(w,DZIS)
  assert.deepEqual(s.wczesniej,{od:'2025-11-01',do:'2025-12-20'})
  assert.ok(s.dystans.wartosc!==null&&s.tempo.zmiana.kierunek)
  assert.equal(wobecPoprzedniegoSezonu(aktywne(D.ola.zapisy).wpisy,DZIS).dystans.wartosc,null)
  assert.equal(wobecPoprzedniego(w,dodaj(DZIS,-6),DZIS).wczesniej.do,dodaj(DZIS,-7))
})
test('obciążenie: forma policzona, odmowa przy brakach, ciszy i krótkiej historii',()=>{
  const m=obciazenieIRegeneracja({wpisy:aktywne(D.marek.zapisy).wpisy,jednostki:D.marek.jednostki,dzis:DZIS,regeneracja:D.marek.regeneracja,odczucia:D.marek.odczucia})
  assert.equal(m.stanFormy,'policzona')
  assert.equal(m.bilans.wartosc,Math.round((m.dlugoterminowe.wartosc-m.krotkoterminowe.wartosc)*10)/10)
  assert.ok(m.seria.length>=28&&m.tygodnie.length===26)
  assert.equal(m.regeneracja.sen.tydzien.jednostka,'min')
  const p=obciazenieIRegeneracja({wpisy:aktywne(D.piotr.zapisy).wpisy,dzis:DZIS})
  assert.equal(p.stanFormy,'braki')
  for(const f of [p.krotkoterminowe,p.dlugoterminowe,p.bilans,p.monotonia]){assert.equal(f.wartosc,null);assert.match(f.powodBraku,/rodzaju albo czasu/)}
  assert.equal(p.regeneracja.stan,'brak danych')
  const e=aktywne(D.ewa.zapisy).wpisy
  assert.equal(obciazenieIRegeneracja({wpisy:e,dzis:'2026-09-10'}).stanFormy,'cisza')
  assert.equal(obciazenieIRegeneracja({wpisy:e,dzis:'2026-10-10'}).stanFormy,'za krótko')
  assert.equal(obciazenieIRegeneracja({wpisy:e,dzis:DZIS}).przerwy.length,1)
  assert.equal(obciazenieIRegeneracja({wpisy:[],dzis:DZIS}).stanFormy,'brak wpisów')
})
test('forma: prognozy na sześć dystansów z przedziałem, źródłem i odmową',()=>{
  const m=prognozy(aktywne(D.marek.zapisy).wpisy,DZIS)
  assert.deepEqual(m.map(p=>p.dystans),Object.keys(CELE))
  for(const p of m.filter(x=>x.prognoza.wartosc!==null)){assert.ok(p.prognoza.zakres.od<=p.prognoza.wartosc&&p.prognoza.wartosc<=p.prognoza.zakres.do);assert.match(p.prognoza.zrodlo,/Riegela/);assert.ok(p.ograniczenia.length)}
  assert.equal(m.find(p=>p.dystans==='maraton').prognoza.wartosc,null)
  assert.equal(m.find(p=>p.dystans==='1 km').prognoza.podstawa,'daleka ekstrapolacja')
  // Dalsza ekstrapolacja ma szerszy przedział względny niż bliska.
  const szer=p=>(p.prognoza.zakres.do-p.prognoza.zakres.od)/p.prognoza.wartosc
  assert.ok(szer(m.find(p=>p.dystans==='1 km'))>szer(m.find(p=>p.dystans==='5 km')))
  // Wynik starszy niż 183 dni nie daje prognozy; bieżnia i World nie są wynikiem.
  const jeden=[{dostawca:'a',id:'1',dzien:'2026-06-14',grupa:'bieg',rodzaj:'Start',metry:10000,czas:2910}]
  assert.ok(prognozy(jeden,'2026-12-14').some(p=>p.prognoza.wartosc!==null))
  assert.ok(prognozy(jeden,'2026-12-15').every(p=>p.prognoza.wartosc===null&&p.prognoza.powodBraku))
  const bieznia=[{dostawca:'a',id:'1',dzien:'2026-12-01',grupa:'bieg',rodzaj:'Start',metry:5000,czas:1200,szczegoly:{teren:'Bieżnia mechaniczna'}},{dostawca:'a',id:'2',dzien:'2026-12-02',grupa:'bieg',rodzaj:'Start',metry:5000,czas:1100,zrodlo:'gra'}]
  assert.ok(prognozy(bieznia,DZIS).every(p=>p.prognoza.wartosc===null&&p.prognoza.powodBraku))
  assert.equal(prog(bieznia,DZIS).tempo.wartosc,null)
  const g=prog(aktywne(D.marek.zapisy).wpisy,DZIS)
  assert.ok(g.tempo.zakres.od<=g.tempo.wartosc&&g.strefy.length===5)
  // Próg liczy się ze startu, a nie ze spokojnego treningu na tym samym dystansie: musi być szybszy od tempa spokojnych biegów.
  assert.match(g.tempo.zrodlo,/zawody/)
  assert.ok(g.tempo.wartosc<trendWydolnosci(aktywne(D.marek.zapisy).wpisy,DZIS).tempoSpokojnych.miesiace.at(-2).tempo-30)
})
test('forma: trend wydolności, dryf i ekonomia odmawiają bez tętna',()=>{
  const t=trendWydolnosci(aktywne(D.ola.zapisy).wpisy,DZIS)
  assert.ok(t.efektywnosc.wartosc>0&&t.efektywnosc.liczbaBiegow>=5)
  const p=trendWydolnosci(aktywne(D.piotr.zapisy).wpisy,DZIS)
  assert.equal(p.efektywnosc.wartosc,null)
  assert.match(p.efektywnosc.powodBraku,/jest 0, trzeba 5/)
  const dlugi=aktywne(D.marek.zapisy).wpisy.findLast(x=>x.rodzaj==='Długi'),c=biegCiagly(dlugi)
  assert.ok(c.dryf.wartosc>0&&c.ekonomia.wartosc>0&&c.krok.wartosc>0.8&&c.krok.wartosc<1.6)
  const bez=biegCiagly(aktywne(D.piotr.zapisy).wpisy.at(-1))
  assert.deepEqual([bez.dryf.wartosc,bez.ekonomia.wartosc,bez.krok.wartosc],[null,null,null])
})
test('interwały: każde powtórzenie i przerwa, cel, pierwszy i ostatni, podobne jednostki, trening niedokończony',()=>{
  const t=D.marek.treningi,ost=t.at(-1),a=analizaTreningu(ost,t)
  assert.equal(a.stan,'policzone')
  assert.equal(a.powtorzenia.length,ost.plan.powtorzen)
  assert.equal(a.powtorzenia.filter(x=>x.przerwa).length,ost.plan.powtorzen-1)
  assert.ok(a.powtorzenia.every(x=>x.wobecCelu!==null&&x.tetno>0))
  assert.equal(a.pierwszeOstatnie.wartosc,Math.round((a.powtorzenia.at(-1).tempo-a.powtorzenia[0].tempo)*10)/10)
  assert.ok(a.odpoczynek.spadek.wartosc>0&&a.odpoczynek.spadekMinuta.wartosc>0)
  assert.ok(a.podobne.length>=2&&a.podobne.every(x=>x.dzien<ost.dzien&&x.powtorzen>=4))
  assert.equal(a.plan.stan,'zgodny')
  const przerwany=t.find(x=>x.dzien==='2026-11-24'),b=analizaTreningu(przerwany,t)
  assert.equal(b.plan.stan,'niedokończony')
  assert.equal(b.plan.brakuje,przerwany.plan.powtorzen-4)
  assert.equal(b.plan.pary.length,4)
  assert.equal(b.stan,'policzone')
  // Jedno powtórzenie: odmowa wskaźników serii, powtórzenie zostaje na liście.
  const jedno=analizaTreningu({id:'x',dzien:'2026-12-01',plan:{powtorzen:5,metry:1000,tempo:{od:230,do:240}},odcinki:[{rodzaj:'praca',metry:1000,czas:236}]})
  assert.equal(jedno.tempo.wartosc,null)
  assert.equal(jedno.powtorzenia.length,1)
  assert.equal(jedno.plan.brakuje,4)
  assert.equal(analizaTreningu({id:'y',dzien:'2026-12-01',odcinki:[]}).stan,'brak odcinków')
  // Bez tętna: liczby tempa są, spadek tętna w przerwie to brak.
  const bezT=analizaTreningu({...ost,odcinki:ost.odcinki.map(({tetno,tetnoKoniec,tetnoPoczatek,tetnoPoMinucie,...o})=>o)})
  assert.equal(bezT.tempo.wartosc,a.tempo.wartosc)
  assert.equal(bezT.odpoczynek.spadek.wartosc,null)
  assert.equal(zOdcinkow([{rodzaj:'przerwa',czas:60}]),null)
})
test('Intervals: adapter nie przepuszcza danych o zdrowiu bez zgody i nie przelicza gotowych wskaźników',()=>{
  const a={total_elevation_gain:120,average_heartrate:151.4,max_heartrate:176,average_cadence:86,icu_hr_zone_times:[600,900,300,60,20,10,5],icu_training_load:74,decoupling:3.2,icu_rpe:6,
    icu_intervals:[{type:'WORK',distance:1000,moving_time:232,average_heartrate:168},{type:'RECOVERY',distance:200,moving_time:120}]}
  const bez=zIntervals(a)
  assert.deepEqual(bez.pomiary,{podejscia:120,kadencja:172,odcinki:[{rodzaj:'praca',metry:1000,czas:232},{rodzaj:'przerwa',metry:200,czas:120}]})
  assert.deepEqual(bez.zewnetrzne,{})
  assert.deepEqual(bez.pominiete.sort(),['average_heartrate','decoupling','icu_hr_zone_times','icu_rpe','icu_training_load','max_heartrate'])
  const ze=zIntervals(a,{zdrowie:true})
  assert.equal(ze.pomiary.tetno,151)
  assert.deepEqual(ze.pomiary.strefyTetna,[600,900,300,60,35])
  assert.equal(ze.zewnetrzne.dryf.przeliczone,false)
  assert.equal(ze.pomiary.odcinki[0].tetno,168)
  assert.ok(Object.values(POLA).every(p=>p.do&&p.status))
})
test('kontrakt dla Wiesława: siedem pytań, każda liczba ma źródło, jednostkę, zakres dat i kompletność',()=>{
  for(const k of ZAWODNICY){
    const d=daneDlaWieslawa(D[k])
    assert.equal(d.kontrakt,KONTRAKT)
    assert.deepEqual(Object.keys(d.pytania),Object.keys(PYTANIA))
    for(const [n,p] of Object.entries(d.pytania)){
      assert.ok(['gotowe','częściowe','brak danych'].includes(p.stan),k+n)
      for(const f of p.fakty){
        assert.ok(f.nazwa&&f.jednostka,k+n)
        assert.ok(['brak','pełne','częściowe'].includes(f.kompletnosc.stan))
        if(f.wartosc===null){assert.ok(f.powodBraku,k+n+f.nazwa);assert.equal(f.kompletnosc.stan,'brak')}
        else{assert.ok(f.zrodlo,k+n+f.nazwa);assert.ok(f.okres?.od<=f.okres?.do,k+n+f.nazwa);assert.equal(f.powodBraku,null)}
      }
      assert.equal(p.brakujace.length,p.fakty.filter(f=>f.wartosc===null).length)
    }
    assert.ok(liczby(d).every(Number.isFinite),k)
    const tekst=JSON.stringify(d).toLowerCase()
    for(const slowo of ['kontuzj','uraz','chorob','diagnoz','przetrenowani','undefined'])assert.ok(!tekst.includes(slowo),k+' '+slowo)
  }
})
test('kontrakt dla Wiesława: wczorajsze interwały, dzisiejszy bieg, pusty dziennik i porty Cloud III',()=>{
  const m=D.marek,wt=daneDlaWieslawa({...m,dzis:'2026-12-16'}).pytania.wczorajszeInterwaly
  assert.equal(wt.trening.wczoraj,true)
  assert.equal(wt.trening.dzien,'2026-12-15')
  assert.ok(wt.odcinki.length===wt.powtorzenia.length&&wt.poprzedniTakiSam)
  assert.equal(daneDlaWieslawa(m).pytania.wczorajszeInterwaly.trening.wczoraj,false)
  const g=daneDlaWieslawa(m).pytania.dlaczegoGorzej
  assert.ok(g.czynniki.length&&g.czynniki.every(c=>c.kod)&&g.nieZnamy.length&&g.zastrzezenie)
  const pusty=daneDlaWieslawa({zapisy:[],dzis:DZIS})
  for(const p of Object.values(pusty.pytania)){assert.equal(p.stan,'brak danych');assert.ok(p.fakty.every(f=>f.wartosc===null))}
  // Bez zgody na dane o zdrowiu w AI wołający nie podaje regeneracji i kontrakt jej nie ma.
  const bez=daneDlaWieslawa({...m,regeneracja:null,odczucia:null})
  assert.ok(!JSON.stringify(bez).includes('pomiary regeneracji'))
  const pr=daneDlaWieslawa(m).pytania.prezentacjaSezonu.prezentacja
  assert.equal(pr.kontrakt,'wieslaw-prezentacja-v1')
  assert.ok(pr.slajdy.length===5&&pr.slajdy.every(s=>s.id&&s.tytul&&s.fakty.length&&s.narracja===null))
  const porty=portyWieslawa(m),f=porty.forma()
  assert.deepEqual(Object.keys(f),['wartosc','jednostka','zmiana','podstawa'])
  assert.ok(porty.seria('dystans',{od:'2026-11-01'}).every(x=>'etykieta' in x&&'wartosc' in x&&x.jednostka==='m'))
  assert.ok(porty.analizaTreninguGlosem(m.treningi.at(-1).id).odcinki.every(o=>o.nr&&o.metry&&o.czas))
  assert.equal(portyWieslawa({zapisy:[],dzis:DZIS}).forma().wartosc,null)
})
test('most do My Running Story: prezentacje i karty powstają z liczb tego modułu',()=>{
  const z=D.marek,w=aktywne(z.zapisy).wpisy,[od]=granice('sezon',DZIS),o=okresStory(w,od,DZIS,{nazwa:'Sezon 2026/2027'})
  assert.equal(o.metry,podsumowanie(w,od,DZIS).dystans.wartosc)
  assert.equal(o.silnik,'biegamy-sport-science-v1')
  const s=sprawdziany(w,dodaj(DZIS,-182),DZIS)
  for(const [rodzaj,dane] of [['sezon',{okres:o,rekordy:s.rekordy}],['forma',{okres:okresStory(w,dodaj(DZIS,-89),DZIS),sprawdziany:s.sprawdziany}],['dni30',{okres:okresStory(w,dodaj(DZIS,-29),DZIS)}]]){const p=zbuduj(rodzaj,dane);assert.equal(p.stan,'gotowa',rodzaj);assert.ok(p.ekrany.length>=3)}
  assert.equal(s.sprawdziany.length,2)
  const tydz=okresStory(w,...granice('tydzien',DZIS),{nazwa:'Tydzień'})
  assert.notEqual(modelKarty({rodzaj:'tydzien',dane:{okres:tydz}}).stan,'brak danych')
  assert.notEqual(modelKarty({rodzaj:'interwaly',dane:kartaInterwalow(analizaTreningu(z.treningi.at(-1),z.treningi))}).stan,'brak danych')
  assert.equal(zbuduj('sezon',{okres:okresStory([],od,DZIS)}).stan,'za mało danych')
})
test('fakt: brak to null z powodem, częściowe pokrycie jest nazwane',()=>{
  assert.deepEqual(fakt('x',NaN,'m').kompletnosc,{stan:'brak',pokrycie:null})
  assert.equal(fakt('x',0,'m',{zrodlo:'z'}).wartosc,0)
  assert.equal(fakt('x',5,'m',{pokrycie:.5}).kompletnosc.stan,'częściowe')
  assert.equal(fakt('x',null,'m').powodBraku,'brak pomiaru')
})
