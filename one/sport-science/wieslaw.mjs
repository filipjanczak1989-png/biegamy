// Kontrakt dla Wiesława: uporządkowane liczby do siedmiu pytań sportowych. Tu nie ma ani jednego zdania dla człowieka i żadnej interpretacji:
// rozmowę i język prowadzi Wiesław (Cloud III). Każda liczba jest faktem z dziennik.mjs: wartość, jednostka, źródło, zakres dat, kompletność,
// a gdy liczby nie ma, powód braku. Kształt faktu zawiera pola faktu Wiesława (nazwa, wartosc, jednostka, podstawa, okres, liczbaBiegow, powodBraku, zmiana).
import {wobecPodobnych} from '../nauka.mjs'
import {punkty} from '../forma.mjs'
import {sezon} from '../rekordy.mjs'
import {aktywne,biegowe,srodowisko,fakt,dodaj,dni,pomiar,powod,zaokr,WERSJA} from './dziennik.mjs'
import {podsumowanie,szereg,porownanie,wobecPoprzedniegoSezonu,granice} from './statystyki.mjs'
import {obciazenieIRegeneracja} from './obciazenie.mjs'
import {prognozy,prog,trendWydolnosci,tempoDoTetna,biegCiagly} from './wydolnosc.mjs'
import {analizaTreningu} from './odcinki.mjs'
export const KONTRAKT='biegamy-nauka-wieslaw-v1'
export const PYTANIA={formaRosnie:'Czy moja forma rośnie?',dlaczegoGorzej:'Dlaczego dzisiaj biegło mi się gorzej?',tempoTrzyMiesiace:'Jak zmieniło się moje tempo przez trzy miesiące?',realizacjaPlanu:'Czy realizuję plan?',
  wczorajszeInterwaly:'Jak wykonałem wczorajsze interwały?',prognoza:'Na jaki wynik mogę obecnie liczyć?',prezentacjaSezonu:'Pokaż mi prezentację mojego sezonu.'}
const odp=(klucz,fakty,reszta={})=>{const l=fakty.filter(Boolean),jest=l.filter(f=>f.wartosc!==null).length
  return {pytanie:PYTANIA[klucz],stan:!jest?'brak danych':jest<l.length||l.some(f=>f.kompletnosc.stan==='częściowe')?'częściowe':'gotowe',fakty:l,brakujace:l.filter(f=>f.wartosc===null).map(f=>({pomiar:f.nazwa,powod:f.powodBraku})),...reszta}}

function formaRosnie(w,o,dzis){
  const t=trendWydolnosci(w,dzis),r=tempoDoTetna(w,dzis),d28=o.seria.length>28?o.seria.at(-29):null
  return odp('formaRosnie',[{...o.dlugoterminowe,zmiana:d28&&o.dlugoterminowe.wartosc!==null?{teraz:o.dlugoterminowe.wartosc,wczesniej:d28.ctl,okresWczesniej:{od:d28.dzien,do:d28.dzien}}:undefined},o.bilans,t.efektywnosc,r.zmiana,t.tempoSpokojnych.trend],
    {seria:o.seria.map(x=>({etykieta:x.dzien,wartosc:x.ctl,jednostka:'pkt/dzień'})),tempoSpokojnych:t.tempoSpokojnych.miesiace})
}
// Dzisiejszy bieg na tle podobnych i okoliczności, które dają się policzyć. Kody czynników, nie przyczyny: o tym, co zaważyło, liczby nie rozstrzygają.
function dlaczegoGorzej(w,o,dzis,regeneracja){
  const dzisiejsze=w.filter(x=>biegowe(x)&&x.dzien===dzis),bieg=dzisiejsze.at(-1)??null,okres={od:dzis,do:dzis}
  if(!bieg)return odp('dlaczegoGorzej',[fakt('tempo dzisiejszego biegu',null,'s/km',{okres,powod:'w dzienniku nie ma dzisiejszego biegu'})],{czynniki:[]})
  const p=wobecPodobnych(bieg,w.filter(biegowe)),jest=p.stan==='policzone',zr='dziennik One: bieg '+bieg.dostawca+'/'+bieg.id,c=biegCiagly(bieg),wczoraj=w.filter(x=>x.dzien===dodaj(dzis,-1)),wcz3=w.filter(x=>x.dzien>=dodaj(dzis,-3)&&x.dzien<dzis)
  const podobne=w.filter(x=>x!==bieg&&biegowe(x)&&x.rodzaj===bieg.rodzaj&&x.dzien<=dzis).slice(-3),sr=(pole)=>{const v=podobne.map(x=>pomiar(x,pole)).filter(x=>x!==null);return v.length>=2?v.reduce((a,b)=>a+b,0)/v.length:null}
  const tetno=pomiar(bieg,'tetno'),tetnoP=sr('tetno'),pod=bieg.pomiary?.podejscia??null,podP=sr('podejscia')
  const fakty=[fakt('tempo dzisiejszego biegu',jest?p.tempo:null,'s/km',{zrodlo:zr,okres,podstawa:jest?p.podstawa:null,biegow:1,powod:powod(p),zmiana:jest?{teraz:p.tempo,wczesniej:p.srednia,roznica:p.roznica,zCzego:p.biegow+' wcześniejsze biegi tego samego rodzaju'}:undefined}),
    fakt('tętno dzisiejszego biegu',tetno,'ud./min',{zrodlo:zr,okres,biegow:1,powod:'zapis nie ma tętna',zmiana:tetno!==null&&tetnoP!==null?{teraz:tetno,wczesniej:Math.round(tetnoP)}:undefined}),
    o.bilans,o.wobecCzterechTygodni,c.dryf,
    fakt('obciążenie z trzech poprzednich dni',wcz3.length?wcz3.reduce((n,x)=>n+(punkty(x)??0),0):0,'pkt',{zrodlo:'forma.mjs (One)',okres:{od:dodaj(dzis,-3),do:dodaj(dzis,-1)},biegow:wcz3.length}),
    fakt('podejścia dzisiejszego biegu',pod,'m',{zrodlo:zr,okres,biegow:1,powod:'zapis nie ma wysokości',zmiana:pod!==null&&podP!==null?{teraz:pod,wczesniej:Math.round(podP)}:undefined}),
    regeneracja?.sen?.tydzien??null,regeneracja?.hrv?.tydzien??null]
  const czynniki=[
    ...(jest&&p.roznica>0?[{kod:'wolniej niż podobne biegi',sekundNaKm:p.roznica}]:jest?[{kod:'nie wolniej niż podobne biegi',sekundNaKm:p.roznica}]:[]),
    ...(o.bilans.wartosc!==null&&o.bilans.wartosc<-10?[{kod:'zmęczenie nad formą',tsb:o.bilans.wartosc}]:[]),
    ...(o.wobecCzterechTygodni.wartosc>1.3?[{kod:'tydzień cięższy niż zwykle',razy:o.wobecCzterechTygodni.wartosc}]:[]),
    ...(wczoraj.some(x=>(punkty(x)??0)>=150)?[{kod:'ciężki trening dzień wcześniej',punkty:Math.max(...wczoraj.map(x=>punkty(x)??0))}]:[]),
    ...(tetno!==null&&tetnoP!==null&&tetno-tetnoP>=5?[{kod:'tętno wyższe niż w podobnych biegach',roznica:Math.round(tetno-tetnoP)}]:[]),
    ...(c.dryf.wartosc!==null&&c.dryf.wartosc>=5?[{kod:'tętno rosło przy tym samym tempie',dryf:c.dryf.wartosc}]:[]),
    ...(pod!==null&&podP!==null&&pod>podP*1.5&&pod-podP>=30?[{kod:'więcej podejść niż zwykle',metry:pod,zwykle:Math.round(podP)}]:[])]
  return odp('dlaczegoGorzej',fakty,{bieg:{id:bieg.dostawca+'/'+bieg.id,rodzaj:bieg.rodzaj,srodowisko:srodowisko(bieg)},czynniki,
    nieZnamy:['pogoda','sen i odżywianie, jeśli nie są wpisane','trasa i nawierzchnia poza sumą podejść','samopoczucie w dniu biegu'],zastrzezenie:'czynniki są zbieżnością liczb, a nie rozpoznaniem przyczyny ani oceną zdrowia'})
}
function tempoTrzyMiesiace(w,dzis){
  const okna=[0,1,2].map(i=>podsumowanie(w,dodaj(dzis,-29-30*i),dodaj(dzis,-30*i))).reverse(),p=porownanie(okna[2],okna[0]),t=trendWydolnosci(w,dzis)
  return odp('tempoTrzyMiesiace',[p.tempo,...okna.map(o=>o.tempoCalkowite),t.tempoSpokojnych.trend],
    {seria:okna.map(o=>({etykieta:o.okres.od+' – '+o.okres.do,wartosc:o[p.tempo.podstawa==='ruch'?'tempoWRuchu':'tempoCalkowite'].wartosc,jednostka:'s/km',podstawa:p.tempo.podstawa,biegow:o.biegow})),tempoSpokojnych:t.tempoSpokojnych.miesiace,
      uwaga:'tempo wszystkich biegów zależy od tego, co było w planie; tempo spokojnych biegów porównuje podobne z podobnym'})
}
function realizacjaPlanu(w,jednostki,dzis){
  const [od]=granice('tydzien',dzis),okresy=[['bieżący tydzień',od,dzis],['poprzedni tydzień',dodaj(od,-7),dodaj(od,-1)],['ostatnie 28 dni',dodaj(dzis,-27),dzis]].map(([nazwa,a,b])=>({nazwa,...podsumowanie(w,a,b,{jednostki})}))
  const R=(o,k)=>o.plan?{...o.plan.rozliczenie[k].realizacja,nazwa:o.plan.rozliczenie[k].realizacja.nazwa+': '+o.nazwa}:fakt('realizacja '+(k==='jednostki'?'jednostek':'dystansu')+': '+o.nazwa,null,'%',{okres:o.okres,powod:'w okresie nie ma planu'})
  return odp('realizacjaPlanu',okresy.flatMap(o=>[R(o,'jednostki'),R(o,'dystans')]),{rozliczenie:okresy.map(o=>o.plan?{nazwa:o.nazwa,okres:o.okres,jednostki:(({realizacja,...x})=>x)(o.plan.rozliczenie.jednostki),dystans:(({realizacja,...x})=>x)(o.plan.rozliczenie.dystans)}:{nazwa:o.nazwa,okres:o.okres,jednostki:null,dystans:null}),
    niepelne:okresy[2].plan?okresy[2].plan.rozliczenie.wiersze.filter(x=>x.stan==='wykonany'&&x.dystans.plan>0&&x.dystans.wykonano!==null&&x.dystans.wykonano<x.dystans.plan).map(x=>({data:x.data,typ:x.typ,plan:x.dystans.plan,wykonano:x.dystans.wykonano,procent:x.dystans.procent})):[],niewykonane:jednostki.filter(j=>j.stan==='niewykonany'&&j.data>=dodaj(dzis,-27)&&j.data<=dzis).map(j=>({data:j.data,typ:j.typ,metry:j.cel?.metry??null}))})
}
function wczorajszeInterwaly(treningi,dzis){
  const wcz=dodaj(dzis,-1),l=[...treningi].filter(t=>t.dzien<=dzis).sort((a,b)=>a.dzien<b.dzien?-1:1),t=l.findLast(x=>x.dzien===wcz)??l.at(-1)??null
  if(!t)return odp('wczorajszeInterwaly',[fakt('tempo powtórzeń',null,'s/km',{okres:{od:wcz,do:wcz},powod:'w dzienniku nie ma treningu z odcinkami'})])
  const a=analizaTreningu(t,l.filter(x=>x!==t))
  return odp('wczorajszeInterwaly',[a.tempo,a.stabilnosc,a.pierwszeOstatnie,a.wCelu,a.tetno,a.czasy.odcinki,a.czasy.przerwy,a.czasy.calosc,a.odpoczynek.czas,a.odpoczynek.spadek],{trening:{id:t.id,dzien:t.dzien,wczoraj:t.dzien===wcz},powtorzenia:a.powtorzenia,plan:a.plan,czasPlanu:a.czasy.plan,podobne:a.podobne,
    odcinki:a.powtorzenia.map(x=>({nr:x.nr,metry:x.metry,czas:x.czas})),poprzedniTakiSam:a.podobne[0]??null})
}
function prognoza(w,dzis){
  const p=prognozy(w,dzis),g=prog(w,dzis)
  return odp('prognoza',[...p.map(x=>x.prognoza),g.tempo],{dystanse:p.map(x=>({dystans:x.dystans,metry:x.metry,wynik:x.wynik,ograniczenia:x.ograniczenia})),strefyTempa:g.strefy,
    zastrzezenie:'prognoza jest przedziałem z jednego świeżego wyniku, a nie obietnicą; bez wyniku z ostatnich 183 dni prognozy nie ma'})
}
// Prezentacja sezonu w kształcie wieslaw-prezentacja-v1: slajdy z faktami, narracja pusta (pisze ją Wiesław).
export function prezentacjaSezonu(w,o,dzis){
  const [od,ko]=granice('sezon',dzis),koniec=dzis<ko?dzis:ko,s=podsumowanie(w,od,koniec),por=wobecPoprzedniegoSezonu(w,dzis),mies=szereg(w,{skala:'miesiac',dzis,ile:12}).filter(m=>m.okres.od>=od),naj=mies.filter(m=>m.dystans.wartosc).sort((a,b)=>b.dystans.wartosc-a.dystans.wartosc)[0]
  const starty=w.filter(x=>srodowisko(x)==='zawody'&&x.dzien>=od&&x.dzien<=koniec),p=prognozy(w,dzis)
  const slajdy=[{id:'objetosc',tytul:'Sezon '+sezon(dzis)+' w liczbach',fakty:[s.dystans,s.czasCalkowity,fakt('biegi',s.biegow||null,'szt.',{zrodlo:'dziennik One',okres:s.okres,biegow:s.biegow,powod:'brak biegów w sezonie'}),fakt('dni z treningiem',s.dniAktywnych||null,'dni',{zrodlo:'dziennik One',okres:s.okres,powod:'brak treningów w sezonie'})]},
    {id:'poprzedni',tytul:'Wobec poprzedniego sezonu',fakty:[por.dystans,por.czas,por.tempo]},
    {id:'miesiac',tytul:'Najmocniejszy miesiąc',fakty:naj?[{...naj.dystans,nazwa:'dystans w miesiącu '+naj.etykieta},naj.obciazenie]:[fakt('dystans w miesiącu',null,'m',{okres:s.okres,powod:'brak biegów w sezonie'})],seria:mies.map(m=>({etykieta:m.etykieta,wartosc:m.dystans.wartosc??0,jednostka:'m'}))},
    {id:'starty',tytul:'Starty',fakty:starty.length?starty.map(x=>fakt(x.nazwa??'start',x.czas,'s',{zrodlo:'dziennik One: start '+x.dostawca+'/'+x.id,okres:{od:x.dzien,do:x.dzien},podstawa:'calosc',biegow:1,zakres:{metry:x.metry}})):[fakt('starty',null,'szt.',{okres:s.okres,powod:'brak startów w sezonie'})]},
    {id:'forma',tytul:'Forma na koniec okresu',fakty:[o.dlugoterminowe,o.bilans,...p.filter(x=>x.prognoza.wartosc!==null).map(x=>x.prognoza)]}]
  const wszystkie=slajdy.flatMap(x=>x.fakty)
  return {kontrakt:'wieslaw-prezentacja-v1',okres:{od,do:koniec},zrodlo:WERSJA,wygenerowano:dzis,slajdy:slajdy.map(x=>({narracja:null,...x})),brakujace:wszystkie.filter(f=>f.wartosc===null).map(f=>({pomiar:f.nazwa,powod:f.powodBraku}))}
}
// zapisy: surowa historia zapisów dziennika. jednostki: plan z rozliczeniem. treningi: zapisy z odcinkami ({id,dzien,plan,odcinki}).
// regeneracja i odczucia przekazuje wołający tylko wtedy, gdy osoba zgodziła się na ich użycie przez AI (zgoda nr 2); bez nich pola mówią „brak danych”.
export function daneDlaWieslawa({zapisy,jednostki=[],treningi=[],regeneracja=null,odczucia=null,dzis}){
  const a=aktywne(zapisy),w=a.wpisy,o=obciazenieIRegeneracja({wpisy:w,jednostki,dzis,regeneracja,odczucia}),pr=prezentacjaSezonu(w,o,dzis)
  return {kontrakt:KONTRAKT,zrodlo:WERSJA,dzis,jednostki:{dystans:'m',czas:'s',tempo:'s/km',tetno:'ud./min',obciazenie:'pkt',daty:'RRRR-MM-DD, dzień w miejscu biegu'},
    dziennik:{zapisow:zapisy.length,wAnalizie:w.length,pominiete:a.pominiete,doSprawdzenia:a.doSprawdzenia,od:w[0]?.dzien??null,do:w.at(-1)?.dzien??null},
    pytania:{formaRosnie:formaRosnie(w,o,dzis),dlaczegoGorzej:dlaczegoGorzej(w,o,dzis,o.regeneracja.sen?o.regeneracja:null),tempoTrzyMiesiace:tempoTrzyMiesiace(w,dzis),realizacjaPlanu:realizacjaPlanu(w,jednostki,dzis),
      wczorajszeInterwaly:wczorajszeInterwaly(treningi,dzis),prognoza:prognoza(w,dzis),prezentacjaSezonu:{pytanie:PYTANIA.prezentacjaSezonu,stan:pr.slajdy.some(s=>s.fakty.some(f=>f.wartosc!==null))?(pr.brakujace.length?'częściowe':'gotowe'):'brak danych',prezentacja:pr,fakty:pr.slajdy.flatMap(s=>s.fakty),brakujace:pr.brakujace}}}
}
// Porty Wiesława (wieslaw-lab, rdzen/dane.mjs) wypełnione tym modułem. forma: {wartosc,jednostka,zmiana,podstawa}; seria: [{etykieta,wartosc,jednostka}].
export function portyWieslawa({zapisy,jednostki=[],treningi=[],dzis}){
  const w=aktywne(zapisy).wpisy
  return {forma({do:koniec=dzis}={}){const o=obciazenieIRegeneracja({wpisy:w,jednostki,dzis:koniec}),f=o.dlugoterminowe,d=o.seria.length>28?o.seria.at(-29).ctl:null
      return {wartosc:f.wartosc,jednostka:f.jednostka,zmiana:f.wartosc!==null&&d!==null?zaokr(f.wartosc-d,1):null,podstawa:f.wartosc!==null?'forma 42 dni (forma.mjs, One), zmiana wobec 28 dni wcześniej':f.powodBraku}},
    seria(nazwa,{od,do:koniec=dzis,skala='tydzien'}={}){const pole={dystans:'dystans',tempo:'tempoCalkowite',czas:'czasCalkowity',obciazenie:'obciazenie',tetno:'tetnoSrednie'}[nazwa]
      return pole?szereg(w,{skala,dzis:koniec,ile:60}).filter(x=>!od||x.okres.do>=od).map(x=>({etykieta:x.etykieta,wartosc:x[pole].wartosc,jednostka:x[pole].jednostka})):[]},
    analizaTreninguGlosem(id){const t=treningi.find(x=>x.id===id);if(!t)return null;const a=analizaTreningu(t,treningi.filter(x=>x!==t));return {odcinki:a.powtorzenia.map(x=>({nr:x.nr,metry:x.metry,czas:x.czas})),poprzedniTakiSam:a.podobne[0]??null}}}
}
