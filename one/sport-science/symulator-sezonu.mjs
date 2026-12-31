// Symulator sezonu Fair Play: 500 osób, do trzech urządzeń, dwa lata. Wszystko zmyślone, z ziarna: to samo ziarno daje te same dane co do bajtu.
// Zna prawdę o każdym wysiłku (ile naprawdę przebiegnięto), więc widać, kto dostał za dużo albo za mało. Częstości zdarzeń i błędy urządzeń to ZAŁOŻENIA, nie pomiary.
import {dzienLokalny} from './zasady-wysilku.mjs'
export const ZALOZENIA=Object.freeze({bladZegarka:'średnio 0,2%, odchylenie 0,6%',bladTelefonu:'średnio 0,8%, odchylenie 1,2%',bladCzujnika:'średnio 0%, odchylenie 1%',urwanyZapis:.03,luka:.03,skokGps:.01,stalaPozycja:.006,podwojonySlad:.004,poznyImport:.03,poprawka:.02,usuniecieZrodla:.01,oznaczoneJakoOsobne:.03,nieuczciwych:.01,przesunietyZegar:.002,zlaDyscyplina:.05})
// Limit dnia jak domyślny w One: 100 km na osobę (one/AKCJE.md).
export const LIMIT_DNIA_M=100000
export const KONIEC=Date.UTC(2027,2,1,12)
const URZ=[['zegarek','sprzet',.002,.006],['telefon','gps',.008,.012],['czujnik','sprzet',0,.01]]
export function losuj(ziarno){let x=ziarno>>>0||1;const u=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return (x+.5)/2**32};for(let i=0;i<8;i++)u();return {u,n:(m,s)=>m+s*Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u()),z:p=>u()<p,k:l=>l[Math.floor(u()*l.length)]}}
// kolejnosc: 'losowa' | 'zegarek' | 'telefon' — które urządzenie dociera pierwsze. Reszta danych jest identyczna, więc różnice wyników pochodzą tylko z kolejności.
export function osoba(nr,{ziarno=2026,kolejnosc='losowa',lata=2}={}){
  const r=losuj(ziarno*1000003+nr*7919),id='z'+String(nr).padStart(3,'0'),nieuczciwy=r.z(ZALOZENIA.nieuczciwych),tempo=r.n(330,45),ileTyg=2+Math.floor(r.u()*4),ma=[r.z(.92),r.z(.65),r.z(.18)];if(!ma.some(Boolean))ma[1]=true
  const zmiana=r.z(.4)?Date.UTC(2025,Math.floor(r.u()*24),1):null,pomiary=[],prawda=[],zawody=[],decyzje={},wybory=[],potwierdzone=[],zgodaOrganizatora=[],od=Date.UTC(2025,0,1)
  for(let t=0,nW=0;t<lata*365;t++){
    if(!r.z(ileTyg/7))continue
    const rodzaj=r.u(),start=r.z(.018),miejsce=start?'teren':rodzaj<.76?'teren':rodzaj<.85?'stadion':rodzaj<.95?'bieżnia':'trenażer',rower=miejsce==='trenażer',tRano=t%7===6?8:r.z(.03)?22.7:r.z(.4)?5.5:16.5
    const utc=od+t*864e5+Math.round((tRano+r.u()*1.4)*3600)*1000,nom=start?r.k([5000,10000,10000,21097.5,42195]):null,metry=Math.round(nom?nom*(1+Math.max(0,r.n(.004,.003))):rower?r.n(25000,6000):Math.min(36000,Math.max(3000,r.n(9500,3800)))),v=rower?r.n(125,10):Math.min(560,Math.max(200,r.n(tempo*(nom?.9:1)*(metry>25000?1.08:1),12)))
    const ruch=Math.max(60,Math.round(metry*v/1000)),czas=ruch+(r.z(.3)?Math.round(r.u()*300):0),w={nr:nW++,utc,metry,czas,rower,dzien:dzienLokalny(utc),pomiary:[]}
    if(nom)zawody.push({id:id+'-s'+w.nr,dzien:w.dzien,nominalny:nom,czas})
    let uz=URZ.filter((_,i)=>ma[i]&&r.z(i===0?.96:.75));if(!uz.length)uz=[r.z(.5)?['wpis','recznie',0,0]:URZ[ma[0]?0:1]]
    if(zmiana&&utc>=zmiana-6048e5&&utc<zmiana+6048e5&&uz.some(x=>x[0]==='zegarek'))uz=[...uz,['nowyzegarek','sprzet',-.003,.006]]   // dwa tygodnie na zmianę: biegnie ze starym i nowym
    const baza=utc+czas*1000,losowe=uz.map(()=>r.u()),pierwszy=x=>kolejnosc==='zegarek'?(x[1]==='sprzet'?0:1):kolejnosc==='telefon'?(x[1]==='gps'?0:1):0
    uz.forEach((x,i)=>{
      const [n,zrodlo,sr,od_]=x,naBiezni=miejsce==='bieżnia',poz=r.z(ZALOZENIA.poznyImport)?Math.round((5+r.u()*115)*864e5):0
      let m=metry*(1+r.n(naBiezni?0:sr,naBiezni?.04:od_)),c=czas,s=utc+Math.round(r.n(0,4))*1000,luki=0,slad=zrodlo==='recznie'||naBiezni||rower||n==='czujnik'?null:m*(1+r.n(0,.01)),mv=r.z(.9)?ruch:null
      if(zrodlo!=='recznie'){
        if(r.z(ZALOZENIA.urwanyZapis)){const f=.15+r.u()*.8;m*=f;c=Math.max(30,Math.round(c*f));if(slad!==null)slad*=f;mv=null}
        else if(r.z(ZALOZENIA.luka)){luki=Math.round(c*(.03+r.u()*.3));m*=1-luki/c*r.u();mv=null}
        if(zrodlo==='gps'&&r.z(ZALOZENIA.skokGps)){m*=1.05+r.u()*.4;slad=m}
        if(slad!==null&&r.z(ZALOZENIA.stalaPozycja))slad=r.u()*30
        else if(slad!==null&&r.z(ZALOZENIA.podwojonySlad))slad=m*2
        if(r.z(ZALOZENIA.przesunietyZegar))s+=r.k([-1,1,2])*36e5
      }else{m=Math.round(m/100)*100;c=Math.round(c/60)*60;s=utc}
      const p={id:id+'-'+w.nr+'-'+n,zapisano:Math.round(Math.max(baza,s+c*1000)+poz+60000*(1+pierwszy(x)*600+losowe[i]*500)),utc:s,czas:c,ruch:mv===null?null:Math.min(mv,c),metry:Math.round(m),zrodlo,dyscyplina:rower&&!(zrodlo==='gps'&&r.z(ZALOZENIA.zlaDyscyplina))?'rower':'bieg',miejsce,luki,slad:slad===null?null:Math.round(slad),poprawki:[]}
      const po=()=>baza+Math.round((130+r.u()*200)*864e5)
      if(r.z(ZALOZENIA.poprawka)){const k=r.u(),z=r.z(.3)?po():p.zapisano+Math.round(r.u()*2*864e5);p.poprawki.push(k<.7?{zapisano:z,typ:'dystans',metry:nieuczciwy?Math.round(p.metry*1.2):metry}:{zapisano:z,typ:'czas',czas:Math.max(30,Math.round(p.czas*(1+r.n(0,.01))))})}
      if(r.z(ZALOZENIA.usuniecieZrodla)){const z=Math.max(p.zapisano,p.poprawki.at(-1)?.zapisano??0)+Math.round((1+r.u()*60)*864e5);p.poprawki.push({zapisano:z,typ:'wycofaj'});if(r.z(.2))p.poprawki.push({zapisano:z+864e5,typ:'przywroc'})}
      if(i&&(nieuczciwy||r.z(ZALOZENIA.oznaczoneJakoOsobne)))decyzje[p.id]='osobny'
      if(uz.length>1&&r.z(.01))wybory.push(p.id)
      const koncowe=p.poprawki.filter(z=>z.typ==='dystans').at(-1)?.metry??p.metry;if(Math.abs(koncowe-metry)<=metry*.03&&decyzje[p.id]!=='osobny'&&r.z(.7)){potwierdzone.push(p.id);zgodaOrganizatora.push(p.id)}
      pomiary.push(p);w.pomiary.push(p.id)
    })
    // Osoba, która wie, że biegła, nie usuwa wszystkiego: prawda liczy się tylko wtedy, gdy został choć jeden pomiar.
    prawda.push(w)
  }
  return {osoba:id,nieuczciwy,pomiary,wybory,decyzje,potwierdzone,zgodaOrganizatora,zawody,prawda}
}
const pn=(r,m)=>r+'-'+String(m).padStart(2,'0'),polnoc=d=>{let t=Date.parse(d+'T00:00Z')+864e5-3*36e5;while(dzienLokalny(t)<=d)t+=18e5;return t}
export function akcje(lata=2){
  const l=[];for(let r=2025;r<2025+lata;r++){for(let m=1;m<=12;m++){const od=pn(r,m)+'-01',kon=new Date(Date.UTC(r,m,0)).toISOString().slice(0,10);l.push({nazwa:'miesiąc '+pn(r,m),od,do:kon})}l.push({nazwa:'rok '+r,od:r+'-01-01',do:r+'-12-31'})}
  return l.map(a=>({...a,limitDniaM:LIMIT_DNIA_M,chwile:[polnoc(a.do),KONIEC]}))
}
export const sezon=({ile=500,...o}={})=>Array.from({length:ile},(_,i)=>osoba(i+1,o))
// Sto akcji: 24 miesięczne, 2 roczne i 74 o losowym początku i długości od 7 do 90 dni. Jedna jest zamrożona jak Bieg Mikołajkowy, trzy mają regulamin, który zabrania przeliczania, dwie niesprawdzony.
export function stoAkcji(ziarno=2026){
  const r=losuj(ziarno*31),l=akcje(),d0=Date.UTC(2025,0,1),D=n=>new Date(d0+n*864e5).toISOString().slice(0,10)
  for(let i=1;i<=74;i++){const dl=7+Math.floor(r.u()*84),p=Math.floor(r.u()*(730-dl)),kon=D(p+dl-1);l.push({nazwa:'akcja '+String(i).padStart(2,'0'),od:D(p),do:kon,limitDniaM:LIMIT_DNIA_M,chwile:[polnoc(kon),KONIEC]})}
  return l.map((a,i)=>({...a,zamrozona:i===30,regulamin:[31,32,33].includes(i)?'zabrania':[34,35].includes(i)?'niesprawdzony':'pozwala'}))
}
