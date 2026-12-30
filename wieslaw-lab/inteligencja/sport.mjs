// Inteligencja sportowa w rozmowie: „pokaż, jak zmieniła się moja forma”, „zrób prezentację ostatniego miesiąca”,
// „porównaj moje dwa ostatnie starty”, „dlaczego dzisiaj biegło mi się gorzej?”.
// Wiesław niczego tu nie wylicza po swojemu: wskaźnik formy bierze z portu silnika (One / kontrakt Cloud I), a gdy portu nie ma,
// mówi wyłącznie o tym, co widać w dzienniku (sumy, liczba biegów, mediana tempa spokojnych biegów). Brakujących pomiarów nie zgaduje.
// Dane do prezentacji wychodzą jako paczka faktów dla modułu wizualnego Cloud II (pola jak w proponowanym kontrakcie v4:
// wartość, jednostka, podstawa, okres, liczba biegów, powód braku). Zdania układa Wiesław, obraz rysuje Cloud II.
import {przesun,W_MIESIACU} from '../rdzen/czas.mjs'
import {km,czas,naKm,tempoWpisu,biegi,suma,odmiana} from '../rdzen/sport.mjs'

export const KONTRAKT_PREZENTACJI='wieslaw-prezentacja-v1'
export const POLECENIA_SPORTOWE=Object.freeze([
  ['prezentacja',/\bprezentacj\w*|\bpodsumowani\w* (?:\w+ )?miesiac\w*|\bpokaz\w* (?:mi )?(?:moj )?(?:ostatni )?miesiac\b|\bjak (?:mi )?minal (?:ostatni )?miesiac\b/],
  ['starty',/\bporowna\w* (?:mi )?(?:moje )?(?:dwa )?(?:ostatnie )?(?:starty|zawody|wyscigi)|\b(?:dwa )?ostatnie (?:starty|zawody)\b|\bostatni start (?:z|do) poprzedni\w*/],
  ['gorzej',/\b(?:dlaczego|czemu|czego)\b.*\b(?:gorzej|ciezko|ciezej|slabiej|wolniej|nie szlo|nie idzie|bez mocy|zle sie bieglo|meczyl\w*)\b|\bco poszlo nie tak\b/],
  ['forma',/\bjak (?:sie )?zmieni\w* (?:mi )?(?:moja )?form\w*|\bmoja forma\b|\bform\w* (?:rosnie|spada|idzie|sie poprawi\w*)|\bczy (?:jestem w lepszej formie|robie postep\w*|idzie mi lepiej|sie poprawiam)|\bpokaz\w* (?:mi )?(?:moja )?form\w*|\bjak (?:z|tam) moja forma\b|\bw jakiej jestem formie\b/]
])
export const rozpoznajPolecenie=kanon=>POLECENIA_SPORTOWE.find(([,wz])=>wz.test(kanon))?.[0]??null
const fakt=(nazwa,wartosc,jednostka,dodatki={})=>({nazwa,wartosc,jednostka,podstawa:'dziennik treningów',okres:null,liczbaBiegow:null,powodBraku:null,...dodatki})
const brak=(nazwa,powod)=>fakt(nazwa,null,null,{powodBraku:powod,podstawa:null})
const BRAKI=[['tętno','źródło danych nie przekazuje tętna'],['sen','nie mam danych o śnie'],['pogoda','nie mam danych o pogodzie'],['samopoczucie przed biegiem','nikt go nie zapisał'],['odżywianie i nawodnienie','nie mam takich danych']]
const srodek=l=>{const s=[...l].sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:null}
const okno=(cz,od,doDnia)=>cz.treningi({od,do:doDnia}).filter(t=>t.grupa==='bieg')
function opisOkna(w,okres){
  const s=suma(w),spokojne=w.filter(t=>/spokojn/.test(t.rodzaj)).map(tempoWpisu).filter(Boolean)
  return {biegow:w.length,metry:s.metry,sekundy:s.czas,tempoSpokojne:srodek(spokojne),spokojnych:spokojne.length,okres,najdluzszy:w.reduce((a,t)=>t.metry>(a?.metry??0)?t:a,null)}
}
const procent=(a,b)=>b>0?Math.round((a-b)/b*100):null

// „Jak zmieniła się moja forma”. port: {forma(okres)} z silnika One albo kontraktu Cloud I. Bez portu nie ma słowa „forma” jako liczby.
export function zmianaFormy(cz,{port=null}={}){
  const dzis=cz.dzis,teraz=opisOkna(okno(cz,przesun(dzis,-27),dzis),{od:przesun(dzis,-27),do:dzis}),przedtem=opisOkna(okno(cz,przesun(dzis,-55),przesun(dzis,-28)),{od:przesun(dzis,-55),do:przesun(dzis,-28)})
  const fakty=[],zdania=[]
  const zPortu=port?.forma?port.forma({od:teraz.okres.od,do:dzis}):null
  if(zPortu&&Number.isFinite(zPortu.wartosc)){
    fakty.push(fakt('forma',zPortu.wartosc,zPortu.jednostka??'pkt',{podstawa:zPortu.podstawa??'silnik One',okres:teraz.okres,zmiana:zPortu.zmiana??null}))
    zdania.push('Wskaźnik formy z silnika: '+zPortu.wartosc+(Number.isFinite(zPortu.zmiana)?', zmiana o '+(zPortu.zmiana>0?'+':'')+zPortu.zmiana+' w cztery tygodnie':'')+'.')
  }else{
    fakty.push(brak('forma',port?'silnik nie zwrócił wskaźnika':'w laboratorium nie ma portu silnika formy (kontrakt Cloud I)'))
    zdania.push('Samego wskaźnika formy tu nie mam, więc powiem tylko to, co widać w dzienniku.')
  }
  if(!teraz.biegow){zdania.push('W ostatnich czterech tygodniach nie ma żadnego biegu, więc nie mam czego porównywać.');return {fakty,tresc:zdania.join(' ')}}
  fakty.push(fakt('dystans, ostatnie 4 tygodnie',Math.round(teraz.metry/100)/10,'km',{okres:teraz.okres,liczbaBiegow:teraz.biegow}),fakt('dystans, poprzednie 4 tygodnie',Math.round(przedtem.metry/100)/10,'km',{okres:przedtem.okres,liczbaBiegow:przedtem.biegow}))
  const dp=procent(teraz.metry,przedtem.metry)
  zdania.push('Ostatnie cztery tygodnie: '+km(teraz.metry)+' w '+biegi(teraz.biegow)+(przedtem.biegow?', poprzednie cztery: '+km(przedtem.metry)+' w '+biegi(przedtem.biegow)+(dp===null?'':dp===0?', czyli tyle samo':', czyli '+(dp>0?'o '+dp+'% więcej':'o '+(-dp)+'% mniej')):', a wcześniej nie mam danych do porównania')+'.')
  if(teraz.tempoSpokojne&&przedtem.tempoSpokojne&&teraz.spokojnych>=3&&przedtem.spokojnych>=3){
    const r=Math.round(teraz.tempoSpokojne-przedtem.tempoSpokojne)
    fakty.push(fakt('tempo spokojnych biegów (mediana)',Math.round(teraz.tempoSpokojne),'s/km',{okres:teraz.okres,liczbaBiegow:teraz.spokojnych,zmiana:r}))
    zdania.push('Spokojne biegi wychodzą średnio po '+naKm(teraz.tempoSpokojne)+(Math.abs(r)<3?', tak samo jak wcześniej':', czyli o '+Math.abs(r)+' s na kilometr '+(r<0?'szybciej':'wolniej')+' niż wcześniej')+'. To obserwacja z dziennika, nie pomiar formy: bez tętna nie wiem, ile to tempo kosztowało.')
  }else{fakty.push(brak('tempo spokojnych biegów','za mało spokojnych biegów w jednym z okresów (potrzeba po 3)'));zdania.push('Tempa spokojnych biegów nie porównuję, bo w jednym z okresów jest ich za mało.')}
  return {fakty,tresc:zdania.join(' ')}
}
// „Zrób mi krótką prezentację ostatniego miesiąca”. Zwraca zdanie do powiedzenia i paczkę dla modułu Cloud II.
export function prezentacjaMiesiaca(cz,{wygenerowano=null}={}){
  const dzis=cz.dzis,od=przesun(dzis,-29),w=okno(cz,od,dzis),o=opisOkna(w,{od,do:dzis}),slajdy=[]
  const slajd=(id,tytul,fakty,narracja)=>slajdy.push({id,tytul,fakty,narracja})
  if(!w.length){
    slajd('pusto','Ostatnie 30 dni',[brak('biegi','w tym okresie nie ma żadnego biegu w dzienniku')],'W ostatnich trzydziestu dniach nie widzę żadnego biegu.')
    return {tresc:'W ostatnich trzydziestu dniach nie widzę w dzienniku żadnego biegu, więc prezentacja byłaby pusta.',prezentacja:{kontrakt:KONTRAKT_PREZENTACJI,okres:o.okres,zrodlo:'dziennik treningów',wygenerowano,slajdy,brakujace:BRAKI.map(([pomiar,powod])=>({pomiar,powod}))}}
  }
  const rodzaje={},tygodnie=new Set()
  for(const t of w){rodzaje[t.rodzaj]=(rodzaje[t.rodzaj]??0)+1;tygodnie.add(Math.floor((Date.parse(dzis)-Date.parse(t.data))/604800000))}
  slajd('objetosc','Ile było biegania',[fakt('dystans',Math.round(o.metry/100)/10,'km',{okres:o.okres,liczbaBiegow:o.biegow}),fakt('czas w ruchu',o.sekundy,'s',{okres:o.okres,liczbaBiegow:o.biegow}),fakt('liczba biegów',o.biegow,'szt.',{okres:o.okres})],
    km(o.metry)+' w '+biegi(o.biegow)+', razem '+czas(o.sekundy)+' biegania.')
  slajd('najdluzszy','Najdłuższy bieg',[fakt('najdłuższy bieg',Math.round(o.najdluzszy.metry/100)/10,'km',{okres:{od:o.najdluzszy.data,do:o.najdluzszy.data},liczbaBiegow:1})],'Najdłuższy bieg: '+km(o.najdluzszy.metry)+', '+o.najdluzszy.data+'.')
  slajd('rodzaje','Rodzaje treningów',Object.entries(rodzaje).map(([r,n])=>fakt(r,n,'szt.',{okres:o.okres})),Object.entries(rodzaje).sort((a,b)=>b[1]-a[1]).map(([r,n])=>r+': '+n).join(', ')+'.')
  slajd('regularnosc','Regularność',[fakt('tygodnie z bieganiem',tygodnie.size,'z 5',{okres:o.okres})],'Bieganie było w '+tygodnie.size+' z pięciu tygodni tego okresu.')
  slajd('tempo','Tempo spokojnych biegów',o.spokojnych>=3?[fakt('tempo spokojnych biegów (mediana)',Math.round(o.tempoSpokojne),'s/km',{okres:o.okres,liczbaBiegow:o.spokojnych})]:[brak('tempo spokojnych biegów','mniej niż 3 spokojne biegi w okresie')],
    o.spokojnych>=3?'Spokojne biegi średnio po '+naKm(o.tempoSpokojne)+'.':'Za mało spokojnych biegów, żeby mówić o tempie.')
  const zawody=cz.zawody().filter(z=>z.data>=od&&z.data<=dzis)
  if(zawody.length)slajd('zawody','Starty',zawody.map(z=>fakt(z.nazwa,z.czas,'s',{podstawa:'wyniki zawodów',okres:{od:z.data,do:z.data},dystansMetry:z.metry})),zawody.map(z=>z.nazwa+': '+km(z.metry)+' w '+czas(z.czas)).join('; ')+'.')
  slajd('braki','Czego nie wiem',BRAKI.map(([n,p])=>brak(n,p)),'Nie mam tętna, snu ani pogody, więc o samopoczuciu i koszcie tych biegów nic nie powiem.')
  return {tresc:'Ostatnie 30 dni w skrócie: '+slajdy[0].narracja+' '+slajdy[1].narracja+' '+slajdy[4].narracja+' Pełną prezentację ('+slajdy.length+' '+odmiana(slajdy.length,'slajd','slajdy','slajdów')+') przekazałem do modułu wizualnego.',
    prezentacja:{kontrakt:KONTRAKT_PREZENTACJI,okres:o.okres,zrodlo:'dziennik treningów',wygenerowano,slajdy,brakujace:BRAKI.map(([pomiar,powod])=>({pomiar,powod}))}}
}
// „Porównaj moje dwa ostatnie starty”. Bez przeliczania jednego dystansu na drugi: to zadanie kalkulatora One.
export function porownajStarty(cz){
  const z=cz.zawody().slice(-2)
  if(!z.length)return {fakty:[brak('starty','w dzienniku nie ma żadnego ukończonego startu')],tresc:'Nie mam w dzienniku żadnego ukończonego startu, więc nie mam czego porównać.'}
  if(z.length===1)return {fakty:[fakt(z[0].nazwa,z[0].czas,'s',{podstawa:'wyniki zawodów',dystansMetry:z[0].metry}),brak('drugi start','w dzienniku jest tylko jeden start')],
    tresc:'Mam w dzienniku tylko jeden start: '+z[0].nazwa+', '+km(z[0].metry)+' w '+czas(z[0].czas)+' (średnio '+naKm(z[0].czas*1000/z[0].metry)+'). Do porównania potrzebuję drugiego.'}
  const [a,b]=z,ta=a.czas*1000/a.metry,tb=b.czas*1000/b.metry,fakty=z.map(x=>fakt(x.nazwa,x.czas,'s',{podstawa:'wyniki zawodów',okres:{od:x.data,do:x.data},dystansMetry:x.metry,tempo:Math.round(x.czas*1000/x.metry)}))
  const opis=x=>x.nazwa+' ('+x.data+'): '+km(x.metry)+' w '+czas(x.czas)+', średnio '+naKm(x.czas*1000/x.metry)
  if(Math.abs(a.metry-b.metry)<=a.metry*.02){
    const r=b.czas-a.czas
    return {fakty,tresc:opis(a)+'. '+opis(b)+'. Ten sam dystans, więc porównanie jest proste: ostatni start był '+(r===0?'dokładnie taki sam':'o '+czas(Math.abs(r))+' '+(r<0?'szybszy':'wolniejszy'))+'. Trasy, pogody i profilu nie znam, więc nie powiem, skąd różnica.'}
  }
  return {fakty:[...fakty,brak('porównanie wyników','różne dystanse; przeliczenie to zadanie kalkulatora silnika One')],tresc:opis(a)+'. '+opis(b)+'. To różne dystanse, więc czasów nie zestawiam wprost. Średnie tempo było '+(tb<ta?'szybsze':'wolniejsze')+' o '+Math.round(Math.abs(tb-ta))+' s na kilometr na krótszym dystansie'.replace('na krótszym dystansie',b.metry<a.metry?'w ostatnim, krótszym starcie':'w ostatnim, dłuższym starcie')+', co przy takiej różnicy dystansu jest naturalne. Przeliczenia jednego wyniku na drugi nie robię: to zadanie kalkulatora w silniku.'}
}
// „Dlaczego dzisiaj biegło mi się gorzej?” Tylko to, co wynika z danych. Reszta jest nazwana jako brak.
export function dlaczegoGorzej(cz){
  const dzis=cz.dzis,w=okno(cz,przesun(dzis,-42),dzis),ostatni=w.at(-1)
  const braki=BRAKI.map(([n,p])=>brak(n,p)),czegoNieWiem=' Nie mam tętna, snu, pogody ani danych o jedzeniu, więc tych przyczyn nie ocenię. Często to właśnie one decydują.'
  if(!ostatni)return {fakty:braki,tresc:'Nie widzę w dzienniku żadnego biegu z ostatnich tygodni, więc nie mam się do czego odnieść.'+czegoNieWiem}
  const fakty=[],tropy=[],dni=Math.round((Date.parse(dzis)-Date.parse(ostatni.data))/86400000),ktory=dni===0?'Dzisiejszy bieg':dni===1?'Wczorajszy bieg':'Ostatni bieg ('+ostatni.data+')'
  const podobne=w.slice(0,-1).filter(t=>t.rodzaj===ostatni.rodzaj),typ=srodek(podobne.map(tempoWpisu).filter(Boolean)),t=tempoWpisu(ostatni)
  if(t&&typ&&podobne.length>=3){
    const r=Math.round(t-typ)
    fakty.push(fakt('tempo biegu',Math.round(t),'s/km',{okres:{od:ostatni.data,do:ostatni.data},liczbaBiegow:1}),fakt('typowe tempo takich biegów (mediana)',Math.round(typ),'s/km',{liczbaBiegow:podobne.length}))
    tropy.push(ktory+' ('+ostatni.rodzaj+', '+km(ostatni.metry)+') wyszedł po '+naKm(t)+', a Twoje typowe tempo takich biegów to '+naKm(typ)+(Math.abs(r)<4?', czyli w liczbach nie był wolniejszy':r>0?', czyli o '+r+' s na kilometr wolniej':', czyli w liczbach był nawet szybszy o '+(-r)+' s na kilometr')+'.')
  }else{fakty.push(brak('porównanie tempa','za mało podobnych biegów w ostatnich 6 tygodniach'));tropy.push(ktory+' to '+ostatni.rodzaj+', '+km(ostatni.metry)+'. Za mało mam podobnych biegów, żeby porównać tempo.')}
  const przed=w.filter(x=>x.data<ostatni.data),tydzien=przed.filter(x=>Date.parse(ostatni.data)-Date.parse(x.data)<=7*86400000),wczesniej=przed.filter(x=>Date.parse(ostatni.data)-Date.parse(x.data)>7*86400000)
  const kmTydz=suma(tydzien).metry,srTydz=wczesniej.length?suma(wczesniej).metry/5:null
  if(srTydz){
    fakty.push(fakt('dystans w 7 dniach przed biegiem',Math.round(kmTydz/100)/10,'km',{liczbaBiegow:tydzien.length}),fakt('średni tydzień z wcześniejszych pięciu',Math.round(srTydz/100)/10,'km'))
    if(kmTydz>srTydz*1.25)tropy.push('W tygodniu przed tym biegiem było '+km(kmTydz)+', przy średniej '+km(srTydz)+' na tydzień. Większe obciążenie mogło zostać w nogach.')
  }
  const mocny=przed.findLast(x=>/interwa|dlugie|tempo|zawody/.test(x.rodzaj)&&Date.parse(ostatni.data)-Date.parse(x.data)<=2*86400000)
  if(mocny){fakty.push(fakt('mocniejszy trening tuż przed',mocny.rodzaj,null,{okres:{od:mocny.data,do:mocny.data}}));tropy.push('Dzień albo dwa wcześniej był mocniejszy trening: '+mocny.rodzaj+' ('+km(mocny.metry)+'). Po takim treningu ciężkie nogi to zwykła sprawa.')}
  const przerwa=przed.length?Math.round((Date.parse(ostatni.data)-Date.parse(przed.at(-1).data))/86400000):null
  if(przerwa!==null&&przerwa>=6){fakty.push(fakt('przerwa przed biegiem',przerwa,'dni'));tropy.push('Przed tym biegiem była przerwa '+przerwa+' dni. Pierwszy bieg po przerwie często jest toporny.')}
  const wniosek=tropy.length>1?' To są tropy z danych, nie diagnoza.':' W samych danych nie widzę wyraźnej przyczyny.'
  return {fakty:[...fakty,...braki],tresc:tropy.join(' ')+wniosek+czegoNieWiem}
}
