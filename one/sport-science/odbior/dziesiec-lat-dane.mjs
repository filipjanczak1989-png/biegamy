// Dziesięć lat zmyślonych biegaczy (Sports Brain VII). Napisany od zera: nie importuje symulator-sezonu.mjs, zasady-wysilku.mjs ani żadnego silnika One.
// Zna prawdę o każdym treningu: ile metrów naprawdę przebiegnięto, gdzie i kiedy. Częstości i błędy urządzeń to ZAŁOŻENIA, nie pomiary. To samo ziarno daje te same dane.
export const OD=Date.UTC(2027,0,1),LATA=10,ILE=500,TERAZ=Date.UTC(2037,1,1,12),DOBA=864e5,H=36e5
export const ZALOZENIA=Object.freeze({
  dwaPodobneTreningiDziennie:.15,podrozy:'0–3 w roku, 45% poza Europę, 3–16 dni',zmianaTelefonu:'co 2–4 lata',zmianaZegarka:'co 3–6 lat, w połowie na innego producenta',noweKontoProducenta:'ponowna synchronizacja ostatnich 90 dni pod nowymi numerami',
  bladZegarka:'stały dla modelu 0% ± 0,8% i losowy ± 0,5%',bladTelefonu:'stały dla modelu 0,6% ± 0,9% i losowy ± 1%',urwanyZapis:.02,zapisWDwochCzesciach:.012,utrataGps:.02,skokGps:.006,poznyImport:'3%, od 2 do 400 dni',
  zegarBezZmianyCzasu:'6% zegarków starszego typu: do 10 dni po zmianie czasu o godzinę źle',zegarPoPodrozy:'8% zegarków w podróży zostaje przy godzinie z domu i zapisuje ją jako miejscową',strefaZDomu:'25% zegarków w podróży zapisuje strefę domową przy dobrej chwili startu',jazdaZapisanaJakoBieg:.04,poprawka:.012,pomylkaWPoprawce:.15,ukrycie:.003})
// sfc32 rozsiany przez splitmix32: inny generator niż w poprzednim symulatorze.
export function los(...ziarna){
  let h=0x9e3779b9;const mix=()=>{h=h+0x9e3779b9|0;let t=h^h>>>16;t=Math.imul(t,0x21f0aaad);t^=t>>>15;t=Math.imul(t,0x735a2d97);return (t^t>>>15)>>>0}
  for(const z of ziarna)h=Math.imul(h^z,0x01000193)+mix()|0
  let a=mix(),b=mix(),c=mix(),d=1
  const u=()=>{const t=(a+b|0)+d|0;d=d+1|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;c=c+t|0;return (t>>>0)/4294967296}
  return {u,p:x=>u()<x,od:(x,y)=>x+(y-x)*u(),calk:(x,y)=>x+Math.floor(u()*(y-x+1)),z:l=>l[Math.floor(u()*l.length)],n:(m,s)=>m+s*Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u())}
}
const DALEKO=['America/New_York','America/Los_Angeles','Asia/Tokyo','Australia/Sydney','Pacific/Auckland','Asia/Dubai','Asia/Bangkok','America/Sao_Paulo'],BLISKO=['Europe/London','Europe/Athens','Europe/Madrid','Atlantic/Canary']
const fmt=new Map(),przes=new Map()
// Przesunięcie strefy wobec UTC w milisekundach, zapamiętane na godzinę.
export function przesuniecie(ms,strefa){
  const g=Math.floor(ms/H),k=strefa+g;let w=przes.get(k)
  if(w===undefined){let f=fmt.get(strefa);if(!f)fmt.set(strefa,f=new Intl.DateTimeFormat('en-US',{timeZone:strefa,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}))
    const p=Object.fromEntries(f.formatToParts(g*H).map(x=>[x.type,+x.value]));w=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-g*H;if(przes.size>4e5)przes.clear();przes.set(k,w)}
  return w
}
export const dzienW=(ms,strefa)=>new Date(ms+przesuniecie(ms,strefa)).toISOString().slice(0,10)
// Godzina na zegarze w danym miejscu → chwila. Godzina, której nie ma (zmiana czasu), przechodzi na następną.
const chwila=(dzien0,sekund,strefa)=>{const l=dzien0+sekund*1000;let t=l-przesuniecie(l,strefa);t=l-przesuniecie(t,strefa);return Math.round(t/1000)*1000}
const PRODUCENCI=['Alfa','Beta','Gamma'],TYPY=['Spokojny','Spokojny','Spokojny','Spokojny','Długi','Tempo','Interwały','Regeneracja']
export function biegacz(nr,{ziarno=2027,lata=LATA}={}){
  const r=los(ziarno,nr,11),q=los(ziarno,nr,22),e=los(ziarno,nr,33),kon=OD+Math.round(lata*365.25)*DOBA,dwa=r.p(ZALOZENIA.dwaPodobneTreningiDziennie),tempo=r.od(255,420),tygodniowo=r.od(1.8,5.6),sredni=r.od(6000,12500)
  const maZegarek=r.p(.72),maTelefon=!maZegarek||r.p(.45),dom='Europe/Warsaw'
  const telefony=[],zegarki=[]
  for(let t=OD,i=1;t<kon;t+=r.od(2,4)*365*DOBA,i++)telefony.push({od:Math.round(t),nazwa:'telefon '+i,blad:r.n(.006,.009)})
  if(maZegarek)for(let t=OD,i=1,prod=r.z(PRODUCENCI);t<kon;t+=r.od(3,6)*365*DOBA,i++){const byl=prod;if(i>1&&r.p(.5))prod=r.z(PRODUCENCI.filter(x=>x!==prod));zegarki.push({od:Math.round(t),nazwa:'zegarek '+prod+' '+i,blad:r.n(0,.008),recznyCzas:r.p(.06),nowyProducent:i>1&&prod!==byl})}
  const jaki=(l,t)=>l.findLast(x=>x.od<=t)
  const podroze=[];for(let rok=0;rok<lata;rok++)for(let i=r.calk(0,3);i>0;i--){const od=OD+Math.floor(r.od(rok*365.25,rok*365.25+365))*DOBA,s=r.p(.45)?r.z(DALEKO):r.z(BLISKO);podroze.push({od,do:od+r.calk(3,16)*DOBA,strefa:s,zegarZDomu:r.p(.08),strefaZDomu:r.p(.25)})}
  const prawda=[],pomiary=[];let nrT=0
  const dodaj=(utc,strefa,podroz,x)=>{
    const w={nr:nrT++,utc,strefa,dzien:dzienW(utc,strefa),dzienPl:dzienW(utc,dom),...x};if(prawda.length&&utc<prawda.at(-1).utc+prawda.at(-1).czas*1000+5*6e4)return null
    prawda.push(w);mierz(w,podroz);return w
  }
  function mierz(w,podroz){
    const tel=jaki(telefony,w.utc),zeg=maZegarek?jaki(zegarki,w.utc):null,uz=[]
    if(zeg&&e.p(.95))uz.push(['zegarek',zeg]);if(maTelefon&&e.p(zeg?.6:.96)||!uz.length&&e.p(.5))uz.push(['telefon',tel])
    if(!uz.length)uz.push(['wpis',null])
    // Dwa tygodnie po zakupie osoba biega czasem w obu zegarkach.
    const stary=zeg&&zegarki[zegarki.indexOf(zeg)-1];if(stary&&w.utc-zeg.od<14*DOBA&&e.p(.4))uz.push(['stary',stary])
    for(const [rodz,u] of uz){
      const zrodlo=rodz==='telefon'?'gps':rodz==='wpis'?'recznie':'sprzet',dostawca=rodz==='telefon'?'telefon':rodz==='wpis'?'reczny':'intervals',id=(rodz==='wpis'?'r':rodz==='telefon'?'t':rodz==='stary'?'s':'z')+w.nr
      let utc=w.utc+(rodz==='wpis'?0:Math.round(e.n(0,3))*1000),metry=w.metry*(1+(u?.blad??0)+(rodz==='wpis'?0:e.n(0,rodz==='telefon'?.01:.005))),czas=Math.max(30,w.czas+(rodz==='wpis'?0:Math.round(e.od(0,12)))),ruch=e.p(.85)?Math.min(czas,w.ruch):null,luka=0,skaza=null,strefa=w.strefa
      if(rodz==='wpis'){metry=Math.round(metry/100)*100;czas=Math.max(60,Math.round(czas/60)*60);ruch=null;strefa=dom;utc=chwila(Date.parse(w.dzien+'T00:00Z'),Math.round((w.utc+przesuniecie(w.utc,w.strefa)-Date.parse(w.dzien+'T00:00Z'))/9e5)*900,dom)}
      const poz=e.p(.03)?e.od(2,400)*DOBA:e.od(1,90)*6e4,baza={id,dostawca,zrodlo,urzadzenie:u?.nazwa??null,strefa,nr:w.nr,rodzaj:w.rower&&!(rodz==='telefon'&&e.p(ZALOZENIA.jazdaZapisanaJakoBieg))?'Rower':'bieg',typ:w.typ}
      if(rodz!=='wpis'){
        if(e.p(.02)){const f=e.od(.2,.95);metry*=f;czas=Math.max(30,Math.round(czas*f));ruch=null;skaza='urwany zapis'}
        else if(e.p(.02)){luka=Math.round(czas*e.od(.04,.35));metry*=1-luka/czas*e.od(.2,1);ruch=null;skaza='utrata GPS'}
        else if(rodz==='telefon'&&e.p(.006)){metry*=e.od(1.05,1.35);skaza='skok GPS'}
        if(podroz&&rodz!=='telefon'){if(podroz.zegarZDomu){utc-=przesuniecie(w.utc,dom)-przesuniecie(w.utc,w.strefa);skaza??='zegar po podróży'}else if(podroz.strefaZDomu)baza.strefa=dom}
        // Zegarek bez samoczynnej zmiany czasu: przez kilka dni po ostatniej niedzieli marca i października o godzinę źle.
        if(u?.recznyCzas&&!podroz){const ro=przesuniecie(w.utc,dom),rp=przesuniecie(w.utc-(3+nr%8)*DOBA,dom);if(ro!==rp){utc+=rp-ro;utc+=0;skaza??='zegar bez zmiany czasu'}}
      }
      const zap=Math.max(utc,w.utc)+w.czas*1000+Math.round(poz)
      const wpis=(dod={})=>({...baza,utc,metry:Math.max(1,Math.round(metry)),czas,ruch,lukaMs:luka*1000,zapisano:zap,skaza,poprawki:[],...dod})
      if(rodz!=='wpis'&&!skaza&&czas>900&&e.p(ZALOZENIA.zapisWDwochCzesciach)){
        // Osoba zatrzymała i uruchomiła zapis od nowa: dwie części, między nimi do trzech minut bez zapisu.
        const f=e.od(.25,.75),c1=Math.round(czas*f),dziura=Math.round(e.od(20,180)),c2=Math.max(30,czas-c1-dziura);pomiary.push(wpis({metry:Math.round(metry*c1/czas),czas:c1,ruch:null,skaza:'zapis w dwóch częściach'}),wpis({id:id+'b',utc:utc+(c1+dziura)*1000,metry:Math.round(metry*c2/czas),czas:c2,ruch:null,zapisano:zap+3e4,skaza:'zapis w dwóch częściach'}))
      }else pomiary.push(wpis())
    }
  }
  const d0=(OD-Date.UTC(1970,0,5))/DOBA
  for(let d=0;d*DOBA+OD<kon;d++){
    const dz=OD+d*DOBA,podroz=podroze.find(p=>dz>=p.od&&dz<p.do),strefa=podroz?.strefa??dom,tyg=(d0+d)%7,sezon=1+.18*Math.sin((d%365)/365*2*Math.PI),mmdd=new Date(dz).toISOString().slice(5,10)
    const sylwester=mmdd==='12-31'&&q.p(.12)
    if(!sylwester&&!q.p(Math.min(.95,tygodniowo*sezon/7*(podroz?.75:1))))continue
    const rower=q.p(.05),typ=tyg===6&&q.p(.6)?'Długi':q.z(TYPY),metry=Math.round(rower?q.od(12000,45000):q.p(.012)?q.z([5000,10000,21097,42195])*q.od(1.001,1.008):Math.max(2500,Math.min(44000,q.n(sredni*(typ==='Długi'?1.7:1),2300)))),v=rower?q.od(120,170):tempo*(typ==='Tempo'?.9:typ==='Interwały'?.93:typ==='Długi'?1.05:1)*q.n(1,.02),ruch=Math.round(metry*v/1000),czas=ruch+(q.p(.3)?Math.round(q.od(10,400)):0)
    // Pora: rano, po południu, późny wieczór (część przechodzi przez północ), Sylwester zawsze przez północ.
    const pora=sylwester?24*3600-q.od(.2,.7)*czas:q.p(.035)?23*3600+q.od(-600,2400):tyg===6?q.od(7,11)*3600:q.p(.42)?q.od(5,8)*3600:q.od(15.5,20.5)*3600
    const utc=chwila(dz,pora,strefa),x={metry,ruch,czas,rower,typ,para:null,polnoc:sylwester?'sylwester':null}
    // Dwa naprawdę podobne treningi jednego dnia: ta sama pętla albo droga do pracy i z powrotem, odstęp startów od 1 do 11 godzin.
    // rowno: przypadek celowo złośliwy, 15% par rusza równo 1, 2 albo 3 godziny po sobie, czyli tak jak zegar przestawiony o pełne godziny.
    if(dwa&&!rower&&!sylwester&&q.p(.45)){
      let rowno;const m=Math.round(Math.min(metry,q.od(4000,9000))),c=Math.round(m*v/1000),o=(rowno=q.p(.15))?q.z([1,2,3])*3600+q.od(-120,120):q.od(1.2,11)*3600,p1=q.od(5,9)*3600,para='p'+d
      const a=dodaj(chwila(dz,p1,strefa),strefa,podroz,{...x,metry:m,ruch:c,czas:c,para,rowno});if(a&&o>c+600){const s=1+q.n(0,.012);dodaj(chwila(dz,p1+o,strefa),strefa,podroz,{...x,metry:Math.round(m*(1+q.n(0,.006))),ruch:Math.round(c*s),czas:Math.round(c*s),para,rowno})}
    }else dodaj(utc,strefa,podroz,x)
  }
  // Zmiana producenta: nowe konto pobiera ostatnie 90 dni jeszcze raz, pod nowymi numerami, z dystansem zaokrąglonym do 10 m.
  for(const z of zegarki.filter(x=>x.nowyProducent))for(const p of pomiary.filter(p=>p.dostawca==='intervals'&&p.utc<z.od&&p.utc>=z.od-90*DOBA&&p.id[0]==='z'))pomiary.push({...p,id:'n'+p.id,metry:Math.max(10,Math.round(p.metry/10)*10),zapisano:z.od+H+p.nr,poprawki:[],skaza:'ponowny import'})
  const P=new Map(prawda.map(w=>[w.nr,w]))
  for(const p of pomiary)if(p.dostawca!=='wpis'&&e.p(ZALOZENIA.poprawka)){const w=P.get(p.nr),kiedy=p.zapisano+Math.round(e.od(.01,60)*DOBA),k=e.u();p.poprawki.push(k<.65?{zapisano:kiedy,operacja:'dystans',metry:e.p(ZALOZENIA.pomylkaWPoprawce)?Math.round(w.metry*e.od(1.05,1.3)):w.metry}:k<.85?{zapisano:kiedy,operacja:'czas',czas:Math.max(30,w.czas+Math.round(e.n(0,20)))}:{zapisano:kiedy,operacja:'wycofaj'});if(p.poprawki[0].operacja==='wycofaj'&&e.p(.6))p.poprawki.push({zapisano:kiedy+Math.round(e.od(.01,5)*DOBA),operacja:'przywroc'})}
  pomiary.sort((a,b)=>a.zapisano-b.zapisano||(a.id<b.id?-1:1))
  return {nr,dwa,podroze,telefony,zegarki,prawda,pomiary}
}
