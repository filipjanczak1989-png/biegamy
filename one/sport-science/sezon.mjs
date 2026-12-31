// Analiza sezonu (Sports Brain III): progresja i regularność, przygotowania do kolejnych startów, wynik a warunki, odchylenia od planu
// z przyczynami wyłącznie z danych, zmiana między okresami, „co by było gdyby” i wiarygodność zapisów.
// Moduł niczego nie ocenia i niczego nie zaleca: liczy, nazywa to, co w danych współwystępuje, i mówi, czego w danych nie ma.
// Definicje są tu jawne, bo niezależny wzorzec (odbior/wzorzec-sb3.py) liczy je drugi raz z samego opisu:
//   okno sezonu      od poniedziałku tygodnia, w którym wypada dzień o 357 dni wcześniejszy niż dziś, do dziś; tygodnie od poniedziałku do niedzieli
//   bieg wiarygodny  zapis aktywny (dziennik.mjs), grupa bieg, bez wykluczeń twardych (niżej), w oknie
//   przygotowanie    84 dni przed startem; tydzień k (1…12) to dni od 7k do 7k−6 przed startem
//   schodzenie       średnia tygodni 1–2 ÷ średnia trzech największych tygodni 3–12
//   przerwa          dni bez biegu między ostatnim biegiem przed jednostką a pierwszym po niej (albo jutrem, gdy później nie ma biegu); przerwa dłuższa niż 14 dni jest opisem danych, nie przyczyną
//   realizacja       jednostka z biegiem wiarygodnym tego dnia: do 70% celu włącznie częściowo, od 130% ponad plan (wartość dokładna, por. XIX-02)
import {aktywne,srodowisko,dodaj,dni} from './dziennik.mjs'
import {L,pusta,watekZ} from './kalkulator.mjs'
import {dystansSlowem,czasSlowem} from './jednostki.mjs'
export const KONTRAKT_SEZONU='biegamy-analiza-sezonu-v1'
export const PROGI_SEZONU={przerwa:14,tempoOd:120,tempoSprint:90,sprintDo:400,tempoDo:1200,tetnoOd:30,tetnoDo:230,podejsciaNaKm:300,opoznienie:172800000,blok:84,spokojnychMin:8,spokojnychDni:56,dystans:.01,podejscia:5,temperatura:5,tenSamDystans:.02,czesciowo:70,ponad:130}
export const JAKOSC=new Set(['Tempo','Interwały','Rytmy','Podbiegi','Progresja']),lp=(n,m=1)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m}),suma=l=>l.reduce((a,b)=>a+b,0),srednia=l=>l.length?suma(l)/l.length:null
const poniedzialek=d=>dodaj(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7))
export const oknoSezonu=dzis=>({od:poniedzialek(dodaj(dzis,-357)),do:dzis})
export const N=(nazwa,v,j,podstawa,zrodlo,zapis)=>v===null||v===undefined||!Number.isFinite(v)?{nazwa,wartosc:null,jednostka:j,zapis:null,zrodlo,podstawa,niepewnosc:{stan:'brak liczby',opis:zapis??'brak danych'}}:{...L(nazwa,v,j,podstawa,{zrodlo}),...(zapis?{zapis}:j==='m'?{zapis:dystansSlowem(Math.round(v))}:{})}
export const znak=(v,t)=>(v>0?'+':v<0?'−':'')+t(Math.abs(v))

// ── Wiarygodność zapisów ──
// Wykluczenie twarde: zapis nie wchodzi do żadnej analizy. Oznaczenie miękkie: zapis zostaje, a pomiar, którego dotyczy, jest pomijany albo opisany.
export const FLAGI={tempo:{twarda:true,opis:'tempo poza zakresem biegu'},ruch:{twarda:true,opis:'czas ruchu dłuższy od czasu całkowitego'},zero:{twarda:true,opis:'zerowy albo ujemny dystans lub czas'},naklad:{twarda:true,opis:'zapis nakłada się w czasie na wcześniejszy zapis z tego samego urządzenia'},
  tetno:{twarda:false,opis:'tętno poza zakresem 30–230: pomiar tętna pominięty'},podejscia:{twarda:false,opis:'ponad 300 m podejść na kilometr: przewyższenie pominięte'},reczny:{twarda:false,opis:'wpis ręczny: bez śladu GPS'},opozniony:{twarda:false,opis:'wpis dopisany co najmniej dwie doby po biegu'},bezDystansu:{twarda:false,opis:'bieg bez dystansu'}}
function flagi(w,poprzedni){
  const f=[],m=w.metry,c=w.czas
  if((m!==null&&m!==undefined&&m<=0)||(c!==null&&c!==undefined&&c<=0))f.push('zero')
  else{
    if(m>0&&c>0){const t=c*1000/m;if(t<(m<=PROGI_SEZONU.sprintDo?PROGI_SEZONU.tempoSprint:PROGI_SEZONU.tempoOd)||t>PROGI_SEZONU.tempoDo)f.push('tempo')}
    if(w.ruch>0&&c>0&&w.ruch>c+1)f.push('ruch')
  }
  if(poprzedni&&Number.isFinite(w.utc)&&w.utc<poprzedni.utc+poprzedni.czas*1000)f.push('naklad')
  const t=w.pomiary?.tetno;if(typeof t==='number'&&(t<PROGI_SEZONU.tetnoOd||t>PROGI_SEZONU.tetnoDo))f.push('tetno')
  const p=w.pomiary?.podejscia;if(typeof p==='number'&&m>0&&p/m*1000>PROGI_SEZONU.podejsciaNaKm)f.push('podejscia')
  if(w.zrodlo==='recznie')f.push('reczny')
  if(Number.isFinite(w.zapisano)&&Number.isFinite(w.utc)&&w.zapisano-w.utc>=PROGI_SEZONU.opoznienie)f.push('opozniony')
  if(m===null||m===undefined)f.push('bezDystansu')
  return f
}
// Jedno przygotowanie danych na osobę: wyniki kolejnych narzędzi biorą je z pamięci podręcznej (ta sama wartość dane, ten sam odbiorca).
const PAMIEC=new WeakMap
export function przygotuj(dane,{odbiorca='wlasciciel'}={}){
  const k=PAMIEC.get(dane)?.[odbiorca];if(k)return k
  const a=aktywne(dane.zapisy??[]),wszystkie=a.wpisy.filter(w=>w.dzien<=dane.dzis),pozaZgoda=odbiorca==='trener'&&dane.historiaUdostepniona!==true?wszystkie.filter(w=>w.sprzedZgody===true):[]
  const widoczne=pozaZgoda.length?wszystkie.filter(w=>w.sprzedZgody!==true):wszystkie,ostatni=new Map,biegi=[],wykluczone=[],oznaczone=[]
  for(const w of widoczne.filter(x=>x.grupa==='bieg'&&srodowisko(x)!=='world')){
    const f=flagi(w,ostatni.get(w.dostawca)),twarde=f.filter(x=>FLAGI[x].twarda)
    if(twarde.length)wykluczone.push({dzien:w.dzien,id:w.dostawca+'/'+w.id,flagi:f})
    else{
      ostatni.set(w.dostawca,w)
      if(f.length)oznaczone.push({dzien:w.dzien,id:w.dostawca+'/'+w.id,flagi:f})
      const p=w.pomiary??{}
      biegi.push({dzien:w.dzien,utc:w.utc,metry:w.metry>0?w.metry:null,czas:w.czas>0?w.czas:null,ruch:w.ruch>0?w.ruch:null,rodzaj:w.rodzaj,start:srodowisko(w)==='zawody',bieznia:srodowisko(w)==='bieżnia',luzno:w.szczegoly?.luzno===true,strefa:w.strefa,dostawca:w.dostawca,nazwa:w.nazwa??null,teren:w.szczegoly?.teren??null,
        tetno:typeof p.tetno==='number'&&!f.includes('tetno')?p.tetno:null,podejscia:typeof p.podejscia==='number'&&!f.includes('podejscia')?p.podejscia:null,temperatura:typeof p.temperatura==='number'?p.temperatura:null,flagi:f})
    }
  }
  const wynik={dzis:dane.dzis,odbiorca,biegi,wykluczone,oznaczone,inne:widoczne.filter(x=>x.grupa!=='bieg'),pozaZgoda:pozaZgoda.length,duplikaty:a.pominiete.duplikaty+a.pominiete.tenSamBieg,
    jednostki:(dane.jednostki??[]).filter(j=>j.data<=dane.dzis),niedostepnosci:dane.niedostepnosci??[],zgloszenia:dane.zgloszenia??[],pierwszy:biegi[0]?.dzien??null}
  PAMIEC.set(dane,{...(PAMIEC.get(dane)??{}),[odbiorca]:wynik})
  return wynik
}
const wOknie=(l,od,dok)=>l.filter(b=>b.dzien>=od&&b.dzien<=dok)
const uwagiDanych=(p,od,dok)=>{
  const w=p.wykluczone.filter(x=>x.dzien>=od&&x.dzien<=dok).length
  return [...(w?['pominięto '+w+' zapisów niewiarygodnych (lista: narzędzie sezon_dane)']:[]),...(p.pozaZgoda?['pominięto '+p.pozaZgoda+' biegów sprzed zgody dla obecnego trenera: nie są pokazywane bez wyboru właściciela (RC XXIV-01)']:[])]
}
const dataOk=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d
const blad=opis=>{const e=new Error(opis);e.stan='błąd wywołania';e.co='okres';return e}
const sprawdzOkres=(od,dok,dzis)=>{if(!dataOk(od)||!dataOk(dok))throw blad('okres: data musi mieć postać RRRR-MM-DD i istnieć w kalendarzu');if(od>dok)throw blad('okres: od jest późniejsze niż do');if(od>dzis)throw blad('okres: zaczyna się po dniu dzisiejszym ('+dzis+'), a analiza dotyczy tego, co już było')}
const okres=(a,dzis)=>{const o=oknoSezonu(dzis),od=a.od??o.od,dok=a.do??o.do;sprawdzOkres(od,dok,dzis);return {od,do:dok>dzis?dzis:dok}}
export const tempoSpokojne=b=>b.rodzaj==='Spokojny'&&b.metry&&b.czas&&!b.bieznia?(b.ruch??b.czas)*1000/b.metry:null
function nachylenie(x,y){const n=x.length,mx=suma(x)/n,my=suma(y)/n,sxx=suma(x.map(v=>(v-mx)**2));return sxx?suma(x.map((v,i)=>(v-mx)*(y[i]-my)))/sxx:null}

// ── 1. Sezon: objętość, regularność, progresja ──
export function tabelaTygodni(p,od,dok){
  const t=[];for(let d=poniedzialek(od);d<=dok;d=dodaj(d,7))t.push({od:d,do:dodaj(d,6),metry:0,biegi:0,dni:new Set,najdluzszy:0})
  for(const b of wOknie(p.biegi,t[0]?.od??od,dok)){const w=t[Math.floor(dni(t[0].od,b.dzien)/7)];w.metry+=b.metry??0;w.biegi++;w.dni.add(b.dzien);w.najdluzszy=Math.max(w.najdluzszy,b.metry??0)}
  return t.map(w=>({...w,dni:w.dni.size}))
}
function przeglad(a,{dane,odbiorca}){
  const p=przygotuj(dane,{odbiorca}),{od,do:dok}=okres(a,dane.dzis),biegi=wOknie(p.biegi,od,dok),zr='dziennik One, '+od+' – '+dok
  if(!biegi.length)return pusta('sezon_przeglad','brak danych',{zDanych:true,uwagi:uwagiDanych(p,od,dok),pytanie:{co:'dane',opis:'w okresie '+od+' – '+dok+' nie ma żadnego wiarygodnego biegu'}})
  const t=tabelaTygodni(p,od,dok),n=t.length,m=t.map(w=>w.metry),sr=suma(m)/n,dniB=[...new Set(biegi.map(b=>b.dzien))].sort()
  let seria=0,biezaca=0;for(const w of t){biezaca=w.biegi?biezaca+1:0;seria=Math.max(seria,biezaca)}
  let przerwa=dni(dniB.at(-1),dok);for(let i=1;i<dniB.length;i++)przerwa=Math.max(przerwa,dni(dniB[i-1],dniB[i])-1)
  const cv=sr>0?Math.sqrt(suma(m.map(v=>(v-sr)**2))/n)/sr*100:null,trend=n>=8?nachylenie(m.map((_,i)=>i),m):null,k=Math.floor(n/3),pocz=k?srednia(m.slice(0,k)):null,kon=k?srednia(m.slice(-k)):null
  const sp=biegi.map(b=>[dni(od,b.dzien),tempoSpokojne(b)]).filter(x=>x[1]!==null),rozp=sp.length?sp.at(-1)[0]-sp[0][0]:0,dosc=sp.length>=PROGI_SEZONU.spokojnychMin&&rozp>=PROGI_SEZONU.spokojnychDni,nt=dosc?nachylenie(sp.map(x=>x[0]),sp.map(x=>x[1]))*28:null
  const starty=biegi.filter(b=>b.start),zm=x=>znak(x,v=>dystansSlowem(v))
  const liczby=[N('tygodnie w okresie',n,'tyg.','tygodnie od poniedziałku do niedzieli między początkiem a końcem okresu',zr,String(n)),N('biegi',biegi.length,'szt.','liczba biegów wiarygodnych w okresie',zr),N('dystans',suma(m),'m','suma dystansów biegów wiarygodnych',zr),
    N('średnio na tydzień',sr,'m','dystans ÷ liczba tygodni, także tych bez biegu',zr),N('tygodnie z biegiem',t.filter(w=>w.biegi).length,'tyg.','tygodnie z co najmniej jednym biegiem',zr,t.filter(w=>w.biegi).length+' z '+n),
    N('najdłuższa seria tygodni z biegiem',seria,'tyg.','najdłuższy ciąg kolejnych tygodni z co najmniej jednym biegiem',zr,String(seria)),N('najdłuższa przerwa',przerwa,'dni','najwięcej kolejnych dni bez biegu między biegami albo od ostatniego biegu do końca okresu',zr,przerwa+' dni'),
    N('zmienność tygodni',cv,'%','odchylenie standardowe tygodniowych dystansów ÷ ich średnia',zr),
    N('trend tygodniowego dystansu',trend,'m','nachylenie prostej najmniejszych kwadratów przez tygodniowe dystanse: zmiana na tydzień',zr,trend===null?'potrzeba co najmniej 8 tygodni':zm(trend)+' na tydzień'),
    N('pierwsza część okresu: średnio na tydzień',pocz,'m','średnia z pierwszej trzeciej części tygodni',zr),N('ostatnia część okresu: średnio na tydzień',kon,'m','średnia z ostatniej trzeciej części tygodni',zr),
    N('zmiana tempa biegów spokojnych na 4 tygodnie',nt,'s/km','nachylenie prostej przez tempo biegów spokojnych (czas ruchu, a bez niego całkowity; bez bieżni) × 28 dni; ujemna: szybciej',zr,nt===null?'za mało biegów spokojnych: jest '+sp.length+' na przestrzeni '+rozp+' dni, trzeba '+PROGI_SEZONU.spokojnychMin+' na przestrzeni '+PROGI_SEZONU.spokojnychDni+' dni':znak(Math.round(nt*10)/10,v=>lp(v,1))+' s/km'),
    N('starty',starty.length,'szt.','biegi oznaczone jako start',zr)]
  return {...pusta('sezon_przeglad',liczby.some(l=>l.wartosc===null)?'czesciowe':'policzone'),zDanych:true,wejscie:{od,do:dok,odbiorca},liczby,tabela:{tygodnie:t,starty:starty.map(s=>({dzien:s.dzien,nazwa:s.nazwa,metry:s.metry,czas:s.czas}))},uwagi:uwagiDanych(p,od,dok),
    zalozenia:['trend opisuje to, co było w danych: nie jest prognozą ani oceną','tempo biegów spokojnych zależy też od trasy, pogody i urządzenia; sama zmiana tempa nie dowodzi zmiany formy'],watek:watekZ('sezon_przeglad',{...a,od,do:dok},'policzone',liczby,null)}
}

// ── 2. Przygotowania do startów ──
export function klasaJednostki(j,p){
  const tego=p.biegi.filter(b=>b.dzien===j.data),cel=j.cel?.metry
  if(!tego.length)return {klasa:'niewykonana',metry:0,procent:null}
  const m=suma(tego.map(b=>b.metry??0));if(!m||!cel)return {klasa:'bez dystansu',metry:m,procent:null}
  const proc=m/cel*100;return {klasa:proc<=PROGI_SEZONU.czesciowo?'częściowo':proc>=PROGI_SEZONU.ponad?'ponad plan':'zgodnie',metry:m,procent:proc}
}
export function blok(p,start){
  const od=dodaj(start.dzien,-PROGI_SEZONU.blok),dok=dodaj(start.dzien,-1),biegi=wOknie(p.biegi,od,dok),tyg=Array.from({length:12},()=>({metry:0,biegi:0}))
  for(const b of biegi){const k=Math.ceil(dni(b.dzien,start.dzien)/7)-1;tyg[k].metry+=b.metry??0;tyg[k].biegi++}
  const m=tyg.map(t=>t.metry),top=[...m.slice(2)].sort((x,y)=>y-x).slice(0,3),sz=srednia(top),j=p.jednostki.filter(x=>x.data>=od&&x.data<=dok&&x.typ!=='Start'),kl=j.map(x=>klasaJednostki(x,p).klasa)
  return {start:start.dzien,nazwa:start.nazwa,metryStartu:start.metry,od,do:dok,pelny:p.pierwszy!==null&&p.pierwszy<=od,metry:suma(m),tygodnie:m,szczyt:Math.max(...m),najdluzszy:Math.max(0,...biegi.map(b=>b.metry??0)),dlugie:biegi.filter(b=>b.rodzaj==='Długi').length,
    jakosc:biegi.filter(b=>JAKOSC.has(b.rodzaj)).length,biegi:biegi.length,bezBiegu:tyg.filter(t=>!t.biegi).length,schodzenie:sz?(m[0]+m[1])/2/sz*100:null,jednostki:j.length,realizacja:j.length?kl.filter(x=>x!=='niewykonana').length/j.length*100:null}
}
const tenSamDystans=(a,b)=>Math.abs(a.metry-b.metry)<=PROGI_SEZONU.tenSamDystans*Math.max(a.metry,b.metry)
function wybierzStarty(p,a){
  if(a.start!==undefined&&!dataOk(a.start))throw blad('start: data musi mieć postać RRRR-MM-DD i istnieć w kalendarzu')
  const starty=p.biegi.filter(b=>b.start&&b.metry&&b.czas);if(!starty.length)return {blad:'w dzienniku nie ma wiarygodnego biegu oznaczonego jako start'}
  const s=a.start?starty.find(x=>x.dzien===a.start):starty.at(-1);if(!s)return {blad:'nie ma startu z dnia '+a.start+'; starty: '+starty.map(x=>x.dzien).join(', ')}
  const wcz=starty.filter(x=>x.dzien<s.dzien),ten=wcz.filter(x=>tenSamDystans(x,s)).at(-1)??null
  return {starty,s,poprzedni:ten??wcz.at(-1)??null,tenSam:!!ten}
}
function przygotowania(a,{dane,odbiorca}){
  const p=przygotuj(dane,{odbiorca}),w=wybierzStarty(p,a);if(w.blad)return pusta('sezon_przygotowania','brak danych',{zDanych:true,pytanie:{co:'dane',opis:w.blad}})
  const B=blok(p,w.s),A=w.poprzedni?blok(p,w.poprzedni):null,zr=b=>'dziennik One, 84 dni przed startem '+b.start
  const M=[['dystans','metry','m','suma dystansów biegów z 84 dni przed startem'],['najdłuższy bieg','najdluzszy','m','największy dystans jednego biegu w przygotowaniu'],['tydzień szczytowy','szczyt','m','największy z dwunastu tygodni liczonych wstecz od startu'],
    ['biegi długie','dlugie','szt.','biegi rodzaju Długi'],['treningi jakościowe','jakosc','szt.','biegi rodzaju Tempo, Interwały, Rytmy, Podbiegi, Progresja'],['tygodnie bez biegu','bezBiegu','tyg.','tygodnie przygotowania bez żadnego biegu'],
    ['ostatnie dwa tygodnie wobec szczytu','schodzenie','%','średnia dwóch ostatnich tygodni ÷ średnia trzech największych z wcześniejszych dziesięciu'],['realizacja jednostek planu','realizacja','%','jednostki planu z biegiem tego dnia ÷ jednostki planu w przygotowaniu']]
  const liczby=[];for(const [n,k,j,pod] of M){
    const zap=k==='bezBiegu'?String(B[k]):undefined;liczby.push(N('przygotowanie: '+n,B[k],j,pod,zr(B),B[k]===null?(k==='realizacja'?'w przygotowaniu nie było jednostek planu':'brak danych'):zap))
    if(A){liczby.push(N('poprzednie przygotowanie: '+n,A[k],j,pod,zr(A),A[k]===null?(k==='realizacja'?'w przygotowaniu nie było jednostek planu':'brak danych'):k==='bezBiegu'?String(A[k]):undefined))
      if(B[k]!==null&&A[k]!==null){const d=B[k]-A[k];liczby.push({...N('różnica: '+n,d,j==='%'?'pkt proc.':j,'przygotowanie − poprzednie przygotowanie',zr(B)+' i '+A.start),zapis:j==='m'?znak(d,dystansSlowem):j==='%'?znak(Math.round(d*10)/10,v=>lp(v,1))+' pkt proc.':znak(d,v=>lp(v,0))})}}
  }
  const niepelne=[B,A].filter(x=>x&&!x.pelny)
  return {...pusta('sezon_przygotowania',niepelne.length||liczby.some(l=>l.wartosc===null)?'czesciowe':'policzone'),zDanych:true,wejscie:{start:B.start,nazwa:B.nazwa,wobec:A?{start:A.start,nazwa:A.nazwa,tenSamDystans:w.tenSam}:null},liczby,tabela:{przygotowanie:B,poprzednie:A,wszystkie:w.starty.map(s=>blok(p,s))},
    uwagi:[...uwagiDanych(p,(A??B).od,B.do),...niepelne.map(x=>'przygotowanie do startu '+x.start+' jest niepełne: dziennik zaczyna się '+p.pierwszy+', później niż 84 dni przed startem'),...(A?[]:['to pierwszy start w dzienniku: nie ma wcześniejszego przygotowania do porównania']),
      ...(A&&!w.tenSam?['poprzedni start ('+A.start+', '+dystansSlowem(A.metryStartu)+') był na innym dystansie niż ten ('+dystansSlowem(B.metryStartu)+'): przygotowania różnią się także z tego powodu']:[])],
    zalozenia:['porównanie mówi, czym różniły się przygotowania; nie mówi, która różnica wpłynęła na wynik'],watek:watekZ('sezon_przygotowania',a,'policzone',liczby,null)}
}

// ── 3. Wynik a warunki ──
export function porownanieStartow(A,B){
  const tempo=s=>s.czas*1000/s.metry,pk=s=>s.podejscia===null?null:s.podejscia/s.metry*1000,plaskie=s=>s.podejscia===null?null:s.czas*1000/(s.metry+10*s.podejscia),roznice=[],nieznane=[]
  if(Math.abs(B.metry-A.metry)/A.metry>PROGI_SEZONU.dystans)roznice.push('dystans zmierzony')
  if(pk(A)===null||pk(B)===null)nieznane.push('podejścia');else if(Math.abs(pk(B)-pk(A))>PROGI_SEZONU.podejscia)roznice.push('podejścia')
  if(A.temperatura===null||B.temperatura===null)nieznane.push('temperatura');else if(Math.abs(B.temperatura-A.temperatura)>PROGI_SEZONU.temperatura)roznice.push('temperatura')
  if((A.teren??'brak')!==(B.teren??'brak'))roznice.push('teren')
  const dt=tempo(B)-tempo(A),dp=plaskie(A)!==null&&plaskie(B)!==null?plaskie(B)-plaskie(A):null
  return {tempoA:tempo(A),tempoB:tempo(B),roznicaTempa:dt,roznicaCzasu:B.czas-A.czas,podejsciaA:pk(A),podejsciaB:pk(B),plaskieA:plaskie(A),plaskieB:plaskie(B),roznicaPlaskiego:dp,roznice,nieznane,taSamaNazwa:!!A.nazwa&&A.nazwa===B.nazwa,
    werdykt:roznice.length?'warunki różne':nieznane.length===2?'warunki nieznane':nieznane.length?'warunki częściowo znane, bez różnic w tym, co znane':'warunki porównywalne',kierunek:dt<0?'szybciej':dt>0?'wolniej':'bez zmian',odwrocenie:roznice.includes('podejścia')&&dp!==null&&dt!==0&&Math.sign(dp)!==Math.sign(dt)}
}
function starty(a,{dane,odbiorca}){
  const p=przygotuj(dane,{odbiorca}),w=wybierzStarty(p,a);if(w.blad)return pusta('sezon_starty','brak danych',{zDanych:true,pytanie:{co:'dane',opis:w.blad}})
  const B=w.s,A=w.tenSam?w.poprzedni:null,opis=s=>dystansSlowem(s.metry)+' ('+s.dzien+')'
  if(!A)return pusta('sezon_starty','brak danych',{zDanych:true,wejscie:{start:B.dzien},pytanie:{co:'dane',opis:'start '+opis(B)+' nie ma wcześniejszego startu na tym samym dystansie. Starty w dzienniku: '+w.starty.map(opis).join(', ')+'. Wyników z różnych dystansów narzędzie nie porównuje'}})
  const r=porownanieStartow(A,B),za='dziennik One: start '+A.dzien,zb='dziennik One: start '+B.dzien,obie=za+' i '+B.dzien
  const liczby=[N('wcześniejszy start: czas',A.czas,'s','czas całkowity z zapisu',za),N('późniejszy start: czas',B.czas,'s','czas całkowity z zapisu',zb),{...N('różnica czasu',r.roznicaCzasu,'s','czas późniejszy − czas wcześniejszy; ujemna: szybciej',obie),zapis:znak(r.roznicaCzasu,czasSlowem)},
    N('wcześniejszy start: tempo',r.tempoA,'s/km','czas ÷ dystans z zapisu',za),N('późniejszy start: tempo',r.tempoB,'s/km','czas ÷ dystans z zapisu',zb),{...N('różnica tempa',r.roznicaTempa,'s/km','tempo późniejsze − tempo wcześniejsze; ujemna: szybciej',obie),zapis:znak(Math.round(r.roznicaTempa*10)/10,v=>lp(v,1))+' s/km'},
    N('wcześniejszy start: dystans zmierzony',A.metry,'m','dystans z zapisu',za),N('późniejszy start: dystans zmierzony',B.metry,'m','dystans z zapisu',zb),
    N('wcześniejszy start: podejścia na kilometr',r.podejsciaA,'m/km','suma podejść ÷ dystans',za,r.podejsciaA===null?'zapis bez wysokości':lp(r.podejsciaA,1)+' m/km'),N('późniejszy start: podejścia na kilometr',r.podejsciaB,'m/km','suma podejść ÷ dystans',zb,r.podejsciaB===null?'zapis bez wysokości':lp(r.podejsciaB,1)+' m/km'),
    N('wcześniejszy start: temperatura',A.temperatura,'°C','temperatura z zapisu',za,A.temperatura===null?'zapis bez temperatury':lp(A.temperatura,1)+'°C'),N('późniejszy start: temperatura',B.temperatura,'°C','temperatura z zapisu',zb,B.temperatura===null?'zapis bez temperatury':lp(B.temperatura,1)+'°C'),
    ...(r.roznice.includes('podejścia')?[N('wcześniejszy start: tempo równoważne po płaskim',r.plaskieA,'s/km','czas ÷ (dystans + 10 × podejścia): umowa One',za),N('późniejszy start: tempo równoważne po płaskim',r.plaskieB,'s/km','czas ÷ (dystans + 10 × podejścia): umowa One',zb),
      {...N('różnica tempa równoważnego po płaskim',r.roznicaPlaskiego,'s/km','tempo równoważne późniejsze − wcześniejsze; ujemna: szybciej',obie),zapis:znak(Math.round(r.roznicaPlaskiego*10)/10,v=>lp(v,1))+' s/km'}]:[])]
  const wniosek=r.werdykt==='warunki porównywalne'?'wynik '+r.kierunek+' przy warunkach porównywalnych w zakresie danych (dystans, podejścia, temperatura, teren)':r.werdykt==='warunki różne'?'wynik '+r.kierunek+', ale różni się też: '+r.roznice.join(', ')+'. Z danych nie da się rozdzielić zmiany formy od zmiany warunków'
    :r.werdykt==='warunki nieznane'?'wynik '+r.kierunek+'; o warunkach obu startów nic nie wiadomo (brak wysokości i temperatury w zapisach)':'wynik '+r.kierunek+'; znane warunki się nie różnią, ale brakuje: '+r.nieznane.join(', ')
  return {...pusta('sezon_starty',liczby.some(l=>l.wartosc===null)?'czesciowe':'policzone'),zDanych:true,wejscie:{wczesniejszy:{dzien:A.dzien,nazwa:A.nazwa},pozniejszy:{dzien:B.dzien,nazwa:B.nazwa}},liczby,werdykt:r.werdykt,kierunek:r.kierunek,roznice:r.roznice,nieznane:r.nieznane,
    nieWiadomo:[wniosek,...(r.odwrocenie?['po przeliczeniu podejść regułą 10 m za metr kierunek zmiany się odwraca: sam czas mówi „'+r.kierunek+'”, tempo równoważne po płaskim mówi odwrotnie']:[]),...(r.taSamaNazwa?[]:['nazwy startów są różne: to mogły być różne trasy'])],
    uwagi:uwagiDanych(p,A.dzien,B.dzien),zalozenia:['progi porównywalności są umową modułu: dystans do 1%, podejścia do 5 m/km, temperatura do 5°C','wiatr, nawierzchnia, tłok na trasie i samopoczucie nie są w danych','przeliczenie podejść (10 m płaskiego za metr w górę) jest umową One, ostrożniejszą niż literatura, i nie liczy zbiegów'],
    watek:watekZ('sezon_starty',a,'policzone',liczby,null)}
}

// ── 4. Odchylenia od planu i przyczyny z danych ──
export const PRZYCZYNY={niedostepnosc:'zgłoszona niedostępność w tym dniu',zgloszenie:'zgłoszenie w dzienniku odczuć tego dnia albo do dwóch dni wcześniej',przesuniecie:'bieg o podobnym dystansie dzień wcześniej albo później, w dniu bez jednostki planu',start:'start w odstępie do dwóch dni',
  innaAktywnosc:'inna aktywność zapisana tego dnia',zapisNiewiarygodny:'tego dnia jest zapis biegu wykluczony jako niewiarygodny',brak:'brak przyczyny w danych'}
export function odchyleniaPlanu(p,od,dok,{zeZgloszeniami=false}={}){
  const j=p.jednostki.filter(x=>x.data>=od&&x.data<=dok&&x.typ!=='Start'),dniPlanu=new Set(p.jednostki.map(x=>x.data)),dniBiegow=[...new Set(p.biegi.map(b=>b.dzien))].sort(),startyDni=p.biegi.filter(b=>b.start).map(b=>b.dzien)
  return j.map(x=>{
    const k=klasaJednostki(x,p),pr=[];let wPrzerwie=false
    if(k.klasa==='zgodnie'||k.klasa==='bez dystansu')return {data:x.data,typ:x.typ,cel:x.cel?.metry??null,...k,przyczyny:[]}
    if(p.niedostepnosci.some(n=>x.data>=n.od&&x.data<=n.do))pr.push('niedostepnosc')
    if(zeZgloszeniami&&p.zgloszenia.some(z=>{const d=dni(z.dzien,x.data);return d>=0&&d<=2}))pr.push('zgloszenie')
    if(k.klasa==='niewykonana'&&[1,-1].some(o=>{const d=dodaj(x.data,o);return !dniPlanu.has(d)&&p.biegi.some(b=>b.dzien===d&&b.metry&&x.cel?.metry&&b.metry/x.cel.metry*100>PROGI_SEZONU.czesciowo&&b.metry/x.cel.metry*100<PROGI_SEZONU.ponad)}))pr.push('przesuniecie')
    if(startyDni.some(s=>{const d=Math.abs(dni(s,x.data));return d>=1&&d<=2}))pr.push('start')
    if(p.inne.some(i=>i.dzien===x.data))pr.push('innaAktywnosc')
    if(k.klasa==='niewykonana'){const przed=dniBiegow.findLast(d=>d<x.data),po=dniBiegow.find(d=>d>x.data);wPrzerwie=dni(przed??dodaj(x.data,-400),po??dodaj(p.dzis,1))-1>PROGI_SEZONU.przerwa}
    if(k.klasa==='niewykonana'&&p.wykluczone.some(w=>w.dzien===x.data))pr.push('zapisNiewiarygodny')
    return {data:x.data,typ:x.typ,cel:x.cel?.metry??null,...k,wPrzerwie,przyczyny:pr.length?pr:['brak']}
  })
}
function odchylenia(a,{dane,odbiorca,zgody}){
  const p=przygotuj(dane,{odbiorca}),{od,do:dok}=okres(a,dane.dzis),zeZ=zgody?.zdrowie===true&&p.zgloszenia.length>0,l=odchyleniaPlanu(p,od,dok,{zeZgloszeniami:zeZ}),zr='plan i dziennik One, '+od+' – '+dok
  if(!p.jednostki.length)return pusta('sezon_odchylenia','brak danych',{zDanych:true,pytanie:{co:'dane',opis:'osoba nie ma planu w One: nie ma odchyleń do policzenia'}})
  if(!l.length)return pusta('sezon_odchylenia','brak danych',{zDanych:true,pytanie:{co:'dane',opis:'w okresie '+od+' – '+dok+' nie było jednostek planu'}})
  const ile=k=>l.filter(x=>x.klasa===k).length,odch=l.filter(x=>x.przyczyny.length),cel=suma(l.map(x=>x.cel??0)),wyk=suma(l.map(x=>x.metry)),pozne=wOknie(p.biegi,od,dok).filter(b=>b.flagi.includes('opozniony')&&l.some(x=>x.data===b.dzien)).length
  const liczby=[N('jednostki planu',l.length,'szt.','jednostki planu w okresie, bez startów',zr),N('wykonane zgodnie',ile('zgodnie'),'szt.','bieg tego dnia między 70% a 130% celu',zr),N('wykonane częściowo',ile('częściowo'),'szt.','bieg tego dnia do 70% celu włącznie',zr),N('wykonane ponad plan',ile('ponad plan'),'szt.','bieg tego dnia od 130% celu',zr),
    N('wykonane bez dystansu',ile('bez dystansu'),'szt.','bieg tego dnia bez dystansu: nie da się porównać z celem',zr),N('niewykonane',ile('niewykonana'),'szt.','jednostki bez wiarygodnego biegu tego dnia',zr),
    N('realizacja jednostek',(l.length-ile('niewykonana'))/l.length*100,'%','jednostki z biegiem tego dnia ÷ jednostki planu',zr),N('realizacja dystansu',cel?wyk/cel*100:null,'%','dystans biegów w dniach jednostek ÷ dystans zaplanowany',zr),
    ...Object.keys(PRZYCZYNY).filter(k=>k!=='zgloszenie'||zeZ).map(k=>N('odchylenia: '+PRZYCZYNY[k],odch.filter(x=>x.przyczyny.includes(k)).length,'szt.','jednostki niewykonane, częściowe albo ponad plan, przy których w danych jest: '+PRZYCZYNY[k],zr)),
    N('niewykonane w przerwie w bieganiu dłuższej niż 14 dni',odch.filter(x=>x.wPrzerwie).length,'szt.','jednostki niewykonane, wokół których nie ma biegu przez ponad 14 dni; to opis danych, nie przyczyna: powód przerwy jest znany tylko wtedy, gdy stoi przy nim inna przyczyna',zr),
    N('biegi dopisane po czasie',pozne,'szt.','biegi w dniach jednostek wpisane co najmniej dwie doby po treningu; rozliczenie liczy się z daty biegu',zr)]
  return {...pusta('sezon_odchylenia','policzone'),zDanych:true,...(zeZ?{zakres:'zdrowie'}:{}),wejscie:{od,do:dok,odbiorca,zeZgloszeniami:zeZ},liczby,tabela:{odchylenia:odch},
    nieWiadomo:['przyczyna to tylko to, co w danych współwystępuje z odchyleniem; powodu, którego nikt nie zapisał, moduł nie zna i nie zgaduje',...(!zeZ&&p.zgloszenia.length?['zgłoszenia z dziennika odczuć nie zostały użyte: wymagają zgody na dane o zdrowiu']:[])],
    uwagi:[...uwagiDanych(p,od,dok),'jedno odchylenie może mieć kilka przyczyn w danych: liczby przyczyn nie sumują się do liczby odchyleń'],zalozenia:['progi 70% i 130% są umową One; porównywana jest wartość dokładna','zgłoszenie w dzienniku odczuć jest tu faktem o danych, nie oceną zdrowia'],watek:watekZ('sezon_odchylenia',{...a,od,do:dok},'policzone',liczby,null)}
}

// ── 5. Co się zmieniło między okresami ──
export function miaryOkresu(p,od,dok){
  const b=wOknie(p.biegi,od,dok),d=dni(od,dok)+1,sp=b.filter(x=>tempoSpokojne(x)!==null),spT=sp.filter(x=>x.tetno!==null),zp=b.filter(x=>x.podejscia!==null&&x.metry),t=x=>x.ruch??x.czas,j=p.jednostki.filter(x=>x.data>=od&&x.data<=dok&&x.typ!=='Start')
  return {dni:d,biegi:b.length,metry:suma(b.map(x=>x.metry??0)),naTydzien:suma(b.map(x=>x.metry??0))/d*7,biegowNaTydzien:b.length/d*7,najdluzszy:b.length?Math.max(...b.map(x=>x.metry??0)):null,udzialJakosci:b.length?b.filter(x=>JAKOSC.has(x.rodzaj)).length/b.length*100:null,
    tempoSpokojnych:sp.length?suma(sp.map(t))*1000/suma(sp.map(x=>x.metry)):null,tetnoSpokojnych:spT.length?suma(spT.map(x=>x.tetno*t(x)))/suma(spT.map(t)):null,podejsciaNaKm:zp.length?suma(zp.map(x=>x.podejscia))/suma(zp.map(x=>x.metry))*1000:null,
    realizacja:j.length?j.filter(x=>klasaJednostki(x,p).klasa!=='niewykonana').length/j.length*100:null,spokojnych:sp.length}
}
function zmiana(a,{dane,odbiorca}){
  const p=przygotuj(dane,{odbiorca}),B=a.b??{od:dodaj(dane.dzis,-27),do:dane.dzis};sprawdzOkres(B.od,B.do,dane.dzis)
  const A=a.a??{od:dodaj(B.od,-(dni(B.od,B.do)+1)),do:dodaj(B.od,-1)};if(!dataOk(A.od)||!dataOk(A.do)||A.od>A.do)throw blad('okres: wcześniejszy okres ma nieprawidłowe daty')
  const mA=miaryOkresu(p,A.od,A.do),mB=miaryOkresu(p,B.od,B.do),za='dziennik One, '+A.od+' – '+A.do,zb='dziennik One, '+B.od+' – '+B.do
  if(!mA.biegi&&!mB.biegi)return pusta('sezon_zmiana','brak danych',{zDanych:true,pytanie:{co:'dane',opis:'w żadnym z okresów nie ma wiarygodnego biegu'}})
  const M=[['dystans na tydzień','naTydzien','m','dystans okresu ÷ dni okresu × 7',dystansSlowem],['biegi na tydzień','biegowNaTydzien','szt.','liczba biegów ÷ dni okresu × 7',v=>lp(v,1)],['najdłuższy bieg','najdluzszy','m','największy dystans jednego biegu',dystansSlowem],
    ['udział treningów jakościowych','udzialJakosci','%','biegi rodzaju Tempo, Interwały, Rytmy, Podbiegi, Progresja ÷ wszystkie biegi',v=>lp(v,1)+' pkt proc.'],['tempo biegów spokojnych','tempoSpokojnych','s/km','suma czasu ÷ suma dystansu biegów spokojnych (czas ruchu, a bez niego całkowity; bez bieżni)',v=>lp(v,1)+' s/km'],
    ['tętno biegów spokojnych','tetnoSpokojnych','ud./min','średnia tętna biegów spokojnych ważona czasem',v=>lp(v,1)+' ud./min'],['podejścia na kilometr','podejsciaNaKm','m/km','suma podejść ÷ suma dystansu biegów z wysokością',v=>lp(v,1)+' m/km'],['realizacja jednostek planu','realizacja','%','jednostki z biegiem tego dnia ÷ jednostki planu',v=>lp(v,1)+' pkt proc.']]
  const liczby=[];for(const [n,k,j,pod,fmt] of M){const brak=k==='realizacja'?'w okresie nie było jednostek planu':k==='tetnoSpokojnych'?'biegi spokojne bez pomiaru tętna':k==='podejsciaNaKm'?'biegi bez wysokości':k==='tempoSpokojnych'?'w okresie nie było biegu spokojnego z dystansem i czasem':'w okresie nie było biegu'
    const zap=(v)=>k==='biegowNaTydzien'?lp(v,1):k==='tetnoSpokojnych'?lp(v,0)+' ud./min':k==='podejsciaNaKm'?lp(v,1)+' m/km':undefined
    liczby.push(N('wcześniej: '+n,mA[k],j,pod,za,mA[k]===null?brak:zap(mA[k])),N('teraz: '+n,mB[k],j,pod,zb,mB[k]===null?brak:zap(mB[k])))
    if(mA[k]!==null&&mB[k]!==null){const d=mB[k]-mA[k];liczby.push({...N('zmiana: '+n,d,j==='%'?'pkt proc.':j,'teraz − wcześniej',za+' i '+B.od+' – '+B.do),zapis:znak(k==='tempoSpokojnych'||k==='tetnoSpokojnych'||k==='podejsciaNaKm'||j==='%'||k==='biegowNaTydzien'?Math.round(d*10)/10:d,fmt)})}}
  return {...pusta('sezon_zmiana',liczby.some(l=>l.wartosc===null)?'czesciowe':'policzone'),zDanych:true,wejscie:{a:A,b:B,odbiorca},liczby,uwagi:[...uwagiDanych(p,A.od,B.do),...(a.a||a.b?[]:['okresy nie zostały podane: porównano ostatnie 28 dni ('+B.od+' – '+B.do+') z poprzednimi 28 dniami'])],
    zalozenia:['zmiana opisuje różnicę między okresami; nie mówi, co ją spowodowało','tempo i tętno biegów spokojnych zależą też od pogody, trasy i urządzenia'],watek:watekZ('sezon_zmiana',{a:A,b:B},'policzone',liczby,null)}
}

// ── 6. Co by było, gdyby (sezon) ──
function gdyby(a,{dane,odbiorca}){
  const p=przygotuj(dane,{odbiorca}),{od,do:dok}=okres(a,dane.dzis),zr='plan i dziennik One, '+od+' – '+dok
  if(a.wariant==='wykonane'){
    const l=odchyleniaPlanu(p,od,dok);if(!l.length)return pusta('sezon_gdyby','brak danych',{zDanych:true,pytanie:{co:'dane',opis:'w okresie nie było jednostek planu'}})
    const brak=l.filter(x=>x.klasa==='niewykonana'&&!x.przyczyny.includes('niedostepnosc')),cel=suma(l.map(x=>x.cel??0)),wyk=suma(l.map(x=>x.metry)),dod=suma(brak.map(x=>x.cel??0)),nie=l.filter(x=>x.klasa==='niewykonana').length
    const liczby=[N('jednostki niewykonane poza zgłoszoną niedostępnością',brak.length,'szt.','jednostki bez biegu tego dnia, z pominięciem dni zgłoszonej niedostępności',zr),N('dystans tych jednostek',dod,'m','suma celów jednostek niewykonanych',zr),N('dystans wykonany',wyk,'m','dystans biegów w dniach jednostek',zr),
      N('dystans, gdyby je wykonano',wyk+dod,'m','dystans wykonany + suma celów jednostek niewykonanych',zr),N('realizacja dystansu teraz',cel?wyk/cel*100:null,'%','dystans wykonany ÷ dystans zaplanowany',zr),N('realizacja dystansu, gdyby je wykonano',cel?(wyk+dod)/cel*100:null,'%','(dystans wykonany + cele niewykonanych) ÷ dystans zaplanowany',zr),
      N('realizacja jednostek teraz',(l.length-nie)/l.length*100,'%','jednostki z biegiem ÷ jednostki planu',zr),N('realizacja jednostek, gdyby je wykonano',(l.length-nie+brak.length)/l.length*100,'%','(jednostki z biegiem + niewykonane poza niedostępnością) ÷ jednostki planu',zr)]
    return {...pusta('sezon_gdyby','policzone'),zDanych:true,wejscie:{wariant:'wykonane',od,do:dok},liczby,uwagi:uwagiDanych(p,od,dok),zalozenia:['to rachunek na planie: każda niewykonana jednostka liczona dokładnie w zaplanowanym dystansie','rachunek nie mówi, jaki byłby wynik sportowy, ani czy wykonanie tych jednostek było możliwe albo wskazane'],watek:watekZ('sezon_gdyby',{...a,od,do:dok},'policzone',liczby,null)}
  }
  if(a.wariant==='czestosc'){
    if(!(a.biegowNaTydzien>0&&a.biegowNaTydzien<=14))return pusta('sezon_gdyby','dopytaj',{pytanie:{co:'ile biegów',opis:'ile biegów w tygodniu? Potrzebna liczba od 1 do 14',pole:'biegowNaTydzien'}})
    const b=wOknie(p.biegi,od,dok).filter(x=>x.metry),d=dni(od,dok)+1;if(!b.length)return pusta('sezon_gdyby','brak danych',{zDanych:true,pytanie:{co:'dane',opis:'w okresie nie ma biegu z dystansem'}})
    const sr=suma(b.map(x=>x.metry))/b.length,teraz=suma(b.map(x=>x.metry))/d*7
    const liczby=[N('biegi na tydzień teraz',b.length/d*7,'szt.','liczba biegów z dystansem ÷ dni okresu × 7',zr,lp(b.length/d*7,1)),N('średni dystans biegu',sr,'m','dystans ÷ liczba biegów',zr),N('dystans na tydzień teraz',teraz,'m','dystans okresu ÷ dni okresu × 7',zr),
      N('dystans na tydzień przy podanej liczbie biegów',a.biegowNaTydzien*sr,'m','podana liczba biegów × średni dystans biegu',zr),{...N('różnica na tydzień',a.biegowNaTydzien*sr-teraz,'m','dystans przy podanej liczbie biegów − dystans teraz',zr),zapis:znak(a.biegowNaTydzien*sr-teraz,dystansSlowem)}]
    return {...pusta('sezon_gdyby','policzone'),zDanych:true,wejscie:{wariant:'czestosc',biegowNaTydzien:a.biegowNaTydzien,od,do:dok},liczby,uwagi:uwagiDanych(p,od,dok),zalozenia:['założenie: każdy bieg ma średni dystans z okresu','to rachunek objętości: nie mówi, czy taka zmiana jest dla osoby odpowiednia; o planie decyduje osoba i trener'],watek:watekZ('sezon_gdyby',{...a,od,do:dok},'policzone',liczby,null)}
  }
  if(a.wariant==='skrocenie'){
    const proc=a.procent,cap=a.doMetrow
    if(!(proc>0&&proc<=90)&&!(cap>=1000))return pusta('sezon_gdyby','dopytaj',{pytanie:{co:'o ile krócej',opis:'o ile skrócić? Podaj procent (od 1 do 90) albo najdłuższy dopuszczalny bieg w metrach (co najmniej 1000)',pole:'procent',propozycje:['procent: każdy bieg krótszy o podany procent','doMetrow: biegi dłuższe niż podany dystans przycięte do niego']}})
    const b=wOknie(p.biegi,od,dok).filter(x=>x.metry&&x.czas),d=dni(od,dok)+1;if(!b.length)return pusta('sezon_gdyby','brak danych',{zDanych:true,pytanie:{co:'dane',opis:'w okresie nie ma biegu z dystansem i czasem'}})
    const nowy=x=>proc>0?x.metry*(1-proc/100):Math.min(x.metry,cap),m0=suma(b.map(x=>x.metry)),m1=suma(b.map(nowy)),c0=suma(b.map(x=>x.czas)),c1=suma(b.map(x=>x.czas*nowy(x)/x.metry)),dl0=Math.max(...b.map(x=>x.metry)),dl1=Math.max(...b.map(nowy)),ile=b.filter(x=>nowy(x)<x.metry).length
    const liczby=[N('dystans na tydzień teraz',m0/d*7,'m','dystans okresu ÷ dni okresu × 7',zr),N('dystans na tydzień po skróceniu',m1/d*7,'m','dystans biegów po skróceniu ÷ dni okresu × 7',zr),{...N('różnica dystansu na tydzień',(m1-m0)/d*7,'m','po skróceniu − teraz',zr),zapis:znak((m1-m0)/d*7,dystansSlowem)},
      N('czas biegu na tydzień teraz',c0/d*7,'s','czas biegów okresu ÷ dni okresu × 7',zr),N('czas biegu na tydzień po skróceniu',c1/d*7,'s','czas każdego biegu × (dystans po skróceniu ÷ dystans): to samo tempo',zr),{...N('różnica czasu na tydzień',(c1-c0)/d*7,'s','po skróceniu − teraz',zr),zapis:znak((c1-c0)/d*7,czasSlowem)},
      N('najdłuższy bieg teraz',dl0,'m','największy dystans jednego biegu',zr),N('najdłuższy bieg po skróceniu',dl1,'m','największy dystans jednego biegu po skróceniu',zr),N('biegi, które by się skróciły',ile,'szt.','biegi z dystansem większym niż po skróceniu',zr,ile+' z '+b.length)]
    return {...pusta('sezon_gdyby','policzone'),zDanych:true,wejscie:{wariant:'skrocenie',...(proc>0?{procent:proc}:{doMetrow:cap}),od,do:dok},liczby,uwagi:uwagiDanych(p,od,dok),
      twierdzenia:[{rodzaj:'obliczenie',tresc:'rachunek na biegach z okresu '+od+' – '+dok+': '+(proc>0?'każdy bieg krótszy o '+proc+'%':'biegi dłuższe niż '+dystansSlowem(cap)+' przycięte do tego dystansu')+', tempo bez zmian'},{rodzaj:'brak',tresc:'jak skrócenie wpłynęłoby na formę albo wynik, tego z dziennika nie da się policzyć'},{rodzaj:'brak',tresc:'po co trener albo osoba ustalili taki dystans, tego w danych nie ma'}],
      nieWiadomo:['jak skrócenie wpłynęłoby na formę albo wynik, tego z dziennika nie da się policzyć','po co trener albo osoba ustalili taki dystans, tego w danych nie ma'],
      zalozenia:['założenie: tempo każdego biegu zostaje takie samo, zmienia się tylko dystans','to rachunek objętości i czasu: o planie decyduje osoba i trener'],watek:watekZ('sezon_gdyby',{...a,od,do:dok},'policzone',liczby,null)}
  }
  return pusta('sezon_gdyby','dopytaj',{pytanie:{co:'wariant',opis:'co miałoby być inaczej? Narzędzie liczy trzy warianty: wykonane (opuszczone jednostki planu zrobione), czestosc (inna liczba biegów w tygodniu) i skrocenie (krótsze biegi)',pole:'wariant',propozycje:['wykonane','czestosc','skrocenie']}})
}

// ── 7. Wiarygodność i braki danych ──
function daneSezonu(a,{dane,odbiorca}){
  const p=przygotuj(dane,{odbiorca}),{od,do:dok}=okres(a,dane.dzis),b=wOknie(p.biegi,od,dok),wyk=p.wykluczone.filter(x=>x.dzien>=od&&x.dzien<=dok),ozn=p.oznaczone.filter(x=>x.dzien>=od&&x.dzien<=dok),zr='dziennik One, '+od+' – '+dok,n=b.length+wyk.length
  if(!n)return pusta('sezon_dane','brak danych',{zDanych:true,pytanie:{co:'dane',opis:'w okresie nie ma zapisów biegów'}})
  const ile=f=>[...wyk,...ozn].filter(x=>x.flagi.includes(f)).length,ma=k=>b.filter(x=>x[k]!==null).length,ud=(k,nazwa,pod)=>N('biegi z pomiarem: '+nazwa,ma(k),'szt.',pod,zr,ma(k)+' z '+b.length)
  const liczby=[N('zapisy biegów',n,'szt.','zapisy biegów w okresie po odrzuceniu duplikatów',zr),N('zapisy wykluczone',wyk.length,'szt.','zapisy z wykluczeniem twardym: nie wchodzą do żadnej analizy',zr),N('duplikaty odrzucone w dzienniku',p.duplikaty,'szt.','ten sam bieg z drugiego urządzenia (cały dziennik)',zr),
    ...Object.keys(FLAGI).map(f=>N((FLAGI[f].twarda?'wykluczone: ':'oznaczone: ')+FLAGI[f].opis,ile(f),'szt.',FLAGI[f].opis,zr)),ud('metry','dystans','biegi z dystansem'),ud('ruch','czas ruchu','biegi z czasem ruchu'),ud('tetno','tętno','biegi z tętnem w zakresie'),ud('podejscia','przewyższenia','biegi z wysokością w zakresie'),ud('temperatura','temperatura','biegi z temperaturą'),
    ...(odbiorca==='trener'?[N('biegi sprzed zgody dla obecnego trenera',p.pozaZgoda,'szt.','biegi oznaczone jako sprzed zgody: niepokazywane trenerowi bez wyboru właściciela',zr)]:[])]
  return {...pusta('sezon_dane','policzone'),zDanych:true,wejscie:{od,do:dok,odbiorca},liczby,tabela:{wykluczone:wyk,oznaczone:ozn.slice(0,40)},uwagi:[],zalozenia:['progi wiarygodności są umową modułu i chronią przed oczywistą pomyłką zapisu; nie oceniają jakości czujnika ani śladu GPS','brak pomiaru nie jest zerem: analizy pomijają taki bieg w tej jednej mierze'],watek:watekZ('sezon_dane',{...a,od,do:dok},'policzone',liczby,null)}
}

const DZIEN={type:'string',pattern:'^\\d{4}-\\d{2}-\\d{2}$'},S=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false}),OKRES={od:DZIEN,do:DZIEN},ZAKRES=S(OKRES,['od','do'])
export const KOD_SEZONU={sezon_przeglad:przeglad,sezon_przygotowania:przygotowania,sezon_starty:starty,sezon_odchylenia:odchylenia,sezon_zmiana:zmiana,sezon_gdyby:gdyby,sezon_dane:daneSezonu}
export const NARZEDZIA_SEZONU=[
  {nazwa:'sezon_przeglad',dane:true,opis:'Sezon w liczbach: dystans, regularność (tygodnie z biegiem, najdłuższa przerwa, zmienność), progresja (trend tygodniowego dystansu, zmiana tempa biegów spokojnych). Bez okresu liczy ostatnie 52 tygodnie.',wejscie:S(OKRES)},
  {nazwa:'sezon_przygotowania',dane:true,opis:'12 tygodni przed startem w liczbach i porównanie z przygotowaniem do poprzedniego startu. Bez daty bierze ostatni start. Nie mówi, która różnica wpłynęła na wynik.',wejscie:S({start:DZIEN})},
  {nazwa:'sezon_starty',dane:true,opis:'Dwa starty na tym samym dystansie: różnica wyniku oraz to, czy warunki (dystans zmierzony, podejścia, temperatura, teren) były porównywalne, różne czy nieznane. Dla pytań „czy się poprawiłem?”.',wejscie:S({start:DZIEN})},
  {nazwa:'sezon_odchylenia',dane:true,opis:'Realizacja planu i odchylenia z przyczynami, które są w danych: zgłoszona niedostępność, przeniesienie na sąsiedni dzień, start, inna aktywność, zapis niewiarygodny. Reszta to „brak przyczyny w danych”.',wejscie:S(OKRES)},
  {nazwa:'sezon_zmiana',dane:true,opis:'Co się zmieniło między dwoma okresami: dystans i biegi na tydzień, najdłuższy bieg, udział jakości, tempo i tętno biegów spokojnych, podejścia, realizacja planu. Bez okresów: ostatnie 28 dni wobec poprzednich 28.',wejscie:S({a:ZAKRES,b:ZAKRES})},
  {nazwa:'sezon_gdyby',dane:true,opis:'Rachunek „co by było, gdyby”: wariant wykonane (opuszczone jednostki planu zrobione) , czestosc (inna liczba biegów w tygodniu) albo skrocenie (krótsze biegi: procent albo doMetrow). Liczy objętość, czas i realizację, nie wynik sportowy.',wejscie:S({wariant:{enum:['wykonane','czestosc','skrocenie']},biegowNaTydzien:{type:'number',minimum:1,maximum:14},procent:{type:'number',minimum:1,maximum:90},doMetrow:{type:'number',minimum:1000,maximum:100000},...OKRES})},
  {nazwa:'sezon_dane',dane:true,opis:'Czego w danych brakuje i co jest niewiarygodne: zapisy wykluczone i oznaczone, pokrycie pomiarów (czas ruchu, tętno, wysokość, temperatura), wpisy ręczne i dopisane po czasie.',wejscie:S(OKRES)}]
export const narzedziaSezonu=()=>NARZEDZIA_SEZONU.map(f=>({name:f.nazwa,description:f.opis+' Wymaga dziennika albo planu osoby.',input_schema:f.wejscie}))
export const kontraktSezonu=()=>({kontrakt:KONTRAKT_SEZONU,progi:PROGI_SEZONU,flagi:FLAGI,przyczyny:PRZYCZYNY,narzedzia:narzedziaSezonu(),odbiorcy:{wlasciciel:'wszystkie zapisy osoby',trener:'bez biegów oznaczonych sprzedZgody, chyba że dane.historiaUdostepniona jest true (RC XXIV-01, XV-04)'},
  daneDodatkowe:{zapisano:'chwila dopisania wpisu (ms); bez niej wpis nie jest oznaczany jako dopisany po czasie',pomiaryTemperatura:'pomiary.temperatura w °C',niedostepnosci:'[{od, do}] bez przyczyny',zgloszenia:'[{dzien, rodzaj}], używane tylko przy zgodzie na dane o zdrowiu',sprzedZgody:'true na zapisie sprzed zgody dla obecnego trenera',autor:'autor jednostki planu'},
  zasady:['przyczyna odchylenia to wyłącznie to, co w danych współwystępuje z odchyleniem; resztę moduł nazywa „brak przyczyny w danych”','poprawa wyniku jest nazywana poprawą przy porównywalnych warunkach tylko wtedy, gdy warunki są znane i mieszczą się w progach','zapis wykluczony nie wchodzi do żadnej liczby, a wynik mówi, ile zapisów pominięto',
    'zgłoszenie w dzienniku odczuć jest faktem o danych, nie oceną zdrowia; moduł nie podejmuje decyzji medycznych','moduł nie zmienia planu i nie zaleca treningu'],
  wspolneSilniki:'moduł korzysta z dziennika One (aktywne zapisy, środowisko) i z reguły 10 m za metr podejścia; żadnego wspólnego silnika nie zmienia'})
