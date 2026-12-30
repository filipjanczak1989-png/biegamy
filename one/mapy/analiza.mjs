// Wspólna podstawa danych o jednym treningu dla map, wykresów, kart i odtwarzania. Bez sieci, bazy i ekranu.
// Liczenie zostaje w istniejących silnikach (przebieg.mjs, interwaly.mjs). Tu dochodzi to, czego w One nie było:
// luki położenia, tempo skorygowane o nachylenie, strefy tętna z jawnym źródłem granic, plan natywnego biegu i porównanie dwóch treningów.
// Każda miara ma wartość, jednostkę, źródło i kompletność. Brak pomiaru to wartość null i stan 'brak', nigdy zero.
import {miary,kilometry,okrazenia,najlepsze,czasWStrefach,dystansW,czasW,odleglosc} from '../przebieg.mjs'
import {podzial,planIWykonanie} from '../interwaly.mjs'

export const WERSJA='analiza-treningu-v1'
export const DYSTANSE=[400,1000,1609.344,5000,10000,21097.5,42195]
const zaokr=(x,n=0)=>x===null||x===undefined?null:Math.round(x*10**n)/10**n
export function miara(wartosc,jednostka,zrodlo,pokrycie=null,powod=null){
  const brak=wartosc===null||wartosc===undefined||Number.isNaN(wartosc)
  return {wartosc:brak?null:wartosc,jednostka,zrodlo:brak?null:zrodlo,kompletnosc:{stan:brak?'brak':pokrycie===null||pokrycie>=.98?'pełne':'częściowe',pokrycie:brak?null:pokrycie===null?null:zaokr(pokrycie,3),...(powod?{powod}:{})}}
}

// ── Luki położenia ──
// Miejsca, w których nie wiemy, którędy biegł człowiek: zapis bez położenia, dziura w zapisie albo przeskok odbiornika.
// Postój w jednym miejscu luką nie jest. Mapa rysuje lukę linią przerywaną i nie udaje, że zna drogę.
export function luki(p){
  const l=p.probki,w=[]
  if(!p.slad)return w
  const stal=(a,b)=>p.przerwy.some(x=>x.od<=a+1&&x.do>=b-1)
  let a=null,bez=0
  for(let i=0;i<l.length;i++){
    const x=l[i]
    if(x.lat===undefined){bez++;continue}
    const dt=a?x.t-a.t:x.t,prosta=a?odleglosc(a,x):0
    if(!a){if(x.t>10&&bez)w.push({od:0,do:x.t,rodzaj:p.ukryte?.some(q=>q.od<=1)?'ukryte':'brak położenia',metry:p.metry===null?null:x.d-l[0].d,prosta:null,odA:null,doB:{lat:x.lat,lon:x.lon}})}
    else if(x.skok||dt>10&&!(stal(a.t,x.t)&&prosta<30)){
      const zapis=p.lukiZapisu?.some(q=>q.od<=a.t+1&&q.do>=x.t-1)
      w.push({od:a.t,do:x.t,rodzaj:p.ukryte?.some(q=>q.od<=a.t+1&&q.do>=x.t-1)?'ukryte':dt<=10&&!bez?'przeskok':bez&&!zapis?'brak położenia':'brak zapisu',metry:p.metry===null?null:x.d-a.d,prosta,odA:{lat:a.lat,lon:a.lon},doB:{lat:x.lat,lon:x.lon}})
    }
    a=x;bez=0
  }
  if(a&&bez&&l.at(-1).t-a.t>10)w.push({od:a.t,do:l.at(-1).t,rodzaj:p.ukryte?.some(q=>q.do>=l.at(-1).t-1)?'ukryte':'brak położenia',metry:p.metry===null?null:l.at(-1).d-a.d,prosta:null,odA:{lat:a.lat,lon:a.lon},doB:null})
  return w
}
// Położenie w chwili t. W luce i poza śladem: null. Na postoju: miejsce postoju.
export function polozenieW(p,t,znaneLuki=luki(p)){
  const l=p.probki
  if(!p.slad||znaneLuki.some(x=>t>x.od&&t<x.do))return null
  let a=0,b=l.length-1
  while(a<b){const s=a+b+1>>1;if(l[s].t<=t)a=s;else b=s-1}
  let i=a,j=Math.min(l.length-1,a+1)
  while(i>0&&l[i].lat===undefined)i--
  while(j<l.length-1&&l[j].lat===undefined)j++
  const A=l[i],B=l[j]
  if(A.lat===undefined)return B.lat===undefined?null:{lat:B.lat,lon:B.lon}
  if(B.lat===undefined||B.t<=A.t||t<=A.t)return {lat:A.lat,lon:A.lon}
  const k=Math.min(1,(t-A.t)/(B.t-A.t))
  return {lat:A.lat+(B.lat-A.lat)*k,lon:A.lon+(B.lon-A.lon)*k}
}

// ── Tempo skorygowane o nachylenie ──
// Koszt biegu po nachyleniu według Minettiego i in. (2002), J/kg/m, dla nachyleń od −45% do +45%. Liczymy z nachylenia, które przebieg.mjs
// wyznacza z odcinka co najmniej 40 m, i ucinamy je do ±30%, bo większe w zapisie zegarka to zwykle szum wysokości.
// Wynik to tempo, jakie ten sam wysiłek dałby na płaskim. To model, nie pomiar, i tak jest podpisany.
export const koszt=i=>155.4*i**5-30.4*i**4-43.3*i**3+46.3*i**2+19.5*i+3.6
export function skorygowane(p,od=0,koniec=p.czas){
  const l=p.probki
  let rowne=0,znane=0,wszystko=0,sek=0
  for(let i=1;i<l.length;i++){
    const a=l[i-1],b=l[i],dt=b.t-a.t,dd=b.d-a.d
    if(b.t<=od||a.t>=koniec||!(dd>0)||dt>10||dd/dt<.5)continue
    wszystko+=dd
    if(b.nach===undefined)continue
    const n=Math.max(-.3,Math.min(.3,b.nach/100))
    znane+=dd;rowne+=dd*koszt(n)/koszt(0);sek+=dt
  }
  if(!(znane>0)||znane<wszystko*.5)return {tempo:null,pokrycie:wszystko?znane/wszystko:0,wspolczynnik:null}
  return {tempo:sek/rowne*1000,pokrycie:znane/wszystko,wspolczynnik:rowne/znane}
}

// ── Strefy tętna ──
// Granice podaje człowiek albo profil. Z samego tętna maksymalnego powstają cztery progi: 60, 70, 80 i 90%. Bez żadnego z nich stref nie ma.
export function strefyTetna(p,tetno){
  if(!p.ma.tetno)return {stan:'brak',powod:'trening nie ma tętna'}
  const granice=tetno?.granice??(tetno?.maks>=120&&tetno.maks<=240?[.6,.7,.8,.9].map(x=>Math.round(x*tetno.maks)):null)
  if(!Array.isArray(granice)||granice.length!==4||granice.some((g,i)=>!(g>0)||i&&g<=granice[i-1]))return {stan:'brak',powod:'brak granic stref: potrzebne tętno maksymalne albo własne progi'}
  const w=czasWStrefach(p,'tetno',granice),razem=w.strefy.reduce((n,x)=>n+x,0)
  return {stan:'policzone',granice,zrodloGranic:tetno.granice?'progi podane przez osobę':'60, 70, 80 i 90% tętna maksymalnego podanego przez osobę',jednostka:'s',sekundy:w.strefy.map(x=>zaokr(x)),bezPomiaru:zaokr(w.bez),pokrycie:zaokr(razem/Math.max(1,razem+w.bez),3)}
}

// ── Plan natywnego biegu a wykonanie ──
// Plan native-run-v1 to {id, wersja, odcinki}. Odcinki idą po kolei: {rodzaj, metry} albo {rodzaj, sekundy}, opcjonalnie tempo [szybkie, wolne] w s/km.
// Odcinek, którego bieg nie objął, ma stan 'nie zaczęty' albo 'przerwany' i nie dostaje oceny tempa.
export function planNatywny(p,plan){
  const odcinki=Array.isArray(plan)?plan:plan?.odcinki
  if(!Array.isArray(odcinki)||!odcinki.length||p.metry===null)return null
  let t=0
  return odcinki.map((o,i)=>{
    const od=t,koniec=o.metry?czasW(p,dystansW(p,od)+o.metry):od+o.sekundy,caly=o.metry?p.metry-dystansW(p,od)>=o.metry-.5:p.czas>=koniec-.5
    t=Math.min(p.czas,koniec)
    if(od>=p.czas-.5)return {nr:i+1,plan:o,stan:'nie zaczęty',wykonano:null,wTempie:null}
    const m=miary(p,od,t),[szybkie,wolne]=o.tempo??[]
    return {nr:i+1,plan:o,stan:caly?'wykonany':'przerwany',od,do:t,wykonano:{metry:zaokr(m.metry,1),czas:zaokr(m.czas,1),ruch:zaokr(m.ruch,1),tempo:zaokr(m.tempo,1)},
      wTempie:!o.tempo||m.tempo===null?null:m.tempo<szybkie?'za szybko':m.tempo>wolne?'za wolno':'w tempie'}
  })
}

// ── Całość ──
export function analiza(p,{tetno=null,plan=null,dystanse=DYSTANSE}={}){
  const m=miary(p),zL=luki(p),g=p.ma.wysokosc&&p.metry?skorygowane(p):null,zr=p.zrodlo??('plik '+p.format),dyst=p.zrodloDystansu??p.dystans
  const ruch=Math.max(1,m.ruch),l=p.probki
  let zPol=0
  const bezP=p.przerwy.filter(x=>x.skad==='brak pomiaru').reduce((n,x)=>n+x.do-x.od,0)
  for(let i=0;i<l.length-1;i++)if(l[i].lat!==undefined&&l[i+1].lat!==undefined)zPol+=Math.min(10,l[i+1].t-l[i].t)
  const polozenie=p.slad?Math.min(1,zPol/Math.max(1,p.czas)):null
  const wys=l.filter(x=>x.wys!==undefined).map(x=>x.wys),wysPok=wys.length/l.length
  const szac=p.natywny?.stan?.metrySzacowane>0?1-p.natywny.stan.metrySzacowane/Math.max(1,p.metry):null
  const km=p.metry>0&&p.metry/1000<=1000?kilometry(p).filter(x=>!(x.niepelny&&x.metry<10)).map(x=>{const s=g?skorygowane(p,x.od,x.do):null;return {...x,tempoSkorygowane:s?.tempo??null}}):[]
  let interwaly=null
  try{interwaly=podzial(p)}catch{interwaly=null}
  const planOne=plan?.one&&interwaly?planIWykonanie(plan.one,interwaly):null
  return {
    wersja:WERSJA,zrodlo:zr,format:p.format,dyscyplina:p.dyscyplina,utc:p.utc,nazwa:p.nazwa,uwagi:p.uwagi,
    miary:{
      dystans:miara(p.metry===null?null:zaokr(p.metry,1),'m',dyst,szac,szac!==null&&szac<1?'część dystansu oszacowana w lukach sygnału':p.dystans==='ślad GPS'?'dystans ze śladu GPS myli się zwykle o 1–2%':null),
      czasCalkowity:miara(zaokr(p.czas,1),'s',zr),
      czasRuchu:miara(zaokr(m.ruch,1),'s',p.przerwy.some(x=>x.skad==='stoper')?'stoper i brak ruchu w zapisie':'brak ruchu w zapisie',bezP?1-bezP/Math.max(1,p.czas):null,bezP?'odcinki bez pomiaru położenia nie liczą się ani do ruchu, ani do postoju':null),
      tempoSrednie:miara(zaokr(m.tempo,1),'s/km','dystans i czas ruchu',szac),
      tempoCalkowite:miara(zaokr(m.tempoCalkowite,1),'s/km','dystans i czas całkowity',szac),
      tempoSkorygowane:g?miara(zaokr(g.tempo,1),'s/km','model Minettiego (2002) z nachylenia, wysokość: '+zr,g.tempo===null?null:g.pokrycie,g.tempo===null?'nachylenie znane dla mniej niż połowy dystansu':null):miara(null,'s/km',null,null,p.metry?'trening nie ma wysokości':'trening nie ma dystansu'),
      tetnoSrednie:miara(zaokr(m.tetno?.srednia,1),'ud./min',zr,m.tetno?.pokrycie??null,m.tetno?null:'trening nie ma tętna'),
      tetnoMaks:miara(m.tetno?.max??null,'ud./min',zr,m.tetno?.pokrycie??null),
      kadencja:miara(zaokr(m.kadencja?.srednia,1),'kroki/min',zr,m.kadencja?.pokrycie??null,m.kadencja?null:'trening nie ma kadencji'),
      podejscia:miara(m.wGore,'m','suma zmian wysokości od 2 m, wysokość: '+zr,p.ma.wysokosc?wysPok:null,p.ma.wysokosc?null:'trening nie ma wysokości'),
      zejscia:miara(m.wDol,'m','suma zmian wysokości od 2 m, wysokość: '+zr,p.ma.wysokosc?wysPok:null),
      wysokoscMin:miara(wys.length?zaokr(wys.reduce((a,x)=>Math.min(a,x),Infinity),1):null,'m n.p.m.',zr,wysPok),
      wysokoscMaks:miara(wys.length?zaokr(wys.reduce((a,x)=>Math.max(a,x),-Infinity),1):null,'m n.p.m.',zr,wysPok),
      polozenie:miara(polozenie===null?null:zaokr(polozenie*100,1),'% czasu',zr,polozenie,p.slad?null:'trening nie ma śladu GPS')
    },
    kilometry:km,
    okrazenia:okrazenia(p),
    postoje:p.przerwy.filter(x=>x.skad!=='brak pomiaru').map(x=>({od:x.od,do:x.do,sekundy:zaokr(x.do-x.od,1),skad:x.skad,miejsce:polozenieW(p,x.od,zL)})),
    luki:zL.map(x=>({...x,sekundy:zaokr(x.do-x.od,1),metry:zaokr(x.metry,1),prosta:zaokr(x.prosta,1)})),
    przerwyPomiaru:p.przerwyPomiaru??[],
    strefyTetna:strefyTetna(p,tetno),
    najlepsze:p.metry>0?najlepsze(p,dystanse).map(x=>({...x,tempo:zaokr(x.czas/x.metry*1000,1),zrodlo:dyst})):[],
    interwaly,
    plan:plan?.natywny??p.plan?planNatywny(p,plan?.natywny??p.plan):planOne,
    natywny:p.natywny??null
  }
}

// ── Porównanie dwóch treningów ──
// Różnice stoją tylko przy miarach, które mają oba treningi. Przebieg różnicy czasu liczymy na wspólnym dystansie, co 500 m.
// „Ta sama trasa” wymaga śladu w obu: co najmniej 85% punktów jednego leży do 50 m od drugiego i dystanse różnią się najwyżej o 10%.
export function porownaj(a,b,{krok=500}={}){
  const A=analiza(a),B=analiza(b),r={}
  for(const k of Object.keys(A.miary)){
    const x=A.miary[k],y=B.miary[k]
    r[k]=x.wartosc===null||y.wartosc===null?{roznica:null,jednostka:x.jednostka,brakuje:[...(x.wartosc===null?['pierwszy']:[]),...(y.wartosc===null?['drugi']:[])]}:{roznica:zaokr(y.wartosc-x.wartosc,1),jednostka:x.jednostka,pierwszy:x.wartosc,drugi:y.wartosc}
  }
  const wspolny=a.metry&&b.metry?Math.min(a.metry,b.metry):0,przebieg=[]
  for(let d=krok;d<=wspolny+.5;d+=krok){const x=czasW(a,Math.min(d,a.metry)),y=czasW(b,Math.min(d,b.metry));przebieg.push({metry:d,pierwszy:zaokr(x,1),drugi:zaokr(y,1),roznica:zaokr(y-x,1)})}
  let taSamaTrasa=null
  if(a.slad&&b.slad){
    const pkt=p=>p.probki.filter(x=>x.lat!==undefined),pa=pkt(a),pb=pkt(b),co=Math.max(1,Math.floor(pb.length/300)),rz=Math.max(1,Math.floor(pa.length/1500)),wzor=pa.filter((_,i)=>i%rz===0)
    const probne=pb.filter((_,i)=>i%co===0),blisko=probne.filter(x=>wzor.some(y=>Math.abs(y.lat-x.lat)<.0006&&odleglosc(x,y)<=50)).length
    taSamaTrasa=blisko/probne.length>=.85&&Math.abs(a.metry-b.metry)/Math.max(a.metry,b.metry)<=.1
  }
  return {wersja:WERSJA,miary:r,wspolnyDystans:zaokr(wspolny,1),przebieg,taSamaTrasa}
}
