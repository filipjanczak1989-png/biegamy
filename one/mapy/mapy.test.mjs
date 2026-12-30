// Odbiór map i analizy trasy. Wszystko na danych zmyślonych. Uruchomienie: node --test one/mapy/mapy.test.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {doFit,doGpx,doTcx,los} from '../swiat-przebieg.mjs'
import {odleglosc} from '../przebieg.mjs'
import * as silnik from '../../native-run/wzorzec/silnik.mjs'
import {zPliku,zIntervals,zNativeRun,zCzegokolwiek} from './zrodla.mjs'
import {analiza,porownaj,luki,polozenieW,skorygowane,koszt,planNatywny,strefyTetna,WERSJA} from './analiza.mjs'
import {merkator,zMerkatora,tor,uprosc,znaczniki,klasy,najblizszy,metrow} from './geometria.mjs'
import {nowaStrefa,ukryj,przytnijKonce,doUdostepnienia,miniatura,eksportGpx,wStrefie} from './prywatnosc.mjs'
import {scena,klatka,karta,prezentacja,animacja,czasKlatki,WERSJE} from './kontrakty.mjs'
import {trasaProbna,KSZTALTY,POCZATEK,doNativeRun,doIntervals,sciezka} from './trasy-probne.mjs'
import {SCENARIUSZE,zbuduj} from './scenariusze.mjs'
import {serwer} from './demo/serwer.mjs'

const TU=fileURLToPath(new URL('./',import.meta.url))
const gotowe=new Map,sc=id=>{if(!gotowe.has(id)){const s=zbuduj(id,{silnik});gotowe.set(id,{...s,a:analiza(s.przebieg,{tetno:{maks:186}})})}return gotowe.get(id)}
const blisko=(jest,ma,ulamek,opis)=>assert.ok(Math.abs(jest-ma)<=Math.abs(ma)*ulamek,(opis??'')+' jest '+jest+', ma być '+ma+' ±'+ulamek*100+'%')
const dom=()=>nowaStrefa({...POCZATEK,promien:300},los(5))

test('każdy scenariusz odbiorczy daje dystans, czas i czas ruchu zgodne z prawdą o trasie',()=>{
  // Dopuszczalny błąd dystansu zależy od źródła: licznik urządzenia, ślad GPS z pliku, silnik telefonu z szumem odbiornika.
  const granica={fit:.001,tcx:.001,intervals:.001,gpx:.015,native:.03}
  for(const {id,zrodlo} of SCENARIUSZE){
    const s=sc(id),p=s.przebieg,pr=s.swiat.prawda,m=s.a.miary
    blisko(m.dystans.wartosc,pr.metry,granica[zrodlo],id+' dystans')
    assert.ok(Math.abs(m.czasCalkowity.wartosc-pr.czas)<=1,id+' czas całkowity')
    const postoje=pr.postoje.reduce((n,x)=>n+x.do-x.od,0)
    assert.ok(Math.abs(m.czasRuchu.wartosc-(pr.czas-postoje))<=Math.max(12,pr.postoje.length*12),id+' czas ruchu '+m.czasRuchu.wartosc+' wobec '+(pr.czas-postoje))
    blisko(m.tempoSrednie.wartosc,(pr.czas-postoje)/pr.metry*1000,granica[zrodlo]+.012,id+' tempo')
    assert.equal(s.a.wersja,WERSJA)
    assert.equal(p.slad,id!=='bez-gps')
  }
})
test('każda miara ma jednostkę, źródło i kompletność, a brak pomiaru to null ze stanem „brak”, nigdy zero',()=>{
  for(const {id} of SCENARIUSZE)for(const [nazwa,m] of Object.entries(sc(id).a.miary)){
    assert.ok(m.jednostka,id+' '+nazwa+' jednostka')
    assert.ok(['pełne','częściowe','brak'].includes(m.kompletnosc.stan))
    if(m.wartosc===null){assert.equal(m.kompletnosc.stan,'brak');assert.equal(m.zrodlo,null)}
    else{assert.ok(m.zrodlo,id+' '+nazwa+' źródło');assert.notEqual(m.kompletnosc.stan,'brak')}
  }
  const telefon=sc('spacer-2km').a,biezna=sc('bez-gps').a
  for(const k of ['tetnoSrednie','tetnoMaks','kadencja'])assert.equal(telefon.miary[k].wartosc,null,'native-run-v1 nie ma '+k)
  assert.match(telefon.miary.tetnoSrednie.kompletnosc.powod,/nie ma tętna/)
  assert.equal(telefon.strefyTetna.stan,'brak')
  for(const k of ['podejscia','zejscia','wysokoscMin','tempoSkorygowane','polozenie'])assert.equal(biezna.miary[k].wartosc,null,'bieżnia nie ma '+k)
  assert.ok(biezna.miary.dystans.wartosc>8000&&biezna.miary.tetnoSrednie.wartosc>100&&biezna.miary.kadencja.wartosc>150)
  assert.deepEqual([biezna.luki,tor(sc('bez-gps').przebieg).n,znaczniki(sc('bez-gps').przebieg)],[[],0,[]])
  // Strefy bez granic nie powstają. Z tętna maksymalnego powstają i mówią, skąd są.
  assert.equal(strefyTetna(sc('spokojny-10km').przebieg,null).stan,'brak')
  const st=sc('spokojny-10km').a.strefyTetna
  assert.deepEqual([st.stan,st.granice,st.jednostka],['policzone',[112,130,149,167],'s'])
  blisko(st.sekundy.reduce((n,x)=>n+x,0)+st.bezPomiaru,sc('spokojny-10km').przebieg.czas,.002)
})
test('stadion, interwały, maraton i długa trasa: okrążenia, powtórzenia, kilometry i najlepsze odcinki',()=>{
  const stadion=sc('stadion-400').a
  assert.equal(stadion.okrazenia.length,10)
  for(const o of stadion.okrazenia){blisko(o.metry,400,.01);blisko(o.czas,108,.01)}
  assert.deepEqual(stadion.najlepsze.map(x=>x.metry),[400,1000,1609.344])
  blisko(stadion.najlepsze[0].czas,108,.01)
  const i=sc('6x800').a.interwaly
  assert.equal(i.skad,'kroki zegarka')
  assert.equal(i.powtorzenia.length,6)
  for(const x of i.powtorzenia){blisko(x.metry,800,.02);blisko(x.czas,176,.02)}
  const mar=sc('maraton').a
  assert.equal(mar.kilometry.filter(k=>!k.niepelny).length,42)
  blisko(mar.kilometry.reduce((n,k)=>n+k.metry,0),mar.miary.dystans.wartosc,1e-6)
  assert.deepEqual(mar.najlepsze.map(x=>x.metry),[400,1000,1609.344,5000,10000,21097.5,42195])
  assert.deepEqual(mar.postoje.map(x=>x.skad),['brak ruchu','brak ruchu'])
  assert.ok(mar.postoje.every(x=>x.miejsce))
  const pol=sc('polmaraton').a
  assert.equal(pol.miary.dystans.zrodlo,'ślad GPS')
  assert.match(pol.miary.dystans.kompletnosc.powod,/1–2%/)
  assert.equal(pol.kilometry.filter(k=>!k.niepelny).length,21)
  // Druga połowa była szybsza i widać to w kilometrach.
  assert.ok(pol.kilometry[18].tempo<pol.kilometry[2].tempo)
})
test('trasa górska: podejścia, nachylenie i tempo skorygowane o nachylenie',()=>{
  const {a,przebieg:p,swiat}=sc('gorska')
  blisko(a.miary.podejscia.wartosc,swiat.prawda.wGore,.03)
  blisko(a.miary.zejscia.wartosc,swiat.prawda.wDol,.03)
  assert.ok(a.miary.wysokoscMaks.wartosc>1250&&a.miary.wysokoscMin.wartosc<645)
  // Pod górę tempo na płaskim jest szybsze niż zmierzone, w dół wolniejsze.
  const gora=a.kilometry[1],dol=a.kilometry.at(-2)
  assert.ok(gora.tempoSkorygowane<gora.tempo*.75&&dol.tempoSkorygowane>dol.tempo)
  assert.match(a.miary.tempoSkorygowane.zrodlo,/Minettiego/)
  // Stałe nachylenie ma wynik znany z wzoru: tempo podzielone przez stosunek kosztów.
  for(const nach of [-.08,-.03,0,.04,.1]){
    const s=trasaProbna([{s:1500,v:3}],{ksztalt:KSZTALTY.wahadlo(6000),gora:d=>500+d*nach,szumTempa:0}),q=zPliku(doFit(s),'stok.fit'),g=skorygowane(q)
    blisko(g.tempo,1000/3/(koszt(nach)/koszt(0)),.01,'nachylenie '+nach)
    assert.ok(g.pokrycie>.97)
  }
  assert.ok(Math.abs(koszt(0)-3.6)<1e-9)
  const kl=klasy(p,'nachylenie')
  assert.ok(Math.abs(kl.granice[0]+kl.granice.at(-1))<1e-9,'skala nachylenia jest symetryczna')
})
test('utrata GPS: luka jest luką, nie postojem i nie prostą kreską udającą trasę',()=>{
  const {a,przebieg:p}=sc('utrata-gps'),T=tor(p)
  assert.deepEqual(a.luki.map(x=>[x.od,x.do,x.rodzaj]),[[900,1200,'brak położenia'],[1800,1920,'brak zapisu']])
  assert.deepEqual(a.postoje,[])
  // Zegarek liczył dystans w tunelu, więc metry w luce są znane, a droga nie.
  blisko(a.luki[0].metry,900,.03)
  assert.ok(a.luki[0].prosta<a.luki[0].metry)
  assert.equal(T.odcinki.length,3)
  assert.equal(T.luki.length,2)
  assert.equal(polozenieW(p,1000),null)
  assert.ok(polozenieW(p,500))
  assert.ok(znaczniki(p).some(z=>z.miejsce===null)&&znaczniki(p).some(z=>z.miejsce))
  assert.equal(a.miary.polozenie.kompletnosc.stan,'częściowe')
  assert.ok(a.miary.polozenie.wartosc>80&&a.miary.polozenie.wartosc<87)
  // W pliku GPX dziura z ruchem wraca do czasu ruchu i zostaje opisana jako luka zapisu.
  const s=trasaProbna([{s:600,v:3},{s:120,v:3,bezZapisu:true},{s:600,v:3}],{ksztalt:KSZTALTY.wahadlo(5000),dystansUrzadzenia:false}),g=zPliku(doGpx({...s,stopy:[[600,720]]}),'luka.gpx'),ag=analiza(g)
  assert.deepEqual(ag.postoje,[])
  assert.deepEqual(g.lukiZapisu.map(x=>[x.od,x.do]),[[600,720]])
  assert.deepEqual(ag.luki.map(x=>x.rodzaj),['brak zapisu'])
  assert.ok(Math.abs(ag.miary.czasRuchu.wartosc-1320)<=1)
  // A prawdziwa pauza w GPX zostaje pauzą.
  const pz=zPliku(doGpx(trasaProbna([{s:600,v:3},{s:120,stop:true},{s:600,v:3}],{dystansUrzadzenia:false})),'pauza.gpx')
  assert.deepEqual([pz.lukiZapisu,pz.przerwy.map(x=>x.skad)],[[],['stoper']])
})
test('postoje: stoper, brak ruchu i miejsce postoju na mapie',()=>{
  const {a}=sc('postoje')
  assert.deepEqual(a.postoje.map(x=>x.skad),['brak ruchu','stoper','brak ruchu'])
  for(const [i,ile] of [45,180,30].entries())assert.ok(Math.abs(a.postoje[i].sekundy-ile)<=3,'postój '+i+': '+a.postoje[i].sekundy)
  assert.ok(a.postoje.every(x=>x.miejsce))
  assert.deepEqual(a.luki,[])
  assert.ok(a.miary.tempoCalkowite.wartosc>a.miary.tempoSrednie.wartosc+20)
  assert.match(a.miary.czasRuchu.zrodlo,/stoper/)
})
test('te same dane z pliku FIT, TCX i strumieni Intervals.icu dają te same liczby',()=>{
  const s=trasaProbna([{s:900,v:3.2,lap:true},{s:60,postoj:true},{s:900,v:2.8}],{ksztalt:KSZTALTY.miasto(),gora:d=>100+d*.01,szumGps:.3})
  const [f,t,i]=[zPliku(doFit(s),'a.fit'),zPliku(doTcx(s),'a.tcx'),zIntervals(doIntervals(s))].map(p=>analiza(p,{tetno:{maks:186}}))
  for(const k of ['dystans','czasCalkowity','tempoSrednie','tetnoSrednie','podejscia','tempoSkorygowane'])for(const x of [t,i])blisko(x.miary[k].wartosc,f.miary[k].wartosc,.004,k)
  assert.deepEqual([f.zrodlo,t.zrodlo,i.zrodlo],['plik FIT','plik TCX','Intervals.icu'])
  assert.deepEqual(i.postoje.map(x=>x.skad),['brak ruchu'])
  // Rozpoznanie po zawartości i odmowa dla nieznanego wejścia.
  assert.equal(zCzegokolwiek(doFit(s),{nazwa:'a.fit'}).format,'FIT')
  assert.equal(zCzegokolwiek(doIntervals(s)).format,'Intervals.icu')
  assert.equal(zCzegokolwiek(doNativeRun(s),{silnik}).format,'native-run-v1')
  assert.throws(()=>zCzegokolwiek({cos:1}),/Nie rozpoznaję/)
  assert.throws(()=>zIntervals({strumienie:[{type:'heartrate',data:[1,2]}]}),/osi czasu/)
  assert.throws(()=>zNativeRun(doNativeRun(s),{}),/silnik/)
})
test('natywny bieg: dystans śladu równa się wynikowi silnika, pauzy i okrążenia pochodzą z dziennika, plan idzie z kontraktu',()=>{
  const s=trasaProbna([{s:400,v:3,lap:true},{s:60,stop:true},{s:400,v:3.4,lap:true},{s:40,postoj:true},{s:300,v:3}],{ksztalt:KSZTALTY.petla(1500),szumGps:1,tetno:false,kadencja:false})
  const plan={id:'plan-probny',wersja:1,odcinki:[{rodzaj:'rozgrzewka',metry:1000,tempo:[320,345]},{rodzaj:'praca',metry:1500,tempo:[250,270]},{rodzaj:'schlodzenie',metry:5000}]}
  const z=doNativeRun(s,{okrazenia:true,plan}),p=zNativeRun(z,{silnik}),w=silnik.licz(z),a=analiza(p)
  assert.equal(Math.round(p.metry*100),Math.round((w.stan.metryZmierzone+w.stan.metrySzacowane)*100))
  assert.ok(Math.abs(p.czas*1000-w.stan.czasCalkowityMs)<=1000)
  assert.equal(a.miary.dystans.zrodlo,'silnik Native Run')
  assert.deepEqual(a.postoje.map(x=>x.skad),['stoper','brak ruchu'])
  assert.ok(Math.abs(a.postoje[0].sekundy-60)<=2&&Math.abs(a.postoje[1].sekundy-40)<=14)
  assert.ok(a.okrazenia.length>=3)
  for(let i=1;i<p.probki.length;i++)assert.ok(p.probki[i].d>=p.probki[i-1].d-1e-9,'dystans nie maleje')
  assert.deepEqual(a.plan.map(x=>x.stan),['wykonany','wykonany','przerwany'])
  assert.deepEqual(a.plan.map(x=>x.wTempie),['w tempie','za wolno',null])
  blisko(a.plan[0].wykonano.metry,1000,.01)
  assert.equal(planNatywny(p,[{rodzaj:'bieg',metry:1e6},{rodzaj:'bieg',metry:100}])[1].stan,'nie zaczęty')
  // Długa utrata sygnału w telefonie: odcinek bez pomiaru nie jest ani postojem, ani ruchem, i ma to napisane.
  const g=trasaProbna([{s:400,v:3},{s:400,v:3,bezGps:true},{s:400,v:3}],{ksztalt:KSZTALTY.wahadlo(3000),szumGps:1,tetno:false,kadencja:false}),pg=zNativeRun(doNativeRun(g),{silnik}),ag=analiza(pg)
  assert.deepEqual(ag.luki.map(x=>x.rodzaj),['brak położenia'])
  assert.deepEqual(ag.postoje,[])
  assert.ok(ag.miary.dystans.wartosc<g.prawda.metry)
  assert.ok(pg.przerwy.some(x=>x.skad==='brak pomiaru')?ag.miary.czasRuchu.kompletnosc.stan==='częściowe':ag.miary.dystans.kompletnosc.stan==='częściowe')
})
test('geometria: rzut, upraszczanie, klasy barw i najbliższy punkt',()=>{
  const [x,y]=merkator(51.1,17.03),q=zMerkatora(x,y)
  assert.ok(Math.abs(q.lat-51.1)<1e-9&&Math.abs(q.lon-17.03)<1e-9)
  const p=sc('spokojny-10km').przebieg,T=tor(p),tol=3/metrow(51.1),u=uprosc(T.x,T.y,0,T.n-1,tol)
  assert.deepEqual([u[0],u.at(-1)],[0,T.n-1])
  assert.ok(u.length<T.n/4)
  // Żaden pominięty punkt nie leży dalej od uproszczonej linii niż tolerancja.
  for(let k=0;k<u.length-1;k++)for(let i=u[k]+1;i<u[k+1];i++){
    const dx=T.x[u[k+1]]-T.x[u[k]],dy=T.y[u[k+1]]-T.y[u[k]],dl=dx*dx+dy*dy,w=dl?Math.max(0,Math.min(1,((T.x[i]-T.x[u[k]])*dx+(T.y[i]-T.y[u[k]])*dy)/dl)):0
    assert.ok(Math.hypot(T.x[i]-T.x[u[k]]-w*dx,T.y[i]-T.y[u[k]]-w*dy)<=tol*1.0001)
  }
  const kt=klasy(sc('6x800').przebieg,'tempo')
  assert.equal(kt.stan,'policzone')
  assert.ok(kt.granice[0]>kt.granice.at(-1),'wyższa klasa to szybsze tempo')
  assert.ok(new Set(kt.klasa).size>=3)
  assert.equal(klasy(sc('spacer-2km').przebieg,'tetno').stan,'brak')
  assert.ok(klasy(sc('spacer-2km').przebieg,'tetno').klasa.every(k=>k===-1))
  // Równy bieg nie dostaje pstrokatej trasy z samego szumu.
  assert.ok(new Set(klasy(p,'tempo').klasa).size<=3)
  const n=najblizszy(T,T.x[1234],T.y[1234])
  assert.ok(n.odleglosc<1e-12)
  const zn=znaczniki(p)
  assert.equal(zn.length,10)
  for(const z of zn)assert.ok(z.miejsce&&Math.abs(z.t-z.metry/1000*350)<6)
})
test('prywatność: trasa jest prywatna, a okolica domu znika przy każdym przejściu',()=>{
  const strefa=dom()
  // Dom nie jest środkiem zapisanego koła, ale leży w jego wnętrzu.
  const odDomu=odleglosc(POCZATEK,strefa)
  assert.ok(odDomu>1&&odDomu<=.4*300+1)
  assert.throws(()=>nowaStrefa({lat:51,lon:17,promien:20}),/promień/)
  for(const id of ['spokojny-10km','nawroty-petle','polmaraton','maraton','stadion-400','gorska']){
    const p=sc(id).przebieg,u=ukryj(p,[strefa]),widac=u.probki.filter(x=>x.lat!==undefined)
    assert.equal(wStrefie(widac.map(x=>[x.lat,x.lon]),[strefa]),0,id+': punkt w strefie')
    // Liczby zostają: to samo tętno, dystans i czas.
    assert.equal(u.probki.length,p.probki.length)
    assert.equal(u.probki.at(-1).d,p.probki.at(-1).d)
    // Ukrycie jest powtarzalne: ta sama trasa zawsze ucięta tak samo, więc kolejne eksporty niczego nie dopowiadają.
    assert.deepEqual(ukryj(p,[strefa]).ukryte,u.ukryte)
    if(u.slad)assert.ok(luki(u).filter(x=>x.rodzaj==='ukryte').length>=1,id)
    else assert.equal(id,'stadion-400','cały stadion leży w strefie, więc z trasy nie zostaje nic')
  }
  // Wahadło i pętla przechodzą obok domu wiele razy: każde przejście jest ukryte osobno.
  const wah=zPliku(doFit(trasaProbna([{s:4000,v:3}],{ksztalt:KSZTALTY.wahadlo(2000)})),'w.fit'),uw=ukryj(wah,[strefa])
  assert.equal(uw.ukryte.length,4)
  // Końce widocznego śladu nie leżą na jednym okręgu wokół strefy.
  const konce=[]
  for(const id of ['spokojny-10km','maraton','polmaraton','gorska']){
    const w=ukryj(sc(id).przebieg,[strefa]).probki
    for(let i=1;i<w.length;i++)if((w[i].lat===undefined)!==(w[i-1].lat===undefined)){const x=w[i].lat===undefined?w[i-1]:w[i];konce.push(odleglosc(x,strefa))}
  }
  assert.ok(konce.length>=6&&Math.max(...konce)-Math.min(...konce)>40,'końce w odległościach '+konce.map(Math.round))
  assert.ok(konce.every(x=>x>300))
  const p=sc('spokojny-10km').przebieg
  // Bez zgody nie wychodzi nic.
  assert.deepEqual(doUdostepnienia(p,{strefy:[strefa]}),{wersja:'trasa-udostepniona-v1',stan:'prywatna',odcinki:[]})
  assert.equal(doUdostepnienia(p,{strefy:[strefa],zgoda:'tak'}).stan,'prywatna')
  const ud=doUdostepnienia(p,{strefy:[strefa],zgoda:true})
  assert.equal(ud.stan,'udostępniona')
  assert.ok(ud.odcinki.flat().length<=200&&ud.odcinki.flat().length>=10)
  assert.equal(wStrefie(ud.odcinki.flat(),[strefa]),0)
  assert.ok(ud.odcinki.flat().every(q=>q.length===2),'bez czasu i wysokości')
  assert.ok(!JSON.stringify(ud).includes('promien')&&!JSON.stringify(ud).includes(String(strefa.sol)))
  // Bez wskazanej strefy znika początek i koniec.
  const bez=doUdostepnienia(p,{zgoda:true}),st=p.probki.find(x=>x.lat!==undefined)
  assert.equal(bez.ukryto,'początek i koniec')
  assert.ok(bez.odcinki.flat().every(([lat,lon])=>odleglosc({lat,lon},st)>400))
  assert.equal(doUdostepnienia(sc('bez-gps').przebieg,{zgoda:true}).stan,'bez śladu')
  assert.equal(doUdostepnienia(sc('stadion-400').przebieg,{zgoda:true,strefy:[strefa]}).stan,'za krótka')
  // Miniatura to sam kształt: liczby całkowite w kwadracie, żadnej współrzędnej.
  const m=miniatura(p,{strefy:[strefa]})
  assert.ok(m.odcinki.flat().every(([a,b])=>Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<=1000&&b>=0&&b<=1000))
  assert.ok(m.odcinki.flat().length<=60)
  assert.equal(miniatura(sc('bez-gps').przebieg),null)
  // Plik GPX domyślnie bez strefy, pełny tylko na wyraźne życzenie.
  const punkty=x=>[...x.matchAll(/lat="([\d.-]+)" lon="([\d.-]+)"/g)].map(q=>[Number(q[1]),Number(q[2])])
  assert.equal(wStrefie(punkty(eksportGpx(p,{strefy:[strefa]})),[strefa]),0)
  assert.ok(wStrefie(punkty(eksportGpx(p,{strefy:[strefa],pelny:true})),[strefa])>50)
  assert.throws(()=>eksportGpx(sc('bez-gps').przebieg),/śladu/)
  assert.equal(przytnijKonce(p).ukryte.length>=1,true)
})
test('kontrakty na przyszłość: scena, klatka, karta, prezentacja i opis animacji',()=>{
  const {przebieg:p,a}=sc('utrata-gps'),strefa=dom(),s=scena(p,a,{strefy:[strefa]}),tekst=JSON.stringify(s)
  assert.deepEqual([s.wersja,s.dla,s.uklad.jednostka],[WERSJE.scena,'inni','m'])
  // Scena dla innych nie niesie współrzędnych geograficznych ani godziny startu.
  assert.ok(!/"lat"|"lon"|kotwica|utc/.test(tekst))
  assert.ok(s.tor.x.filter(v=>v!==null).every(v=>Math.abs(v)<5000))
  assert.ok(s.tor.t.length<=1502&&s.tor.t.at(-1)===s.czas)
  assert.deepEqual([...new Set(s.zdarzenia.map(z=>z.rodzaj))].sort(),['kilometr','luka','meta','najlepszy','okrazenie','start','ukryte'])
  const wl=scena(p,a,{dla:'wlasciciel',kotwica:true})
  assert.ok(wl.uklad.kotwica.lat>51&&!wl.zdarzenia.some(z=>z.rodzaj==='ukryte'))
  // Klatka: dystans rośnie, w luce nie ma miejsca, na końcach stoi start i meta.
  let d=-1
  for(let t=0;t<=s.czas;t+=7){const k=klatka(wl,t);assert.ok(k.d>=d-.2);d=k.d}
  assert.equal(klatka(wl,1000).x,null)
  assert.notEqual(klatka(wl,500).x,null)
  assert.equal(klatka(s,5).x,null,'początek jest w strefie prywatnej')
  assert.deepEqual([klatka(wl,-5).t,klatka(wl,1e9).t,klatka(wl,1e9).postep],[0,wl.czas,1])
  assert.ok(klatka(scena(sc('postoje').przebieg,sc('postoje').a,{dla:'wlasciciel'}),720).naPostoju)
  const bez=scena(sc('bez-gps').przebieg,sc('bez-gps').a)
  assert.deepEqual([bez.ma.polozenie,klatka(bez,600).x,klatka(bez,600).tetno>100],[false,null,true])
  const k=karta(p,a,{strefy:[strefa]})
  assert.deepEqual([k.wersja,Object.keys(k.liczby)],[WERSJE.karta,['dystans','czasRuchu','tempoSrednie','podejscia']])
  assert.ok(!/"lat"|"lon"/.test(JSON.stringify(k)))
  assert.ok(karta(p,a,{zTetnem:true}).liczby.tetnoSrednie.wartosc>100)
  assert.equal(karta(sc('spacer-2km').przebieg,sc('spacer-2km').a,{zTetnem:true}).liczby.tetnoSrednie,null)
  const pr=prezentacja(sc('spacer-2km').a)
  assert.equal(pr.wersja,WERSJE.prezentacja)
  assert.ok(pr.brakuje.includes('tetno')&&!pr.plansze.some(x=>x.id==='tetno'))
  for(const pl of pr.plansze)for(const f of pl.fakty){assert.ok(f.jednostka&&f.zrodlo&&f.kompletnosc.stan);assert.notEqual(f.wartosc,null)}
  assert.ok(prezentacja(sc('6x800').a).plansze.find(x=>x.id==='interwaly').powtorzenia.length===6)
  const an=animacja(s,{fps:30,sekund:15})
  assert.deepEqual([an.wersja,an.klatek,czasKlatki(an,s,0),czasKlatki(an,s,an.klatek-1)],[WERSJE.animacja,450,0,s.czas])
})
test('porównanie dwóch treningów: różnice tylko tam, gdzie oba mają pomiar',()=>{
  const a=sc('spokojny-10km').przebieg,szybszy=zPliku(doFit(trasaProbna([{s:Math.round(10000/3.2),v:3.2}],{ksztalt:KSZTALTY.miasto(),szumGps:.4,ziarno:3})),'b.fit')
  const r=porownaj(a,szybszy)
  assert.equal(r.taSamaTrasa,true)
  assert.ok(r.miary.tempoSrednie.roznica<-30)
  assert.ok(r.przebieg.length>=19)
  assert.ok(r.przebieg.every((x,i,l)=>x.roznica<0&&(!i||x.roznica<l[i-1].roznica)),'szybszy bieg oddala się z każdym kilometrem')
  assert.equal(porownaj(a,sc('polmaraton').przebieg).taSamaTrasa,false)
  const zTelefonem=porownaj(a,sc('spacer-2km').przebieg)
  assert.deepEqual([zTelefonem.miary.tetnoSrednie.roznica,zTelefonem.miary.tetnoSrednie.brakuje],[null,['drugi']])
  assert.equal(porownaj(a,sc('bez-gps').przebieg).taSamaTrasa,null)
})
test('wydajność: długa trasa i maraton liczą się i upraszczają w czasie, którego nie widać',()=>{
  const {przebieg:p,a}=sc('dluga')
  assert.ok(p.probki.length>36000)
  assert.ok(a.kilometry.filter(k=>!k.niepelny).length>=99)
  const t0=performance.now()
  analiza(p)
  const t1=performance.now(),T=tor(p)
  let pkt=0
  for(const z of [3,12,60]){const u=uprosc(T.x,T.y,0,T.n-1,z/metrow(51.1));pkt=Math.max(pkt,u.length)}
  klasy(p,'tempo');klasy(p,'wysokosc')
  const t2=performance.now()
  for(let i=0;i<50;i++)najblizszy(T,T.x[i*700]+1e-7,T.y[i*700])
  const t3=performance.now()
  assert.ok(t1-t0<4000,'analiza '+Math.round(t1-t0)+' ms')
  assert.ok(t2-t1<600,'geometria '+Math.round(t2-t1)+' ms')
  assert.ok((t3-t2)/50<8,'wskazanie punktu '+((t3-t2)/50).toFixed(2)+' ms')
  assert.ok(pkt<4000,'na ekran idzie '+pkt+' punktów z '+T.n)
  // Granica czytnika: 400 tysięcy próbek. Ślad tej wielkości nadal upraszcza się poniżej jednej klatki animacji na poziom przybliżenia.
  const n=400000,x=new Float64Array(n),y=new Float64Array(n)
  for(let i=0;i<n;i++){x[i]=.5+i*1e-9+Math.sin(i/900)*2e-6;y[i]=.33+Math.cos(i/1300)*3e-6}
  const t4=performance.now(),u=uprosc(x,y,0,n-1,2e-8)
  assert.ok(performance.now()-t4<1500&&u.length<5000,'400 tys. punktów: '+Math.round(performance.now()-t4)+' ms, zostaje '+u.length)
})
test('niezależny kalkulator w Pythonie liczy to samo z surowych próbek',t=>{
  try{execFileSync('python3',['--version'])}catch{return t.skip('brak python3')}
  const kat=mkdtempSync(tmpdir()+'/mapy-odbior-')
  try{
    for(const id of ['spokojny-10km','stadion-400','6x800','polmaraton','maraton','gorska','postoje','bez-gps']){
      const {swiat,a,zrodlo,przebieg:p}=sc(id),plik=kat+'/'+id+'.csv'
      // Kalkulator dostaje dokładnie te próbki, które poszły do pliku źródłowego. W GPX nie ma licznika urządzenia, więc kolumna d jest pusta.
      writeFileSync(plik,'t,d,lat,lon,wys,tetno\n'+swiat.probki.map(x=>[x.t,zrodlo==='gpx'?'':x.d??'',x.lat??'',x.lon??'',x.wys??'',x.tetno??''].join(',')).join('\n')+'\n')
      const k=JSON.parse(execFileSync('python3',['-I',TU+'odbior/kalkulator.py',plik],{encoding:'utf8'})),m=a.miary
      blisko(m.dystans.wartosc,k.metry,.0005,id+' dystans')
      assert.ok(Math.abs(m.czasCalkowity.wartosc-k.czas)<=1,id+' czas')
      assert.ok(Math.abs(m.czasRuchu.wartosc-k.ruch)<=6,id+' ruch '+m.czasRuchu.wartosc+' / '+k.ruch)
      blisko(m.tempoSrednie.wartosc,k.tempo,.004,id+' tempo')
      if(k.wGore===null)assert.equal(m.podejscia.wartosc,null)
      else assert.ok(Math.abs(m.podejscia.wartosc-k.wGore)<=Math.max(2,k.wGore*.01)&&Math.abs(m.zejscia.wartosc-k.wDol)<=Math.max(2,k.wDol*.01),id+' podejścia '+m.podejscia.wartosc+' / '+k.wGore)
      if(k.tetno!==null)assert.ok(Math.abs(m.tetnoSrednie.wartosc-k.tetno)<=.6,id+' tętno '+m.tetnoSrednie.wartosc+' / '+k.tetno)
      const pelne=a.kilometry.filter(x=>!x.niepelny)
      assert.ok(Math.abs(pelne.length-k.kilometry.length)<=1,id+' liczba kilometrów')
      for(let i=0;i<Math.min(pelne.length,k.kilometry.length);i++)assert.ok(Math.abs(pelne[i].czas-k.kilometry[i])<=1.5,id+' km '+(i+1)+': '+pelne[i].czas+' / '+k.kilometry[i])
      if(k.najszybszyKm!==null&&!p.probki.some(x=>x.skok))assert.ok(Math.abs(a.najlepsze.find(x=>x.metry===1000).czas-k.najszybszyKm)<=1,id+' najszybszy km')
      if(k.zeSladu!==null&&zrodlo!=='gpx')assert.ok(k.zeSladu>k.metry*.97,id+' ślad nie jest krótszy od licznika')
    }
  }finally{rmSync(kat,{recursive:true,force:true})}
})
// Decyzja Dyrektora z 30.12.2026: dochodzi podkład OpenFreeMap przez MapLibre. Dawny test „moduł nie zna żadnego dostawcy map” zmienia więc treść:
// sieci dotyka wyłącznie podklad.mjs, a jedyny obcy adres stoi w jednym pliku danych (podklad/openfreemap.json).
test('poza podkładem moduł nie łączy się z siecią i niczego nie zapisuje; adres dostawcy stoi w jednym pliku danych',()=>{
  const pliki=readdirSync(TU,{recursive:true}).filter(f=>/\.(mjs|html|css)$/.test(f)&&!/\.test\.mjs$|node_modules/.test(f))
  assert.ok(pliki.length>=10)
  for(const f of pliki){
    const kod=readFileSync(TU+f,'utf8')
    // offline.mjs pobiera region z własnego serwera aplikacji pod adresem podanym przez wywołującego i trzyma go w OPFS; reszta zakazów go obowiązuje,
    // a pętla niżej pilnuje, że nie wymienia żadnego hosta.
    if(!/(^|\/)(demo|odbior)\//.test(f))assert.doesNotMatch(kod,f==='podklad.mjs'||f==='offline.mjs'?/XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|navigator\.geolocation|sendBeacon/:/\bfetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|navigator\.geolocation|sendBeacon/,f)
    for(const [,host] of kod.matchAll(/https?:\/\/([a-z0-9.-]+)/gi))assert.ok(['www.topografix.com','www.w3.org','127.0.0.1'].includes(host),f+' wymienia '+host)
    assert.doesNotMatch(kod,/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/,f)
  }
  // Silniki liczące nie dotykają ekranu.
  for(const f of ['zrodla.mjs','analiza.mjs','geometria.mjs','prywatnosc.mjs','kontrakty.mjs'])assert.doesNotMatch(readFileSync(TU+f,'utf8'),/document\.|window\.|canvas/,f)
  assert.ok(readFileSync(TU+'demo/index.html','utf8').includes('<link rel="stylesheet" href="/design3/one.css">'))
  assert.doesNotMatch(readFileSync(TU+'offline.mjs','utf8'),/https?:\/\//)
})
test('serwer demonstratora: tylko odczyt, ścisła polityka treści, nic poza katalogiem',async()=>{
  const s=serwer()
  await new Promise(r=>s.listen(0,'127.0.0.1',r))
  const u='http://127.0.0.1:'+s.address().port
  try{
    const strona=await fetch(u+'/mapy/demo/index.html')
    assert.equal(strona.status,200)
    assert.match(strona.headers.get('content-security-policy'),/^default-src 'self'/)
    assert.equal(strona.headers.get('cache-control'),'no-store')
    for(const p of ['/mapy/mapa.mjs','/mapy/podklad.mjs','/mapy/podklad/openfreemap.json','/mapy/demo/demo.mjs','/przebieg.mjs','/signature.mjs','/design3/one.css','/native-run/wzorzec/silnik.mjs','/kafle/14/8900/5400.svg'])assert.equal((await fetch(u+p)).status,200,p)
    for(const p of ['/dane.mjs/../../CLAUDE.md','/%2e%2e/%2e%2e/CLAUDE.md','/native-run/wzorzec/../kontrakt/native-run-v1.md','/.node-version','/mapy/odbior/kalkulator.py','/nie-ma.mjs','/mapy/biblioteka/package.json','/mapy/node_modules/maplibre-gl/package.json','/mapy/package.json','/wersje.json'])assert.equal((await fetch(u+p)).status,404,p)
    assert.equal((await fetch(u+'/mapy/demo/index.html',{method:'POST'})).status,405)
    assert.equal((await fetch(u+'/',{redirect:'manual'})).status,302)
  }finally{s.close()}
})
test('ścieżki próbne mają kształt, o którym mówią',()=>{
  assert.ok(Math.abs(KSZTALTY.stadion().dlugosc-400)<.2)
  assert.ok(Math.abs(KSZTALTY.petla(2500).dlugosc-2500)<1)
  const w=sciezka([[0,0],[100,0]],'wahadlo')
  assert.deepEqual([w.w(50),w.w(150),w.w(250)],[[50,0],[50,0],[50,0]])
  const s=trasaProbna([{s:100,v:3,bezGps:true},{s:100,v:3}])
  assert.ok(s.probki[50].lat===undefined&&s.probki[150].lat!==undefined&&s.prawda.luki.length===1)
})

// ── Podkład online (dogrywka OpenFreeMap) ──
const DOSTAWCA=JSON.parse(readFileSync(TU+'podklad/openfreemap.json','utf8'))
test('podkład: style Night, Day i Minimal sięgają tylko do dostawcy kafli, a zgoda mówi prawdę o tym, co on zobaczy',async()=>{
  const {styl,objasnienie,STYLE,WARIANTY,wariantStylu,zgodaUlotna}=await import('./podklad.mjs')
  assert.deepEqual(WARIANTY.map(x=>x[0]),['prywatna','night','day','minimal'])
  assert.equal(wariantStylu('minimal',true),'minimal-jasny');assert.equal(wariantStylu('minimal',false),'minimal-ciemny');assert.equal(wariantStylu('night',true),'night')
  assert.equal(STYLE.night.jasny,false);assert.equal(STYLE.day.jasny,true)
  for(const wariant of Object.keys(STYLE)){
    const st=styl(DOSTAWCA,wariant),adresy=[...JSON.stringify(st).matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map(x=>x[1])
    assert.deepEqual([...new Set(adresy)],[DOSTAWCA.host])
    assert.equal(st.sprite,undefined)
    assert.equal(st.layers[0].paint['background-color'],STYLE[wariant].k.lad)
    assert.ok(new Set(st.layers.map(x=>x.id)).size===st.layers.length)
    // Minimal: sama geometria terenu. Bez budynków, ulic lokalnych, ścieżek i nazw ulic.
    const id=st.layers.map(x=>x.id)
    if(wariant.startsWith('minimal')){assert.ok(st.layers.length<=10,String(st.layers.length));for(const n of ['budynki','ulice','lokalne','sciezki','dzielnice'])assert.ok(!id.includes(n),n)}
    else{assert.ok(st.layers.length>=22);for(const n of ['budynki','ulice','sciezki','woda','las'])assert.ok(id.includes(n),n)}
    // Sprawdzian oficjalnym walidatorem stylu, jeśli biblioteka jest zainstalowana (npm ci w one/mapy).
    let waliduj=null
    try{({validateStyleMin:waliduj}=await import('./node_modules/@maplibre/maplibre-gl-style-spec/dist/index.mjs'))}catch{}
    if(waliduj)assert.deepEqual(waliduj(st).map(e=>e.message),[])
  }
  const o=objasnienie(DOSTAWCA),calosc=JSON.stringify(o)
  for(const t of [DOSTAWCA.host,DOSTAWCA.nazwa,'adres IP','1,5 km','kroje pisma','pamięci podręcznej','żadnego pobierania na zapas','Nie wysyłamy przebiegu trasy','Cofniesz'])assert.ok(calosc.includes(t),t)
  assert.equal(zgodaUlotna.czy(),false)
  // Bok kafla, o którym mówi zgoda, zgadza się z geometrią: 40075 km · cos(51°) / 2^14.
  assert.ok(Math.abs(40075.017*Math.cos(51.1*Math.PI/180)/2**DOSTAWCA.maksZoom-DOSTAWCA.bokKaflaKm)<.1)
  // Mapa trasy nie zależy od podkładu: nie importuje go i bez niego działa.
  assert.doesNotMatch(readFileSync(TU+'mapa.mjs','utf8'),/import[^\n]*podklad|maplibregl/)
  // Jedyny obcy host w całym module (z plikami danych włącznie) to dostawca kafli i strony z jego podpisu.
  const hosty=new Set
  for(const f of readdirSync(TU,{recursive:true}).filter(f=>/\.(mjs|html|css|json)$/.test(f)&&!/node_modules|package-lock|\.test\.mjs$/.test(f)))for(const [,h] of readFileSync(TU+f,'utf8').matchAll(/https?:\/\/([a-z0-9.-]+)/gi))hosty.add(h)
  assert.deepEqual([...hosty].filter(h=>!['www.topografix.com','www.w3.org','127.0.0.1'].includes(h)).sort(),['openfreemap.org','tiles.openfreemap.org','www.openmaptiles.org','www.openstreetmap.org'])
})
test('podkład: serwer demonstratora wpuszcza tylko dostawcę kafli i oddaje z biblioteki dokładnie trzy pliki',async()=>{
  const s=serwer()
  await new Promise(r=>s.listen(0,'127.0.0.1',r))
  const u='http://127.0.0.1:'+s.address().port
  try{
    const csp=(await fetch(u+'/mapy/demo/index.html')).headers.get('content-security-policy')
    assert.match(csp,new RegExp("connect-src 'self' https://"+DOSTAWCA.host.replaceAll('.','\\.')+";"))
    assert.match(csp,/worker-src 'self'/)
    assert.doesNotMatch(csp,/unsafe|\*|blob:.*script/)
    assert.equal((await fetch(u+'/mapy/biblioteka/maplibre-gl-dev.js')).status,404)
    let jest=true
    try{readFileSync(TU+'node_modules/maplibre-gl/dist/maplibre-gl-csp.js')}catch{jest=false}
    for(const p of ['maplibre-gl.js','maplibre-gl-worker.js','maplibre-gl.css'])assert.equal((await fetch(u+'/mapy/biblioteka/'+p)).status,jest?200:404,p)
    assert.equal(JSON.parse(readFileSync(TU+'package.json','utf8')).dependencies['maplibre-gl'],'5.24.0')
  }finally{s.close()}
})
test('kolory trasy: każdy stopień odstaje od tła mapy albo od rantu, a mocniejsza wartość odstaje bardziej',async()=>{
  const {SKALE}=await import('./mapa.mjs').catch(()=>({})),{STYLE}=await import('./podklad.mjs'),PALETY={jasny:STYLE.day.k,ciemny:STYLE.night.k}
  const jasnosc=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
  const kontrast=(a,b)=>{const [x,y]=[jasnosc(a),jasnosc(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
  for(const [motyw,rant] of [['jasny','#1b1c20'],['ciemny','#000000']])for(const [co,stopnie] of Object.entries(SKALE[motyw])){
    assert.equal(stopnie.length,5)
    for(const [i,k] of stopnie.entries()){
      assert.ok(Math.max(kontrast(k,PALETY[motyw].lad),kontrast(k,rant))>=3,motyw+' '+co+' '+i)
      assert.ok(Math.max(kontrast(k,STYLE['minimal-'+motyw].k.lad),kontrast(k,rant))>=3,'minimal '+motyw+' '+co+' '+i)
      if(co!=='nachylenie'&&i)assert.ok(motyw==='jasny'?jasnosc(k)<jasnosc(stopnie[i-1]):jasnosc(k)>jasnosc(stopnie[i-1]),motyw+' '+co+' kolejność '+i)
    }
    // Sąsiednie stopnie da się odróżnić: różnica jasności co najmniej 1,25 raza.
    if(co!=='nachylenie')for(let i=1;i<5;i++)assert.ok(kontrast(stopnie[i],stopnie[i-1])>=1.25,motyw+' '+co+' sąsiedzi '+i)
  }
})
test('szum GPX: dystans ze śladu rośnie o (szum/krok)², a propozycja poprawki mierzy szum w samym śladzie i go zdejmuje',async()=>{
  const {pomiar,szumSladu,zaszum}=await import('./odbior/szum-gpx.mjs')
  // Reprodukcja na czytniku One: trucht 2,8 m/s, odczyt co sekundę.
  const czysty=pomiar({ksztalt:'miasto',v:2.8,sigma:0,rodzaj:'biały'}),szum1=pomiar({ksztalt:'miasto',v:2.8,sigma:1,rodzaj:'biały'}),szum15=pomiar({ksztalt:'miasto',v:2.8,sigma:1.5,rodzaj:'biały'}),marsz=pomiar({ksztalt:'miasto',v:1.4,sigma:1,rodzaj:'biały'})
  assert.ok(Math.abs(czysty.czytnik)<.005)
  assert.ok(Math.abs(szum1.czytnik-(1/2.8)**2)<.03,'czytnik '+szum1.czytnik)
  assert.ok(Math.abs(szum15.czytnik-(1.5/2.8)**2)<.05,'czytnik '+szum15.czytnik)
  assert.ok(marsz.czytnik>.45,'marsz '+marsz.czytnik)
  // Zmierzony szum zgadza się z zadanym, a wariant dopasowany trzyma się prawdy i nie rusza czystego śladu.
  for(const [w,sigma] of [[szum1,1],[szum15,1.5],[marsz,1]]){assert.ok(Math.abs(w.szum-sigma)<.1,'szum '+w.szum);assert.ok(Math.abs(w.dopasowany)<.03,'dopasowany '+w.dopasowany)}
  assert.equal(czysty.dopasowany,czysty.surowy)
  // Odczyt co 5 s: krok jest pięć razy dłuższy, więc ten sam szum prawie nie szkodzi.
  assert.ok(Math.abs(pomiar({ksztalt:'miasto',v:2.8,sigma:1.5,rodzaj:'biały',krok:5}).czytnik)<.02)
  // Szum skorelowany (bliższy prawdziwemu odbiornikowi) szkodzi mniej niż biały o tej samej wielkości.
  assert.ok(pomiar({ksztalt:'miasto',v:2.8,sigma:3,rodzaj:'skorelowany'}).czytnik<pomiar({ksztalt:'miasto',v:2.8,sigma:3,rodzaj:'biały'}).czytnik/5)
  assert.equal(typeof zaszum,'function');assert.equal(szumSladu([]).sigma,0)
  // Łatka dla właściciela przebieg.mjs leży obok jako propozycja i dotyka tylko tego jednego pliku.
  const latka=readFileSync(TU+'propozycje/przebieg-dystans-sladu.patch','utf8')
  assert.deepEqual([...latka.matchAll(/^\+\+\+ b\/(.+)$/gm)].map(x=>x[1]),['one/przebieg.mjs'])
})

test('trasa przeniesiona w inne miejsce zachowuje kształt i długość',async()=>{
  const {MIEJSCA,przenies}=await import('./trasy-probne.mjs'),p=zbuduj('spokojny-10km',{silnik}).przebieg
  for(const m of Object.values(MIEJSCA)){
    const q=przenies(p,m),a=q.probki.filter(x=>x.lat!==undefined),b=p.probki.filter(x=>x.lat!==undefined)
    let d0=0,d1=0
    for(let i=1;i<a.length;i++){d0+=odleglosc(b[i-1],b[i]);d1+=odleglosc(a[i-1],a[i])}
    assert.ok(Math.abs(d1/d0-1)<.002,m.nazwa+' '+d1/d0)
    assert.ok(odleglosc(a[0],m)<1)
  }
})
