// Dwadzieścia cztery zmyślone treningi do prób, demonstratora i niezależnego wzorca. Żaden nie pochodzi od człowieka ani z egzaminu.
// `prawda` opisuje to, co włożono do generatora, zanim cokolwiek policzono. Pliki powstają jako prawdziwe FIT, więc próba idzie tą samą drogą co trening z zegarka.
import {doFit,los} from '../swiat-przebieg.mjs'
import {czytajPrzebieg,przebieg} from '../przebieg.mjs'
const START={lat:51.1,lon:17.03},M=111194.93
// kroki: {m,tempo,tempoDo?} albo {s,tempo}: bieg; {stop:s}: stoper zatrzymany; {postoj:s}: stoi, zapis trwa. lap: okrążenie ręczne na końcu, praca, bezGps, kad.
export function zbuduj(kroki,{utc=Date.UTC(2026,9,3,7,0,0),ziarno=7,gps=true,tetno=true,wysokosc=true,kadencja=true,temperatura=null,moc=false,profil=()=>120,trasa='petla',szum=.015,dryf=.03,podsport=0,lapyAuto=false}={}){
  const r=los(ziarno),probki=[],lapy=[],stopy=[],cos=Math.cos(START.lat*Math.PI/180),calosc=kroki.reduce((n,k)=>n+(k.m??(k.tempo?k.s*1000/k.tempo:0)),0)
  let t=0,d=0,h=82,odLapu=0
  const dodaj=(v,bez,kad)=>{const x=trasa==='tam'&&d>calosc/2?calosc-d:d,R=trasa==='tam'?1e9:Math.max(300,calosc/(2*Math.PI*1.3)),pn=trasa==='tam'?x:R*Math.sin(x/R),ws=trasa==='tam'?0:R*(1-Math.cos(x/R))
    probki.push({t,d:Math.round(d*100)/100,...(gps&&!bez?{lat:START.lat+pn/M,lon:START.lon+ws/(M*cos)}:{}),...(tetno?{tetno:Math.round(h)}:{}),...(kadencja?{kad:v>.5?kad??Math.round((146+v*8)/2)*2:0}:{}),...(wysokosc?{wys:Math.round(profil(d)*5)/5}:{}),...(temperatura!==null?{temp:temperatura}:{}),...(moc?{moc:v>.5?Math.round(v*74):0}:{})})}
  const lap=o=>{if(t>odLapu)lapy.push({od:odLapu,do:t,...o});odLapu=t}
  dodaj(3)
  for(const k of kroki){
    if(k.stop){if(k.lap!==false&&k.praca===false)lap({});stopy.push([t,t+k.stop]);t+=k.stop;h=Math.max(80,h-k.stop*.35);if(k.praca===false)odLapu=t;dodaj(0);continue}
    if(k.postoj){for(let i=0;i<k.postoj;i++){t++;h+=(85-h)/45;dodaj(0)}continue}
    const cel=k.m?d+k.m:null,t0=t,d0=d,T=k.m??k.s
    while(cel!==null?d<cel-.5:t-t0<k.s){const u=(cel!==null?d-d0:t-t0)/T,tempo=k.tempo+((k.tempoDo??k.tempo)-k.tempo)*u,gora=(profil(d+10)-profil(d))/10*100;let v=1000/tempo*(1+(r()-.5)*2*szum);if(cel!==null&&d+v>cel)v=cel-d;t++;d+=v;const hc=70+v*26*(1+dryf*t/3600)+Math.max(-10,gora*3);h+=(hc-h)/(hc>h?25:35);dodaj(v,k.bezGps,k.kad)}
    if(k.lap||k.praca!==undefined)lap({praca:!!k.praca})
  }
  lap({praca:false})
  return {utc,probki,lapy,stopy,sport:1,podsport}
}
const km=(n,tempo,o={})=>({m:n*1000,tempo,...o}),seria=(ile,m,tempo,przerwa,{rozgrzewka=2000,schlodzenie=1500,zmiana=0,dluga=null}={})=>[{m:rozgrzewka,tempo:350,praca:false},...Array.from({length:ile},(_,i)=>[{m,tempo:tempo+zmiana*i,praca:true},...(i<ile-1?[{s:dluga===i+1?przerwa*2.5:przerwa,tempo:430,praca:false}]:[])]).flat(),{m:schlodzenie,tempo:360,praca:false}]
const gorka=(gdzie,dl,ile)=>d=>120+(d<gdzie?0:d<gdzie+dl?(d-gdzie)/dl*ile:d<gdzie+2*dl?(1-(d-gdzie-dl)/dl)*ile:0)
const P=(typ,o={})=>({wersja:1,kiedy:Date.UTC(2026,9,1),decyzja:'zapis',data:'2026-10-03',typ,autor:'trener',...o}),etapy=(ile,m,od,do_,przerwa)=>[{rodzaj:'Rozgrzewka',metry:2000,powtorzenia:1},{rodzaj:'Interwał',metry:m,powtorzenia:ile,przerwa:0,truchtSek:przerwa,tempo:od,tempoDo:do_},{rodzaj:'Schłodzenie',metry:1500,powtorzenia:1}]
export const PRZYKLADY=[
  {id:'01-poczatkujacy-3km',nazwa:'Początkujący, 3 km',kroki:[km(1,430),{postoj:40},km(1,440),{postoj:55},km(1,455)],opcje:{kadencja:false},prawda:{metry:3000,postoje:[40,55],charakter:null,najszybszy:1}},
  {id:'02-pierwsze-5km',nazwa:'Pierwsze 5 km bez zatrzymania',kroki:[km(5,405)],prawda:{metry:5000,postoje:[],charakter:null}},
  {id:'03-spokojne-10km',nazwa:'Spokojne 10 km',rodzaj:'Spokojny',kroki:[km(10,350)],prawda:{metry:10000,postoje:[],charakter:'Spokojny'}},
  {id:'04-zlamac-50',nazwa:'Próba złamania 50 minut na 10 km',rodzaj:'Start',szczegoly:{zawody:true},kroki:[km(6,298),km(4,306)],prawda:{metry:10000,postoje:[],charakter:'Start',czas:3012,polowy:'positive split'}},
  {id:'05-negative-split',nazwa:'Druga połowa szybsza',kroki:[km(4,340),km(4,320)],prawda:{metry:8000,polowy:'negative split',roznica:-20}},
  {id:'06-za-szybko',nazwa:'Zbyt szybki początek',kroki:[km(3,285),km(5,330)],prawda:{metry:8000,zwolnienie:4,polowy:'positive split'}},
  {id:'07-podbiegi',nazwa:'Bieg po górce',kroki:[km(3,330),km(1,385),km(1,310),km(3,330)],opcje:{profil:gorka(3000,1000,60)},prawda:{metry:8000,podbiegi:1,wGore:60,najwolniejszy:4}},
  {id:'08-dlugie-postoje',nazwa:'Miasto, długie postoje na światłach',lapyNaPostojach:true,kroki:[{m:1730,tempo:335,lap:true},{postoj:75},{m:910,tempo:335,lap:true},{postoj:140},{m:2260,tempo:335,lap:true},{postoj:45},{m:640,tempo:335,lap:true},{postoj:60},{m:1460,tempo:335,lap:true}],prawda:{metry:7000,postoje:[75,140,45,60],seria:false}},
  {id:'09-6x1km',nazwa:'6 × 1 km',rodzaj:'Interwały',kroki:seria(6,1000,240,120),plan:[P('Interwały',{metry:0,odcinki:etapy(6,1000,235,245,120)})],prawda:{powtorzen:6,tempo:240,przerwa:120,charakter:'Interwały',wTempie:6}},
  {id:'10-niedokonczone',nazwa:'Niedokończone 8 × 800 m',kroki:seria(7,800,225,90,{zmiana:3}),plan:[P('Interwały',{odcinki:etapy(8,800,222,232,90)})],prawda:{powtorzen:7,plan:8,brakuje:1,charakter:'Interwały'}},
  {id:'11-polmaraton',nazwa:'Półmaraton',rodzaj:'Start',szczegoly:{zawody:true},kroki:[{m:21097.5,tempo:318,tempoDo:322}],prawda:{metry:21097.5,charakter:'Start'}},
  {id:'12-maraton',nazwa:'Maraton ze ścianą na 32. kilometrze',rodzaj:'Start',szczegoly:{zawody:true},kroki:[km(31,330),{m:11195,tempo:385}],prawda:{metry:42195,zwolnienie:32,charakter:'Start'}},
  {id:'13-ultra',nazwa:'Ultramaraton 80 km',rodzaj:'Start',szczegoly:{zawody:true,teren:'Trail'},kroki:[km(25,420),{postoj:600},km(30,450),{postoj:900},km(25,500)],opcje:{profil:d=>400+150*Math.sin(d/4000)},prawda:{metry:80000,postoje:[600,900],charakter:'Start'}},
  {id:'14-bieznia',nazwa:'Bieżnia mechaniczna',szczegoly:{teren:'Bieżnia mechaniczna'},kroki:[km(7,330)],opcje:{gps:false,wysokosc:false,podsport:1},prawda:{metry:7000,slad:false,bieznia:true}},
  {id:'15-bez-pulsometru',nazwa:'Bez pulsometru',kroki:[km(6,335)],opcje:{tetno:false},prawda:{metry:6000,tetno:false}},
  {id:'16-uszkodzony-gps',nazwa:'GPS stoi, a licznik biegnie',kroki:[km(5,300)],usterka:'gps-stoi',prawda:{metry:5000,sporny:true}},
  {id:'17-dwa-zegarki',nazwa:'Dwa zegarki, jeden wysiłek',kroki:[km(10,330)],drugi:{metry:10040,przesuniecie:40},prawda:{metry:10000,wysilkow:1}},
  {id:'18-po-korekcie',nazwa:'Po ręcznej poprawce dystansu',kroki:[km(8,330)],korekta:{metry:8200,wersja:2},prawda:{metry:8200,plik:8000}},
  {id:'19-powrot-po-przerwie',nazwa:'Powrót po przerwie',rodzaj:'Spokojny',kroki:[km(5,375)],historia:'przerwa',prawda:{metry:5000,charakter:'Spokojny'}},
  {id:'20-bez-planu',nazwa:'Bieg bez planu, tam i z powrotem',kroki:[km(4,345),km(4,330)],opcje:{trasa:'tam'},prawda:{metry:8000,powrot:-15}},
  {id:'21-piramida',nazwa:'Piramida 400–800–1200–800–400',kroki:[{m:2000,tempo:350,praca:false},...[400,800,1200,800,400].flatMap((m,i,l)=>[{m,tempo:225+m/100,praca:true},...(i<l.length-1?[{s:100,tempo:430,praca:false}]:[])]),{m:1500,tempo:360,praca:false}],prawda:{powtorzen:5,porownywalne:false}},
  {id:'22-dluga-przerwa',nazwa:'10 × 400 m, jedna dłuższa przerwa',kroki:seria(10,400,210,75,{dluga:6}),prawda:{powtorzen:10,dlugaPo:6}},
  {id:'23-progresja',nazwa:'Coraz szybciej',kroki:[km(3,360),km(3,335),km(3,310)],prawda:{metry:9000,charakter:'Progresja'}},
  {id:'24-zla-kadencja',nazwa:'Kadencja 496 w pliku',kroki:[{...km(5,330),kad:496}],prawda:{metry:5000,kadencja:false}}]
// Dziennik osoby do porównań: trzy spokojne biegi w tygodniu przez 14 miesięcy, powoli szybsze. Zmyślony, z ziarna.
export function dziennikProbny({przerwa=false,ziarno=11,do:koniec='2026-10-02'}={}){
  const r=los(ziarno),w=[],K=Date.parse(koniec+'T06:00:00Z')
  for(let i=420,nr=0;i>=0;i-=1){const utc=K-i*864e5,dz=new Date(utc).getUTCDay();if(![2,4,0].includes(dz)||przerwa&&i<60)continue;const metry=dz===0?14000+Math.round(r()*3000):[8000,10000,5000][nr++%3]+Math.round(r()*120),tempo=362-(420-i)*.03+(r()-.5)*8,ruch=Math.round(metry*tempo/1000);w.push({dostawca:'fit',id:'h'+i,wersja:1,utc,dzien:new Date(utc).toISOString().slice(0,10),grupa:'bieg',rodzaj:dz===0?'Długi':'Spokojny',metry,czas:ruch+Math.round(r()*40),ruch})}
  return w
}
export function zbudujPrzyklad(x){
  const s=zbuduj(x.kroki,x.opcje)
  if(x.usterka==='gps-stoi'){const a=s.probki[60];for(const q of s.probki.slice(60)){q.lat=a.lat;q.lon=a.lon}}
  const bajty=doFit(s),p=przebieg(czytajPrzebieg(bajty,x.id+'.fit'),0),ruch=p.czas-p.przerwy.reduce((n,y)=>n+y.do-y.od,0),metry=x.korekta?.metry??Math.round(p.metry)
  const bieg={klucz:'fit/'+x.id,dostawca:'fit',id:x.id,wersja:x.korekta?.wersja??1,utc:s.utc,dzien:'2026-10-03',grupa:'bieg',metry,czas:Math.round(p.czas),ruch:Math.round(ruch),rodzaj:x.rodzaj??null,...(x.szczegoly?{szczegoly:x.szczegoly}:{}),...(x.korekta?{poprawiony:true}:{}),...(x.usterka==='gps-stoi'?{doWyjasnienia:true}:{})}
  return {...x,bajty,surowe:s,przebieg:p,wpis:bieg,dziennik:[...dziennikProbny({przerwa:x.historia==='przerwa'}),bieg],wersjePlanu:x.plan??[]}
}
