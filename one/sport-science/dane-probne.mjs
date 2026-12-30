// Syntetyczni zawodnicy do egzaminu własnego i demonstratora. Żadna liczba nie pochodzi od prawdziwej osoby. Generator jest deterministyczny
// (własny licznik pseudolosowy z ziarnem), więc każda maszyna dostaje tę samą historię.
import {dodaj,dni} from './dziennik.mjs'
export const DZIS='2026-12-20'
const los=z=>{let s=z>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=(t+Math.imul(t^t>>>7,61|t))^t;return ((t^t>>>14)>>>0)/4294967296}}
const utc=(dzien,godzina,strefa='Europe/Warsaw')=>{
  // Chwila startu z godziny miejscowej: przesunięcie strefy czytamy z Intl, więc zmiana czasu działa sama.
  const zgad=Date.parse(dzien+'T'+godzina+':00Z'),f=new Intl.DateTimeFormat('sv-SE',{timeZone:strefa,hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})
  const lok=Date.parse(f.format(new Date(zgad)).replace(' ','T')+'Z')
  return zgad-(lok-zgad)
}
// Okrążenia kilometrowe z tętnem, które lekko rośnie: z nich One liczy dryf i ekonomię.
const okrazenia=(metry,tempo,tetno,dryf,r)=>{const n=Math.floor(metry/1000);return Array.from({length:n},(_,i)=>({metry:1000,sekundy:Math.round(tempo+(r()-.5)*4),tetno:Math.round(tetno*(1+dryf*(i/(n-1||1)-.5)))}))}
function odcinki({n,metry,tempo,przerwa,tetno,r,zmeczenie=0,bezTetna=false}){
  const l=[{rodzaj:'rozgrzewka',metry:2000,czas:720}]
  for(let i=0;i<n;i++){
    const t=tempo*(1+zmeczenie*i/(n-1||1))+(r()-.5)*3,h=Math.round(tetno+i*1.5)
    l.push({rodzaj:'praca',metry,czas:Math.round(metry*t/100)/10,...(bezTetna?{}:{tetno:h,tetnoKoniec:h+6})})
    if(i<n-1)l.push({rodzaj:'przerwa',metry:Math.round(przerwa*2.2),czas:przerwa,...(bezTetna?{}:{tetnoPoczatek:h+6,tetnoKoniec:h-22+i,tetnoPoMinucie:przerwa>=60?h-17+i:undefined})})
  }
  return [...l,{rodzaj:'schlodzenie',metry:1500,czas:560}]
}
// Profil: tygodniowy układ dni (0 = poniedziałek), tempo spokojne na starcie i na końcu, tętno, objętość.
const PROFILE={
  ola:{nazwa:'Ola, początkująca',opis:'Trzy biegi w tygodniu od czerwca, tempo spokojne z 7:10 do 6:25/km. Tętno z opaski.',start:'2026-06-08',ziarno:11,uklad:{1:['Spokojny',4],3:['Spokojny',4.5],5:['Długi',6.5]},tempo:[430,385],tetno:[152,146],maks:188,przyrost:.012,ruch:true,
    wyniki:[['2026-10-11',5000,1845,'Bieg Jesienny 5 km'],['2026-12-06',5000,1772,'Bieg Mikołajkowy 5 km']]},
  marek:{nazwa:'Marek, zaawansowany',opis:'Sześć treningów w tygodniu, dwa sezony w danych (od listopada 2025), interwały co wtorek, starty na 10 km i w półmaratonie.',start:'2025-11-03',ziarno:23,
    uklad:{0:['Spokojny',10],1:['Interwały',12],2:['Spokojny',8],3:['Tempo',11],5:['Spokojny',9],6:['Długi',22]},tempo:[305,296],tetno:[141,138],maks:184,przyrost:.002,ruch:true,sila:4,
    wyniki:[['2026-04-12',21097.5,5118,'Półmaraton Wiosenny'],['2026-09-20',10000,2298,'Dycha Miejska'],['2026-11-15',10000,2276,'Bieg Niepodległości 10 km'],['2026-10-04',3000,631,'Mityng 3000 m','Stadion']]},
  ewa:{nazwa:'Ewa, powrót po przerwie',opis:'Regularne bieganie do sierpnia, pięć tygodni bez treningu, potem spokojny powrót na mniejszej objętości.',start:'2026-05-04',ziarno:37,
    uklad:{0:['Spokojny',7],2:['Tempo',8],4:['Spokojny',7],6:['Długi',14]},tempo:[345,338],tetno:[146,147],maks:181,przyrost:.004,ruch:true,przerwa:['2026-08-17','2026-09-20'],powrot:.55,
    wyniki:[['2026-06-14',10000,2910,'Dziesiątka nad rzeką']]},
  piotr:{nazwa:'Piotr, nieregularny',opis:'Biega, kiedy może. Zegarek bez tętna, część wpisów ręcznych, powtórzony import, poprawiony dystans, usunięty wpis, wyjazd za granicę.',start:'2026-05-18',ziarno:53,
    uklad:{1:['Spokojny',6],3:['Spokojny',8],6:[null,10]},tempo:[362,358],tetno:null,maks:null,przyrost:0,ruch:false,szansa:.55,wyniki:[]}}
export const ZAWODNICY=Object.keys(PROFILE)
export function zawodnik(klucz,dzis=DZIS,inne=null){
  const p=inne?{...PROFILE[klucz],...inne}:PROFILE[klucz],r=los(p.ziarno),zapisy=[],jednostki=[],treningi=[],regeneracja=[],odczucia=[],ile=dni(p.start,dzis)
  let nr=0
  const dodajZapis=(z)=>{zapisy.push({dostawca:'biegamy',wersja:1,strefa:'Europe/Warsaw',...z,id:z.id??String(++nr)});return zapisy.at(-1)}
  for(let i=0;i<=ile;i++){
    const d=dodaj(p.start,i),dt=(new Date(d+'T12:00:00Z').getUTCDay()+6)%7,post=i/ile,tydz=Math.floor(i/7),start=p.wyniki.find(w=>w[0]===d)
    const wPrzerwie=p.przerwa&&d>=p.przerwa[0]&&d<=p.przerwa[1],poPrzerwie=p.przerwa&&d>p.przerwa[1]
    // Co czwarty tydzień lżejszy; objętość rośnie o przyrost na tydzień.
    const skala=(1+p.przyrost*tydz)*(tydz%4===3?.75:1)*(poPrzerwie?Math.min(1,p.powrot+dni(p.przerwa[1],d)/7*.06):1)
    if(start){
      const [,m,c,nazwa,teren]=start
      dodajZapis({zrodlo:'gps',utc:utc(d,'10:00'),dzien:d,metry:Math.round(m*1.004),czas:c,ruch:c,grupa:'bieg',rodzaj:'Start',nazwa,szczegoly:{zawody:true,...(teren?{teren}:{})},...(p.tetno?{pomiary:{tetno:Math.round(p.maks*.93),tetnoMaks:p.maks-2,kadencja:182}}:{})})
      continue
    }
    const plan=p.uklad[dt]
    if(!plan||wPrzerwie)continue
    const [rodzajPlanu,km]=plan,rodzaj=rodzajPlanu,metryPlan=Math.round(km*skala*10)*100
    const idJ='j-'+klucz+'-'+d
    if(klucz!=='piotr')jednostki.push({id:idJ,data:d,typ:rodzaj==='Spokojny'?'Spokojny bieg':rodzaj==='Długi'?'Długi bieg':rodzaj==='Tempo'?'Bieg ciągły':rodzaj,cel:{metry:metryPlan,sekundy:null},stan:'zaplanowany'})
    // Opuszczony trening: zostaje w planie jako niewykonany.
    if(r()>(p.szansa??.93)){if(jednostki.length&&jednostki.at(-1).id===idJ)jednostki.at(-1).stan='niewykonany';continue}
    const tempoSp=p.tempo[0]+(p.tempo[1]-p.tempo[0])*post,wsp={Spokojny:1,Długi:1.03,Tempo:.86,Interwały:.95,null:1.01}[rodzaj]
    const metry=Math.round(metryPlan*(.96+r()*.08)),ruch=Math.round(metry*tempoSp*wsp/1000*(1+(r()-.5)*.03)),postoj=r()<.3?Math.round(20+r()*160):0
    const tetno=p.tetno?Math.round((p.tetno[0]+(p.tetno[1]-p.tetno[0])*post)*({Spokojny:1,Długi:1.02,Tempo:1.14,Interwały:1.1}[rodzaj]??1)+(r()-.5)*4):null
    const bieznia=klucz==='marek'&&dt===2&&d>='2026-12-01',stadion=rodzaj==='Interwały'
    const z={zrodlo:'gps',utc:utc(d,dt>=5?'09:00':'18:30'),dzien:d,metry,czas:ruch+postoj,ruch:p.ruch?ruch:null,grupa:'bieg',rodzaj,szczegoly:{...(bieznia?{teren:'Bieżnia mechaniczna'}:stadion?{teren:'Stadion'}:{})}}
    if(tetno){
      z.pomiary={tetno,tetnoMaks:Math.round(tetno*1.09),kadencja:Math.round(168+(360-tempoSp*wsp)/12+(r()-.5)*3),podejscia:bieznia?0:Math.round(metry/1000*(4+r()*6))}
      const lekko=Math.round(ruch*(rodzaj==='Tempo'?.35:rodzaj==='Interwały'?.5:.92))
      z.pomiary.strefyTetna=rodzaj==='Tempo'?[0,lekko,Math.round((ruch-lekko)*.3),ruch-lekko-Math.round((ruch-lekko)*.3),0]:rodzaj==='Interwały'?[Math.round(lekko*.4),lekko-Math.round(lekko*.4),Math.round((ruch-lekko)*.2),Math.round((ruch-lekko)*.5),ruch-lekko-Math.round((ruch-lekko)*.2)-Math.round((ruch-lekko)*.5)]:[Math.round(lekko*.3),lekko-Math.round(lekko*.3),ruch-lekko,0,0]
      if(['Spokojny','Długi','Tempo'].includes(rodzaj)&&metry>=5000)z.pomiary.okrazenia=okrazenia(metry,tempoSp*wsp,tetno,rodzaj==='Długi'?.06:.03,r)
    }
    const zapis=dodajZapis(z)
    if(rodzaj==='Interwały'){
      // Co trzeci raz 6 × 1000 m, w pozostałe wtorki 10 × 400 m. Jeden trening przerwany po czwartym powtórzeniu.
      const tys=tydz%3===0,cel=tys?{od:228,do:236}:{od:208,do:216},przerwany=d==='2026-11-24',plan2={powtorzen:tys?6:10,metry:tys?1000:400,tempo:cel,przerwa:tys?120:75}
      treningi.push({id:'biegamy/'+zapis.id,dzien:d,plan:plan2,odcinki:odcinki({n:przerwany?4:plan2.powtorzen,metry:plan2.metry,tempo:(cel.od+cel.do)/2-post*3+(d==='2026-12-15'?1:0),przerwa:plan2.przerwa,tetno:Math.round(p.maks*.88),r,zmeczenie:d==='2026-12-15'?.045:.012})})
    }
    const j=jednostki.at(-1)
    if(j?.id===idJ){j.stan='wykonany';j.wykonanie={metry,sekundy:zapis.czas,procent:{metry:Math.round(metry/metryPlan*100)}}}
    if(p.tetno){regeneracja.push({dzien:d,sen:Math.round(410+r()*70),hrv:Math.round(52+r()*14),tetno:Math.round(51+r()*5)});odczucia.push({dzien:d,feel:r()<.12?'bad':r()<.5?'mid':'good'})}
  }
  // Marek: trening siłowy w piątki, spacery w niedzielne popołudnia, sesja World, która nie wchodzi do kilometrów.
  if(klucz==='marek'){
    for(let d=p.start;d<=dzis;d=dodaj(d,7)){const pt=dodaj(d,4);if(pt<=dzis)dodajZapis({zrodlo:'recznie',utc:utc(pt,'07:00'),dzien:pt,metry:null,czas:2700,ruch:null,grupa:'sila',rodzaj:'Trening siłowy'})}
    for(const d of ['2026-10-18','2026-11-08','2026-12-13'])dodajZapis({zrodlo:'gps',utc:utc(d,'16:00'),dzien:d,metry:5200,czas:3900,ruch:3600,grupa:'inne',rodzaj:'Spacer'})
    dodajZapis({zrodlo:'gra',utc:utc('2026-12-10','20:00'),dzien:'2026-12-10',metry:5000,czas:1500,ruch:1500,grupa:'bieg',rodzaj:'Spokojny',szczegoly:{world:true}})
    // Bieg w noc zmiany czasu (25 października 2026, 03:00 → 02:00) i bieg tuż przed północą ostatniego dnia sezonu.
    dodajZapis({id:'dst',zrodlo:'gps',utc:utc('2026-10-25','01:30'),dzien:'2026-10-25',metry:6000,czas:1860,ruch:1850,grupa:'bieg',rodzaj:'Spokojny',pomiary:{tetno:139,tetnoMaks:150,kadencja:176,podejscia:20}})
    dodajZapis({id:'sezon',zrodlo:'gps',utc:utc('2026-10-31','23:20'),dzien:'2026-10-31',metry:5000,czas:1540,ruch:1535,grupa:'bieg',rodzaj:'Spokojny',pomiary:{tetno:140,tetnoMaks:152,kadencja:176,podejscia:12}})
  }
  if(klucz==='piotr'){
    const b=zapisy.filter(z=>z.grupa==='bieg')
    // Wpisy ręczne bez czasu ruchu, jeden bez dystansu, jeden bez rodzaju zostaje w układzie (niedziela).
    for(const i of [3,9,15])if(b[i]){b[i].zrodlo='recznie';b[i].ruch=null}
    if(b[6])b[6].metry=null
    // Poprawka dystansu: druga wersja tego samego zapisu. Liczy się tylko ona.
    const pop=b.at(-4);zapisy.push({...pop,wersja:2,metry:pop.metry+1200})
    // Usunięcie: zapis zostaje w historii jako nieaktywny.
    const us=b.at(-6);zapisy.push({...us,wersja:2,aktywny:false})
    // Powtórzony import tego samego biegu z zegarka (inny dostawca, ten sam start): nierozstrzygnięty i rozstrzygnięty.
    const d1=b.at(-2);zapisy.push({...d1,dostawca:'intervals',id:'i-'+d1.id,utc:d1.utc+20000,metry:d1.metry+40,wersja:1})
    const d2=b.at(-8);zapisy.push({...d2,dostawca:'intervals',id:'i-'+d2.id,metry:d2.metry+15,wersja:1,duplikatOd:'biegamy/'+d2.id})
    // Bieg za granicą: 23:30 w Nowym Jorku to już następny dzień w Polsce. Dzień treningu jest miejscowy.
    zapisy.push({dostawca:'biegamy',id:'ny',wersja:1,zrodlo:'gps',strefa:'America/New_York',utc:utc('2026-11-03','23:30','America/New_York'),metry:7000,czas:2590,ruch:null,grupa:'bieg',rodzaj:'Spokojny'})
  }
  return {klucz,nazwa:p.nazwa,opis:p.opis,dzis,maks:p.maks,zapisy,jednostki:jednostki.filter(j=>j.data<=dzis),treningi,regeneracja:p.tetno?regeneracja:null,odczucia:p.tetno?odczucia:null}
}

// Grupa trenera dowolnej wielkości: te same cztery profile z innym ziarnem, objętością i tempem. Co siódma osoba zamilkła, co dziewiąta ma starą
// synchronizację, co piąta biega bez tętna. Imiona są numerami: to nie są ludzie.
export function grupa(n,dzis=DZIS){
  return Array.from({length:n},(_,i)=>{
    const klucz=['ola','ewa','piotr','marek'][i%4],p=PROFILE[klucz],k=1+((i*7)%9-4)*.03,cisza=i%7===6,stara=i%9===8,bezTetna=i%5===4
    const z=zawodnik(klucz,cisza?dodaj(dzis,-12-(i%5)):stara?dodaj(dzis,-6):dzis,{ziarno:1000+i*17,tempo:p.tempo.map(t=>Math.round(t*k)),start:klucz==='marek'?'2026-05-04':p.start,wyniki:klucz==='marek'?p.wyniki.filter(w=>w[0]>='2026-05-04'):p.wyniki,...(bezTetna?{tetno:null,maks:null}:{})})
    return {id:'z'+String(i+1).padStart(3,'0'),nazwa:'Zawodnik '+String(i+1).padStart(3,'0'),profilProbny:klucz,zapisy:z.zapisy.map(x=>({...x,id:x.id})),jednostki:z.jednostki,treningi:z.treningi,
      synchronizacja:klucz==='piotr'&&!stara?null:{dostawca:'intervals',ostatnia:stara?dodaj(dzis,-6)+'T19:00:00Z':dzis+'T06:00:00Z'},
      profil:{...(z.maks?{tetnoMaks:{wartosc:z.maks,zrodlo:'podane przez zawodnika'}}:{}),...(i%6===0?{ftp:{wartosc:240+i,zrodlo:'test 20 min na pasku mocy (dane próbne)'}}:{})}}
  })
}
