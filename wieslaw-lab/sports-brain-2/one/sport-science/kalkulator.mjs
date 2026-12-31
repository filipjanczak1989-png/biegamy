// Kalkulator sportowy Wiesława (moduł laboratoryjny). Model językowy rozumie pytanie i wybiera funkcję; każdą liczbę liczy ten moduł.
// Tu nie ma nowych wzorów: funkcje wołają port obliczeń One (dystans, tempo, czas), wyscig.mjs (międzyczasy ze strategią), forma.mjs i js/riegel.js
// (prognozy) oraz moduły Science of Running, które same stoją na silnikach One (statystyki, plan, odcinki, obciążenie, jednostki).
// Każda liczba w odpowiedzi ma: wartość, jednostkę, gotowy zapis do powiedzenia, źródło, podstawę obliczenia i niepewność.
// Wejście jest ustrukturyzowane. Czas, tempo i dystans mają po kilka dozwolonych postaci i każda jest sprawdzana: „1:75” ani tempo bez jednostki
// nie stają się liczbą, tylko stanem „dopytaj”. Moduł nie pisze zdań dla człowieka: język należy do Cloud III.
import {miedzyczasy as miedzyczasyOne,STRATEGIE} from '../wyscig.mjs'
import {aktywne,biegowe} from './dziennik.mjs'
import {podsumowanie,wobecPoprzedniego,granice,SKALE} from './statystyki.mjs'
import {obciazenieIRegeneracja} from './obciazenie.mjs'
import {prognozy,prognozaZWyniku,wyniki,trendWydolnosci,CELE} from './wydolnosc.mjs'
import {analizaTreningu} from './odcinki.mjs'
import {czasyPlanu,rozliczenie} from './plan.mjs'
import {obliczenie} from './kontrakt-obliczen.mjs'
import {ocenaWykonania,porownajDokladnie,GRANICE_WYKONANIA} from './ocena.mjs'
import {wagi} from '../forma.mjs'
import {zPlanu,grupaPlanu} from '../rodzaje.mjs'
import {MILA,OKRAZENIE,POLMARATON,MARATON,GRANICE,portWzorcowy,czasSlowem,tempoSlowem,dystansSlowem,tempoTreningu} from './jednostki.mjs'

export const KONTRAKT_KALKULATORA='biegamy-kalkulator-wieslawa-v2'
export const STANY={policzone:'wszystkie liczby są policzone',czesciowe:'część liczb jest, części nie ma; każda brakująca ma powód',dopytaj:'wejście jest niepełne albo niejednoznaczne; pole pytanie mówi, czego brakuje',
  sprzeczne:'podane liczby nie zgadzają się ze sobą; odpowiedź pokazuje, co z czego wynika',odmowa:'kalkulator celowo nie podaje liczby, bo wynik byłby niewiarygodny; powód stoi przy liczbie','brak danych':'funkcja potrzebuje dziennika albo planu, a ich nie ma, albo nie ma w nich potrzebnego pomiaru','błąd wywołania':'nieznana funkcja albo argumenty niezgodne ze schematem; liczb nie ma'}
const lp=(n,m)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m}),z3=n=>Math.round(n*1000)/1000,calk=n=>Number.isInteger(n)&&n>=0,liczba=n=>typeof n==='number'&&Number.isFinite(n)
class Odmowa extends Error{constructor(stan,co,opis){super(opis);this.stan=stan;this.co=co}}
const dopytaj=(co,opis)=>{throw new Odmowa('dopytaj',co,opis)},zle=opis=>{throw new Odmowa('błąd wywołania','argumenty',opis)},brakDanych=opis=>{throw new Odmowa('brak danych','dane',opis)}

// ── Wejście: dystans, czas, tempo ──
const NAZWANE={'półmaraton':POLMARATON,'maraton':MARATON},JEDN_DYSTANSU={m:1,km:1000,mi:MILA}
export function metryZ(d,pole='dystans'){
  if(!d||typeof d!=='object')zle(pole+': oczekiwany obiekt {wartosc, jednostka} albo {nazwa}')
  if(d.nazwa!==undefined){if(!Object.hasOwn(NAZWANE,d.nazwa))zle(pole+'.nazwa: dozwolone „półmaraton” i „maraton”');return {metry:NAZWANE[d.nazwa],zapis:d.nazwa+' ('+dystansSlowem(NAZWANE[d.nazwa])+')'}}
  if(!liczba(d.wartosc)||d.wartosc<=0)zle(pole+'.wartosc: oczekiwana liczba większa od zera')
  if(d.jednostka===undefined||d.jednostka===null)dopytaj('jednostka dystansu',pole+': '+lp(d.wartosc,3)+' bez jednostki')
  const okr=d.jednostka==='okrazenie'?(d.okrazenie??OKRAZENIE):null
  if(okr!==null&&!(liczba(okr)&&okr>=100&&okr<=1000))zle(pole+'.okrazenie: długość okrążenia od 100 do 1000 m')
  if(okr===null&&!Object.hasOwn(JEDN_DYSTANSU,d.jednostka))dopytaj('jednostka dystansu',pole+': nieobsługiwana jednostka „'+d.jednostka+'”; obsługiwane: m, km, mi, okrazenie')
  const metry=z3(d.wartosc*(okr??JEDN_DYSTANSU[d.jednostka]))
  if(!(metry>=GRANICE.metryOd&&metry<=GRANICE.metryDo))dopytaj('zakres dystansu',pole+': '+dystansSlowem(metry)+' jest poza zakresem od '+GRANICE.metryOd+' m do '+GRANICE.metryDo/1000+' km')
  return {metry,zapis:d.jednostka==='mi'?lp(d.wartosc,3)+' mi ('+dystansSlowem(metry)+')':okr!==null?lp(d.wartosc,2)+' × '+okr+' m ('+dystansSlowem(metry)+')':dystansSlowem(metry)}
}
export function sekundyZ(c,pole='czas'){
  if(!c||typeof c!=='object')zle(pole+': oczekiwany obiekt {zapis} albo {sekundy} albo {godziny, minuty, sekundy}')
  let s
  if(c.zapis!==undefined){
    const x=/^(?:(\d{1,2}):)?(\d{1,3}):(\d{2})$/.exec(String(c.zapis).trim())
    if(!x)dopytaj('zapis czasu',pole+': „'+c.zapis+'” nie jest zapisem G:MM:SS ani MM:SS')
    if(+x[3]>59||x[1]!==undefined&&+x[2]>59)dopytaj('czas',pole+': „'+c.zapis+'” ma minuty albo sekundy powyżej 59')
    s=(x[1]?+x[1]*3600:0)+ +x[2]*60+ +x[3]
  }else if(c.godziny!==undefined||c.minuty!==undefined){
    const g=c.godziny??0,m=c.minuty??0,sek=c.sekundy??0
    if(!calk(g)||!calk(m)||!liczba(sek)||sek<0)zle(pole+': godziny i minuty to liczby całkowite od zera, sekundy to liczba od zera')
    if(sek>=60||g>0&&m>59)dopytaj('czas',pole+': '+(g?g+' h ':'')+m+' min '+lp(sek,1)+' s ma minuty albo sekundy powyżej 59')
    s=g*3600+m*60+sek
  }else if(c.sekundy!==undefined){if(!liczba(c.sekundy))zle(pole+'.sekundy: oczekiwana liczba');s=c.sekundy}
  else zle(pole+': brak zapisu, sekund i części czasu')
  if(!(s>0))dopytaj('czas',pole+': czas musi być większy od zera')
  if(s>30*86400)dopytaj('czas',pole+': '+czasSlowem(s)+' to ponad 30 dni')
  return {sekundy:z3(s),zapis:czasSlowem(s)}
}
const TEMPA={'min/km':1000,'min/mi':MILA,'min/100m':100,'min/okrazenie':OKRAZENIE},PREDKOSCI={'km/h':1000/3600,'mph':MILA/3600,'m/s':1}
export function tempoZ(t,port=portWzorcowy,pole='tempo'){
  if(!t||typeof t!=='object')zle(pole+': oczekiwany obiekt {zapis, jednostka} albo {wartosc, jednostka}')
  const j=t.jednostka
  if(t.zapis!==undefined){
    const x=/^(\d{1,2}):(\d{2})$/.exec(String(t.zapis).trim())
    if(!x)dopytaj('tempo',pole+': „'+t.zapis+'” nie jest zapisem M:SS')
    if(+x[2]>59)dopytaj('tempo',pole+': „'+t.zapis+'” ma sekundy powyżej 59')
    if(j===undefined||j===null)dopytaj('jednostka tempa',pole+': „'+t.zapis+'” bez jednostki; obsługiwane: '+Object.keys(TEMPA).join(', '))
    if(!Object.hasOwn(TEMPA,j))dopytaj('jednostka tempa',pole+': „'+t.zapis+' '+j+'” nie jest tempem biegu; obsługiwane: '+Object.keys(TEMPA).join(', '))
    const s=+x[1]*60+ +x[2],sKm=j==='min/km'?s:j==='min/mi'?port.tempoNaKm({tempoNaMile:s}):port.tempoOdcinka({metry:TEMPA[j],sekundy:s})
    return zakresTempa(sKm,t.zapis+' '+j,pole)
  }
  if(!liczba(t.wartosc)||t.wartosc<=0)zle(pole+': brak zapisu M:SS i brak dodatniej wartości')
  if(j===undefined||j===null)dopytaj('jednostka prędkości',pole+': '+lp(t.wartosc,2)+' bez jednostki; obsługiwane: km/h, mph, m/s, s/km')
  if(j==='s/km')return zakresTempa(t.wartosc,lp(t.wartosc,1)+' s/km',pole)
  if(!Object.hasOwn(PREDKOSCI,j))dopytaj('jednostka prędkości',pole+': nieobsługiwana jednostka „'+j+'”; obsługiwane: km/h, mph, m/s, s/km')
  return zakresTempa(port.tempoOdcinka({metry:t.wartosc*PREDKOSCI[j]*3600,sekundy:3600}),lp(t.wartosc,2)+' '+j,pole)
}
// Zakres tempa zależy od dystansu: na odcinku do 400 m dopuszczalny jest sprint (od 1:30/km; rekord świata na 100 m to 1:36/km),
// na dłuższym tempo szybsze niż 2:00/km jest pomyłką w danych. Samo tempo bez dystansu przechodzi z granicą sprintu, a funkcja znająca dystans sprawdza je ponownie.
export const SPRINT=Object.freeze({metryDo:400,tempoOd:90})
function zakresTempa(sKm,zapis,pole,metry=null){
  const od=metry===null||metry<=SPRINT.metryDo?SPRINT.tempoOd:GRANICE.tempoOd
  if(!(sKm>=od&&sKm<=GRANICE.tempoDo))dopytaj('zakres tempa',pole+': '+zapis+' to '+tempoSlowem(sKm)+', poza zakresem biegu od '+tempoSlowem(od)+' do '+tempoSlowem(GRANICE.tempoDo)+(metry!==null&&od===GRANICE.tempoOd&&sKm>=SPRINT.tempoOd?' na dystansie dłuższym niż '+SPRINT.metryDo+' m':''))
  return {sKm,zapis}
}
const naDystansie=(t,metry,pole='tempo')=>(zakresTempa(t.sKm,t.zapis,pole,metry),t)

// ── Liczba: wartość, jednostka, zapis, źródło, podstawa, niepewność ──
const ZAPIS={s:czasSlowem,'s/km':tempoSlowem,m:dystansSlowem,'s/mi':v=>czasSlowem(v)+'/milę','%':v=>lp(v,1)+'%','km/h':v=>lp(v,1)+' km/h',mph:v=>lp(v,1)+' mph','m/s':v=>lp(v,2)+' m/s','mi':v=>lp(v,3)+' mi','szt.':v=>lp(v,0),'okrążenia':v=>lp(v,2)}
const zapisz=(v,j,zmiana=false)=>(v<0?'−':zmiana&&v>0?'+':'')+(ZAPIS[j]??(x=>lp(x,2)+' '+j))(Math.abs(v)),PEWNA={stan:'brak'}
// Podstawa dla faktów, których nie opisuje kontrakt obliczeń (kontrakt-obliczen.mjs). Liczba bez podstawy nie wychodzi z kalkulatora.
const PODSTAWY=[[/^najdłuższy bieg/,'największy dystans jednego biegu w okresie'],[/^zmiana: obciążenie/,'punkty obciążenia z okresu − punkty z okresu wcześniejszego'],[/^zmęczenie \(7 dni\)/,'średnia wykładnicza dziennych punktów ze stałą 7 dni (forma.mjs, One)'],
  [/^monotonia/,'średnia dziennych punktów z 7 dni ÷ ich odchylenie standardowe (forma.mjs, One)'],[/^obciążenie z 7 dni/,'suma punktów z ostatnich 7 dni: minuty ruchu × waga rodzaju treningu'],[/^średnia przerwa/,'łączny czas przerw ÷ liczba przerw']]
const ZMIANA=/^(zmiana|ostatnie powtórzenie wobec pierwszego)/
const DOKLADNOSC={s:1,'s/km':1,'s/mi':1,m:.001,'km/h':.1,mph:.1,'m/s':.01,mi:.001,'%':.1,'okrążenia':.01}
// Liczba z rachunku na liczbach podanych w pytaniu. Wartość jest dokładna (do 0,001), zapis zaokrąglony raz, od wartości dokładnej.
export function L(nazwa,wartosc,jednostka,podstawa,{zrodlo='liczby podane w pytaniu',niepewnosc=null}={}){
  const v=z3(wartosc),d=DOKLADNOSC[jednostka],okragla=d===undefined||Math.abs(v/d-Math.round(v/d))<1e-6
  return {nazwa,wartosc:v,jednostka,zapis:zapisz(v,jednostka),zrodlo,podstawa,niepewnosc:niepewnosc??(okragla?PEWNA:{stan:'zaokrąglenie',opis:'zapis jest zaokrąglony; wartość dokładna stoi w polu wartosc'})}
}
// Liczba z faktu Science of Running (dziennik.mjs: fakt). Podstawą jest wzór z kontraktu obliczeń; brak liczby niesie powód, a nie zero.
export function zFaktu(f){
  const o=obliczenie(f),jest=f.wartosc!==null
  const przedzial=jest&&f.nazwa.startsWith('prognoza')&&f.zakres?.od!==undefined
  return {nazwa:f.nazwa,wartosc:f.wartosc,jednostka:f.jednostka,zapis:jest&&liczba(f.wartosc)?zapisz(f.wartosc,f.jednostka,ZMIANA.test(f.nazwa)):null,zrodlo:f.zrodlo??'brak danych źródłowych',podstawa:o?.wzor??PODSTAWY.find(([r])=>r.test(f.nazwa))?.[1]??null,
    ...(f.podstawa?{wariant:f.podstawa}:{}),okres:f.okres,liczbaBiegow:f.liczbaBiegow,...(f.zakres&&!przedzial?{zakres:f.zakres}:{}),
    niepewnosc:!jest?{stan:'brak liczby',opis:f.powodBraku}:przedzial?{stan:'przedział',od:f.zakres.od,do:f.zakres.do,zapis:zapisz(f.zakres.od,f.jednostka)+' – '+zapisz(f.zakres.do,f.jednostka),opis:'wynikiem jest przedział; wartość to jego środek'}
      :f.kompletnosc.stan==='częściowe'?{stan:'częściowe dane',pokrycie:f.kompletnosc.pokrycie,opis:'liczba obejmuje część biegów z okresu'}:PEWNA,
    ...(o?.nieZnaczy?{nieZnaczy:o.nieZnaczy}:{}),...(f.zmiana?{zmiana:f.zmiana}:{})}
}
const stanZ=liczby=>{const jest=liczby.filter(x=>x.wartosc!==null).length;return !jest?'brak danych':jest<liczby.length?'czesciowe':'policzone'}

// ── Dane osoby ──
function dziennik(dane){
  if(!dane||!Array.isArray(dane.zapisy)||!/^\d{4}-\d{2}-\d{2}$/.test(dane.dzis??''))brakDanych('funkcja potrzebuje dziennika (dane.zapisy) i dnia (dane.dzis)')
  return {w:aktywne(dane.zapisy).wpisy,jednostki:dane.jednostki??[],treningi:dane.treningi??[],dzis:dane.dzis}
}
function okresZ(a,dzis){
  if(a.od!==undefined||a.do!==undefined){
    if(![a.od,a.do].every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d??''))||a.od>a.do)zle('okres: od i do w postaci RRRR-MM-DD, od nie później niż do')
    return {od:a.od,do:a.do}
  }
  const skala=a.skala??'tydzien'
  if(!SKALE.includes(skala))zle('skala: dozwolone '+SKALE.join(', '))
  const [od,ko]=granice(skala,dzis)
  return {od,do:dzis<ko?dzis:ko}
}

// ── Funkcje ──
const WZOR={tempo:'tempo = czas ÷ dystans',czas:'czas = dystans × tempo',dystans:'dystans = czas ÷ tempo'}
const rownowazne=(sKm,port,podstawa,zr)=>{const v=port.dystans({sekundy:3600,tempoS:sKm});return [L('tempo',sKm,'s/km',podstawa,zr),L('tempo na milę',sKm*MILA/1000,'s/mi','tempo na kilometr × 1,609344',zr),L('prędkość',v/1000,'km/h','3600 ÷ tempo w sekundach na kilometr',zr),L('prędkość w milach',v/MILA,'mph','prędkość w km/h ÷ 1,609344',zr)]}
function miedzy({metry,cel,krok,strategia='rowno',rozrzut=3},port){
  if(!Object.hasOwn(STRATEGIE,strategia))zle('strategia: dozwolone '+Object.keys(STRATEGIE).join(', '))
  const n=Math.ceil(metry/krok-1e-9)
  if(n>250)zle('międzyczasy: ponad 250 odcinków; podaj dłuższy odcinek')
  const tempoS=port.tempoOdcinka({metry,sekundy:cel})
  let wiersze
  if(strategia==='rowno')wiersze=Array.from({length:n},(_,i)=>{const a=i*krok,b=Math.min(metry,(i+1)*krok),t=port.czasOdcinka({metry:b,tempoS});return {od:a,do:b,narastajaco:t,sekundy:t-(a?port.czasOdcinka({metry:a,tempoS}):0),tempo:tempoS}})
  else{
    // Strategie inne niż równe tempo liczy wyscig.mjs (One): przyjmuje pełne metry i pełne sekundy.
    if(![metry,cel,krok].every(Number.isInteger))zle('strategia „'+strategia+'” wymaga dystansu i odcinka w pełnych metrach oraz czasu w pełnych sekundach')
    try{wiersze=miedzyczasyOne({metry,cel,krok,strategia,rozrzut}).odcinki}catch(e){zle('wyscig.mjs odrzucił dane: '+e.message)}
  }
  return {tempoS,wiersze:wiersze.map((x,i)=>({nr:i+1,odM:x.od,doM:x.do,sekundy:z3(x.sekundy),narastajaco:z3(x.narastajaco),tempoS:z3(x.tempo),zapis:{odcinek:dystansSlowem(x.do-x.od),do:dystansSlowem(x.do),czas:czasSlowem(x.sekundy),narastajaco:czasSlowem(x.narastajaco),tempo:tempoSlowem(x.tempo)}}))}
}
const celMiedzy=(a,m,port)=>{
  if((a.czas===undefined)===(a.tempo===undefined))zle('podaj dokładnie jedno: czas albo tempo')
  return a.czas!==undefined?{...sekundyZ(a.czas),zCzego:'czas'}:(t=>({sekundy:z3(port.czasOdcinka({metry:m,tempoS:t.sKm})),zapis:t.zapis,zCzego:'tempo'}))(naDystansie(tempoZ(a.tempo,port),m))
}
const FUNKCJE_KOD={
  tempo(a,{port}){
    const d=metryZ(a.dystans),c=sekundyZ(a.czas),sKm=port.tempoOdcinka({metry:d.metry,sekundy:c.sekundy})
    zakresTempa(sKm,c.zapis+' na '+d.zapis,'wynik',d.metry)
    return {wejscie:{dystans:d,czas:c},liczby:rownowazne(sKm,port,WZOR.tempo+' ('+lp(c.sekundy,3)+' s ÷ '+lp(d.metry/1000,4)+' km)')}
  },
  czas(a,{port}){
    const d=metryZ(a.dystans),t=naDystansie(tempoZ(a.tempo,port),d.metry)
    return {wejscie:{dystans:d,tempo:{sKm:z3(t.sKm),zapis:t.zapis}},liczby:[L('czas',port.czasOdcinka({metry:d.metry,tempoS:t.sKm}),'s',WZOR.czas+' ('+lp(d.metry/1000,4)+' km × '+lp(t.sKm,3)+' s/km)'),L('tempo',t.sKm,'s/km','tempo z pytania przeliczone na kilometr')]}
  },
  dystans(a,{port}){
    const c=sekundyZ(a.czas),t=tempoZ(a.tempo,port),m=port.dystans({sekundy:c.sekundy,tempoS:t.sKm})
    naDystansie(t,m)
    return {wejscie:{czas:c,tempo:{sKm:z3(t.sKm),zapis:t.zapis}},liczby:[L('dystans',m,'m',WZOR.dystans+' ('+lp(c.sekundy,3)+' s ÷ '+lp(t.sKm,3)+' s/km)'),L('dystans w milach',m/MILA,'mi','metry ÷ 1609,344')]}
  },
  przelicz(a,{port}){
    if((a.dystans===undefined)===(a.tempo===undefined))zle('podaj dokładnie jedno: dystans albo tempo')
    if(a.dystans!==undefined){const d=metryZ(a.dystans);return {wejscie:{dystans:d},liczby:[L('dystans',d.metry,'m','przeliczenie jednostki: 1 mi = 1609,344 m'),L('dystans w milach',d.metry/MILA,'mi','metry ÷ 1609,344'),L('okrążenia 400 m',d.metry/OKRAZENIE,'okrążenia','metry ÷ 400')]}}
    const t=tempoZ(a.tempo,port)
    return {wejscie:{tempo:{sKm:z3(t.sKm),zapis:t.zapis}},liczby:[...rownowazne(t.sKm,port,'tempo z pytania przeliczone na kilometr'),L('czas okrążenia 400 m',port.czasOdcinka({metry:OKRAZENIE,tempoS:t.sKm}),'s','0,4 km × tempo'),L('prędkość w metrach na sekundę',1000/t.sKm,'m/s','1000 ÷ tempo w sekundach na kilometr')]}
  },
  miedzyczasy(a,{port}){
    const d=metryZ(a.dystans),co=a.co===undefined?{metry:1000}:metryZ(a.co,'co'),c=celMiedzy(a,d.metry,port),m=miedzy({metry:d.metry,cel:c.sekundy,krok:co.metry,strategia:a.strategia,rozrzut:a.rozrzut},port),ost=m.wiersze.at(-1)
    return {wejscie:{dystans:d,[c.zCzego]:c.zapis,odcinek:dystansSlowem(co.metry)},tabela:m.wiersze,
      liczby:[L('tempo średnie',m.tempoS,'s/km',WZOR.tempo),L('czas końcowy',c.sekundy,'s',c.zCzego==='czas'?'czas z pytania':WZOR.czas),L('liczba odcinków',m.wiersze.length,'szt.','dystans ÷ długość odcinka, w górę'),...(ost.doM-ost.odM<co.metry-1e-9?[L('ostatni odcinek',ost.doM-ost.odM,'m','reszta dystansu po pełnych odcinkach')]:[])],
      zalozenia:(a.strategia??'rowno')==='rowno'?['równe tempo na całym dystansie']:['strategia „'+STRATEGIE[a.strategia].nazwa+'” z wyscig.mjs (One), rozrzut '+(a.rozrzut??3)+'%','płaska trasa, bez postojów']}
  },
  okrazenia(a,{port}){
    const d=metryZ(a.dystans),okr=a.okrazenie??OKRAZENIE
    if(!(liczba(okr)&&okr>=100&&okr<=1000))zle('okrazenie: długość okrążenia od 100 do 1000 m')
    const c=celMiedzy(a,d.metry,port),m=miedzy({metry:d.metry,cel:c.sekundy,krok:okr},port)
    return {wejscie:{dystans:d,[c.zCzego]:c.zapis,okrazenie:okr+' m'},tabela:m.wiersze,
      liczby:[L('liczba okrążeń',d.metry/okr,'okrążenia','dystans ÷ długość okrążenia ('+lp(d.metry,3)+' m ÷ '+okr+' m)'),L('czas okrążenia',port.czasOdcinka({metry:okr,tempoS:m.tempoS}),'s','długość okrążenia × tempo'),L('tempo',m.tempoS,'s/km',WZOR.tempo),L('czas całości',c.sekundy,'s',c.zCzego==='czas'?'czas z pytania':WZOR.czas)],
      zalozenia:['równe tempo','okrążenie '+okr+' m po pierwszym torze; dalsze tory są dłuższe']}
  },
  interwaly_plan(a,{port}){
    if(!Array.isArray(a.odcinki)||!a.odcinki.length||a.odcinki.length>40)zle('odcinki: lista od 1 do 40 pozycji')
    const odcinki=a.odcinki.map((o,i)=>{
      const p='odcinki['+i+']',n=o.powtorzenia??1
      if(!Number.isInteger(n)||n<1||n>100)zle(p+'.powtorzenia: liczba całkowita od 1 do 100')
      if((o.dystans===undefined)===(o.czas===undefined))zle(p+': podaj dokładnie jedno: dystans albo czas')
      if(o.przerwaCzas!==undefined&&o.przerwaDystans!==undefined)zle(p+': przerwa w czasie albo w dystansie, nie obie')
      const t=o.tempo===undefined?null:tempoZ(o.tempo,port,p+'.tempo').sKm,td=o.tempoDo===undefined?null:tempoZ(o.tempoDo,port,p+'.tempoDo').sKm
      const dl=o.dystans!==undefined?metryZ(o.dystans,p+'.dystans').metry:null
      for(const x of [t,td])if(x!==null&&dl!==null)zakresTempa(x,tempoSlowem(x),p+'.tempo',dl)
      return {rodzaj:o.rodzaj??'Interwał',powtorzenia:n,...(dl!==null?{metry:dl}:{sekundy:sekundyZ(o.czas,p+'.czas').sekundy}),...(t!==null?{tempo:Math.min(t,td??t),tempoDo:Math.max(t,td??t)}:{}),
        ...(o.przerwaCzas!==undefined?{postojSek:sekundyZ(o.przerwaCzas,p+'.przerwaCzas').sekundy}:{}),...(o.przerwaDystans!==undefined?{przerwa:metryZ(o.przerwaDystans,p+'.przerwaDystans').metry}:{}),
        ...(o.przerwaPoSerii!==undefined?{poSerii:o.przerwaPoSerii.sekundy===0?0:sekundyZ(o.przerwaPoSerii,p+'.przerwaPoSerii').sekundy}:{})}
    })
    // Przerwa między dwiema seriami powtórzeń jest osobną liczbą. Gdy jej nie podano, czasu całości nie ma: zero byłoby zmyśleniem.
    const seria=o=>o.powtorzenia>1&&(o.postojSek!==undefined||o.przerwa!==undefined),poSeriach=odcinki.slice(0,-1).reduce((n,o)=>n+(o.poSerii??0),0),ilePoSeriach=odcinki.slice(0,-1).filter(o=>o.poSerii>0).length
    const nieznane=odcinki.slice(0,-1).filter((o,i)=>seria(o)&&seria(odcinki[i+1])&&o.poSerii===undefined).length
    const c=czasyPlanu(odcinki.map(({poSerii,...o})=>o));c.przerwy.ile+=ilePoSeriach
    if(c.przerwy.sekundy!==null)c.przerwy.sekundy+=poSeriach
    if(c.calosc.sekundy!==null)c.calosc.sekundy+=poSeriach
    if(c.calosc.zakres)c.calosc.zakres={od:c.calosc.zakres.od+poSeriach,do:c.calosc.zakres.do+poSeriach}
    if(nieznane)c.calosc={sekundy:null,zakres:null,powod:'nie podano przerwy między seriami: czas całego treningu zależy od niej'}
    const zr={zrodlo:'rozpis podany w pytaniu'},brak=(nazwa,j,powod)=>({nazwa,wartosc:null,jednostka:j,zapis:null,zrodlo:zr.zrodlo,podstawa:null,niepewnosc:{stan:'brak liczby',opis:powod}})
    const zakres=(nazwa,z,podstawa)=>z.od===z.do?L(nazwa,z.od,'s',podstawa,zr):L(nazwa,(z.od+z.do)/2,'s',podstawa,{...zr,niepewnosc:{stan:'przedział',od:z.od,do:z.do,zapis:czasSlowem(z.od)+' – '+czasSlowem(z.do),opis:'przedział z zakresu tempa; wartość to jego środek'}})
    return {wejscie:{odcinki},liczby:[L('liczba powtórzeń',c.odcinki.powtorzen,'szt.','suma powtórzeń ze wszystkich pozycji',zr),
      ...(c.odcinki.metryRazem?[L('dystans odcinków',c.odcinki.metryRazem,'m',c.odcinki.metryRazem===c.odcinki.metry?'suma: metry × powtórzenia, bez przerw':'suma odcinków, bez przerw; odcinki na czas przeliczone zadanym tempem',zr)]:[]),
      c.odcinki.sekundy!==null?L('czas odcinków',c.odcinki.sekundy,'s','suma: sekundy × powtórzenia, bez przerw',zr):c.odcinki.zTempa?zakres('czas odcinków',c.odcinki.zTempa,'suma: metry × tempo, bez przerw'):brak('czas odcinków','s',c.odcinki.powod),
      L('liczba przerw',c.przerwy.ile,'szt.','powtórzenia − 1 w każdej pozycji z przerwą, plus podane przerwy między seriami',zr),
      c.przerwy.sekundy!==null?L('czas przerw',c.przerwy.sekundy,'s','suma: czas przerwy × liczba przerw',zr):brak('czas przerw','s',c.przerwy.powod),
      c.calosc.sekundy!==null?L('czas całego treningu',c.calosc.sekundy,'s','czas odcinków + czas przerw',zr):c.calosc.zakres?zakres('czas całego treningu',c.calosc.zakres,'czas odcinków z tempa + czas przerw'):brak('czas całego treningu','s',c.calosc.powod)],
      zalozenia:['czas odcinków, czas przerw i czas całego treningu to trzy osobne liczby','po ostatnim powtórzeniu nie ma przerwy'],
      ...(nieznane?{pytanie:{co:'przerwa między seriami',opis:'ile trwa przerwa między seriami? Bez niej nie ma czasu całego treningu',pole:'przerwaPoSerii'}}:{})}
  },
  interwaly_wykonanie(a,{dane}){
    const {treningi,dzis}=dziennik(dane),l=[...treningi].filter(t=>t.dzien<=dzis).sort((x,y)=>x.dzien<y.dzien?-1:1),t=a.id!==undefined?l.find(x=>x.id===a.id):a.dzien!==undefined?l.findLast(x=>x.dzien===a.dzien):l.at(-1)
    if(!t)brakDanych(a.id!==undefined||a.dzien!==undefined?'w dzienniku nie ma treningu z odcinkami o tym identyfikatorze albo z tego dnia':'w dzienniku nie ma treningu z odcinkami')
    const x=analizaTreningu(t,l.filter(y=>y!==t))
    if(x.stan==='brak odcinków')brakDanych(x.powod)
    return {wejscie:{trening:{id:t.id,dzien:t.dzien}},liczby:[x.tempo,x.stabilnosc,x.pierwszeOstatnie,x.wCelu,x.czasy.odcinki,x.czasy.przerwy,x.czasy.calosc,x.odpoczynek.czas].filter(Boolean).map(zFaktu),
      tabela:x.powtorzenia.map(p=>({nr:p.nr,metry:p.metry,sekundy:p.czas,tempoS:p.tempo??null,zapis:{odcinek:p.metry?dystansSlowem(p.metry):null,czas:czasSlowem(p.czas),tempo:p.tempo?tempoSlowem(p.tempo):null}})),uwagi:['podział: '+x.skad]}
  },
  prognoza(a,{dane}){
    const ZAL=['prognoza jest przedziałem, a nie obietnicą','zakłada trening dopasowany do dystansu, płaską trasę i dobrą pogodę']
    if(a.wynik!==undefined){
      if(a.cel===undefined)zle('cel: przy podanym wyniku trzeba podać dystans docelowy')
      const d=metryZ(a.wynik.dystans,'wynik.dystans'),c=sekundyZ(a.wynik.czas,'wynik.czas'),cel=metryZ(a.cel,'cel'),p=prognozaZWyniku({metry:d.metry,czas:c.sekundy},cel.metry),zrodlo='wzór Riegela z wyniku podanego w pytaniu: '+d.zapis+' w '+c.zapis,nazwa='prognoza: '+(a.cel.nazwa??cel.zapis)
      if(p.od===null)return {stan:'odmowa',wejscie:{wynik:{dystans:d,czas:c},cel},liczby:[{nazwa,wartosc:null,jednostka:'s',zapis:null,zrodlo,podstawa:null,niepewnosc:{stan:'brak liczby',opis:p.powod}}],zalozenia:[]}
      return {wejscie:{wynik:{dystans:d,czas:c},cel},liczby:[L(nazwa,Math.round((p.od+p.do)/2),'s','czas × (dystans docelowy ÷ dystans wyniku) do potęgi '+p.wykladniki.map(w=>lp(w,3)).join(' i '),{zrodlo,niepewnosc:{stan:'przedział',od:p.od,do:p.do,zapis:czasSlowem(p.od)+' – '+czasSlowem(p.do),opis:'wynikiem jest przedział; wartość to jego środek'}}),
        L('tempo prognozy',(p.od+p.do)/2*1000/cel.metry,'s/km','środek przedziału ÷ dystans docelowy',{zrodlo,niepewnosc:{stan:'przedział',od:z3(p.od*1000/cel.metry),do:z3(p.do*1000/cel.metry),zapis:tempoSlowem(p.od*1000/cel.metry)+' – '+tempoSlowem(p.do*1000/cel.metry),opis:'tempo z krańców przedziału'}})],
        zalozenia:[...ZAL,'podany wynik jest świeży i z pełnego wysiłku: moduł tego nie sprawdza',...(p.daleko?['dystans wyniku różni się ponad 2,2 raza od docelowego: przedział jest szeroki']:[])]}
    }
    const {w,dzis}=dziennik(dane),cel=a.cel===undefined?null:metryZ(a.cel,'cel').metry,l=prognozy(w,dzis).filter(p=>cel===null||Math.abs(CELE[p.dystans]-cel)<=cel*.003)
    if(!l.length)zle('cel: prognozy z dziennika są na '+Object.keys(CELE).join(', '))
    return {wejscie:{cel:a.cel??null},liczby:l.map(p=>zFaktu(p.prognoza)),zalozenia:[...ZAL,...new Set(l.flatMap(p=>p.ograniczenia))]}
  },
  plan_wykonanie(a,{dane}){
    const {jednostki,dzis}=dziennik(dane)
    if(!jednostki.length)brakDanych('osoba nie ma planu w One: nie ma czego rozliczać')
    const o=okresZ(a,dzis),r=rozliczenie(jednostki,o.od,o.do),zr={zrodlo:'plan rozliczony przez One (wykonanie.mjs)'},S=(n,v,p)=>L(n,v,'szt.',p,zr)
    return {wejscie:{okres:o},liczby:[zFaktu(r.jednostki.realizacja),zFaktu(r.dystans.realizacja),S('jednostki, które minęły',r.jednostki.minelo,'jednostki z okresu z datą do dziś, bez dni odpoczynku'),S('jednostki wykonane',r.jednostki.wykonane,'stan „wykonany” nadany przez One'),
      S('jednostki wykonane z niepełnym dystansem',r.jednostki.wTymNiepelnyDystans,'wykonane, w których zrobiono mniej metrów niż w planie'),S('jednostki niewykonane',r.jednostki.niewykonane,'stan „niewykonany” nadany przez One'),
      ...(r.dystans.plan!==null?[L('dystans zaplanowany',r.dystans.plan,'m','suma celów w metrach jednostek biegowych, które minęły',zr),L('dystans wykonany',r.dystans.wykonano,'m','suma metrów wykonanych w tych samych jednostkach',zr)]:[])],
      tabela:r.wiersze.map(x=>({data:x.data,typ:x.typ,stan:x.stan,planM:x.dystans.plan,wykonanoM:x.dystans.wykonano,procent:x.dystans.procent})),zalozenia:['realizacja jednostek i realizacja dystansu to dwie różne liczby']}
  },
  statystyki(a,{dane}){
    const {w,jednostki,dzis}=dziennik(dane),o=okresZ(a,dzis),s=podsumowanie(w,o.od,o.do,{jednostki}),p=a.porownaj?wobecPoprzedniego(w,o.od,o.do,{jednostki}):null
    return {wejscie:{okres:o,porownaj:!!a.porownaj},liczby:[L('biegi',s.biegow,'szt.','liczba biegów w okresie',{zrodlo:'dziennik One'}),L('dni z treningiem',s.dniAktywnych,'szt.','liczba dni z co najmniej jednym treningiem',{zrodlo:'dziennik One'}),
      ...[s.dystans,s.czasCalkowity,s.czasRuchu,s.tempoCalkowite,s.tempoWRuchu,s.najdluzszy,s.obciazenie].map(zFaktu),...(p?[p.dystans,p.czas,p.tempo,p.obciazenie].map(zFaktu):[])],
      ...(p?{porownanie:{teraz:p.teraz,wczesniej:p.wczesniej}}:{}),zalozenia:['tempo okresu to suma czasów ÷ suma dystansów, a nie średnia temp biegów','World, spacer i inne aktywności nie wchodzą do kilometrów biegowych']}
  },
  rekordy(a,{dane}){
    const {w,dzis}=dziennik(dane),cel=a.dystans===undefined?null:metryZ(a.dystans).metry
    const l=Array.isArray(dane.rekordy)?dane.rekordy.map(r=>({...r,skad:r.zrodlo??'rekordy One',rejestr:true})):wyniki(w).filter(x=>x.dzien<=dzis)
    const naj=Object.values(Object.groupBy(l,x=>x.dystans)).map(x=>x.sort((p,q)=>p.czas-q.czas)[0]).map(x=>({...x,m:x.metry??CELE[x.dystans]??null})).filter(x=>cel===null||x.m!==null&&Math.abs(x.m-cel)<=cel*.02).sort((p,q)=>(p.m??0)-(q.m??0))
    if(!naj.length)brakDanych(cel===null?'w dzienniku nie ma całego biegu na dystansie z listy rekordów':'w dzienniku nie ma całego biegu na tym dystansie')
    return {wejscie:{dystans:a.dystans??null},liczby:naj.flatMap(x=>{const zr={zrodlo:x.rejestr?'rekordy One: '+x.skad+', '+x.dzien:'dziennik One: bieg '+x.id+' ('+x.skad+'), '+x.dzien}
      return [L('rekord: '+x.dystans,x.czas,'s',x.rejestr?'czas zapisany w rekordach One':'najkrótszy czas całego biegu na tym dystansie (pełny dystans do +2%)',zr),...(x.m?[L('tempo rekordu: '+x.dystans,x.czas*1000/x.m,'s/km','czas rekordu ÷ dystans',zr)]:[])]}),
      zalozenia:Array.isArray(dane.rekordy)?[]:['rekord z dziennika to cały bieg na dystansie; najszybszy fragment dłuższego biegu nie jest tu liczony','bieżnia, World i starty treningowe nie wchodzą']}
  },
  obciazenie(a,{dane}){
    const {w,jednostki,dzis}=dziennik(dane),o=obciazenieIRegeneracja({wpisy:w,jednostki,dzis}),t=trendWydolnosci(w,dzis)
    return {wejscie:{dzis},liczby:[o.tydzien,o.wobecCzterechTygodni,o.krotkoterminowe,o.dlugoterminowe,o.bilans,o.monotonia,t.tempoSpokojnych.trend].map(zFaktu),
      zalozenia:['obciążenie to minuty ruchu × waga rodzaju treningu, nie obciążenie z tętna','liczby opisują objętość treningu; nie są oceną zdrowia, regeneracji ani ryzyka']}
  },
  tempo_treningu(a,{dane,port}){
    let m
    if(a.dzien!==undefined){const {w}=dziennik(dane),b=w.filter(x=>biegowe(x)&&x.dzien===a.dzien).at(-1);if(!b)brakDanych('w dzienniku nie ma biegu z dnia '+a.dzien);m={metry:b.metry,czas:b.czas,ruch:b.ruch,zrodlo:'dziennik One: bieg '+b.dostawca+'/'+b.id+', '+b.dzien}}
    else m={metry:a.metry,czas:a.czas,ruch:a.ruch,zrodlo:'pomiary podane w wywołaniu'}
    const t=tempoTreningu(m,{port}),zr={zrodlo:m.zrodlo},N=(nazwa,v,j,podstawa,powod)=>v===null?{nazwa,wartosc:null,jednostka:j,zapis:null,zrodlo:m.zrodlo,podstawa:null,niepewnosc:{stan:'brak liczby',opis:powod}}:L(nazwa,v,j,podstawa,zr)
    const P={'brak dystansu':'trening nie ma dystansu','dystans odrzucony':'dystans w zapisie nie jest liczbą, której można użyć','brak czasu':'trening nie ma czasu','czas odrzucony':'czas w zapisie nie jest liczbą, której można użyć','brak czasu w ruchu':'zapis nie ma pomiaru czasu w ruchu','czas w ruchu dłuższy od całego':'czas w ruchu jest dłuższy od czasu całkowitego','czas w ruchu odrzucony':'czas w ruchu w zapisie nie jest liczbą, której można użyć'}
    const powod=klucze=>t.braki.filter(b=>klucze.some(k=>b.includes(k))).map(b=>P[b]).join('; ')||'brak pomiaru',sprzeczne=t.braki.includes('czas w ruchu dłuższy od całego')
    const liczby=[N('tempo całkowite',t.tempoCalkowite,'s/km','czas całkowity ÷ dystans',powod(['dystans','brak czasu','czas odrzucony'])),N('tempo w ruchu',t.tempoWRuchu,'s/km','czas w ruchu ÷ dystans',powod(['dystans','ruch'])),N('postoje',t.postoj,'s','czas całkowity − czas w ruchu',powod(['czas']))]
    return {stan:sprzeczne?'sprzeczne':stanZ(liczby),wejscie:{metry:t.metry,czas:t.czas,ruch:t.ruch},liczby,
      uwagi:t.braki.map(b=>P[b]),...(sprzeczne?{pytanie:{co:'sprzeczne pomiary',opis:'czas w ruchu ('+lp(m.ruch,1)+' s) jest dłuższy od czasu całkowitego ('+lp(m.czas,1)+' s); tempo w ruchu i postoje nie są policzone'}}:{})}
  },
  sprawdz_spojnosc(a,{port}){
    const d=metryZ(a.dystans),c=sekundyZ(a.czas),t=naDystansie(tempoZ(a.tempo,port),d.metry),zTego=port.tempoOdcinka({metry:d.metry,sekundy:c.sekundy}),roznica=zTego-t.sKm,zgodne=Math.abs(roznica)<=1
    const liczby=[L('tempo z dystansu i czasu',zTego,'s/km',WZOR.tempo),L('tempo podane',t.sKm,'s/km','tempo z pytania przeliczone na kilometr'),{...L('różnica tempa',roznica,'s/km','tempo z dystansu i czasu − tempo podane; zgodne do 1 s/km, bo tempo podaje się w pełnych sekundach'),zapis:(roznica<0?'−':'+')+lp(Math.abs(roznica),1)+' s/km'}]
    return {stan:zgodne?'policzone':'sprzeczne',wejscie:{dystans:d,czas:c,tempo:{sKm:z3(t.sKm),zapis:t.zapis}},zgodne,
      liczby:zgodne?liczby:[...liczby,L('czas, gdyby dystans i tempo były dobre',port.czasOdcinka({metry:d.metry,tempoS:t.sKm}),'s',WZOR.czas),L('dystans, gdyby czas i tempo były dobre',port.dystans({sekundy:c.sekundy,tempoS:t.sKm}),'m',WZOR.dystans)],
      ...(zgodne?{}:{pytanie:{co:'sprzeczne dane',opis:d.zapis+' w '+c.zapis+' daje '+tempoSlowem(zTego)+', a podane tempo to '+tempoSlowem(t.sKm)+'; jedna z trzech liczb jest inna, niż podano'}})}
  },
  // Porównanie dwóch wyników albo temp. Znak i różnica powstają z wartości dokładnych; zaokrągla się dopiero zapis (XIX-02).
  porownaj(a,{port}){
    const strona=(x,pole)=>{
      if(!x||typeof x!=='object')zle(pole+': oczekiwany obiekt {dystans, czas} albo {tempo}')
      if(x.tempo!==undefined&&(x.dystans!==undefined||x.czas!==undefined)||x.tempo===undefined&&(x.dystans===undefined||x.czas===undefined))zle(pole+': podaj dystans i czas albo samo tempo')
      if(x.tempo!==undefined){const t=tempoZ(x.tempo,port,pole+'.tempo');return {sKm:t.sKm,zapis:t.zapis,metry:null,sekundy:null}}
      const d=metryZ(x.dystans,pole+'.dystans'),c=sekundyZ(x.czas,pole+'.czas'),sKm=port.tempoOdcinka({metry:d.metry,sekundy:c.sekundy})
      zakresTempa(sKm,c.zapis+' na '+d.zapis,pole,d.metry)
      return {sKm,zapis:c.zapis+' na '+d.zapis,metry:d.metry,sekundy:c.sekundy}
    }
    const A=strona(a.a,'a'),B=strona(a.b,'b'),p=porownajDokladnie(A.sKm,B.sKm,{zapis:tempoSlowem,jednostka:'s/km',mniejLepiej:true}),tenSam=A.metry!==null&&A.metry===B.metry
    const R=(n,v,j,pod,zapis)=>({...L(n,v,j,pod),zapis,niepewnosc:p.rowneWZapisie&&!p.rowne?{stan:'zaokrąglenie',opis:'zapisy obu temp są takie same; różnica wynika z wartości dokładnych'}:PEWNA})
    return {wejscie:{a:A,b:B},wniosek:{szybszy:p.ktory,rowne:p.rowne,rowneWZapisie:p.rowneWZapisie},
      liczby:[L('tempo: a',A.sKm,'s/km',WZOR.tempo),L('tempo: b',B.sKm,'s/km',WZOR.tempo),R('różnica tempa',p.roznica,'s/km','tempo a − tempo b, z wartości dokładnych; ujemna znaczy, że a jest szybsze',p.zapisRoznicy),
        ...(p.rowne?[]:[R('różnica względna',100*p.wzgledna,'%','(tempo a − tempo b) ÷ tempo b',(p.wzgledna<0?'−':'+')+lp(Math.abs(100*p.wzgledna),Math.abs(100*p.wzgledna)<.05?3:1)+'%')]),
        ...(tenSam?[(()=>{const r=porownajDokladnie(A.sekundy,B.sekundy,{zapis:czasSlowem,zapisRoznicy:(v,m)=>m?lp(v,m)+' s':czasSlowem(v),mniejLepiej:true});return R('różnica czasu',r.roznica,'s','czas a − czas b na tym samym dystansie',r.zapisRoznicy)})()]:[])],
      zalozenia:['porównanie dotyczy tempa na kilometr'+(tenSam?' i czasu na tym samym dystansie':A.metry!==null&&B.metry!==null?'; dystanse są różne, więc czasy nie są porównywane':''),...(p.uwaga?[p.uwaga]:[])]}
  },
  // Przewyższenia. Jedyna reguła przeliczenia to ta z One (wyscig.mjs): metr w górę liczy się jak 10 m po płaskim. To umowa do planowania, nie pomiar.
  przewyzszenia(a,{port}){
    const d=metryZ(a.dystans),g=a.wGoreM,dol=a.wDolM
    if(!liczba(g)||g<0||g>20000)zle('wGoreM: metry w górę od 0 do 20 000')
    if(dol!==undefined&&(!liczba(dol)||dol<0||dol>20000))zle('wDolM: metry w dół od 0 do 20 000')
    if(g>d.metry*.5)dopytaj('zakres przewyższenia','wGoreM: '+lp(g,0)+' m w górę na '+d.zapis+' to średnio ponad 50% nachylenia')
    const c=a.czas!==undefined?sekundyZ(a.czas):null,rowno=d.metry+10*g,umowa={stan:'założenie',opis:'liczba wynika z umowy One: metr w górę liczy się jak 10 m po płaskim; zbiegów umowa nie uwzględnia'},pod='dystans + 10 × metry w górę (wyscig.mjs, One)'
    const liczby=[L('przewyższenie na kilometr',g/(d.metry/1000),'m/km','metry w górę ÷ dystans w kilometrach'),L('średnie nachylenie',100*g/d.metry,'%','metry w górę ÷ dystans; tak, jakby cała trasa szła równo pod górę'),
      ...(dol!==undefined?[L('bilans wysokości',g-dol,'m','metry w górę − metry w dół')]:[]),L('dystans równoważny po płaskim',rowno,'m',pod,{niepewnosc:umowa})]
    if(c){
      const sKm=port.tempoOdcinka({metry:d.metry,sekundy:c.sekundy});zakresTempa(sKm,c.zapis+' na '+d.zapis,'wynik',d.metry)
      liczby.push(L('tempo',sKm,'s/km',WZOR.tempo),L('tempo równoważne po płaskim',port.tempoOdcinka({metry:rowno,sekundy:c.sekundy}),'s/km','czas ÷ dystans równoważny po płaskim',{niepewnosc:umowa}),...(g>=0?[L('prędkość wznoszenia',g/c.sekundy*3600,'m/h','metry w górę ÷ czas całego biegu w godzinach')]:[]))
    }
    return {wejscie:{dystans:d,wGoreM:g,...(dol!==undefined?{wDolM:dol}:{}),...(c?{czas:c}:{})},liczby,zalozenia:['metr w górę liczony jak 10 m po płaskim: to umowa One do planowania startu, a nie pomiar wysiłku','zbiegi, nawierzchnia i wysokość nad poziomem morza nie są uwzględnione']}
  },
  // Dane do pytania „dlaczego akurat to?” i „po co ten trening?”. Same fakty z One: cel jednostki, waga rodzaju, miejsce w tygodniu, obciążenie.
  // Uzasadnienia autora planu One nie przechowuje, więc funkcja mówi to wprost w polu nieWiadomo, zamiast je zgadywać.
  wyjasnij_jednostke(a,{dane}){
    const {w,jednostki,dzis}=dziennik(dane),bieg=jednostki.filter(j=>j.stan!=='odpoczynek').sort((x,y)=>x.data<y.data?-1:1)
    if(a.dzien!==undefined&&!/^\d{4}-\d{2}-\d{2}$/.test(a.dzien))zle('dzien: RRRR-MM-DD')
    const j=a.dzien!==undefined?bieg.find(x=>x.data===a.dzien):bieg.find(x=>x.data>=dzis)??bieg.at(-1)
    if(!j)brakDanych(a.dzien?'w planie nie ma jednostki z dnia '+a.dzien:'plan jest pusty')
    const zr={zrodlo:'plan w One, jednostka z '+j.data},dzienT=d=>new Date(d+'T12:00:00Z'),iso=d=>d.toISOString().slice(0,10),dni=(x,y)=>Math.round((dzienT(y)-dzienT(x))/864e5)
    const pon=iso(new Date(dzienT(j.data)-((dzienT(j.data).getUTCDay()+6)%7)*864e5)),nd=iso(new Date(+dzienT(pon)+6*864e5)),tydz=bieg.filter(x=>x.data>=pon&&x.data<=nd&&grupaPlanu(x.typ)==='bieg')
    const planT=tydz.reduce((n,x)=>n+(x.cel?.metry??0),0),zrobione=tydz.filter(x=>x.stan==='wykonany'&&x.data<=dzis).reduce((n,x)=>n+(x.wykonanie?.metry??0),0),i=bieg.indexOf(j),przed=bieg[i-1]??null,po=bieg[i+1]??null,waga=wagi()[zPlanu(j.typ)]
    const liczby=[...(j.cel?.metry?[L('plan: dystans',j.cel.metry,'m','cel jednostki w metrach',zr)]:[]),...(j.cel?.sekundy?[L('plan: czas',j.cel.sekundy,'s','cel jednostki w czasie',zr)]:[]),
      ...(waga!==undefined?[L('waga rodzaju',waga,'pkt/min','waga rodzaju treningu w obciążeniu One: punkty za minutę ruchu',{zrodlo:'forma.mjs (One)'})]:[]),
      L('jednostki biegowe w tygodniu',tydz.length,'szt.','jednostki biegowe planu od poniedziałku do niedzieli',zr),
      ...(planT>0?[L('plan tygodnia',planT,'m','suma celów w metrach jednostek biegowych tygodnia',zr),...(j.cel?.metry?[L('udział w planie tygodnia',100*j.cel.metry/planT,'%','cel jednostki ÷ plan tygodnia',zr)]:[]),L('w tygodniu wykonano',zrobione,'m','suma metrów jednostek wykonanych do dziś',zr)]:[]),
      ...(przed?[L('dni od poprzedniej jednostki',dni(przed.data,j.data),'dni','data jednostki − data poprzedniej jednostki planu',zr)]:[]),...(po?[L('dni do następnej jednostki',dni(j.data,po.data),'dni','data następnej jednostki planu − data jednostki',zr)]:[])]
    let obc=[]
    if(w.length){const o=obciazenieIRegeneracja({wpisy:w,jednostki,dzis});obc=[o.wobecCzterechTygodni,o.bilans].map(zFaktu).filter(x=>x.wartosc!==null)}
    const wyk=j.stan==='wykonany'?ocenaWykonania({plan:{...(j.cel?.metry?{metry:j.cel.metry}:{}),...(j.cel?.sekundy?{sekundy:j.cel.sekundy}:{})},wykonanie:j.wykonanie?{metry:j.wykonanie.metry??undefined,sekundy:j.wykonanie.sekundy??undefined}:null,stan:j.stan}):null
    const wl=wyk?.procent!=null?[{...L('realizacja',wyk.procent,'%','wykonano ÷ plan; klasa z wartości dokładnej',zr),zapis:wyk.zapis.procent}]:[]
    const n=l=>l.map(x=>x.nazwa),tempoPlanu=(j.odcinki??[]).some(o=>o.tempo)
    return {wejscie:{jednostka:{dzien:j.data,typ:j.typ,stan:j.stan,autor:j.autor??null},dzis},liczby:[...liczby,...obc,...wl],
      kontekst:{tydzien:{od:pon,do:nd},poprzednia:przed?{dzien:przed.data,typ:przed.typ,stan:przed.stan}:null,nastepna:po?{dzien:po.data,typ:po.typ,stan:po.stan}:null,...(wyk?{ocena:{klasa:wyk.klasa,odbylSie:wyk.odbylSie,pelny:wyk.pelny??null}}:{})},
      powody:[{temat:'rodzaj i cel jednostki',liczby:n(liczby).filter(x=>x.startsWith('plan: ')||x==='waga rodzaju')},{temat:'miejsce w tygodniu',liczby:n(liczby).filter(x=>/tygod|dni /.test(x))},
        ...(obc.length?[{temat:'obciążenie z ostatnich tygodni',liczby:n(obc)}]:[]),...(wl.length?[{temat:'wykonanie',liczby:n(wl)}]:[])],
      nieWiadomo:['One nie przechowuje uzasadnienia autora planu: nie wiadomo, dlaczego wybrano akurat tę jednostkę',...(j.autor?[]:['plan nie mówi, kto ułożył tę jednostkę']),...(tempoPlanu?[]:['jednostka nie ma tempa docelowego']),...(obc.length?[]:['brak treningów w dzienniku, więc nie ma liczb obciążenia'])],
      zalozenia:['funkcja podaje fakty z planu i dziennika; nie ocenia, czy jednostka jest dobrze dobrana','waga rodzaju opisuje, jak mocno minuta takiego treningu liczy się do obciążenia w One']}
  },
  // Ocena jednej jednostki: czy się odbyła i ile planu zrobiono. Z liczb w pytaniu albo z planu rozliczonego przez One.
  ocena_wykonania(a,{dane}){
    const miary=(x,pole)=>{
      if(x===undefined||x===null)return null
      if(typeof x!=='object')zle(pole+': oczekiwany obiekt z polami dystans, czas albo powtorzenia')
      if(x.powtorzenia!==undefined&&!(calk(x.powtorzenia)&&x.powtorzenia<=200))zle(pole+'.powtorzenia: liczba całkowita od 0 do 200')
      return {...(x.dystans!==undefined?{metry:metryZ(x.dystans,pole+'.dystans').metry}:{}),...(x.czas!==undefined?{sekundy:sekundyZ(x.czas,pole+'.czas').sekundy}:{}),...(x.powtorzenia!==undefined?{powtorzenia:x.powtorzenia}:{})}
    }
    let plan,wyk,stan=null,zrodlo='liczby podane w pytaniu',opis=null
    if(a.dzien!==undefined||a.plan===undefined){
      const {jednostki,dzis}=dziennik(dane),dzien=a.dzien??jednostki.filter(j=>j.data<=dzis&&j.stan!=='odpoczynek'&&j.stan!=='zaplanowany').map(j=>j.data).sort().at(-1)
      if(a.dzien!==undefined&&!/^\d{4}-\d{2}-\d{2}$/.test(a.dzien))zle('dzien: RRRR-MM-DD')
      const j=jednostki.find(x=>x.data===dzien&&x.stan!=='odpoczynek')
      if(!j)brakDanych(dzien?'w planie nie ma jednostki z dnia '+dzien:'w planie nie ma jednostki, która już minęła')
      plan={...(j.cel?.metry?{metry:j.cel.metry}:{}),...(j.cel?.sekundy?{sekundy:j.cel.sekundy}:{})};wyk=j.wykonanie?{metry:j.wykonanie.metry??undefined,sekundy:j.wykonanie.sekundy??undefined}:null;stan=j.stan
      zrodlo='plan rozliczony przez One (wykonanie.mjs), jednostka z '+j.data;opis={dzien:j.data,typ:j.typ,stan:j.stan}
    }else{plan=miary(a.plan,'plan');wyk=miary(a.wykonanie,'wykonanie')}
    const o=ocenaWykonania({plan,wykonanie:wyk,stan}),zr={zrodlo},J={metry:'m',sekundy:'s',powtorzenia:'szt.'}[o.miara]
    const liczby=o.miara?[L('plan',o.plan,J,'cel jednostki w mierze, w której zadano trening',zr),
      o.wykonano===null?{nazwa:'wykonano',wartosc:null,jednostka:J,zapis:null,zrodlo,podstawa:'pomiar z treningu w mierze planu',niepewnosc:{stan:'brak liczby',opis:o.klasa==='niewykonany'?'trening się nie odbył':'trening nie ma pomiaru w mierze planu'}}:L('wykonano',o.wykonano,J,'pomiar z treningu w mierze planu',zr),
      ...(o.procent!==null?[{...L('realizacja',o.procent,'%','wykonano ÷ plan; klasa wynika z wartości dokładnej, a nie z zapisu',zr),zapis:o.zapis.procent},{...L('różnica',o.roznica,J,'wykonano − plan',zr),zapis:o.zapis.roznica}]:[])]:[]
    return {stan:o.miara?o.procent!==null?'policzone':'czesciowe':'brak danych',wejscie:{plan,wykonanie:wyk,...(opis?{jednostka:opis}:{})},ocena:{klasa:o.klasa,odbylSie:o.odbylSie,miara:o.miara,pelny:o.pelny??null,granice:GRANICE_WYKONANIA},liczby,
      zalozenia:['to, czy trening się odbył, i to, ile planu zrobiono, to dwa osobne fakty','klasy: częściowo do '+GRANICE_WYKONANIA.czesciowo+'% włącznie, ponad plan od '+GRANICE_WYKONANIA.ponadPlan+'%; porównanie na wartościach dokładnych'],
      ...(o.miara?{}:{pytanie:{co:'brak planu',opis:'jednostka nie ma celu w metrach, w czasie ani w powtórzeniach'}})}
  }}

// ── Schematy wejścia (JSON Schema) ──
const DYSTANS={description:'Dystans z jednostką albo nazwany. Liczba bez jednostki kończy się stanem „dopytaj”.',oneOf:[{type:'object',properties:{wartosc:{type:'number',exclusiveMinimum:0},jednostka:{enum:['m','km','mi','okrazenie']},okrazenie:{type:'number',minimum:100,maximum:1000,description:'długość okrążenia w metrach, domyślnie 400'}},required:['wartosc'],additionalProperties:false},{type:'object',properties:{nazwa:{enum:['półmaraton','maraton']}},required:['nazwa'],additionalProperties:false}]}
const CZAS={description:'Czas trwania. Zapis z dwukropkiem przepisz dokładnie tak, jak podał człowiek („46:40”, „1:45:30”). Czas słowami podaj w częściach (46 minut i 40 sekund to minuty 46, sekundy 40). Nie przeliczaj sam na sekundy.',oneOf:[{type:'object',properties:{zapis:{type:'string'}},required:['zapis'],additionalProperties:false},{type:'object',properties:{godziny:{type:'integer',minimum:0},minuty:{type:'integer',minimum:0},sekundy:{type:'number',minimum:0}},additionalProperties:false,minProperties:1}]}
const TEMPO={description:'Tempo albo prędkość, zawsze z jednostką. Zapis M:SS przepisz dokładnie („4:40”). Brak jednostki kończy się stanem „dopytaj”.',oneOf:[{type:'object',properties:{zapis:{type:'string'},jednostka:{enum:['min/km','min/mi','min/100m','min/okrazenie']}},required:['zapis'],additionalProperties:false},{type:'object',properties:{wartosc:{type:'number',exclusiveMinimum:0},jednostka:{enum:['km/h','mph','m/s','s/km']}},required:['wartosc'],additionalProperties:false}]}
const DZIEN={type:'string',pattern:'^\\d{4}-\\d{2}-\\d{2}$'},OKRES={od:DZIEN,do:DZIEN,skala:{enum:SKALE,description:'bieżący okres tej skali; używane, gdy nie ma od i do'}}
const S=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
const WYNIK={description:'Wynik do porównania: dystans i czas albo samo tempo.',type:'object',properties:{dystans:DYSTANS,czas:CZAS,tempo:TEMPO},additionalProperties:false}
const MIARY_PLANU={description:'Miary jednostki: dystans, czas albo liczba powtórzeń. Ocena idzie w mierze, w której zadano plan: najpierw powtórzenia, potem dystans, potem czas.',type:'object',properties:{dystans:DYSTANS,czas:CZAS,powtorzenia:{type:'integer',minimum:0,maximum:200}},additionalProperties:false}
export const FUNKCJE=[
  {nazwa:'tempo',dane:false,opis:'Tempo i prędkość z dystansu i czasu. Przykład: 10 km w 46:40.',wejscie:S({dystans:DYSTANS,czas:CZAS},['dystans','czas'])},
  {nazwa:'czas',dane:false,opis:'Czas biegu albo odcinka z dystansu i tempa. Przykład: 400 m przy 8:00 na milę.',wejscie:S({dystans:DYSTANS,tempo:TEMPO},['dystans','tempo'])},
  {nazwa:'dystans',dane:false,opis:'Dystans z czasu i tempa. Przykład: 45 minut po 5:30/km.',wejscie:S({czas:CZAS,tempo:TEMPO},['czas','tempo'])},
  {nazwa:'przelicz',dane:false,opis:'Przeliczenie jednostek: dystans (m, km, mile, okrążenia) albo tempo i prędkość (min/km, min/mi, km/h, mph, m/s). Podaj dokładnie jedno pole.',wejscie:S({dystans:DYSTANS,tempo:TEMPO})},
  {nazwa:'miedzyczasy',dane:false,opis:'Międzyczasy na dystansie: z czasu końcowego albo z tempa, co zadany odcinek (domyślnie co 1 km). Strategie inne niż równe tempo liczy wyscig.mjs.',wejscie:S({dystans:DYSTANS,czas:CZAS,tempo:TEMPO,co:DYSTANS,strategia:{enum:Object.keys(STRATEGIE)},rozrzut:{type:'number',minimum:0,maximum:20}},['dystans'])},
  {nazwa:'okrazenia',dane:false,opis:'Liczba okrążeń, czas okrążenia i międzyczasy co okrążenie dla dystansu i tempa albo czasu.',wejscie:S({dystans:DYSTANS,czas:CZAS,tempo:TEMPO,okrazenie:{type:'number',minimum:100,maximum:1000}},['dystans'])},
  {nazwa:'interwaly_plan',dane:false,opis:'Czas odcinków, czas przerw i czas całego treningu z rozpisu interwałów. Trzy osobne liczby.',wejscie:S({odcinki:{type:'array',minItems:1,maxItems:40,items:S({rodzaj:{type:'string'},powtorzenia:{type:'integer',minimum:1,maximum:100},dystans:DYSTANS,czas:CZAS,tempo:TEMPO,tempoDo:TEMPO,przerwaCzas:CZAS,przerwaDystans:DYSTANS,przerwaPoSerii:{...CZAS,description:'Przerwa po całej serii, przed następną pozycją rozpisu. Podaj {sekundy:0}, gdy osoba powiedziała, że przerwy nie ma. Bez tego pola czas całego treningu z dwóch serii nie jest podawany.'}})}},['odcinki'])},
  {nazwa:'interwaly_wykonanie',dane:true,opis:'Wykonane interwały z dziennika: tempo powtórzeń, rozrzut, czasy odcinków, przerw i całości. Bez id i dnia: ostatni trening z odcinkami.',wejscie:S({id:{type:'string'},dzien:DZIEN})},
  {nazwa:'prognoza',dane:false,opis:'Prognoza wyniku jako przedział, z założeniami. Z wyniku podanego w pytaniu (wynik i cel) albo z dziennika (bez pola wynik; wymaga danych).',wejscie:S({wynik:S({dystans:DYSTANS,czas:CZAS},['dystans','czas']),cel:DYSTANS})},
  {nazwa:'plan_wykonanie',dane:true,opis:'Plan kontra wykonanie w okresie: realizacja jednostek i realizacja dystansu jako dwie osobne liczby, także przy wykonaniu częściowym.',wejscie:S(OKRES)},
  {nazwa:'statystyki',dane:true,opis:'Statystyki okresu: dystans, czas całkowity i w ruchu, tempo całkowite i w ruchu, najdłuższy bieg, obciążenie. Opcjonalnie zmiana wobec poprzedniego okresu tej samej długości.',wejscie:S({...OKRES,porownaj:{type:'boolean'}})},
  {nazwa:'rekordy',dane:true,opis:'Rekordy na dystansach z dziennika albo z rejestru rekordów One, z tempem i źródłem.',wejscie:S({dystans:DYSTANS})},
  {nazwa:'obciazenie',dane:true,opis:'Obciążenie treningowe i trendy: 7 dni, 7 dni wobec czterech tygodni, zmęczenie, forma, świeżość, monotonia, trend tempa spokojnych biegów.',wejscie:S({})},
  {nazwa:'tempo_treningu',dane:false,opis:'Tempo całkowite, tempo w ruchu i postoje jednego treningu, także przy niepełnych albo sprzecznych pomiarach. Z dnia w dzienniku (wymaga danych) albo z podanych pomiarów w metrach i sekundach.',wejscie:S({dzien:DZIEN,metry:{type:['number','null']},czas:{type:['number','null']},ruch:{type:['number','null']}})},
  {nazwa:'porownaj',dane:false,opis:'Porównuje dwa wyniki albo dwa tempa: który szybszy i o ile. Liczy na wartościach dokładnych, więc dwa zapisy „4:40/km” mogą się różnić. Każda strona to dystans i czas albo samo tempo.',wejscie:S({a:WYNIK,b:WYNIK},['a','b'])},
  {nazwa:'przewyzszenia',dane:false,opis:'Przewyższenia trasy: metry w górę na kilometr, średnie nachylenie, dystans równoważny po płaskim według umowy One (metr w górę jak 10 m), a z czasem także tempo równoważne i prędkość wznoszenia.',wejscie:S({dystans:DYSTANS,wGoreM:{type:'number',minimum:0,maximum:20000,description:'suma podbiegów w metrach'},wDolM:{type:'number',minimum:0,maximum:20000,description:'suma zbiegów w metrach'},czas:CZAS},['dystans','wGoreM'])},
  {nazwa:'ocena_wykonania',dane:false,opis:'Ocena jednej jednostki względem planu: czy trening się odbył i ile planu zrobiono (częściowo, wykonany, ponad plan). Z liczb w pytaniu (plan i wykonanie) albo z planu osoby (dzien albo ostatnia miniona jednostka; wymaga danych).',wejscie:S({plan:MIARY_PLANU,wykonanie:MIARY_PLANU,dzien:DZIEN})},
  {nazwa:'wyjasnij_jednostke',dane:true,opis:'Fakty do pytań „dlaczego akurat to?”, „po co ten trening?”: cel jednostki, waga rodzaju, miejsce w tygodniu, obciążenie, a po wykonaniu realizacja. Pole nieWiadomo mówi, czego One nie wie (na przykład uzasadnienia autora planu). Bez dnia: najbliższa jednostka od dziś.',wejscie:S({dzien:DZIEN})},
  {nazwa:'sprawdz_spojnosc',dane:false,opis:'Sprawdza, czy podany dystans, czas i tempo zgadzają się ze sobą. Przy sprzeczności pokazuje, co wynika z każdej pary.',wejscie:S({dystans:DYSTANS,czas:CZAS,tempo:TEMPO},['dystans','czas','tempo'])}]

// ── Wywołanie ──
export const pusta=(funkcja,stan,reszta={})=>({kontrakt:KONTRAKT_KALKULATORA,funkcja,stan,wejscie:null,liczby:[],zalozenia:[],uwagi:[],pytanie:null,...reszta})
// ── Wątek obliczeń: wartość, nie pamięć ──
// Każdy wynik niesie pole watek: funkcję, argumenty i dokładne liczby. Moduł niczego nie przechowuje. Gospodarz rozmowy trzyma tę wartość
// i oddaje ją przy dopowiedzeniu („a w 45 minut?”, „a półmaraton w tym tempie?”) albo przy odpowiedzi na pytanie zwrotne.
export const KONTRAKT_WATKU='biegamy-watek-obliczen-v1'
const kopia=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x))
export const watekZ=(funkcja,argumenty,stan,liczby,pytanie)=>({kontrakt:KONTRAKT_WATKU,funkcja,argumenty:kopia(argumenty),stan,liczby:(liczby??[]).filter(l=>l.wartosc!==null&&typeof l.wartosc==='number').map(l=>({nazwa:l.nazwa,wartosc:l.wartosc,jednostka:l.jednostka})),pytanie})
// Liczba z poprzedniego wyniku jako argument następnego wywołania. Idzie wartość dokładna, nie zapis: 279,6 s/km, a nie „4:40/km”.
const jakoArgument=l=>l.jednostka==='s/km'?{wartosc:l.wartosc,jednostka:'s/km'}:l.jednostka==='m'?{wartosc:l.wartosc,jednostka:'m'}:l.jednostka==='s'?{sekundy:l.wartosc}:['km/h','mph','m/s'].includes(l.jednostka)?{wartosc:l.wartosc,jednostka:l.jednostka}:l.wartosc
const wstaw=(o,sciezka,v)=>{const k=sciezka.split('.');let x=o;for(const c of k.slice(0,-1)){if(!x[c]||typeof x[c]!=='object')x[c]={};x=x[c]};x[k.at(-1)]=v}
// watek: pole watek z poprzedniego wyniku. zmiany: pola, które osoba zmieniła albo dopowiedziała (całe pole, na przykład czas). usun: pola do pominięcia.
// odniesienia: {pole albo ścieżka: nazwa liczby z poprzedniego wyniku | 'argument:pole'}. funkcja: inna funkcja niż poprzednio; wtedy argumenty zaczynają od zera.
// wzgledne: zmiana o podaną wartość względem dokładnej liczby z poprzedniego wyniku („a gdybym pobiegł 15 s/km wolniej?”): {tempo:{oSekundNaKm}|{oProcent}, czas:{oSekund}|{oProcent}, dystans:{oMetrow}|{oProcent}}.
// korekta: true, gdy osoba poprawia wcześniejszą liczbę („nie 46:40, tylko 47:40”). Wynik mówi wtedy, co było, co jest i że poprzedni wynik przestał obowiązywać.
const WZGLEDNE={tempo:{liczba:'tempo',o:'oSekundNaKm',arg:v=>({wartosc:v,jednostka:'s/km'}),pola:['tempo']},czas:{liczba:'czas',o:'oSekund',arg:v=>({sekundy:v}),pola:['czas']},dystans:{liczba:'dystans',o:'oMetrow',arg:v=>({wartosc:v,jednostka:'m'}),pola:['dystans']}}
const ZAPIS_WIELKOSCI={'s/km':tempoSlowem,'s':czasSlowem,'m':dystansSlowem}
export function dopowiedz(watek,{funkcja,zmiany={},usun=[],odniesienia={},wzgledne=null,korekta=false}={},opcje={}){
  if(wzgledne&&watek?.kontrakt===KONTRAKT_WATKU&&FUNKCJE.some(f=>f.nazwa===watek.funkcja)){
    const port=opcje.port??portWzorcowy,pusto=(co,opis)=>pusta(watek.funkcja,'dopytaj',{pytanie:{co,opis},watek})
    if(typeof wzgledne!=='object'||Array.isArray(wzgledne)||Object.keys(wzgledne).length!==1||!Object.hasOwn(WZGLEDNE,Object.keys(wzgledne)[0]))return pusta(watek.funkcja,'błąd wywołania',{pytanie:{co:'argumenty',opis:'wzgledne: dokładnie jedno z pól tempo, czas, dystans'},watek})
    const co=Object.keys(wzgledne)[0],W=WZGLEDNE[co],z=wzgledne[co],f=FUNKCJE.find(x=>x.nazwa===watek.funkcja)
    const delta=z&&typeof z==='object'&&Object.keys(z).length===1?(liczba(z[W.o])?{o:z[W.o]}:liczba(z.oProcent)?{procent:z.oProcent}:null):null
    // Samo „wolniej” bez liczby nie jest obliczeniem: silnik niczego nie zakłada, model ma zapytać, o ile.
    if(!delta||delta.o===0||delta.procent===0)return pusto('o ile','wzgledne.'+co+': potrzebna liczba różna od zera: '+W.o+' albo oProcent; samo „wolniej” albo „szybciej” to za mało, trzeba zapytać, o ile')
    // Wartość wyjściowa: dokładna liczba z poprzedniego wyniku, a gdy była argumentem, to z argumentów.
    let baza=watek.liczby.find(l=>l.nazwa===W.liczba)?.wartosc??null
    if(baza===null&&watek.argumenty?.[co]!==undefined){try{baza=co==='tempo'?tempoZ(watek.argumenty.tempo,port).sKm:co==='czas'?sekundyZ(watek.argumenty.czas).sekundy:metryZ(watek.argumenty.dystans).metry}catch{baza=null}}
    if(baza===null)return pusto('brak liczby w wątku','poprzednie obliczenie nie ma wielkości „'+co+'”, do której można odnieść zmianę')
    const nowa=delta.o!==undefined?baza+delta.o:baza*(1+delta.procent/100)
    // Tempo policzone z dystansu i czasu nie jest argumentem funkcji tempo: zmiana tempa przechodzi wtedy na czas dla tego samego dystansu.
    const cel=Object.hasOwn(f.wejscie.properties,co)?{funkcja:watek.funkcja,zmiany:{[co]:W.arg(nowa)}}:watek.funkcja==='tempo'&&co==='tempo'?{funkcja:'czas',zmiany:{dystans:kopia(watek.argumenty.dystans),tempo:W.arg(nowa)}}:null
    if(!cel)return pusto('brak liczby w wątku','funkcja „'+watek.funkcja+'” nie przyjmuje wielkości „'+co+'”')
    const w=dopowiedz(watek,cel,opcje),por=w.liczby.filter(l=>l.wartosc!==null&&ZAPIS_WIELKOSCI[l.jednostka]).map(l=>{const b=l.nazwa===W.liczba?baza:watek.liczby.find(x=>x.nazwa===l.nazwa&&x.jednostka===l.jednostka)?.wartosc;if(b===undefined||b===null)return null
      const p=porownajDokladnie(l.wartosc,b,{zapis:ZAPIS_WIELKOSCI[l.jednostka],zapisRoznicy:(v,m)=>l.jednostka==='s/km'?lp(v,m)+' s/km':m?lp(v,m)+' '+l.jednostka:ZAPIS_WIELKOSCI[l.jednostka](v)});return {nazwa:l.nazwa,jednostka:l.jednostka,bylo:b,jest:l.wartosc,zapisBylo:p.zapisB,zapisJest:p.zapisA,roznica:z3(p.roznica),zapisRoznicy:p.zapisRoznicy,rowneWZapisie:p.rowneWZapisie&&!p.rowne}}).filter(Boolean)
    return {...w,coGdyby:{wielkosc:co,zmiana:delta,bylo:baza,jest:nowa,porownanie:por},zalozenia:[...w.zalozenia,'to wariant „co by było, gdyby”: nie zmienia planu, dziennika ani poprzedniego wyniku']}
  }
  if(korekta&&watek?.kontrakt===KONTRAKT_WATKU&&FUNKCJE.some(f=>f.nazwa===watek.funkcja)){
    const w=dopowiedz(watek,{funkcja,zmiany,usun,odniesienia},opcje),por=w.liczby.filter(l=>l.wartosc!==null&&ZAPIS_WIELKOSCI[l.jednostka]).map(l=>{const b=watek.liczby.find(x=>x.nazwa===l.nazwa&&x.jednostka===l.jednostka);if(!b)return null
      const Z=ZAPIS_WIELKOSCI[l.jednostka]??(v=>lp(v,2)),p=porownajDokladnie(l.wartosc,b.wartosc,{zapis:Z,zapisRoznicy:(v,m)=>l.jednostka==='s/km'?lp(v,m)+' s/km':m||!ZAPIS_WIELKOSCI[l.jednostka]?lp(v,Math.max(m,ZAPIS_WIELKOSCI[l.jednostka]?m:2))+' '+l.jednostka:Z(v)});return {nazwa:l.nazwa,jednostka:l.jednostka,bylo:b.wartosc,jest:l.wartosc,zapisBylo:p.zapisB,zapisJest:p.zapisA,roznica:z3(p.roznica),zapisRoznicy:p.zapisRoznicy,rowneWZapisie:p.rowneWZapisie&&!p.rowne}}).filter(Boolean)
    return {...w,korekta:{pola:[...Object.keys(zmiany),...Object.keys(odniesienia)],bylo:Object.fromEntries(Object.keys(zmiany).map(k=>[k,kopia(watek.argumenty?.[k])??null])),jest:kopia(zmiany),poprzedniWynikNiewazny:w.stan==='policzone'||w.stan==='czesciowe',porownanie:por},
      zalozenia:[...w.zalozenia,'korekta dotyczy liczb podanych w rozmowie; wpis w dzienniku i plan zmienia tylko osoba w One']}
  }
  const zly=(co,opis)=>pusta(String(funkcja??watek?.funkcja??'dopowiedz'),'dopytaj',{pytanie:{co,opis},watek:watek?.kontrakt===KONTRAKT_WATKU?watek:null})
  if(watek?.kontrakt!==KONTRAKT_WATKU||!FUNKCJE.some(f=>f.nazwa===watek.funkcja))return zly('brak wątku','nie ma poprzedniego obliczenia, do którego można się odnieść; potrzebne pełne pytanie')
  if(!zmiany||typeof zmiany!=='object'||Array.isArray(zmiany)||!Array.isArray(usun)||!odniesienia||typeof odniesienia!=='object')return pusta(watek.funkcja,'błąd wywołania',{pytanie:{co:'argumenty',opis:'zmiany i odniesienia muszą być obiektami, usun listą'},watek})
  const nazwa=funkcja??watek.funkcja,a=nazwa===watek.funkcja?kopia(watek.argumenty)??{}:{}
  for(const k of usun)delete a[k]
  for(const [k,v] of Object.entries(zmiany))a[k]=kopia(v)
  for(const [sciezka,skad] of Object.entries(odniesienia)){
    if(typeof skad!=='string')return pusta(nazwa,'błąd wywołania',{pytanie:{co:'argumenty',opis:'odniesienie musi być nazwą liczby albo „argument:pole”'},watek})
    if(skad.startsWith('argument:')){
      const v=watek.argumenty?.[skad.slice(9)]
      if(v===undefined)return zly('brak liczby w wątku','poprzednie obliczenie nie miało pola „'+skad.slice(9)+'”; ma: '+Object.keys(watek.argumenty??{}).join(', '))
      wstaw(a,sciezka,kopia(v))
    }else{
      const l=watek.liczby.find(x=>x.nazwa===skad)
      if(!l)return zly('brak liczby w wątku','poprzedni wynik nie ma liczby „'+skad+'”; ma: '+(watek.liczby.map(x=>x.nazwa).join(', ')||'żadnej'))
      wstaw(a,sciezka,jakoArgument(l))
    }
  }
  return {...wywolaj(nazwa,a,opcje),dopowiedzenie:{do:watek.funkcja,zmienione:[...Object.keys(zmiany),...Object.keys(odniesienia)],usuniete:usun}}
}
export function wywolaj(nazwa,argumenty={},{dane=null,port=portWzorcowy}={}){
  const f=FUNKCJE.find(x=>x.nazwa===nazwa)
  if(!f)return pusta(String(nazwa),'błąd wywołania',{pytanie:{co:'funkcja',opis:'nieznana funkcja; dostępne: '+FUNKCJE.map(x=>x.nazwa).join(', ')}})
  if(!argumenty||typeof argumenty!=='object'||Array.isArray(argumenty))return pusta(nazwa,'błąd wywołania',{pytanie:{co:'argumenty',opis:'argumenty muszą być obiektem'}})
  const obce=Object.keys(argumenty).filter(k=>!Object.hasOwn(f.wejscie.properties,k)),brak=f.wejscie.required.filter(k=>argumenty[k]===undefined)
  if(obce.length)return pusta(nazwa,'błąd wywołania',{pytanie:{co:'argumenty',opis:'nieznane pola: '+obce.join(', ')}})
  if(brak.length)return pusta(nazwa,'dopytaj',{watek:watekZ(nazwa,argumenty,'dopytaj',[],{co:'brak pola',pole:brak[0]}),pytanie:{co:'brak pola',opis:'brakuje: '+brak.join(', '),pole:brak[0],brak}})
  try{
    const w=FUNKCJE_KOD[nazwa](argumenty,{dane,port}),stan=w.stan??stanZ(w.liczby)
    return {...pusta(nazwa,stan),...w,zrodloObliczen:port.zrodlo??null,watek:watekZ(nazwa,argumenty,stan,w.liczby,null)}
  }catch(e){
    if(e instanceof Odmowa){
      // Pole, którego dotyczy pytanie, stoi na początku opisu. Dla zapisu „46.40” są dwie możliwe poprawki, każda do podania wprost w dopowiedzeniu.
      const pole=/^([a-zA-Z.]+): /.exec(e.message)?.[1]??null,z=e.co==='zapis czasu'?/„(\d{1,3})[.,](\d{1,2})”/.exec(e.message):null
      return pusta(nazwa,e.stan,{watek:watekZ(nazwa,argumenty,e.stan,[],{co:e.co,...(pole?{pole}:{})}),pytanie:{co:e.co,opis:e.message,...(pole?{pole}:{}),...(z&&+z[2]<60?{propozycje:[{znaczenie:z[1]+' min '+ +z[2]+' s',wartosc:{minuty:+z[1],sekundy:+z[2]}},{znaczenie:z[1]+','+z[2]+' min',wartosc:{minuty:+z[1],sekundy:z3(Number('0.'+z[2])*60)}}]}:{})}})
    }
    return pusta(nazwa,'błąd wywołania',{pytanie:{co:'wyjątek',opis:String(e.message).slice(0,200)}})
  }
}
// Definicje narzędzi w postaci przyjmowanej przez modele Claude (name, description, input_schema). Sam moduł niczego nie wysyła.
export const DOPOWIEDZ={name:'kalkulator_dopowiedz',description:'Dopowiedzenie do poprzedniego obliczenia albo odpowiedź na pytanie zwrotne kalkulatora. Podaje się tylko to, co osoba zmieniła albo dodała (zmiany), a liczby z poprzedniego wyniku wskazuje się nazwą (odniesienia), bez przepisywania. Poprzednie obliczenie dołącza gospodarz rozmowy.',
  input_schema:{type:'object',additionalProperties:false,properties:{funkcja:{enum:FUNKCJE.map(f=>f.nazwa),description:'tylko gdy pytanie zmienia rodzaj obliczenia; argumenty zaczynają wtedy od zera'},zmiany:{type:'object',description:'pola funkcji w tej samej postaci co w jej schemacie; każde pole zastępuje poprzednie w całości'},
    usun:{type:'array',items:{type:'string'},description:'pola poprzedniego wywołania, których ma nie być'},korekta:{type:'boolean',description:'true, gdy osoba poprawia wcześniej podaną liczbę; wynik pokazuje, co było i co jest'},
    wzgledne:{type:'object',additionalProperties:false,description:'„co by było, gdyby”: zmiana o podaną wartość względem poprzedniego wyniku; dokładnie jedna wielkość. Bez liczby („wolniej”) nie wywołuje się narzędzia, tylko pyta, o ile.',properties:{tempo:{type:'object',additionalProperties:false,properties:{oSekundNaKm:{type:'number',description:'dodatnia: wolniej'},oProcent:{type:'number'}}},czas:{type:'object',additionalProperties:false,properties:{oSekund:{type:'number'},oProcent:{type:'number'}}},dystans:{type:'object',additionalProperties:false,properties:{oMetrow:{type:'number'},oProcent:{type:'number'}}}}},odniesienia:{type:'object',additionalProperties:{type:'string'},description:'pole albo ścieżka (np. „tempo”, „a.tempo”) → nazwa liczby z poprzedniego wyniku (np. „tempo”, „czas”) albo „argument:pole”'}}}}
export const narzedzia=()=>[...FUNKCJE.map(f=>({name:'kalkulator_'+f.nazwa,description:f.opis+(f.dane?' Wymaga dziennika osoby.':''),input_schema:f.wejscie})),DOPOWIEDZ]
export const kontraktKalkulatora=()=>({kontrakt:KONTRAKT_KALKULATORA,
  watek:{kontrakt:KONTRAKT_WATKU,opis:'pole watek każdej odpowiedzi: funkcja, argumenty, stan, dokładne liczby i ewentualne pytanie. Moduł niczego nie pamięta; wartość trzyma gospodarz rozmowy i oddaje ją przy dopowiedzeniu',
    dopowiedz:{narzedzie:DOPOWIEDZ.name,wejscie:DOPOWIEDZ.input_schema,zasady:['zmiany zastępują całe pole poprzedniego wywołania','odniesienie bierze dokładną wartość liczby z poprzedniego wyniku, nie jej zapis','z inną funkcją argumenty zaczynają od zera: potrzebne pola podaje się w zmianach albo w odniesieniach',
      'po stanie „dopytaj” odpowiedź osoby trafia do zmian w polu wskazanym przez pytanie.pole','bez wątku wynik to „dopytaj” z powodem „brak wątku”: potrzebne pełne pytanie'],
      przeliczenieOdniesien:{'s/km':'{wartosc, jednostka: "s/km"}','m':'{wartosc, jednostka: "m"}','s':'{sekundy}','km/h, mph, m/s':'{wartosc, jednostka}','inne':'sama liczba'}}},
  ocenaWykonania:{granice:GRANICE_WYKONANIA,klasy:['brak planu','niewykonany','brak pomiaru','częściowo','wykonany','ponad plan'],miara:'powtórzenia, gdy plan je ma; potem metry; potem sekundy',porownanie:'wykonano × 100 wobec granicy × plan, na wartościach dokładnych'},
  zasady:['model językowy nie liczy: wybiera funkcję, przepisuje liczby z pytania do argumentów i mówi pole zapis','zapis czasu i tempa przepisuje się znak w znak; czas słowami idzie w częściach (godziny, minuty, sekundy)','liczba bez jednostki nie jest argumentem: kalkulator odpowie stanem „dopytaj”',
    'stan inny niż „policzone” nie zawiera liczby do powiedzenia jako wyniku: mówi się pytanie albo powód braku','przy niepewności „przedział” mówi się przedział, a nie sam środek','przy niepewności „częściowe dane” mówi się, że liczba obejmuje część biegów','założenia z pola zalozenia trzeba ujawnić przy prognozie',
    'funkcje z dane: true czytają dziennik przekazany przez integratora; model nie podaje danych osoby w argumentach',
    'porównuje się wartości dokładne z pola wartosc, nigdy zapisy: dwa takie same zapisy mogą oznaczać różne liczby','przy niepewności „założenie” mówi się, że liczba wynika z umowy, a nie z pomiaru',
    'to, czy trening się odbył, i to, ile planu zrobiono, to dwa fakty: nie mówi się „plan zrobiony”, gdy realizacja jest niższa niż 100%'],
  stany:STANY,
  liczba:{nazwa:'co to za liczba',wartosc:'wartość dokładna albo null',jednostka:'jednostka wartości',zapis:'gotowy napis do powiedzenia, zaokrąglony raz',zrodlo:'skąd pochodzą dane wejściowe',podstawa:'wzór albo reguła, z której powstała liczba',
    niepewnosc:{stan:['brak','zaokrąglenie','przedział','częściowe dane','założenie','brak liczby'],od:'dolna granica przedziału',do:'górna granica przedziału',zapis:'gotowy napis przedziału',pokrycie:'część biegów objęta liczbą',opis:'słowny opis albo powód braku'}},
  odpowiedz:{kontrakt:'identyfikator',funkcja:'nazwa funkcji',stan:Object.keys(STANY),wejscie:'argumenty po sprawdzeniu, z gotowym zapisem',liczby:'lista liczb',tabela:'wiersze międzyczasów, powtórzeń albo jednostek (opcjonalnie)',zalozenia:'lista założeń do ujawnienia',uwagi:'lista uwag o pomiarze',pytanie:'null albo {co, opis, pole?, propozycje?}',zrodloObliczen:'port, który liczył dystans, tempo i czas'},
  dopytaj:['jednostka dystansu','zakres dystansu','zapis czasu','czas','tempo','jednostka tempa','jednostka prędkości','zakres tempa','brak pola','sprzeczne dane','sprzeczne pomiary','zakres przewyższenia','brak planu','o ile','brak wątku','brak liczby w wątku'],
  granice:GRANICE,funkcje:FUNKCJE,narzedzia:{przedrostekNazwy:'kalkulator_',postac:'{name, description, input_schema}: nazwa to przedrostek i nazwa funkcji, schemat to pole wejscie funkcji',skad:'narzedzia() w kalkulator.mjs'}})
