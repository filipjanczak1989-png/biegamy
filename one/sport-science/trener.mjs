// Zaplecze analityczne warsztatu trenera (RC XIV). Same obliczenia i kontrakty danych: bez panelu, bez bazy, bez zgód. Panel trenera należy do Astry II,
// rozmowa do Wiesława (Cloud III). Każdy wynik mówi, z czego powstał, a brakującej wartości nie zgaduje.
// Strefy tempa: nauka.mjs (One, procent tempa progowego). Strefy tętna: 60, 70, 80 i 90% tętna maksymalnego, jak w mapy/analiza.mjs. Mocy One nie liczy:
// cel mocy powstaje tylko jako procent FTP podanego przez osobę.
import {STREFY} from '../nauka.mjs'
import {okresy} from '../nauka-okresow.mjs'
import {aktywne,biegowe,fakt,dodaj,dni,pomiar,zaokr,WERSJA} from './dziennik.mjs'
import {podsumowanie} from './statystyki.mjs'
import {obciazenieIRegeneracja} from './obciazenie.mjs'
import {prog,trendWydolnosci} from './wydolnosc.mjs'
import {zmierzonyRuch,metryTreningu} from '../rodzaje.mjs'
export const KONTRAKT_TRENERA='biegamy-warsztat-trenera-v1'
const liczba=x=>typeof x==='number'&&Number.isFinite(x)&&x>0

// ── 1. Jeden trening dla wielu zawodników ──
// Progi zawodnika. Tempo progowe liczy One z jego wyników; tętno maksymalne, tętno progowe i FTP muszą być podane przez osobę albo trenera.
// Najwyższe tętno zmierzone w treningu nie jest tętnem maksymalnym i nim nie zostaje.
export function progiZawodnika({zapisy,profil={},dzis}){
  const g=prog(aktywne(zapisy).wpisy,dzis),p=(pole,nazwa,jedn,od,ko)=>liczba(profil[pole]?.wartosc)&&profil[pole].wartosc>=od&&profil[pole].wartosc<=ko?{wartosc:profil[pole].wartosc,jednostka:jedn,zrodlo:profil[pole].zrodlo??'podane w profilu',dzien:profil[pole].dzien??null}:{wartosc:null,jednostka:jedn,powod:profil[pole]?nazwa+' poza wiarygodnym zakresem':'nie podano: '+nazwa}
  return {tempoProgowe:liczba(profil.tempoProgowe?.wartosc)?{wartosc:profil.tempoProgowe.wartosc,jednostka:'s/km',zrodlo:profil.tempoProgowe.zrodlo??'podane przez trenera',dzien:profil.tempoProgowe.dzien??null}:g.tempo.wartosc!==null?{wartosc:g.tempo.wartosc,jednostka:'s/km',zrodlo:g.tempo.zrodlo,dzien:g.tempo.okres.od,zakres:g.tempo.zakres,ograniczenia:g.ograniczenia}:{wartosc:null,jednostka:'s/km',powod:g.tempo.powodBraku},
    tetnoMaks:p('tetnoMaks','tętno maksymalne','ud./min',120,240),tetnoProgowe:p('tetnoProgowe','tętno progowe','ud./min',90,230),ftp:p('ftp','FTP (moc progowa)','W',50,600)}
}
const GRANICE_TETNA=[.5,.6,.7,.8,.9,1]
// Cel kroku: {rodzaj:'tempo'|'tetno'|'moc', strefa:1–5 | procent:{od,do}}. Procent odnosi się do progu: tempo progowe, tętno maksymalne
// (albo progowe, gdy wzgledem:'progowe'), FTP. zamiennie: lista celów, po które wolno sięgnąć, gdy pierwszego nie da się policzyć. Ustala ją trener.
export function celDlaZawodnika(cel,progi){
  if(!cel)return {stan:'bez celu'}
  const brak=(czego,powod)=>({stan:'brak progu',rodzaj:cel.rodzaj,brakuje:czego,powod})
  if(cel.rodzaj==='tempo'){
    const t=progi.tempoProgowe
    if(t.wartosc===null)return brak('tempo progowe',t.powod)
    // Większy procent tempa to wolniej. Strefa 1 nie ma górnej granicy tempa, strefa 5 dolnej.
    const pr=cel.strefa?(([,szybciej,wolniej])=>({od:szybciej,do:wolniej}))(STREFY.find(s=>s[0]===cel.strefa)??[]):cel.procent
    if(!pr||(pr.od==null&&pr.do==null))return {stan:'nieznany cel',powod:'cel tempa wymaga strefy 1–5 albo procentu tempa progowego'}
    return {stan:'policzony',rodzaj:'tempo',jednostka:'s/km',od:pr.od==null?null:Math.round(t.wartosc*pr.od/100),do:pr.do==null?null:Math.round(t.wartosc*pr.do/100),zCzego:{prog:'tempo progowe',wartosc:t.wartosc,zrodlo:t.zrodlo,dzien:t.dzien},jak:cel.strefa?'strefa '+cel.strefa+' tempa':pr.od+'–'+pr.do+'% tempa progowego'}
  }
  if(cel.rodzaj==='tetno'){
    const prg=cel.wzgledem==='progowe',t=prg?progi.tetnoProgowe:progi.tetnoMaks,nazwa=prg?'tętno progowe':'tętno maksymalne'
    if(t.wartosc===null)return brak(nazwa,t.powod)
    if(cel.strefa&&prg)return {stan:'nieznany cel',powod:'strefy tętna liczymy od tętna maksymalnego; od progowego tylko procent'}
    const pr=cel.strefa>=1&&cel.strefa<=5?{od:GRANICE_TETNA[cel.strefa-1]*100,do:GRANICE_TETNA[cel.strefa]*100}:cel.procent
    if(!pr)return {stan:'nieznany cel',powod:'cel tętna wymaga strefy 1–5 albo procentu'}
    return {stan:'policzony',rodzaj:'tetno',jednostka:'ud./min',od:Math.round(t.wartosc*pr.od/100),do:Math.round(t.wartosc*pr.do/100),zCzego:{prog:nazwa,wartosc:t.wartosc,zrodlo:t.zrodlo,dzien:t.dzien},jak:cel.strefa?'strefa '+cel.strefa+' tętna':pr.od+'–'+pr.do+'% ('+nazwa+')'}
  }
  if(cel.rodzaj==='moc'){
    const t=progi.ftp
    if(t.wartosc===null)return brak('FTP',t.powod)
    if(!cel.procent)return {stan:'nieznany cel',powod:'cel mocy wymaga procentu FTP; One nie ma własnego modelu stref mocy'}
    return {stan:'policzony',rodzaj:'moc',jednostka:'W',od:Math.round(t.wartosc*cel.procent.od/100),do:Math.round(t.wartosc*cel.procent.do/100),zCzego:{prog:'FTP',wartosc:t.wartosc,zrodlo:t.zrodlo,dzien:t.dzien},jak:cel.procent.od+'–'+cel.procent.do+'% FTP'}
  }
  return {stan:'nieznany cel',powod:'nieznany rodzaj celu: '+cel.rodzaj}
}
// szablon: {nazwa,kroki:[{rodzaj:'rozgrzewka'|'praca'|'przerwa'|'schlodzenie',powtorzen?,metry?|sekundy?,cel?,zamiennie?:[cel],przerwa?:{metry?|sekundy?,cel?}}]}.
// przerwa przy kroku pracy stoi między powtórzeniami (po ostatnim jej nie ma). zawodnicy: [{id,nazwa?,progi}].
export function treningDlaGrupy(szablon,zawodnicy){
  const wiersze=zawodnicy.map(z=>{
    const kroki=szablon.kroki.map((k,i)=>{
      const pierwszy=celDlaZawodnika(k.cel,z.progi)
      let cel=pierwszy,zamiennik=false
      if(pierwszy.stan==='brak progu')for(const alt of k.zamiennie??[]){const c=celDlaZawodnika(alt,z.progi);if(c.stan==='policzony'){cel={...c,zamiast:{rodzaj:k.cel.rodzaj,brakuje:pierwszy.brakuje}};zamiennik=true;break}}
      return {nr:i+1,rodzaj:k.rodzaj,powtorzen:k.powtorzen??1,metry:k.metry??null,sekundy:k.sekundy??null,cel,zamiennik,...(k.przerwa?{przerwa:{metry:k.przerwa.metry??null,sekundy:k.przerwa.sekundy??null,cel:celDlaZawodnika(k.przerwa.cel,z.progi)}}:{})}
    })
    const braki=[...new Set(kroki.filter(k=>k.cel.stan==='brak progu').map(k=>k.cel.brakuje))]
    return {id:z.id,nazwa:z.nazwa??null,stan:braki.length?'niepełny':kroki.some(k=>k.zamiennik)?'z zamiennikiem':'gotowy',brakuje:braki,kroki}
  })
  return {kontrakt:KONTRAKT_TRENERA,rodzaj:'trening-grupowy',zrodlo:WERSJA,nazwa:szablon.nazwa??null,zawodnikow:wiersze.length,gotowych:wiersze.filter(w=>w.stan==='gotowy').length,zZamiennikiem:wiersze.filter(w=>w.stan==='z zamiennikiem').length,
    niepelnych:wiersze.filter(w=>w.stan==='niepełny').length,brakujaceProgi:Object.fromEntries([...new Set(wiersze.flatMap(w=>w.brakuje))].map(b=>[b,wiersze.filter(w=>w.brakuje.includes(b)).map(w=>w.id)])),zawodnicy:wiersze}
}

// ── 2. Ocena każdego odcinka względem planu ──
export const TOLERANCJE=Object.freeze({dlugosc:.1,przerwa:.2,gps:.8})
// plan: rozwinięte kroki [{rodzaj,metry?|sekundy?,cel?:{rodzaj,od,do}}] (powtórzenia już rozpisane, cele już przeliczone dla zawodnika).
// wykonanie: odcinki w kolejności [{rodzaj,metry,czas,tetno?,moc?,pokrycieGps?}]. Dopasowanie zachowuje kolejność i pozwala pominąć krok planu
// albo dołożyć odcinek spoza planu (najdłuższy wspólny podciąg rodzajów). Odcinek z niepełnym GPS nie ma oceny dystansu ani tempa: czas i tętno zostają.
const celKroku=c=>c?.stan==='policzony'?{rodzaj:c.rodzaj,od:c.od,do:c.do}:c&&!c.stan&&(c.od!==undefined||c.do!==undefined)?c:null
export const rozwin=kroki=>kroki.flatMap(k=>Array.from({length:k.powtorzen??1},(_,i,l)=>[{rodzaj:k.rodzaj,metry:k.metry??null,sekundy:k.sekundy??null,cel:celKroku(k.cel)},...(k.przerwa&&i<(k.powtorzen??1)-1?[{rodzaj:'przerwa',metry:k.przerwa.metry??null,sekundy:k.przerwa.sekundy??null,cel:celKroku(k.przerwa.cel)}]:[])]).flat())
function dopasuj(a,b){
  const n=a.length,m=b.length,T=Array.from({length:n+1},()=>new Uint16Array(m+1))
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)T[i][j]=a[i].rodzaj===b[j].rodzaj?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1])
  const pary=[];let i=0,j=0
  while(i<n&&j<m){if(a[i].rodzaj===b[j].rodzaj&&T[i][j]===T[i+1][j+1]+1){pary.push([i,j]);i++;j++}else if(T[i+1][j]>T[i][j+1]){pary.push([i,null]);i++}else{pary.push([null,j]);j++}}
  for(;i<n;i++)pary.push([i,null])
  for(;j<m;j++)pary.push([null,j])
  return pary
}
export function ocenaOdcinkow(plan,wykonanie){
  const odcinki=dopasuj(plan,wykonanie).map(([i,j])=>{
    const p=i===null?null:plan[i],w=j===null?null:wykonanie[j]
    if(!w)return {krok:i+1,rodzaj:p.rodzaj,stan:'pominięty',plan:p,wykonano:null,uwagi:[]}
    if(!p)return {krok:null,odcinek:j+1,rodzaj:w.rodzaj,stan:'poza planem',plan:null,wykonano:{metry:w.metry??null,czas:w.czas},uwagi:[]}
    const gps=w.pokrycieGps??1,pewnyDystans=gps>=TOLERANCJE.gps&&liczba(w.metry),uwagi=[],tol=p.rodzaj==='przerwa'?TOLERANCJE.przerwa:TOLERANCJE.dlugosc
    if(!pewnyDystans)uwagi.push(liczba(w.metry)?'niepełny GPS: ślad pokrywa '+Math.round(gps*100)+'% odcinka, dystans i tempo bez oceny':'brak dystansu: tempo bez oceny')
    // Długość oceniamy w tej mierze, w której krok był zaplanowany. Krok na metry przy niepełnym GPS nie ma oceny długości.
    const dl=p.metry?pewnyDystans?w.metry/p.metry-1:null:p.sekundy?w.czas/p.sekundy-1:null
    const tempo=pewnyDystans&&liczba(w.czas)?w.czas*1000/w.metry:null,zmierzone=p.cel?({tempo,tetno:liczba(w.tetno)?w.tetno:null,moc:liczba(w.moc)?w.moc:null})[p.cel.rodzaj]:null
    const odchylenie=p.cel&&zmierzone!==null?(p.cel.od!=null&&zmierzone<p.cel.od?zmierzone-p.cel.od:p.cel.do!=null&&zmierzone>p.cel.do?zmierzone-p.cel.do:0):null
    if(p.cel&&zmierzone===null&&!(p.cel.rodzaj==='tempo'&&!pewnyDystans))uwagi.push('brak pomiaru: '+({tempo:'tempo',tetno:'tętno',moc:'moc'})[p.cel.rodzaj])
    const kierunek=odchylenie===null||odchylenie===0?null:p.cel.rodzaj==='tempo'?(odchylenie<0?'za szybko':'za wolno'):(odchylenie<0?'za nisko':'za wysoko')
    const stanDl=dl===null?null:dl<-tol?'skrócony':dl>tol?'wydłużony':'zgodny'
    const stan=stanDl==='skrócony'?'skrócony':kierunek?'poza celem':stanDl==='wydłużony'?'wydłużony':dl===null&&odchylenie===null?'bez oceny':(p.cel&&odchylenie===null)||dl===null?'częściowo oceniony':'zgodny'
    return {krok:i+1,odcinek:j+1,rodzaj:p.rodzaj,stan,plan:p,wykonano:{metry:w.metry??null,czas:w.czas,tempo:zaokr(tempo,1),tetno:w.tetno??null,moc:w.moc??null,pokrycieGps:gps},
      dlugosc:dl===null?null:zaokr(dl*100,1),cel:p.cel?{rodzaj:p.cel.rodzaj,zmierzone:zaokr(zmierzone,1),odchylenie:zaokr(odchylenie,1),kierunek}:null,uwagi}
  })
  const zPlanu=odcinki.filter(o=>o.krok!==null),ile=s=>zPlanu.filter(o=>o.stan===s).length,praca=zPlanu.filter(o=>o.rodzaj==='praca'),ocenione=zPlanu.filter(o=>!['pominięty','bez oceny'].includes(o.stan))
  return {kontrakt:KONTRAKT_TRENERA,rodzaj:'ocena-odcinkow',zrodlo:WERSJA,tolerancje:TOLERANCJE,odcinki,
    podsumowanie:{krokow:zPlanu.length,zgodne:ile('zgodny'),pozaCelem:ile('poza celem'),skrocone:ile('skrócony'),wydluzone:ile('wydłużony'),pominiete:ile('pominięty'),czesciowoOcenione:ile('częściowo oceniony'),bezOceny:ile('bez oceny'),pozaPlanem:odcinki.filter(o=>o.krok===null).length,
      powtorzenia:{plan:praca.length,wykonane:praca.filter(o=>o.stan!=='pominięty').length},niepelnyGps:zPlanu.filter(o=>o.wykonano&&o.wykonano.pokrycieGps<TOLERANCJE.gps).length,
      // Zgodność: kroki zgodne wśród tych, które dało się ocenić w całości albo zostały pominięte. Krok bez oceny nie podnosi ani nie obniża wyniku.
      zgodnosc:fakt('zgodność z planem',zPlanu.length-ile('bez oceny')-ile('częściowo oceniony')>0?Math.round(ile('zgodny')/(zPlanu.length-ile('bez oceny')-ile('częściowo oceniony'))*100):null,'%',{zrodlo:'kroki planu zgodne co do długości (±'+TOLERANCJE.dlugosc*100+'%, przerwy ±'+TOLERANCJE.przerwa*100+'%) i celu',pokrycie:zPlanu.length?(zPlanu.length-ile('bez oceny')-ile('częściowo oceniony'))/zPlanu.length:null,biegow:1,okres:null,powod:'żadnego kroku nie dało się ocenić'}),
      stan:!zPlanu.length?'brak planu':ile('pominięty')===zPlanu.length?'niewykonany':praca.some(o=>o.stan==='pominięty')?'niedokończony':ocenione.length<zPlanu.length-ile('pominięty')?'oceniony częściowo':'oceniony'}}
}

// ── 5. Brak aktywności, brak pomiarów, nieaktualna synchronizacja ──
export const STAN_DANYCH=Object.freeze({cisza:7,synchronizacja:48,okno:28})
// synchronizacja: {dostawca,ostatnia:'ISO'} albo null (osoba wpisuje ręcznie albo biega z aplikacją One). teraz: chwila oceny (ISO).
// Zasada: gdy synchronizacja jest nieaktualna, brak wpisów po jej ostatnim udanym przebiegu nie jest brakiem aktywności, tylko niewiadomą.
export function stanDanych({zapisy,synchronizacja=null,dzis,teraz=dzis+'T12:00:00Z'}){
  const w=aktywne(zapisy).wpisy.filter(x=>x.dzien<=dzis),ost=w.at(-1)?.dzien??null,odOst=ost?dni(ost,dzis):null,okno=w.filter(x=>biegowe(x)&&x.dzien>=dodaj(dzis,1-STAN_DANYCH.okno))
  const godzin=synchronizacja?.ostatnia?Math.floor((Date.parse(teraz)-Date.parse(synchronizacja.ostatnia))/3600000):null
  const sync=!synchronizacja?{stan:'brak źródła',dostawca:null,ostatnia:null,godzin:null}:godzin===null||Number.isNaN(godzin)?{stan:'nigdy nie zsynchronizowano',dostawca:synchronizacja.dostawca,ostatnia:null,godzin:null}:{stan:godzin>STAN_DANYCH.synchronizacja?'nieaktualna':'aktualna',dostawca:synchronizacja.dostawca,ostatnia:synchronizacja.ostatnia,godzin}
  const dzienSync=sync.ostatnia?sync.ostatnia.slice(0,10):null,niewiadoma=['nieaktualna','nigdy nie zsynchronizowano'].includes(sync.stan)&&(!ost||!dzienSync||ost<=dzienSync)
  const udzial=f=>okno.length?zaokr(okno.filter(f).length/okno.length,3):null,pomiary={tetno:udzial(x=>pomiar(x,'tetno')!==null),czasRuchu:udzial(zmierzonyRuch),dystans:udzial(x=>metryTreningu(x)!==null),kadencja:udzial(x=>pomiar(x,'kadencja')!==null),rodzaj:udzial(x=>!!x.rodzaj)}
  const braki=Object.entries(pomiary).filter(([,v])=>v!==null&&v<.5).map(([k])=>k)
  const aktywnosc=!ost?{stan:niewiadoma?'nie wiadomo':'brak wpisów',ostatni:null,dni:null}:odOst<=STAN_DANYCH.cisza?{stan:'aktywny',ostatni:ost,dni:odOst}:{stan:niewiadoma?'nie wiadomo':'brak aktywności',ostatni:ost,dni:odOst}
  const wniosek=aktywnosc.stan==='nie wiadomo'?'nieaktualna synchronizacja':aktywnosc.stan==='brak aktywności'||aktywnosc.stan==='brak wpisów'?'brak aktywności':braki.length?'brak pomiarów':'dane kompletne'
  return {kontrakt:KONTRAKT_TRENERA,rodzaj:'stan-danych',dzis,wniosek,aktywnosc,synchronizacja:sync,pomiary:{okres:{od:dodaj(dzis,1-STAN_DANYCH.okno),do:dzis},biegow:okno.length,pokrycie:pomiary,brakuje:braki},
    wyjasnienie:{'nieaktualna synchronizacja':'ostatnia udana synchronizacja była '+(godzin===null?'nigdy':godzin+' h temu')+', a po niej nie ma wpisów: nie wiadomo, czy osoba trenuje','brak aktywności':'źródło danych działa albo osoba wpisuje ręcznie, a ostatni wpis jest sprzed '+(odOst??'—')+' dni',
      'brak pomiarów':'treningi są, ale mniej niż połowa biegów z '+STAN_DANYCH.okno+' dni ma: '+braki.join(', '),'dane kompletne':'są treningi z ostatnich '+STAN_DANYCH.cisza+' dni i pomiary w większości biegów'}[wniosek]}
}

// ── 4. Indywidualne progi monitorowania ──
export const MONITOR=Object.freeze({tygodni:12,minimum:8,gorny:.9,dolny:.1,zapas:.1})
const kwantyl=(l,q)=>{const s=[...l].sort((a,b)=>a-b),i=(s.length-1)*q,d=Math.floor(i);return s[d]+(s[Math.min(d+1,s.length-1)]-s[d])*(i-d)}
// Zakres własny zawodnika: 10. i 90. percentyl tygodniowego obciążenia, kilometrów i dni treningowych z 12 pełnych tygodni przed ocenianym, z zapasem 10%.
// Bez zapasu każdy rosnący zawodnik dostawałby sygnał w co dziesiątym tygodniu z samej definicji percentyla.
// Poniżej 8 pełnych tygodni progów własnych nie ma i zostają progi ogólne One. ustawienia trenera ({gorny,dolny} jako mnożniki zakresu) są jawne w wyniku.
export function progiMonitorowania({zapisy,jednostki=[],dzis,ustawienia={}}){
  const w=aktywne(zapisy).wpisy,tyg=okresy({wpisy:w,jednostki,dzis,skala:'tydzien',ile:MONITOR.tygodni+2}),pelne=tyg.filter(t=>!t.trwa&&!t.niepelny),baza=pelne.slice(-MONITOR.tygodni-1,-1),ost=pelne.at(-1)??null
  const o=obciazenieIRegeneracja({wpisy:w,jednostki,dzis}),ogolne=o.sygnaly.map(s=>({kod:s.rodzaj,rodzajProgu:'ogólny One',wartosci:s,zrodlo:{metoda:'progi wspólne One (forma.mjs: sygnaly)'}}))
  if(baza.length<MONITOR.minimum||!ost)return {kontrakt:KONTRAKT_TRENERA,rodzaj:'progi-monitorowania',dzis,stan:'za mało danych',jest:baza.length,trzeba:MONITOR.minimum,czego:'pełnych tygodni historii przed ocenianym tygodniem',progi:null,sygnaly:ogolne}
  const zakres=(f,jedn)=>{const v=baza.map(f);return {dolny:zaokr(kwantyl(v,MONITOR.dolny)*(1-MONITOR.zapas)*(ustawienia.dolny??1),1),gorny:zaokr(kwantyl(v,MONITOR.gorny)*(1+MONITOR.zapas)*(ustawienia.gorny??1),1),mediana:zaokr(kwantyl(v,.5),1),jednostka:jedn}}
  const zr={metoda:'10. i 90. percentyl własnych tygodni zawodnika z zapasem '+MONITOR.zapas*100+'%',okres:{od:baza[0].od,do:baza.at(-1).do},tygodni:baza.length,ustawieniaTrenera:Object.keys(ustawienia).length?ustawienia:null}
  const progi={obciazenie:zakres(t=>t.obciazenie.punkty,'pkt/tydzień'),dni:zakres(t=>t.obciazenie.dni,'dni/tydzień'),kilometry:zakres(t=>t.bieg.metry/1000,'km/tydzień')}
  const sygnaly=[],sprawdz=(kod,wartosc,p,dane)=>{if(wartosc>p.gorny)sygnaly.push({kod:kod+' powyżej własnego zakresu',rodzajProgu:'indywidualny',tydzien:{od:ost.od,do:ost.do},wartosc,prog:p.gorny,jednostka:p.jednostka,mediana:p.mediana,zrodlo:{...zr,wartosci:dane}});else if(wartosc<p.dolny)sygnaly.push({kod:kod+' poniżej własnego zakresu',rodzajProgu:'indywidualny',tydzien:{od:ost.od,do:ost.do},wartosc,prog:p.dolny,jednostka:p.jednostka,mediana:p.mediana,zrodlo:{...zr,wartosci:dane}})}
  sprawdz('obciążenie tygodnia',ost.obciazenie.punkty,progi.obciazenie,baza.map(t=>t.obciazenie.punkty))
  sprawdz('liczba dni treningowych',ost.obciazenie.dni,progi.dni,baza.map(t=>t.obciazenie.dni))
  sprawdz('kilometry tygodnia',zaokr(ost.bieg.metry/1000,1),progi.kilometry,baza.map(t=>zaokr(t.bieg.metry/1000,1)))
  return {kontrakt:KONTRAKT_TRENERA,rodzaj:'progi-monitorowania',dzis,stan:'policzone',ocenianyTydzien:{od:ost.od,do:ost.do},progi,zrodloProgow:zr,sygnaly:[...sygnaly,...ogolne],zastrzezenie:'sygnał mówi, że tydzień odbiega od własnej historii zawodnika; nie jest oceną zdrowia ani ryzyka'}
}

// ── 3. Porównanie 2–4 zawodników i zestawienie grupy ──
// Jeden wiersz zawodnika: te same okna i te same definicje dla każdego. Zawodnik wchodzi tu tylko wtedy, gdy trener ma do niego dostęp (rozstrzyga One).
export function wierszZawodnika({id,nazwa=null,zapisy,jednostki=[],synchronizacja=null,dzis,teraz}){
  const w=aktywne(zapisy).wpisy,p=podsumowanie(w,dodaj(dzis,-27),dzis,{jednostki}),wcz=podsumowanie(w,dodaj(dzis,-55),dodaj(dzis,-28)),o=obciazenieIRegeneracja({wpisy:w,jednostki,dzis}),t=trendWydolnosci(w,dzis),m=progiMonitorowania({zapisy,jednostki,dzis}),s=stanDanych({zapisy,synchronizacja,dzis,teraz})
  const okres=p.okres,plan=p.plan?p.plan.rozliczenie.jednostki.realizacja:fakt('realizacja jednostek',null,'%',{okres,powod:'brak planu w okresie'})
  const spok=t.tempoSpokojnych.miesiace.filter(x=>!x.trwa&&x.tempo!==null).at(-1)??null
  return {id,nazwa,stanDanych:s.wniosek,ostatniTrening:s.aktywnosc.ostatni,dniOdTreningu:s.aktywnosc.dni,
    dystans:p.dystans,zmianaDystansu:fakt('zmiana dystansu',p.dystans.wartosc!==null&&wcz.dystans.wartosc>0?Math.round((p.dystans.wartosc/wcz.dystans.wartosc-1)*100):null,'%',{zrodlo:'dziennik One',okres,powod:'brak dystansu w jednym z okresów'}),
    biegow:p.biegow,dniAktywnych:p.dniAktywnych,obciazenie:p.obciazenie,forma:o.dlugoterminowe,swiezosc:o.bilans,plan,planDystans:p.plan?p.plan.rozliczenie.dystans.realizacja:fakt('realizacja dystansu',null,'%',{okres,powod:'brak planu w okresie'}),
    tempoSpokojnych:fakt('tempo spokojnych biegów',spok?.tempo??null,'s/km',{zrodlo:'nauka-okresow.mjs (One)',okres:spok?{od:spok.od,do:spok.do}:null,podstawa:spok?.podstawa??null,biegow:spok?.biegow??0,powod:'mniej niż 3 spokojne biegi w ostatnim pełnym miesiącu'}),
    wydolnosc:t.efektywnosc,sygnaly:m.sygnaly.map(x=>({kod:x.kod,rodzajProgu:x.rodzajProgu})),progi:m.stan}
}
const POLA=['dystans','zmianaDystansu','obciazenie','forma','swiezosc','plan','planDystans','tempoSpokojnych','wydolnosc']
export function porownanieZawodnikow(zawodnicy,dzis){
  if(zawodnicy.length<2||zawodnicy.length>4)return {kontrakt:KONTRAKT_TRENERA,rodzaj:'porownanie',stan:'zła liczba zawodników',powod:'porównanie obejmuje od 2 do 4 osób, podano '+zawodnicy.length}
  const w=zawodnicy.map(z=>wierszZawodnika({...z,dzis})),podstawy=new Set(w.map(x=>x.tempoSpokojnych.podstawa).filter(Boolean))
  return {kontrakt:KONTRAKT_TRENERA,rodzaj:'porownanie',zrodlo:WERSJA,dzis,stan:'gotowe',zawodnicy:w,
    miary:POLA.map(pole=>{const v=w.map(x=>x[pole].wartosc),jest=v.filter(x=>x!==null);return {pole,nazwa:w[0][pole].nazwa,jednostka:w[0][pole].jednostka,wartosci:v,porownywalne:jest.length>=2&&!(pole==='tempoSpokojnych'&&podstawy.size>1),brakuje:w.filter(x=>x[pole].wartosc===null).map(x=>x.id),rozstep:jest.length>=2?zaokr(Math.max(...jest)-Math.min(...jest),1):null}}),
    uwagi:[...(podstawy.size>1?['tempo spokojnych biegów ma różne podstawy pomiaru (czas ruchu i czas całkowity): nie porównywać wprost']:[]),'forma i obciążenie są w punktach BiegaMy: porównanie między osobami mówi o objętości treningu, nie o poziomie sportowym','porównanie nie jest rankingiem: każda liczba opisuje własny trening osoby']}
}
const mediana=l=>l.length?kwantyl(l,.5):null
// Zestawienie grupy dowolnej wielkości. Wiersze są gotowe do tabeli, a podsumowanie liczy stany i mediany tylko z osób, które mają daną liczbę.
export function zestawienieGrupy(zawodnicy,dzis,{teraz}={}){
  const w=zawodnicy.map(z=>wierszZawodnika({...z,dzis,teraz})),stany=Object.fromEntries(['dane kompletne','brak pomiarów','brak aktywności','nieaktualna synchronizacja'].map(s=>[s,w.filter(x=>x.stanDanych===s).length]))
  const med=(pole,n=0)=>{const v=w.map(x=>x[pole].wartosc).filter(x=>x!==null);return {mediana:zaokr(mediana(v),n),osob:v.length,jednostka:w[0]?.[pole].jednostka??null}}
  return {kontrakt:KONTRAKT_TRENERA,rodzaj:'zestawienie-grupy',zrodlo:WERSJA,dzis,osob:w.length,okres:{od:dodaj(dzis,-27),do:dzis},stany,
    mediany:{dystans:med('dystans'),obciazenie:med('obciazenie'),forma:med('forma',1),swiezosc:med('swiezosc',1),plan:med('plan',1),planDystans:med('planDystans',1)},
    zSygnalem:w.filter(x=>x.sygnaly.length).length,sygnaly:Object.entries(Object.groupBy(w.flatMap(x=>x.sygnaly.map(s=>({...s,id:x.id}))),s=>s.kod)).map(([kod,l])=>({kod,osob:l.length,rodzajProgu:l[0].rodzajProgu,kto:l.map(s=>s.id)})).sort((a,b)=>b.osob-a.osob),
    // Kolejność do przeglądu: najpierw osoby, o których nic nie wiadomo albo które zamilkły, potem sygnały, na końcu reszta alfabetycznie.
    wiersze:w.sort((a,b)=>({'nieaktualna synchronizacja':0,'brak aktywności':1,'brak pomiarów':3,'dane kompletne':3})[a.stanDanych]-({'nieaktualna synchronizacja':0,'brak aktywności':1,'brak pomiarów':3,'dane kompletne':3})[b.stanDanych]||b.sygnaly.length-a.sygnaly.length||String(a.nazwa??a.id).localeCompare(String(b.nazwa??b.id),'pl'))}
}
