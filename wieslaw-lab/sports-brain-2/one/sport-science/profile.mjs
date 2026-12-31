// Dziesięć syntetycznych profili sportowych (Sports Brain II). Żadna liczba nie pochodzi od prawdziwej osoby; generator jest deterministyczny.
// Profile różnią się nie tylko objętością, ale tym, co o osobie w ogóle wiadomo: czy jest pomiar czasu ruchu, tętno, przewyższenia, odcinki, wynik
// z zawodów, plan i kto go ułożył, ile urządzeń zapisuje ten sam bieg. Kształt danych jest ten sam, który dostaje kalkulator (dane-probne.mjs).
import {dodaj,dni} from './dziennik.mjs'
export const DZIS_PROFILI='2026-12-20'
const los=z=>{let s=z>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=(t+Math.imul(t^t>>>7,61|t))^t;return ((t^t>>>14)>>>0)/4294967296}}
const NAZWA_PLANU={Spokojny:'Spokojny bieg',Długi:'Długi bieg',Tempo:'Bieg ciągły'}
const WSP={Spokojny:1,Regeneracja:1.06,Długi:1.03,Tempo:.86,Interwały:.95,Rytmy:.97,Podbiegi:1.08}
const PROFILE={
  poczatkujaca:{nazwa:'Osoba rozpoczynająca bieganie',opis:'Cztery tygodnie biegania, trzy krótkie biegi w tygodniu, zegarek z GPS bez tętna, bez planu i bez startów.',
    start:'2026-11-23',ziarno:101,uklad:{1:['Spokojny',2.5],3:['Spokojny',3],5:['Spokojny',3.5]},tempo:450,tetno:null,ruch:true,plan:null,starty:[]},
  powrot:{nazwa:'Biegacz wracający po przerwie',opis:'Regularne bieganie od marca do sierpnia, dwanaście tygodni bez treningu, od czterech tygodni powrót na połowie objętości. Wynik na 10 km z maja.',
    start:'2026-03-02',ziarno:102,uklad:{0:['Spokojny',8],2:['Tempo',8],4:['Spokojny',7],6:['Długi',15]},tempo:335,tetno:148,maks:183,ruch:true,plan:'zawodnik',przerwy:[['2026-09-01','2026-11-22']],poPrzerwie:.5,
    starty:[['2026-05-17',10000,2815,'Dziesiątka majowa']]},
  rekreacyjny:{nazwa:'Zawodnik rekreacyjny',opis:'Trzy biegi w tygodniu od kwietnia, tętno z opaski, własny plan, jeden start na 5 km w październiku.',
    start:'2026-04-13',ziarno:103,uklad:{1:['Spokojny',6],3:['Spokojny',7],6:['Długi',11]},tempo:375,tetno:150,maks:186,ruch:true,plan:'zawodnik',starty:[['2026-10-18',5000,1600,'Piątka parkowa']]},
  ambitny:{nazwa:'Zawodnik ambitny',opis:'Sześć treningów w tygodniu według planu trenera, interwały we wtorki z zapisanymi odcinkami, starty na 10 km i w półmaratonie.',
    start:'2026-03-02',ziarno:104,uklad:{0:['Spokojny',10],1:['Interwały',12],2:['Regeneracja',7],3:['Spokojny',10],4:['Tempo',11],6:['Długi',22]},tempo:300,tetno:140,maks:185,ruch:true,plan:'trener',odcinki:{n:6,metry:1000,tempo:232,przerwa:120},
    starty:[['2026-04-19',10000,2345,'Dycha kwietniowa'],['2026-09-13',21097.5,5130,'Półmaraton wrześniowy'],['2026-11-08',10000,2300,'Dycha listopadowa']]},
  maratonka:{nazwa:'Maratonka',opis:'Pięć treningów w tygodniu według planu trenera, długie biegi do 30 km, półmaraton w czerwcu i maraton we wrześniu.',
    start:'2026-02-02',ziarno:105,uklad:{0:['Spokojny',10],1:['Tempo',12],3:['Spokojny',12],5:['Spokojny',8],6:['Długi',30]},tempo:330,tetno:144,maks:180,ruch:true,plan:'trener',
    starty:[['2026-06-07',21097.5,6220,'Półmaraton czerwcowy'],['2026-09-27',42195,13090,'Maraton jesienny']]},
  gorski:{nazwa:'Biegacz górski',opis:'Cztery treningi w tygodniu w terenie, około 70 m podejść na kilometr, start górski na 23 km z przewyższeniem 1350 m. Żadnego wyniku z płaskiej trasy.',
    start:'2026-03-02',ziarno:106,uklad:{1:['Spokojny',9],3:['Podbiegi',8],5:['Spokojny',10],6:['Długi',22]},tempo:400,tetno:146,maks:182,ruch:true,plan:'zawodnik',podejscia:70,teren:'Góry',
    starty:[['2026-08-22',23000,9900,'Bieg górski 23 km',{teren:'Góry',podejscia:1350}]]},
  stadion:{nazwa:'Zawodnik startujący na stadionie',opis:'Pięć treningów w tygodniu według planu trenera, powtórzenia po 200 m na stadionie, starty na 800 m, 1500 m i 3000 m. Żadnego wyniku na 5 km i dłużej.',
    start:'2026-03-02',ziarno:107,uklad:{0:['Spokojny',8],1:['Interwały',7],3:['Rytmy',6],4:['Spokojny',7],6:['Długi',12]},tempo:290,tetno:142,maks:192,ruch:true,plan:'trener',odcinki:{n:8,metry:200,tempo:140,przerwa:90},
    starty:[['2026-06-06',800,118.4,'Mityng 800 m',{teren:'Stadion'}],['2026-06-20',1500,245.2,'Mityng 1500 m',{teren:'Stadion'}],['2026-09-05',3000,535,'Mityng 3000 m',{teren:'Stadion'}]]},
  nieregularny:{nazwa:'Osoba z bardzo nieregularnymi treningami',opis:'Biega od kwietnia, kiedy może: średnio raz w tygodniu, z przerwami po kilka tygodni. Ostatni bieg 16 dni temu. Bez planu i bez startów.',
    start:'2026-04-06',ziarno:108,uklad:{1:['Spokojny',5],3:['Spokojny',6],6:['Spokojny',8]},tempo:390,tetno:null,ruch:true,plan:null,szansa:.3,cisza:16,starty:[]},
  urzadzenia:{nazwa:'Zawodnik korzystający z kilku urządzeń',opis:'Cztery biegi w tygodniu zapisywane zegarkiem; od dziesięciu tygodni ten sam bieg zapisuje też telefon. Połowa par jest rozstrzygnięta, połowa czeka.',
    start:'2026-06-01',ziarno:109,uklad:{0:['Spokojny',8],2:['Spokojny',8],4:['Tempo',8],6:['Długi',16]},tempo:320,tetno:145,maks:184,ruch:true,plan:'zawodnik',drugie:70,starty:[['2026-10-11',10000,2640,'Dziesiątka jesienna']]},
  bezZegarka:{nazwa:'Osoba bez zegarka',opis:'Trzy biegi w tygodniu wpisywane ręcznie: dystans z mapy zaokrąglony do pół kilometra, czas do minuty, co szósty wpis bez dystansu. Bez czasu ruchu, tętna i przewyższeń.',
    start:'2026-05-04',ziarno:110,uklad:{1:['Spokojny',5],4:['Spokojny',5],6:['Długi',9]},tempo:400,tetno:null,ruch:false,reczne:true,plan:'zawodnik',starty:[['2026-09-13',5000,1770,'Bieg osiedlowy 5 km']]}}
export const PROFILE_SPORTOWE=Object.keys(PROFILE)
export const opisProfilu=k=>({klucz:k,nazwa:PROFILE[k].nazwa,opis:PROFILE[k].opis})
export function profil(klucz,dzis=DZIS_PROFILI){
  const p=PROFILE[klucz],r=los(p.ziarno),zapisy=[],jednostki=[],treningi=[],regeneracja=[],odczucia=[],ile=dni(p.start,dzis),koniec=p.cisza?dodaj(dzis,-p.cisza):dzis
  let nr=0
  const chwila=(d,g=17)=>Date.parse(d+'T'+String(g).padStart(2,'0')+':00:00Z'),zapis=z=>{zapisy.push({dostawca:'biegamy',wersja:1,strefa:'Europe/Warsaw',...z,id:z.id??String(++nr)});return zapisy.at(-1)}
  for(let i=0;i<=ile+6;i++){
    const d=dodaj(p.start,i),dt=(new Date(d+'T12:00:00Z').getUTCDay()+6)%7,tydz=Math.floor(i/7),start=p.starty.find(s=>s[0]===d),przyszly=d>=dzis
    const wPrzerwie=p.przerwy?.some(([a,b])=>d>=a&&d<=b),po=p.przerwy?.find(([,b])=>d>b)
    if(start&&!przyszly){
      const [,m,c,nazwa,s={}]=start,naStadionie=s.teren==='Stadion'
      zapis({zrodlo:p.reczne?'recznie':'gps',utc:chwila(d,10),dzien:d,metry:naStadionie||p.reczne?m:Math.round(m*1.004),czas:c,ruch:p.ruch?c:null,grupa:'bieg',rodzaj:'Start',nazwa,szczegoly:{zawody:true,...(s.teren?{teren:s.teren}:{})},
        ...(p.tetno?{pomiary:{tetno:Math.round(p.maks*.93),tetnoMaks:p.maks-2,kadencja:184,...(s.podejscia?{podejscia:s.podejscia}:naStadionie?{podejscia:0}:{})}}:{})})
      continue
    }
    const u=p.uklad[dt]
    if(!u||wPrzerwie)continue
    const [rodzaj,km]=u,skala=(tydz%4===3?.8:1)*(po?Math.min(1,p.poPrzerwie+dni(po[1],d)/7*.05):1),metryPlan=Math.round(km*skala*10)*100,idJ='j-'+klucz+'-'+d
    if(p.plan)jednostki.push({id:idJ,data:d,typ:NAZWA_PLANU[rodzaj]??rodzaj,cel:{metry:metryPlan,sekundy:null},stan:'zaplanowany',autor:p.plan})
    if(przyszly)continue
    if(d>koniec||r()>(p.szansa??.92)){if(p.plan)jednostki.at(-1).stan='niewykonany';continue}
    const tempo=p.tempo*(WSP[rodzaj]??1),surowe=Math.round(metryPlan*(.95+r()*.09)),bezDystansu=p.reczne&&zapisy.length%6===5
    const metry=p.reczne?Math.max(500,Math.round(surowe/500)*500):surowe,ruch=Math.round(metry*tempo/1000*(1+(r()-.5)*.04)),postoj=r()<.3?Math.round(20+r()*160):0,czas=p.reczne?Math.round((ruch+postoj)/60)*60:ruch+postoj
    const tetno=p.tetno?Math.round(p.tetno*({Tempo:1.14,Interwały:1.1,Rytmy:1.06,Podbiegi:1.08,Długi:1.02,Regeneracja:.95}[rodzaj]??1)+(r()-.5)*4):null,naStadionie=p.odcinki&&['Interwały','Rytmy'].includes(rodzaj)&&p.odcinki.metry<=400
    const z=zapis({zrodlo:p.reczne?'recznie':'gps',utc:chwila(d,dt>=5?9:17),dzien:d,metry:bezDystansu?null:metry,czas,ruch:p.ruch?ruch:null,grupa:'bieg',rodzaj,szczegoly:{...(naStadionie?{teren:'Stadion'}:p.teren?{teren:p.teren}:{})},
      ...(tetno||p.podejscia?{pomiary:{...(tetno?{tetno,tetnoMaks:Math.round(tetno*1.09),kadencja:Math.round(170+(360-tempo)/12)}:{}),podejscia:naStadionie?0:Math.round(metry/1000*(p.podejscia??5)*(.8+r()*.4))}}:{})})
    if(rodzaj==='Interwały'&&p.odcinki){
      const o=p.odcinki,l=[{rodzaj:'rozgrzewka',metry:2000,czas:Math.round(2*p.tempo*1.05)}]
      for(let k=0;k<o.n;k++){l.push({rodzaj:'praca',metry:o.metry,czas:Math.round(o.metry*(o.tempo+(r()-.5)*4)/100)/10,tetno:Math.round(p.maks*.88+k)});if(k<o.n-1)l.push({rodzaj:'przerwa',metry:Math.round(o.przerwa*2),czas:o.przerwa})}
      treningi.push({id:'biegamy/'+z.id,dzien:d,plan:{powtorzen:o.n,metry:o.metry,tempo:{od:o.tempo-4,do:o.tempo+4},przerwa:o.przerwa},odcinki:[...l,{rodzaj:'schlodzenie',metry:1500,czas:Math.round(1.5*p.tempo*1.08)}]})
    }
    if(p.plan){const j=jednostki.at(-1);j.stan='wykonany';j.wykonanie={metry:bezDystansu?null:metry,sekundy:czas,procent:bezDystansu?{}:{metry:Math.round(1000*metry/metryPlan)/10}}}
    if(p.tetno){regeneracja.push({dzien:d,sen:Math.round(400+r()*80),hrv:Math.round(50+r()*16),tetno:Math.round(50+r()*6)});odczucia.push({dzien:d,feel:r()<.1?'bad':r()<.5?'mid':'good'})}
    // Drugie urządzenie: telefon zapisuje ten sam bieg 15 s później, z dystansem o 0,6% dłuższym. Co druga para jest już rozstrzygnięta przez osobę.
    if(p.drugie&&dni(d,dzis)<=p.drugie){const para=zapisy.filter(x=>x.dostawca==='telefon').length;zapisy.push({...z,dostawca:'telefon',id:'t-'+z.id,utc:z.utc+15000,metry:Math.round(metry*1.006),czas:czas+5,ruch:ruch+3,pomiary:undefined,...(para%2?{duplikatOd:'biegamy/'+z.id}:{})})}
  }
  return {klucz,nazwa:p.nazwa,opis:p.opis,dzis,maks:p.maks??null,zapisy,jednostki,treningi,regeneracja:p.tetno?regeneracja:null,odczucia:p.tetno?odczucia:null}
}
