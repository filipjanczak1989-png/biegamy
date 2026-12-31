// Analizy wieloletnie (Sports Brain III — A Year With Your Coach): rok do roku, regularność, strata, „dlaczego wolniej”, rekord a trasa, postępy.
// Każdy wynik niesie twierdzenia w czterech rodzajach, których nie wolno mieszać:
//   fakt        stoi w zapisie albo w planie (czas startu, data, zgłoszona niedostępność)
//   obliczenie  policzone z zapisów według jawnej definicji (różnica, średnia, trend)
//   hipoteza    możliwe wyjaśnienie: coś w danych współwystępuje ze zmianą, ale dane nie dowodzą przyczyny
//   brak        informacji nie ma w danych; moduł jej nie zgaduje
// Moduł nie ocenia, czy rok był „lepszy”, nie mówi o zdrowiu i nie zaleca treningu. Liczy niezależny wzorzec odbior/wzorzec-sb3-lata.py.
import {dodaj,dni} from './dziennik.mjs'
import {pusta,watekZ} from './kalkulator.mjs'
import {dystansSlowem,czasSlowem} from './jednostki.mjs'
import {przygotuj,N,znak,tempoSpokojne,porownanieStartow,klasaJednostki,JAKOSC} from './sezon.mjs'
import {rokKalendarzowy,sezonSportowy,tydzienISO,miesiac,ostatnie,okresZ,podsumowanieOkresu,poZamknieciu,najlepszeOkresu,DYSTANSE_REKORDOW,dataOk} from './okresy.mjs'
export const KONTRAKT_LAT='biegamy-analizy-wieloletnie-v1'
export const RODZAJE_TWIERDZEN={fakt:'udokumentowany fakt: stoi w zapisie albo w planie',obliczenie:'obliczenie z zapisów według jawnej definicji',hipoteza:'możliwe wyjaśnienie: współwystępuje w danych, nie jest dowiedzioną przyczyną',brak:'brak informacji: tego w danych nie ma'}
export const PROGI_LAT={tempo:3,temperatura:5,podejscia:5,tetno:3,objetosc:20,przerwa:14,spokojnych:3,ostatnieDni:28}
const T=(rodzaj,tresc)=>({rodzaj,tresc}),suma=l=>l.reduce((a,b)=>a+b,0),lp=(n,m=1)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m}),r1=x=>Math.round(x*10)/10,tempoS=s=>czasSlowem(Math.round(s))+'/km'
const wOkresie=(p,o)=>p.biegi.filter(b=>b.dzien>=o.od&&b.dzien<=o.do),zakres=(od,dok)=>({rodzaj:'zakres',nazwa:od+' – '+dok,od,do:dok,dni:dni(od,dok)+1})
const brakDanych=(f,opis,reszta={})=>pusta(f,'brak danych',{zDanych:true,pytanie:{co:'dane',opis},...reszta})
const zloz=(f,a,liczby,tw,reszta={})=>({...pusta(f,liczby.some(l=>l.wartosc===null)?'czesciowe':'policzone'),zDanych:true,liczby,twierdzenia:tw,nieWiadomo:tw.filter(t=>t.rodzaj==='brak').map(t=>t.tresc),hipotezy:tw.filter(t=>t.rodzaj==='hipoteza').map(t=>t.tresc),uwagi:[],zalozenia:[],...reszta,watek:watekZ(f,a,'policzone',liczby,null)})
const TYG=new Map,tydzienDnia=d=>{let t=TYG.get(d);if(t===undefined){if(TYG.size>20000)TYG.clear();t=tydzienISO(d).nazwa;TYG.set(d,t)}return t}
// Miary okresu do porównań wieloletnich. Tydzień z biegiem to tydzień ISO, w którym jest co najmniej jeden bieg wiarygodny.
export function miaryLat(p,o){
  const b=wOkresie(p,o),dn=[...new Set(b.map(x=>x.dzien))].sort(),tyg=new Set(b.map(x=>tydzienDnia(x.dzien))),wszystkich=new Set;for(let d=tydzienISO(o.od).od;d<=o.do;d=dodaj(d,7))wszystkich.add(tydzienDnia(d))
  let przerwa=dn.length?Math.max(dni(o.od,dn[0]),dni(dn.at(-1),o.do)):o.dni;for(let i=1;i<dn.length;i++)przerwa=Math.max(przerwa,dni(dn[i-1],dn[i])-1)
  const sp=b.filter(x=>tempoSpokojne(x)!==null),t=x=>x.ruch??x.czas,spT=sp.filter(x=>x.tetno!==null),zT=b.filter(x=>x.temperatura!==null),zP=b.filter(x=>x.podejscia!==null&&x.metry),j=p.jednostki.filter(x=>x.data>=o.od&&x.data<=o.do&&x.typ!=='Start')
  const m=[];for(let d=tydzienISO(o.od).od;d<=o.do;d=dodaj(d,7)){const k=dodaj(d,6);m.push(suma(b.filter(x=>x.dzien>=d&&x.dzien<=k).map(x=>x.metry??0)))};const sr=m.length?suma(m)/m.length:0
  return {biegi:b.length,metry:suma(b.map(x=>x.metry??0)),dniAktywne:dn.length,tygodni:wszystkich.size,tygodniZBiegiem:tyg.size,udzialTygodni:wszystkich.size?tyg.size/wszystkich.size*100:null,naTydzien:b.length/o.dni*7,metryNaTydzien:suma(b.map(x=>x.metry??0))/o.dni*7,przerwa,najdluzszy:b.length?Math.max(...b.map(x=>x.metry??0)):null,starty:b.filter(x=>x.start).length,
    zmiennosc:sr>0?Math.sqrt(suma(m.map(v=>(v-sr)**2))/m.length)/sr*100:null,tempoSpokojnych:sp.length?suma(sp.map(t))*1000/suma(sp.map(x=>x.metry)):null,spokojnych:sp.length,tetnoSpokojnych:spT.length?suma(spT.map(x=>x.tetno*t(x)))/suma(spT.map(t)):null,
    temperatura:zT.length?suma(zT.map(x=>x.temperatura))/zT.length:null,podejsciaNaKm:zP.length?suma(zP.map(x=>x.podejscia))/suma(zP.map(x=>x.metry))*1000:null,sredniBieg:b.filter(x=>x.metry).length?suma(b.map(x=>x.metry??0))/b.filter(x=>x.metry).length:null,
    udzialBiezni:b.length?b.filter(x=>x.bieznia).length/b.length*100:null,udzialRecznych:b.length?b.filter(x=>x.flagi.includes('reczny')).length/b.length*100:null,udzialJakosci:b.length?b.filter(x=>JAKOSC.has(x.rodzaj)).length/b.length*100:null,dostawcy:[...new Set(b.map(x=>x.dostawca))].sort().join(', '),
    realizacja:j.length?j.filter(x=>klasaJednostki(x,p).klasa!=='niewykonana').length/j.length*100:null,jednostki:j.length}
}
// Okres bieżący do dziś i ta sama część okresu poprzedniego (ten sam dzień licząc od początku okresu).
export function paraOkresow(skala,dzis){
  if(skala==='ostatnie365'){const b=ostatnie(dzis,365);return {biezacy:b,czesc:b,poprzedni:zakres(dodaj(b.od,-365),dodaj(b.od,-1)),poprzedniCaly:zakres(dodaj(b.od,-365),dodaj(b.od,-1)),nazwy:['ostatnie 365 dni','poprzednie 365 dni']}}
  const c=skala==='sezon'?sezonSportowy(dzis):rokKalendarzowy(+dzis.slice(0,4)),pc=skala==='sezon'?sezonSportowy(dodaj(c.od,-1)):rokKalendarzowy(+dzis.slice(0,4)-1),ile=dni(c.od,dzis),kon=dodaj(pc.od,ile)
  return {biezacy:c,czesc:zakres(c.od,dzis),poprzedni:zakres(pc.od,kon>pc.do?pc.do:kon),poprzedniCaly:pc,nazwy:[(skala==='sezon'?'sezon ':'rok ')+c.nazwa,(skala==='sezon'?'sezon ':'rok ')+pc.nazwa]}
}
const SKALE=['rok','sezon','ostatnie365'],skalaZ=a=>{if(a.skala!==undefined&&!SKALE.includes(a.skala)){const e=new Error('skala: rok, sezon albo ostatnie365');e.stan='błąd wywołania';e.co='skala';throw e}return a.skala??'rok'}
const pokrycie=(p,o)=>p.pierwszy!==null&&p.pierwszy<=dodaj(o.od,13)
const MIARY=[['dystans','metry','m','suma dystansów biegów wiarygodnych'],['biegi','biegi','szt.','liczba biegów wiarygodnych'],['dni z biegiem','dniAktywne','dni','dni z co najmniej jednym biegiem'],['tygodnie z biegiem','tygodniZBiegiem','tyg.','tygodnie ISO z co najmniej jednym biegiem'],
  ['najdłuższa przerwa','przerwa','dni','najwięcej kolejnych dni bez biegu, także na początku i na końcu okresu'],['najdłuższy bieg','najdluzszy','m','największy dystans jednego biegu'],['starty','starty','szt.','biegi oznaczone jako start'],['realizacja jednostek planu','realizacja','%','jednostki planu z biegiem tego dnia ÷ jednostki planu']]
const zapisM=(k,v)=>k==='przerwa'?v+' dni':['biegi','dniAktywne','tygodniZBiegiem','starty'].includes(k)?String(v):undefined
const roznicaZ=(j,d)=>j==='m'?znak(d,dystansSlowem):j==='%'?znak(r1(d),v=>lp(v,1))+' pkt proc.':j==='s/km'?znak(r1(d),v=>lp(v,1))+' s/km':j==='dni'?znak(d,v=>v+' dni'):znak(r1(d),v=>lp(v,1))

function okresPodsumowanie(a,{dane,odbiorca}){
  const o=okresZ(a.okres,dane.dzis),s=podsumowanieOkresu(dane,o,{odbiorca}),z=poZamknieciu(dane,o,{odbiorca}),zr='dziennik One, '+o.nazwa+' ('+o.od+' – '+o.do+')'
  if(!s.biegi&&!s.wykluczone)return brakDanych('okres_podsumowanie','w okresie '+o.nazwa+' ('+o.od+' – '+o.do+') nie ma biegów',{wejscie:{okres:s.okres}})
  const liczby=[N('biegi',s.biegi,'szt.','liczba biegów wiarygodnych w okresie',zr),N('dystans',s.metry,'m','suma dystansów biegów wiarygodnych, bez zaokrągleń pośrednich',zr),N('czas biegu',s.sekundy,'s','suma czasu całkowitego biegów',zr),N('czas ruchu',s.ruchSekundy,'s','suma czasu ruchu biegów, które go mają',zr,s.ruchSekundy===null?'żaden bieg nie ma pomiaru czasu ruchu':undefined),
    N('dni z biegiem',s.dniAktywne,'dni','dni z co najmniej jednym biegiem',zr,s.dniAktywne+' z '+o.dni),N('najdłuższy bieg',s.najdluzszy,'m','największy dystans jednego biegu',zr),N('starty',s.starty,'szt.','biegi oznaczone jako start',zr),
    ...(s.przezPolnoc?[N('biegi przez północ',s.przezPolnoc,'szt.','biegi zaczęte przed północą i zakończone po niej: liczone w całości do dnia startu',zr)]:[]),...(s.wykluczone?[N('zapisy wykluczone',s.wykluczone,'szt.','zapisy niewiarygodne, pominięte w sumach',zr)]:[]),
    ...(s.plan.jednostki?[N('jednostki planu',s.plan.jednostki,'szt.','jednostki planu w okresie, bez startów',zr),N('dystans planu',s.plan.metry,'m','suma celów jednostek planu',zr)]:[]),
    ...(z.zamkniety&&(z.poznychWpisow||z.korekt||z.roznicaMetry)?[N('wpisy dopisane po zamknięciu okresu',z.poznychWpisow,'szt.','biegi z okresu zapisane po północy kończącej okres',zr),N('korekty po zamknięciu okresu',z.korekt,'szt.','nowe wersje zapisów z okresu zapisane po jego zamknięciu',zr),
      {...N('zmiana dystansu po zamknięciu okresu',z.roznicaMetry,'m','dystans dziś − dystans w chwili zamknięcia okresu',zr),zapis:znak(z.roznicaMetry,dystansSlowem)}]:[])]
  const tw=[T('obliczenie','okres '+o.nazwa+' to '+o.od+' – '+o.do+' ('+o.dni+' dni)'),...(s.przezPolnoc?[T('fakt','biegów zaczętych przed północą: '+s.przezPolnoc+'; każdy liczy się w całości do dnia startu')]:[]),
    ...(z.zamkniety&&(z.poznychWpisow||z.korekt)?[T('fakt','po zamknięciu okresu doszło wpisów: '+z.poznychWpisow+', korekt: '+z.korekt+'; podsumowanie różni się od tego z dnia zamknięcia')]:[]),...(o.do>dane.dzis?[T('brak','okres jeszcze trwa: podsumowanie obejmuje dni do '+dane.dzis)]:[])]
  return zloz('okres_podsumowanie',{okres:{od:o.od,do:o.do}},liczby,tw,{wejscie:{okres:s.okres,odbiorca},tabela:{podsumowanie:s,poZamknieciu:z.zamkniety?{chwila:z.chwila,roznicaMetry:z.roznicaMetry,roznicaBiegi:z.roznicaBiegi}:null}})
}

function porownanie(a,{dane,odbiorca}){
  const skala=skalaZ(a),p=przygotuj(dane,{odbiorca}),{biezacy,czesc,poprzedni,poprzedniCaly,nazwy}=paraOkresow(skala,dane.dzis),B=miaryLat(p,czesc),A=miaryLat(p,poprzedni),zb='dziennik One, '+czesc.od+' – '+czesc.do,za='dziennik One, '+poprzedni.od+' – '+poprzedni.do
  if(!B.biegi&&!A.biegi)return brakDanych('lata_porownanie','ani w okresie '+nazwy[0]+', ani w okresie '+nazwy[1]+' nie ma biegów')
  const pelny=pokrycie(p,poprzedni),liczby=[],kier={wiecej:[],mniej:[],bezZmian:[]}
  for(const [n,k,j,pod] of MIARY){
    const brak=k==='realizacja'?'w okresie nie było jednostek planu':'w okresie nie było biegu'
    liczby.push(N('teraz: '+n,B[k],j,pod,zb,B[k]===null?brak:zapisM(k,B[k])),N('wcześniej: '+n,A[k],j,pod,za,A[k]===null?brak:zapisM(k,A[k])))
    if(B[k]!==null&&A[k]!==null){const d=B[k]-A[k];liczby.push({...N('różnica: '+n,d,j==='%'?'pkt proc.':j,'teraz − wcześniej',zb+' i '+poprzedni.od+' – '+poprzedni.do),zapis:roznicaZ(j,d)});(d>0?kier.wiecej:d<0?kier.mniej:kier.bezZmian).push(n)}
  }
  const calyP=miaryLat(p,poprzedniCaly);if(skala!=='ostatnie365')liczby.push(N('wcześniej, cały okres: dystans',calyP.metry,'m','suma dystansów w całym poprzednim okresie','dziennik One, '+poprzedniCaly.od+' – '+poprzedniCaly.do))
  const rb=najlepszeOkresu(dane,czesc,{odbiorca}),ra=najlepszeOkresu(dane,poprzedniCaly,{odbiorca}),wyniki=[]
  for(const d of Object.keys(DYSTANSE_REKORDOW)){const x=rb[d].zawody,y=ra[d].zawody;if(x)liczby.push(N('teraz: najlepszy start '+d,x.czas,'s','najkrótszy czas całego biegu na dystansie wśród startów okresu',zb));if(y)liczby.push(N('wcześniej: najlepszy start '+d,y.czas,'s','najkrótszy czas całego biegu na dystansie wśród startów całego poprzedniego okresu','dziennik One, '+poprzedniCaly.od+' – '+poprzedniCaly.do))
    if(x&&y){liczby.push({...N('różnica: najlepszy start '+d,x.czas-y.czas,'s','teraz − wcześniej; ujemna: szybciej',zb),zapis:znak(x.czas-y.czas,czasSlowem)});wyniki.push(d+': '+(x.czas<y.czas?'szybciej':x.czas>y.czas?'wolniej':'tak samo'))}}
  const tw=[T('obliczenie','porównano '+nazwy[0]+' do dnia '+czesc.do+' z tą samą częścią okresu '+nazwy[1]+' ('+poprzedni.od+' – '+poprzedni.do+')'),
    T('obliczenie','więcej niż wcześniej: '+(kier.wiecej.join(', ')||'nic')+'; mniej: '+(kier.mniej.join(', ')||'nic')+(kier.bezZmian.length?'; bez zmian: '+kier.bezZmian.join(', '):'')),...(wyniki.length?[T('fakt','najlepsze starty na tych samych dystansach: '+wyniki.join('; '))]:[]),
    ...(pelny?[]:[T('brak','dziennik zaczyna się '+(p.pierwszy??'później')+': okres '+nazwy[1]+' nie jest w nim cały, więc różnice mogą wynikać z braku zapisów, a nie z biegania')]),
    T('brak','czy okres był „lepszy”, zależy od celu osoby; celu One nie przechowuje, więc moduł podaje miary i nie wydaje oceny'),...(wyniki.length?[]:[T('brak','nie ma startów na tym samym dystansie w obu okresach: wyników nie da się porównać')])]
  return zloz('lata_porownanie',{skala},liczby,tw,{wejscie:{skala,teraz:{od:czesc.od,do:czesc.do},wczesniej:{od:poprzedni.od,do:poprzedni.do},wczesniejCaly:{od:poprzedniCaly.od,do:poprzedniCaly.do},odbiorca},stan:pelny&&!liczby.some(l=>l.wartosc===null)?'policzone':'czesciowe',
    kierunki:kier,zalozenia:['więcej kilometrów albo biegów nie znaczy samo w sobie „lepiej”','wynik startu zależy też od trasy i pogody: porównanie warunków daje narzędzie sezon_starty']})
}

function regularnosc(a,{dane,odbiorca}){
  const skala=skalaZ(a),p=przygotuj(dane,{odbiorca}),{czesc,poprzedni,nazwy}=paraOkresow(skala,dane.dzis),B=miaryLat(p,czesc),A=miaryLat(p,poprzedni),zb='dziennik One, '+czesc.od+' – '+czesc.do,za='dziennik One, '+poprzedni.od+' – '+poprzedni.do
  if(!B.biegi&&!A.biegi)return brakDanych('lata_regularnosc','ani w okresie '+nazwy[0]+', ani w okresie '+nazwy[1]+' nie ma biegów')
  const M=[['udział tygodni z biegiem','udzialTygodni','%','tygodnie ISO z biegiem ÷ tygodnie ISO okresu'],['biegi na tydzień','naTydzien','szt.','liczba biegów ÷ dni okresu × 7'],['najdłuższa przerwa','przerwa','dni','najwięcej kolejnych dni bez biegu'],['zmienność tygodni','zmiennosc','%','odchylenie standardowe tygodniowych dystansów ÷ ich średnia']],liczby=[]
  for(const [n,k,j,pod] of M){const zap=v=>k==='naTydzien'?lp(v,1):k==='przerwa'?v+' dni':undefined
    liczby.push(N('teraz: '+n,B[k],j,pod,zb,B[k]===null?'w okresie nie było biegu':zap(B[k])),N('wcześniej: '+n,A[k],j,pod,za,A[k]===null?'w okresie nie było biegu':zap(A[k])));if(B[k]!==null&&A[k]!==null)liczby.push({...N('zmiana: '+n,B[k]-A[k],j==='%'?'pkt proc.':j,'teraz − wcześniej',zb),zapis:roznicaZ(j,B[k]-A[k])})}
  const kw=[];for(let k=7,d=miesiac(dane.dzis).od;k>=0;k--){const m=+d.slice(5,7),q=Math.floor((m-1)/3),od=d.slice(0,5)+String(q*3+1).padStart(2,'0')+'-01',dok=miesiac(od.slice(0,5)+String(q*3+3).padStart(2,'0')+'-01').do,o=zakres(od,dok>dane.dzis?dane.dzis:dok),x=miaryLat(p,o)
    kw.unshift({kwartal:od.slice(0,4)+' K'+(q+1),od:o.od,do:o.do,biegi:x.biegi,udzialTygodni:x.udzialTygodni,naTydzien:x.naTydzien,przerwa:x.przerwa});d=dodaj(od,-1);d=miesiac(d).od}
  const pelny=pokrycie(p,poprzedni),up=B.udzialTygodni!==null&&A.udzialTygodni!==null?B.udzialTygodni-A.udzialTygodni:null
  const tw=[T('obliczenie','regularność policzono dla okresu '+nazwy[0]+' do dnia '+czesc.do+' i dla tej samej części okresu '+nazwy[1]),...(up===null?[]:[T('obliczenie','udział tygodni z biegiem '+(up>0?'wzrósł':up<0?'spadł':'nie zmienił się')+'; najdłuższa przerwa: '+B.przerwa+' dni teraz, '+A.przerwa+' dni wcześniej')]),
    ...(pelny?[]:[T('brak','dziennik zaczyna się '+(p.pierwszy??'później')+': wcześniejszy okres nie jest w nim cały')]),T('brak','tydzień bez zapisu nie musi być tygodniem bez biegania: bieg bez zegarka i bez wpisu nie zostawia śladu')]
  return zloz('lata_regularnosc',{skala},liczby,tw,{wejscie:{skala,teraz:{od:czesc.od,do:czesc.do},wczesniej:{od:poprzedni.od,do:poprzedni.do},odbiorca},stan:pelny&&!liczby.some(l=>l.wartosc===null)?'policzone':'czesciowe',tabela:{kwartaly:kw}})
}

// „Gdzie straciłem najwięcej?”: strata to dystans niewybiegany wobec planu, a bez planu wobec typowego (medianowego) miesiąca okna.
function strata(a,{dane,odbiorca}){
  const skala=a.skala??'ostatnie365';skalaZ({skala});const p=przygotuj(dane,{odbiorca}),o=skala==='ostatnie365'?ostatnie(dane.dzis,365):paraOkresow(skala,dane.dzis).czesc,b=wOkresie(p,o),zr='dziennik i plan One, '+o.od+' – '+o.do
  if(!b.length)return brakDanych('lata_strata','w okresie '+o.od+' – '+o.do+' nie ma biegów')
  const mies=[];for(let d=miesiac(o.od).od;d<=o.do;d=dodaj(miesiac(d).do,1)){const m=miesiac(d),caly=m.od>=o.od&&m.do<=o.do,od=m.od<o.od?o.od:m.od,dok=m.do>o.do?o.do:m.do,x=p.biegi.filter(q=>q.dzien>=od&&q.dzien<=dok),j=p.jednostki.filter(q=>q.data>=od&&q.data<=dok&&q.typ!=='Start')
    mies.push({miesiac:m.nazwa,caly,metry:suma(x.map(q=>q.metry??0)),plan:j.length?suma(j.map(q=>q.cel?.metry??0)):null,niedostepnosc:p.niedostepnosci.some(n=>n.od<=dok&&n.do>=od)})}
  const cale=mies.filter(m=>m.caly),s=[...cale.map(m=>m.metry)].sort((x,y)=>x-y),mediana=s.length?(s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2):null
  const zPlanem=cale.filter(m=>m.plan!==null),wobecPlanu=zPlanem.length?zPlanem.reduce((q,m)=>m.plan-m.metry>q.plan-q.metry?m:q):null,wobecMediany=cale.length?cale.reduce((q,m)=>m.metry<q.metry?m:q):null
  const dn=[...new Set(b.map(x=>x.dzien))].sort(),przerwy=[];for(let i=1;i<dn.length;i++){const k=dni(dn[i-1],dn[i])-1;if(k>PROGI_LAT.przerwa)przerwy.push({od:dodaj(dn[i-1],1),do:dodaj(dn[i],-1),dni:k})}
  if(dni(dn.at(-1),o.do)>PROGI_LAT.przerwa)przerwy.push({od:dodaj(dn.at(-1),1),do:o.do,dni:dni(dn.at(-1),o.do)});przerwy.sort((x,y)=>y.dni-x.dni||(x.od<y.od?-1:1))
  const liczby=[N('typowy miesiąc: dystans',mediana,'m','mediana dystansów pełnych miesięcy okresu',zr,mediana===null?'w okresie nie ma pełnego miesiąca':undefined),
    ...(wobecPlanu?[N('największy niedobór wobec planu: dystans wykonany',wobecPlanu.metry,'m','miesiąc o największej różnicy plan − wykonanie: '+wobecPlanu.miesiac,zr),N('największy niedobór wobec planu: dystans planu',wobecPlanu.plan,'m','suma celów jednostek planu w miesiącu '+wobecPlanu.miesiac,zr),N('największy niedobór wobec planu',wobecPlanu.plan-wobecPlanu.metry,'m','dystans planu − dystans wykonany w miesiącu '+wobecPlanu.miesiac,zr)]:[]),
    ...(wobecMediany&&mediana!==null?[N('najsłabszy miesiąc: dystans',wobecMediany.metry,'m','pełny miesiąc o najmniejszym dystansie: '+wobecMediany.miesiac,zr),N('najsłabszy miesiąc wobec typowego',mediana-wobecMediany.metry,'m','mediana miesięcy − dystans miesiąca '+wobecMediany.miesiac,zr)]:[]),
    N('przerwy dłuższe niż 14 dni',przerwy.length,'szt.','ciągi kolejnych dni bez biegu dłuższe niż 14 dni',zr),...(przerwy[0]?[N('najdłuższa przerwa',przerwy[0].dni,'dni','najdłuższy ciąg dni bez biegu',zr,przerwy[0].dni+' dni')]:[]),N('dni w przerwach dłuższych niż 14 dni',suma(przerwy.map(x=>x.dni)),'dni','suma dni wszystkich takich przerw',zr,suma(przerwy.map(x=>x.dni))+' dni')]
  const wNied=m=>m?.niedostepnosc?T('fakt','w miesiącu '+m.miesiac+' jest zgłoszona niedostępność'):m?T('brak','przyczyny słabszego miesiąca '+m.miesiac+' nie ma w danych'):null
  const tw=[T('obliczenie','stratę policzono jako dystans niewybiegany wobec planu, a bez planu wobec typowego miesiąca; okres: '+o.od+' – '+o.do),...(wobecPlanu?[T('obliczenie','największy niedobór wobec planu: '+wobecPlanu.miesiac)]:[T('brak','osoba nie ma planu w pełnych miesiącach okresu: nie ma z czym porównać wykonania')]),
    ...(wobecMediany&&mediana!==null?[T('obliczenie','miesiąc o najmniejszym dystansie: '+wobecMediany.miesiac)]:[]),...(przerwy[0]?[T('fakt','najdłuższa przerwa w zapisach: '+przerwy[0].od+' – '+przerwy[0].do)]:[T('fakt','w okresie nie ma przerwy dłuższej niż 14 dni')]),
    ...[...new Set([wobecPlanu,wobecMediany].filter(Boolean))].map(wNied).filter(Boolean),T('brak','ile osoba straciła formy albo wyniku, tego z dziennika nie da się policzyć: moduł liczy tylko dystans i dni')]
  return zloz('lata_strata',{skala},liczby,tw,{wejscie:{skala,od:o.od,do:o.do,odbiorca},tabela:{miesiace:mies,przerwy:przerwy.slice(0,5)}})
}

// „Dlaczego ostatnio biegam wolniej?”: najpierw czy to prawda w danych, potem co się jeszcze zmieniło. Współwystępowanie jest hipotezą, nie przyczyną.
function wolniej(a,{dane,odbiorca}){
  const ile=a.dni??PROGI_LAT.ostatnieDni;if(!Number.isInteger(ile)||ile<7||ile>180){const e=new Error('dni: liczba całkowita od 7 do 180');e.stan='błąd wywołania';e.co='dni';throw e}
  const p=przygotuj(dane,{odbiorca}),ob=ostatnie(dane.dzis,ile),oa=zakres(dodaj(ob.od,-ile),dodaj(ob.od,-1)),or=zakres(dodaj(ob.od,-364),dodaj(ob.do,-364)),B=miaryLat(p,ob),A=miaryLat(p,oa),R=miaryLat(p,or),zb='dziennik One, '+ob.od+' – '+ob.do,za='dziennik One, '+oa.od+' – '+oa.do,zrr='dziennik One, '+or.od+' – '+or.do
  if(!B.biegi)return brakDanych('lata_wolniej','w ostatnich '+ile+' dniach nie ma biegów: nie ma czego porównać')
  const dosc=B.spokojnych>=PROGI_LAT.spokojnych&&A.spokojnych>=PROGI_LAT.spokojnych
  if(!dosc)return brakDanych('lata_wolniej','za mało biegów spokojnych z dystansem i czasem: w ostatnich '+ile+' dniach jest '+B.spokojnych+', w poprzednich '+A.spokojnych+', a trzeba po '+PROGI_LAT.spokojnych+'. Tempo wszystkich biegów razem zależy od tego, co było w planie, więc moduł go tu nie porównuje',{wejscie:{dni:ile}})
  const d=B.tempoSpokojnych-A.tempoSpokojnych,kier=d>=PROGI_LAT.tempo?'wolniej':d<=-PROGI_LAT.tempo?'szybciej':'bez wyraźnej zmiany',liczby=[N('teraz: tempo biegów spokojnych',B.tempoSpokojnych,'s/km','suma czasu ÷ suma dystansu biegów spokojnych (czas ruchu, a bez niego całkowity; bez bieżni)',zb),N('wcześniej: tempo biegów spokojnych',A.tempoSpokojnych,'s/km','suma czasu ÷ suma dystansu biegów spokojnych',za),
    {...N('zmiana tempa biegów spokojnych',d,'s/km','teraz − wcześniej; dodatnia: wolniej',zb),zapis:roznicaZ('s/km',d)},...(R.spokojnych>=PROGI_LAT.spokojnych?[N('rok wcześniej: tempo biegów spokojnych',R.tempoSpokojnych,'s/km','te same dni tygodnia 52 tygodnie wcześniej',zrr),{...N('zmiana wobec roku wcześniej',B.tempoSpokojnych-R.tempoSpokojnych,'s/km','teraz − rok wcześniej; dodatnia: wolniej',zb),zapis:roznicaZ('s/km',B.tempoSpokojnych-R.tempoSpokojnych)}]:[])]
  const tw=[T('obliczenie','biegi spokojne z ostatnich '+ile+' dni wobec poprzednich '+ile+': '+kier+' (próg zmiany: 3 s/km)')],para=(n,k,j,pod,brak)=>{liczby.push(N('teraz: '+n,B[k],j,pod,zb,B[k]===null?brak:j==='szt.'?lp(B[k],1):j==='%'?undefined:j==='m'?undefined:lp(B[k],1)+' '+j),N('wcześniej: '+n,A[k],j,pod,za,A[k]===null?brak:j==='szt.'?lp(A[k],1):j==='%'?undefined:j==='m'?undefined:lp(A[k],1)+' '+j));return B[k]!==null&&A[k]!==null?B[k]-A[k]:null}
  const dT=para('temperatura biegów','temperatura','°C','średnia temperatura z zapisów biegów','zapisy bez temperatury'),dP=para('podejścia na kilometr','podejsciaNaKm','m/km','suma podejść ÷ suma dystansu biegów z wysokością','zapisy bez wysokości'),dH=para('tętno biegów spokojnych','tetnoSpokojnych','ud./min','średnia tętna biegów spokojnych ważona czasem','biegi spokojne bez pomiaru tętna')
  const dM=para('dystans na tydzień','metryNaTydzien','m','dystans okresu ÷ dni okresu × 7',''),dS=para('średni dystans biegu','sredniBieg','m','dystans ÷ liczba biegów z dystansem','biegi bez dystansu'),dBz=para('udział biegów na bieżni','udzialBiezni','%','biegi na bieżni mechanicznej ÷ wszystkie biegi','')
  if(kier!=='wolniej')tw.push(T('obliczenie','dane nie potwierdzają, że biegi spokojne są wolniejsze: różnica to '+roznicaZ('s/km',d)))
  else{
    const h=[];if(dT!==null&&dT>PROGI_LAT.temperatura)h.push('było cieplej o '+lp(r1(dT),1)+'°C');if(dP!==null&&dP>PROGI_LAT.podejscia)h.push('było więcej podejść: o '+lp(r1(dP),1)+' m/km');if(dM!==null&&A.metryNaTydzien>0&&dM/A.metryNaTydzien*100>PROGI_LAT.objetosc)h.push('dystans na tydzień wzrósł o więcej niż 20%')
    if(dS!==null&&A.sredniBieg>0&&dS/A.sredniBieg*100>PROGI_LAT.objetosc)h.push('biegi są dłuższe o więcej niż 20%');if(dBz!==null&&Math.abs(dBz)>20)h.push('zmienił się udział biegów na bieżni');if(B.dostawcy!==A.dostawcy)h.push('zmieniło się urządzenie albo źródło zapisów ('+A.dostawcy+' → '+B.dostawcy+')')
    const przerwa=miaryLat(p,zakres(oa.od,ob.do)).przerwa;if(przerwa>PROGI_LAT.przerwa)h.push('w porównywanym czasie jest przerwa w bieganiu: '+przerwa+' dni')
    if(dH!==null&&dH<=-PROGI_LAT.tetno)h.push('tętno biegów spokojnych jest niższe o '+lp(r1(-dH),1)+' ud./min, czyli biegi mogły być po prostu lżejsze')
    for(const x of h)tw.push(T('hipoteza','możliwe wyjaśnienie: '+x+'; to współwystępuje ze zmianą tempa, ale dane nie dowodzą przyczyny'))
    if(!h.length)tw.push(T('brak','w danych nie ma różnicy, która tłumaczyłaby wolniejsze tempo: temperatura, podejścia, objętość, długość biegów i urządzenie są podobne albo nieznane'))
    if(dH!==null&&dH>=PROGI_LAT.tetno)tw.push(T('obliczenie','tętno biegów spokojnych jest wyższe o '+lp(r1(dH),1)+' ud./min przy wolniejszym tempie'))
  }
  for(const [x,n] of [[dT,'temperatury'],[dP,'podejść'],[dH,'tętna']])if(x===null)tw.push(T('brak','nie da się porównać '+n+': brakuje pomiaru w jednym z okresów'))
  tw.push(T('brak','samopoczucia, snu, wiatru i nawierzchni nie ma w danych; moduł nie ocenia zdrowia'))
  return zloz('lata_wolniej',{dni:ile},liczby,tw,{wejscie:{dni:ile,teraz:{od:ob.od,do:ob.do},wczesniej:{od:oa.od,do:oa.do},odbiorca},kierunek:kier,werdykt:'biegi spokojne: '+kier,zalozenia:['próg zmiany tempa 3 s/km i progi różnic warunków (5°C, 5 m/km, 20%) są umową modułu']})
}

const tenSamBieg=(a,b)=>a.nazwa&&b.nazwa&&a.nazwa.replace(/\d+/g,'').trim().toLowerCase()===b.nazwa.replace(/\d+/g,'').trim().toLowerCase()
// „Czy poprawiłem rekord, czy tylko wynik na podobnej trasie?”
function rekord(a,{dane,odbiorca}){
  if(a.start!==undefined&&!dataOk(a.start)){const e=new Error('start: data musi mieć postać RRRR-MM-DD i istnieć w kalendarzu');e.stan='błąd wywołania';e.co='start';throw e}
  const p=przygotuj(dane,{odbiorca}),st=p.biegi.filter(b=>b.start&&b.metry&&b.czas&&!b.luzno);if(!st.length)return brakDanych('lata_rekord','w dzienniku nie ma wiarygodnego startu z dystansem i czasem')
  const S=a.start?st.find(x=>x.dzien===a.start):st.at(-1);if(!S)return brakDanych('lata_rekord','nie ma startu z dnia '+a.start+'; starty: '+st.map(x=>x.dzien).join(', '))
  const D=Object.entries(DYSTANSE_REKORDOW).find(([,m])=>S.metry>=Math.floor(m)&&S.metry<=m*1.02),zs='dziennik One: start '+S.dzien,wcz=st.filter(x=>x.dzien<S.dzien),liczby=[N('start: czas',S.czas,'s','czas całkowity z zapisu',zs),N('start: dystans zmierzony',S.metry,'m','dystans z zapisu',zs)],tw=[]
  const naTrasie=wcz.filter(x=>tenSamBieg(x,S)&&Math.abs(x.metry-S.metry)<=S.metry*.02),innyDystans=wcz.filter(x=>tenSamBieg(x,S)&&Math.abs(x.metry-S.metry)>S.metry*.02).length,najT=naTrasie.reduce((q,x)=>!q||x.czas<q.czas?x:q,null)
  let werdykt='bez porównania',poprz=null
  if(!D){tw.push(T('fakt','start ma '+dystansSlowem(S.metry)+': to nie jest dystans z listy rekordów (5 km, 10 km, półmaraton, maraton liczą się od pełnego dystansu do 2% ponad)'));werdykt=najT?(S.czas<najT.czas?'najlepszy wynik na tej trasie, poza listą rekordów':'bez poprawy na tej trasie'):'poza listą rekordów'}
  else{
    const [nazwa,m]=D,naD=wcz.filter(x=>x.metry>=Math.floor(m)&&x.metry<=m*1.02),naj=l=>l.reduce((q,x)=>!q||x.czas<q.czas?x:q,null),zyc=naj(naD),rok=naj(naD.filter(x=>x.dzien.slice(0,4)===S.dzien.slice(0,4))),sez=naj(naD.filter(x=>sezonSportowy(x.dzien).nazwa===sezonSportowy(S.dzien).nazwa))
    poprz=zyc
    if(zyc){liczby.push(N('poprzedni najlepszy start na '+nazwa+': czas',zyc.czas,'s','najkrótszy czas wśród wcześniejszych startów na dystansie','dziennik One: start '+zyc.dzien),{...N('różnica wobec poprzedniego najlepszego',S.czas-zyc.czas,'s','start − poprzedni najlepszy; ujemna: szybciej',zs),zapis:znak(S.czas-zyc.czas,czasSlowem)})}
    if(rok&&rok!==zyc)liczby.push(N('najlepszy wcześniejszy start roku na '+nazwa+': czas',rok.czas,'s','najkrótszy czas wśród wcześniejszych startów tego roku kalendarzowego','dziennik One: start '+rok.dzien))
    if(sez&&sez!==zyc&&sez!==rok)liczby.push(N('najlepszy wcześniejszy start sezonu na '+nazwa+': czas',sez.czas,'s','najkrótszy czas wśród wcześniejszych startów tego sezonu (od 1 listopada)','dziennik One: start '+sez.dzien))
    const zycR=!zyc||S.czas<zyc.czas,rokR=!rok||S.czas<rok.czas,sezR=!sez||S.czas<sez.czas
    werdykt=!zyc?'pierwszy start na dystansie w dzienniku':zycR?'rekord życiowy w dzienniku':rokR?'najlepszy start roku, nie rekord życiowy':sezR?'najlepszy start sezonu, nie rekord życiowy':'bez rekordu'
    tw.push(T(zyc?'obliczenie':'fakt',!zyc?'to pierwszy start na '+nazwa+' w dzienniku: nie ma wcześniejszego wyniku do pobicia':zycR?'start jest szybszy od wszystkich wcześniejszych startów na '+nazwa+' w dzienniku':'start nie jest szybszy od najlepszego wcześniejszego startu na '+nazwa+(rokR?', ale jest najlepszy w roku '+S.dzien.slice(0,4):sezR?', ale jest najlepszy w sezonie '+sezonSportowy(S.dzien).nazwa:'')))
    const tr=p.biegi.filter(x=>!x.start&&!x.bieznia&&x.metry>=Math.floor(m)&&x.metry<=m*1.02&&x.czas&&x.czas<S.czas&&x.dzien<=S.dzien).length;if(tr)tw.push(T('fakt','w dzienniku są treningi na '+nazwa+' szybsze od tego startu: '+tr+'; trening nie jest rekordem ze startu'))
    tw.push(T('brak','rekord dotyczy wyników zapisanych w dzienniku One; starty sprzed dziennika i oficjalne czasy organizatora nie są tu znane'))
  }
  if(najT){liczby.push(N('najlepszy wcześniejszy wynik na tej trasie: czas',najT.czas,'s','najkrótszy czas wśród wcześniejszych startów o tej samej nazwie','dziennik One: start '+najT.dzien),{...N('różnica wobec najlepszego na tej trasie',S.czas-najT.czas,'s','start − najlepszy wcześniejszy na tej trasie; ujemna: szybciej',zs),zapis:znak(S.czas-najT.czas,czasSlowem)})
    tw.push(T('obliczenie','na trasie o tej samej nazwie („'+S.nazwa.replace(/\s*\d+/g,'')+'”) start jest '+(S.czas<najT.czas?'szybszy od najlepszego wcześniejszego':S.czas>najT.czas?'wolniejszy od najlepszego wcześniejszego':'równy najlepszemu wcześniejszemu')))}
  else tw.push(T('brak',innyDystans?'wcześniejsze starty o tej samej nazwie miały inny dystans zmierzony (różnica ponad 2%): nie są porównywalne jako ta sama trasa':S.nazwa?'w dzienniku nie ma wcześniejszego startu o tej samej nazwie: nie wiadomo, czy to ta sama trasa co przy innych wynikach':'start nie ma nazwy: nie da się wskazać wcześniejszych wyników z tej samej trasy'))
  const wobec=poprz??najT;if(wobec){const r=porownanieStartow(wobec,S);if(r.roznice.length)tw.push(T('hipoteza','możliwe, że część różnicy to warunki: między startami różni się '+r.roznice.join(', ')+'; dane nie pozwalają rozdzielić formy od warunków'));if(r.nieznane.length)tw.push(T('brak','nie da się porównać: '+r.nieznane.join(', ')+' (brak pomiaru w jednym ze startów)'))
    if(!r.roznice.length&&!r.nieznane.length)tw.push(T('obliczenie','warunki obu startów są porównywalne w zakresie danych (dystans zmierzony, podejścia, temperatura, teren)'));if(poprz&&!tenSamBieg(poprz,S))tw.push(T('fakt','poprzedni najlepszy start miał inną nazwę: to mogła być inna trasa'))}
  return zloz('lata_rekord',a,liczby,tw,{wejscie:{start:S.dzien,nazwa:S.nazwa,dystans:D?.[0]??null,odbiorca},werdykt,zalozenia:['dystans z listy rekordów liczy się od pełnego dystansu w całych metrach do 2% ponad (reguła One)','ta sama trasa to start o tej samej nazwie bez roku i z dystansem zmierzonym różnym najwyżej o 2%: moduł nie porównuje śladów GPS']})
}

// „Czy robię postępy?”: trzy niezależne sygnały; gdy się nie zgadzają, moduł to mówi i nie wydaje werdyktu.
function postep(a,{dane,odbiorca}){
  const p=przygotuj(dane,{odbiorca}),o1=ostatnie(dane.dzis,365),o0=zakres(dodaj(o1.od,-365),dodaj(o1.od,-1)),b90=ostatnie(dane.dzis,90),a90=zakres(dodaj(b90.od,-364),dodaj(b90.do,-364))
  if(!wOkresie(p,o1).length)return brakDanych('lata_postep','w ostatnich 365 dniach nie ma biegów')
  const liczby=[],tw=[],syg=[],z1='dziennik One, '+o1.od+' – '+o1.do,z0='dziennik One, '+o0.od+' – '+o0.do,r1o=najlepszeOkresu(dane,o1,{odbiorca}),r0o=najlepszeOkresu(dane,zakres('1900-01-01',o0.do),{odbiorca}),lepsze=[],gorsze=[]
  for(const d of Object.keys(DYSTANSE_REKORDOW)){const x=r1o[d].zawody,y=r0o[d].zawody;if(x&&y){liczby.push(N('ostatnie 365 dni: najlepszy start '+d,x.czas,'s','najkrótszy czas startu na dystansie',z1),N('wcześniej: najlepszy start '+d,y.czas,'s','najkrótszy czas startu na dystansie przed tym okresem','dziennik One do '+o0.do),{...N('różnica: najlepszy start '+d,x.czas-y.czas,'s','ostatnie 365 dni − wcześniej; ujemna: szybciej',z1),zapis:znak(x.czas-y.czas,czasSlowem)});(x.czas<y.czas?lepsze:gorsze).push(d)}}
  if(lepsze.length||gorsze.length){syg.push(lepsze.length&&!gorsze.length?1:gorsze.length&&!lepsze.length?-1:0);tw.push(T('fakt','starty z ostatnich 365 dni wobec wcześniejszych: szybciej na '+(lepsze.join(', ')||'żadnym dystansie')+'; nie szybciej na '+(gorsze.join(', ')||'żadnym')))}
  else tw.push(T('brak','nie ma startów na tym samym dystansie w ostatnich 365 dniach i wcześniej: wyników nie da się porównać'))
  const B=miaryLat(p,b90),A=miaryLat(p,a90)
  if(B.spokojnych>=PROGI_LAT.spokojnych&&A.spokojnych>=PROGI_LAT.spokojnych){const d=B.tempoSpokojnych-A.tempoSpokojnych,dh=B.tetnoSpokojnych!==null&&A.tetnoSpokojnych!==null?B.tetnoSpokojnych-A.tetnoSpokojnych:null
    liczby.push(N('ostatnie 90 dni: tempo biegów spokojnych',B.tempoSpokojnych,'s/km','suma czasu ÷ suma dystansu biegów spokojnych','dziennik One, '+b90.od+' – '+b90.do),N('rok wcześniej: tempo biegów spokojnych',A.tempoSpokojnych,'s/km','te same 90 dni przesunięte o 52 tygodnie','dziennik One, '+a90.od+' – '+a90.do),{...N('zmiana tempa biegów spokojnych',d,'s/km','ostatnie 90 dni − rok wcześniej; ujemna: szybciej',z1),zapis:roznicaZ('s/km',d)})
    if(dh!==null)liczby.push({...N('zmiana tętna biegów spokojnych',dh,'ud./min','ostatnie 90 dni − rok wcześniej',z1),zapis:znak(r1(dh),v=>lp(v,1))+' ud./min'})
    const s=d<=-PROGI_LAT.tempo&&(dh===null||dh<PROGI_LAT.tetno)?1:d>=PROGI_LAT.tempo&&(dh===null||dh>-PROGI_LAT.tetno)?-1:0;syg.push(s)
    tw.push(T('obliczenie','biegi spokojne z ostatnich 90 dni wobec tych samych dni rok wcześniej: '+(d<=-PROGI_LAT.tempo?'szybciej':d>=PROGI_LAT.tempo?'wolniej':'bez wyraźnej zmiany')+(dh===null?'':', tętno '+(dh>=PROGI_LAT.tetno?'wyższe':dh<=-PROGI_LAT.tetno?'niższe':'podobne'))))
    if(dh===null)tw.push(T('brak','nie ma tętna biegów spokojnych w obu okresach: szybsze tempo mogło kosztować więcej wysiłku, tego nie widać'))
  }else tw.push(T('brak','za mało biegów spokojnych w ostatnich 90 dniach albo rok wcześniej (trzeba po '+PROGI_LAT.spokojnych+'): tempa nie da się porównać'))
  const M1=miaryLat(p,o1),M0=miaryLat(p,o0);liczby.push(N('ostatnie 365 dni: dystans',M1.metry,'m','suma dystansów biegów wiarygodnych',z1),N('poprzednie 365 dni: dystans',M0.biegi?M0.metry:null,'m','suma dystansów biegów wiarygodnych',z0,M0.biegi?undefined:'w poprzednich 365 dniach nie ma biegów'))
  if(M0.biegi){const d=M1.metry-M0.metry;liczby.push({...N('zmiana dystansu',d,'m','ostatnie 365 dni − poprzednie 365 dni',z1),zapis:znak(d,dystansSlowem)});tw.push(T('obliczenie','dystans z ostatnich 365 dni jest '+(d>0?'większy':d<0?'mniejszy':'taki sam')+' niż z poprzednich 365; sam dystans nie jest miarą postępu'))}
  else tw.push(T('brak','dziennik nie obejmuje poprzednich 365 dni: nie ma z czym porównać dystansu'))
  const plus=syg.filter(x=>x>0).length,minus=syg.filter(x=>x<0).length,werdykt=!syg.length?'brak sygnałów do porównania':plus&&!minus?'sygnały wskazują postęp':minus&&!plus?'sygnały nie wskazują postępu':plus&&minus?'sygnały są rozbieżne':'bez wyraźnej zmiany'
  tw.push(T('obliczenie','podsumowanie sygnałów (wyniki startów, tempo biegów spokojnych): '+werdykt));tw.push(T('brak','postęp w sensie celu osoby (np. konkretny czas albo ukończenie biegu) wymaga celu, którego One nie przechowuje'))
  return zloz('lata_postep',a,liczby,tw,{wejscie:{odbiorca},werdykt,zalozenia:['porównanie z tymi samymi dniami rok wcześniej ogranicza wpływ pory roku, ale go nie usuwa','wyniki startów zależą też od trasy i pogody (narzędzia sezon_starty i lata_rekord)']})
}
// Okres nazwany słowami („zeszły rok”, „ten sezon”, „ostatnie 90 dni”) → argument okres narzędzia okres_podsumowanie. null: nie rozpoznano.
export function okresLatZeSlow(tekst,dzis){
  const t=String(tekst).toLowerCase(),rok=+dzis.slice(0,4),po=/zeszł|poprzedni|ubiegł|ostatni(m|ego)? (rok|sezon)/.test(t),n=/ostatni\w* (\d+) dni/.exec(t),r=/\b(20\d\d)\b/.exec(t)
  if(n)return {rodzaj:'ostatnie',dni:+n[1]}
  if(/dwana\w+ miesi|ostatni\w* rok\b|365/.test(t)&&!/zeszł|poprzedni|ubiegł/.test(t))return {rodzaj:'ostatnie',dni:365}
  if(/kwarta|trzy miesi/.test(t))return {rodzaj:'ostatnie',dni:90}
  if(/sezon/.test(t))return {rodzaj:'sezon',dzien:po?dodaj(sezonSportowy(dzis).od,-1):dzis}
  if(/tydzie|tygod/.test(t))return {rodzaj:'tydzien',dzien:po?dodaj(tydzienISO(dzis).od,-1):dzis}
  if(/miesi/.test(t))return {rodzaj:'miesiac',dzien:po?dodaj(miesiac(dzis).od,-1):dzis}
  if(r)return {rodzaj:'rok',rok:+r[1]}
  if(/\brok|roku/.test(t))return {rodzaj:'rok',rok:po?rok-1:rok}
  return null
}
export const skalaZeSlow=t=>/sezon/.test(String(t).toLowerCase())?'sezon':/365|dwana\w+ miesi|ostatni\w* rok\b/.test(String(t).toLowerCase())?'ostatnie365':/\brok|roku|lat/.test(String(t).toLowerCase())?'rok':null
// Rodzaje twierdzeń dla wyników starszych narzędzi, które pola twierdzenia nie mają: liczba przepisana z zapisu to fakt, policzona to obliczenie,
// szacunek z przedziałem to obliczenie z niepewnością (nie fakt), brak liczby i pole nieWiadomo to brak informacji. Hipotez starsze narzędzia nie stawiają.
export function twierdzeniaWyniku(w){
  if(w?.twierdzenia)return w.twierdzenia
  const l=(w?.liczby??[]).map(x=>x.wartosc===null?T('brak',x.nazwa+': '+(x.niepewnosc?.opis??'brak pomiaru')):T(/z zapisu|z planu|podan[aey] przez/.test(x.podstawa??'')&&(x.niepewnosc?.stan??'brak')==='brak'?'fakt':'obliczenie',x.nazwa+': '+x.zapis+(x.niepewnosc?.zapis?' (szacunek, przedział '+x.niepewnosc.zapis+')':'')))
  return [...l,...(w?.hipotezy??[]).map(x=>T('hipoteza',x)),...(w?.nieWiadomo??[]).map(x=>T('brak',x)),...(w?.pytanie&&!['policzone','czesciowe','sprzeczne'].includes(w.stan)?[T('brak',w.pytanie.opis)]:[])]
}
// Wybór twierdzeń do krótszej odpowiedzi: hipoteza nigdy nie wypada przed obliczeniem, które ją poprzedza, a brak informacji nie znika pierwszy.
export function wybierzTwierdzenia(tw,n){
  if(!tw?.length||tw.length<=n)return tw??[]
  const kol=[...tw.filter(t=>t.rodzaj==='hipoteza'),tw.find(t=>t.rodzaj==='obliczenie'),tw.find(t=>t.rodzaj==='brak'),...tw.filter(t=>t.rodzaj==='fakt'),...tw].filter(Boolean),w=new Set
  for(const t of kol){if(w.size>=n)break;w.add(t)}
  return tw.filter(t=>w.has(t))
}
const DZIEN={type:'string',pattern:'^\\d{4}-\\d{2}-\\d{2}$'},S=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false}),SKALA={enum:SKALE}
export const KOD_LAT={okres_podsumowanie:okresPodsumowanie,lata_porownanie:porownanie,lata_regularnosc:regularnosc,lata_strata:strata,lata_wolniej:wolniej,lata_rekord:rekord,lata_postep:postep}
export const NARZEDZIA_LAT=[
  {nazwa:'okres_podsumowanie',dane:true,opis:'Podsumowanie okresu: rok kalendarzowy, sezon od 1 listopada, tydzień ISO, miesiąc, ostatnie N dni albo daty. Mówi też, co dopisano i poprawiono po zamknięciu okresu. Bez okresu: bieżący rok.',
    wejscie:S({okres:S({rodzaj:{enum:['rok','sezon','tydzien','miesiac','ostatnie']},rok:{type:'integer',minimum:1900,maximum:2200},dzien:DZIEN,dni:{type:'integer',minimum:1,maximum:1100},od:DZIEN,do:DZIEN})})},
  {nazwa:'lata_porownanie',dane:true,opis:'Rok do roku albo sezon do sezonu: ten okres do dziś wobec tej samej części poprzedniego. Dystans, biegi, regularność, starty, najlepsze wyniki. Podaje miary; nie ocenia, czy rok był „lepszy”.',wejscie:S({skala:SKALA})},
  {nazwa:'lata_regularnosc',dane:true,opis:'Jak zmieniła się regularność: udział tygodni z biegiem, biegi na tydzień, najdłuższa przerwa, zmienność tygodni — teraz i w poprzednim okresie, oraz kwartał po kwartale.',wejscie:S({skala:SKALA})},
  {nazwa:'lata_strata',dane:true,opis:'Gdzie ubyło najwięcej: miesiąc o największym niedoborze wobec planu, najsłabszy miesiąc wobec typowego i najdłuższe przerwy z datami. Liczy dystans i dni, nie formę.',wejscie:S({skala:SKALA})},
  {nazwa:'lata_wolniej',dane:true,opis:'Czy biegi spokojne są ostatnio wolniejsze i co jeszcze się zmieniło (temperatura, podejścia, objętość, długość biegów, urządzenie, tętno). Zmiany współwystępujące są hipotezami, nie przyczyną.',wejscie:S({dni:{type:'integer',minimum:7,maximum:180}})},
  {nazwa:'lata_rekord',dane:true,opis:'Czy start jest rekordem życiowym, roku albo sezonu w dzienniku, czy tylko najlepszym wynikiem na tej samej trasie, i czy warunki były porównywalne. Bez daty: ostatni start.',wejscie:S({start:DZIEN})},
  {nazwa:'lata_postep',dane:true,opis:'Czy widać postępy: wyniki startów z ostatnich 365 dni wobec wcześniejszych, tempo i tętno biegów spokojnych wobec tych samych dni rok wcześniej, dystans. Gdy sygnały są rozbieżne, mówi to wprost.',wejscie:S({})}]
export const narzedziaLat=()=>NARZEDZIA_LAT.map(f=>({name:f.nazwa,description:f.opis+' Wymaga dziennika albo planu osoby.',input_schema:f.wejscie}))
export const kontraktLat=()=>({kontrakt:KONTRAKT_LAT,rodzajeTwierdzen:RODZAJE_TWIERDZEN,progi:PROGI_LAT,narzedzia:narzedziaLat(),
  pola:{twierdzenia:'[{rodzaj: fakt|obliczenie|hipoteza|brak, tresc}] w kolejności, w jakiej należy je mówić',hipotezy:'treści twierdzeń rodzaju hipoteza (do pakietu: pole h)',nieWiadomo:'treści twierdzeń rodzaju brak (do pakietu: pole n)',werdykt:'krótka etykieta wyniku tam, gdzie narzędzie ją ma (lata_rekord, lata_postep)'},
  zasady:['hipotezy nie wolno powiedzieć jako faktu: zawsze „możliwe”, „współwystępuje”, „dane tego nie dowodzą”','braku informacji nie wolno wypełniać domysłem','moduł nie ocenia, czy rok był lepszy, i nie mówi o zdrowiu','obliczenie zawsze ma jawny okres i definicję w polu podstawa liczby']})
