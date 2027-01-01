// Zmyślone treningi po trasach o znanym kształcie: stadion, pętla, wahadło, serpentyny. Tylko do prób, odbioru i demonstratora.
// Nie pochodzą z żadnego urządzenia ani od żadnej osoby. Miejsce na mapie jest umowne.
// Prawda o każdym treningu (dystans, czas, postoje, podejścia) wychodzi razem z próbkami, żeby wynik dało się sprawdzić niezależnie.
import {los} from '../swiat-przebieg.mjs'

const M=111194.93
export const POCZATEK={lat:51.1,lon:17.03}
// Ścieżka po łamanej w metrach (wschód, północ). tryb: 'raz', 'petla' (po końcu znów od początku), 'wahadlo' (tam i z powrotem).
export function sciezka(punkty,tryb='petla'){
  const l=tryb==='petla'?[...punkty,punkty[0]]:punkty,s=[0]
  for(let i=1;i<l.length;i++)s.push(s[i-1]+Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]))
  const dl=s.at(-1)
  return {dlugosc:dl,tryb,w(d){
    let u=tryb==='raz'?Math.min(d,dl):tryb==='petla'?d%dl:(d%(2*dl)>dl?2*dl-d%(2*dl):d%(2*dl))
    let a=0,b=s.length-1
    while(b-a>1){const m=a+b>>1;if(s[m]<=u)a=m;else b=m}
    const k=s[b]>s[a]?(u-s[a])/(s[b]-s[a]):0
    return [l[a][0]+(l[b][0]-l[a][0])*k,l[a][1]+(l[b][1]-l[a][1])*k]
  }}
}
const luk=(sx,sy,r,od,ile,n=90)=>Array.from({length:n+1},(_,i)=>{const k=od+ile*i/n;return [sx+r*Math.cos(k),sy+r*Math.sin(k)]})
export const KSZTALTY={
  // Bieżnia 400 m: dwie proste po 84,39 m i dwa łuki. Linia biegu leży 30 cm od krawężnika, stąd promień 36,8 m.
  stadion:()=>sciezka([...luk(84.39,36.8,36.8,-Math.PI/2,Math.PI),...luk(0,36.8,36.8,Math.PI/2,Math.PI)].slice(0,-1)),
  petla:(metry=2500)=>{const r=metry/(2*Math.PI);return sciezka(luk(0,r,r,-Math.PI/2,2*Math.PI,360).slice(0,-1))},
  wahadlo:(metry=1000,kat=.5)=>sciezka([[0,0],[metry*Math.cos(kat),metry*Math.sin(kat)]],'wahadlo'),
  // Osiedlowa pętla z ostrymi rogami i krótkim dobiegiem tą samą ulicą w obie strony.
  miasto:()=>sciezka([[0,0],[420,0],[420,310],[980,310],[980,-240],[1500,-240],[1500,620],[760,620],[760,940],[-180,940],[-180,310],[0,310]]),
  // Serpentyny: zakosy w poprzek stoku, wahadłowo, czyli podejście i zejście tą samą drogą.
  serpentyny:(zakosow=14,szer=380,krok=70)=>sciezka(Array.from({length:zakosow+1},(_,i)=>[i%2?szer:0,i*krok]).flatMap(([x,y],i,l)=>i<l.length-1?[[x,y],[x?x+18:-18,y+krok/2]]:[[x,y]]),'wahadlo'),
  osemka:(r=250)=>sciezka([...luk(0,r,r,-Math.PI/2,2*Math.PI,180).slice(0,-1),...luk(0,-r,r,Math.PI/2,-2*Math.PI,180).slice(0,-1)])
}
// kroki: [{s, v, vDo?, praca?, lap?}] bieg; {s, postoj:true} stoi, zapis trwa; {s, stop:true} stoper zatrzymany, próbek nie ma;
// {s, v, bezGps:true} próbki bez położenia (tunel); {s, v, bezZapisu:true} biegnie, a zapisu nie ma wcale (utrata sygnału w pliku GPX).
export function trasaProbna(kroki,{ksztalt=KSZTALTY.petla(),utc=Date.UTC(2026,9,3,7,0,0),ziarno=7,gps=true,tetno=true,kadencja=true,wysokosc=true,szumGps=0,szumTempa=.02,spoczynkowe=50,wrazliwosc=26,start=POCZATEK,gora=()=>120,dystansUrzadzenia=true}={}){
  const r=los(ziarno),probki=[],lapy=[],stopy=[],cos=Math.cos(start.lat*Math.PI/180)
  const gauss=()=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r())
  let t=0,d=0,h=spoczynkowe+30,wGore=0,wDol=0,w0=gora(0),ruch=0
  const prawda={postoje:[],luki:[]}
  const dodaj=(v,pozycja=gps)=>{
    const [x,y]=ksztalt.w(d),wys=gora(d)
    probki.push({t,...(dystansUrzadzenia?{d:Math.round(d*100)/100}:{}),...(pozycja?{lat:start.lat+(y+gauss()*szumGps)/M,lon:start.lon+(x+gauss()*szumGps)/(M*cos)}:{}),...(tetno?{tetno:Math.round(h)}:{}),
      ...(kadencja?{kad:v>.5?Math.round((148+v*8)/2)*2:0}:{}),...(wysokosc?{wys:Math.round(wys*10)/10}:{})})
  }
  dodaj(kroki[0].v??0)
  for(const k of kroki){
    const od=t
    if(k.stop){stopy.push([t,t+k.s]);prawda.postoje.push({od:t,do:t+k.s,skad:'stoper'});t+=k.s;h=Math.max(spoczynkowe+25,h-k.s*.35);lapy.push({od,do:t,stop:true});dodaj(0);continue}
    if(k.postoj)prawda.postoje.push({od:t,do:t+k.s,skad:'brak ruchu'})
    if(k.bezGps||k.bezZapisu)prawda.luki.push({od:t,do:t+k.s,rodzaj:k.bezGps?'brak położenia':'brak zapisu'})
    for(let i=0;i<k.s;i++){
      const v=k.postoj?0:(k.v+((k.vDo??k.v)-k.v)*i/k.s)*(1+(r()-.5)*2*szumTempa)
      t++;d+=v
      if(v>0)ruch++
      const wys=gora(d);if(wys>w0)wGore+=wys-w0;else wDol+=w0-wys;w0=wys
      const cel=spoczynkowe+20+v*wrazliwosc;h+=(cel-h)/(cel>h?22:32)
      if(!k.bezZapisu||i===k.s-1)dodaj(v,gps&&!(k.bezGps&&i<k.s-1))
    }
    lapy.push({od,do:t,praca:!!k.praca})
  }
  return {utc,probki,lapy,stopy,prawda:{...prawda,metry:d,czas:t,ruch,wGore,wDol}}
}
// Ten sam trening jako dziennik native-run-v1: tak, jak zapisałby go telefon. Bez tętna i kadencji, bo wersja 1 ich nie ma.
export function doNativeRun({utc,probki,stopy,lapy},{dokl=4,okrazenia=false,rodzaj='Bieg',plan=null}={}){
  const z=[],daj=(t,typ,pola={})=>z.push({v:1,sesja:'00000000-0000-4000-8000-0000000000bb',nr:z.length+1,t:Math.round(t*1000),typ,...pola})
  daj(0,'start',{utc,wlasciciel:'syntetyczny',uruchomienie:'u1',rodzaj,plan,aplikacja:'trasy-probne'})
  const granice=okrazenia?lapy.filter(x=>!x.stop).slice(0,-1).map(x=>x.do):[]
  for(const p of probki){
    for(const [a,b] of stopy)if(b===p.t){daj(a,'pauza');daj(b,'wznow')}
    if(p.lat!==undefined)daj(p.t,'polozenie',{lat:p.lat,lon:p.lon,dokl,...(p.wys===undefined?{}:{wys:p.wys,wysDokl:6})})
    else daj(p.t,'takt')
    if(granice.includes(p.t))daj(p.t,'okrazenie')
  }
  daj(probki.at(-1).t,'zakoncz',{utc:utc+probki.at(-1).t*1000})
  return z
}
// Strumienie w postaci, w jakiej oddaje je Intervals.icu: jeden wpis na rodzaj, latlng z długościami w data2.
export function doIntervals({utc,probki,lapy},{typ='Run',nazwa='Trening zmyślony',interwaly=false}={}){
  const kol=k=>probki.map(p=>p[k]??null),s=[{type:'time',data:probki.map(p=>p.t)}]
  if(probki.some(p=>p.d!==undefined))s.push({type:'distance',data:kol('d')})
  if(probki.some(p=>p.lat!==undefined))s.push({type:'latlng',data:kol('lat'),data2:kol('lon')})
  for(const [k,n] of [['tetno','heartrate'],['wys','altitude']])if(probki.some(p=>p[k]!==undefined))s.push({type:n,data:kol(k)})
  if(probki.some(p=>p.kad!==undefined))s.push({type:'cadence',data:probki.map(p=>p.kad===undefined?null:p.kad/2)})
  const i=t=>probki.findIndex(p=>p.t>=t)
  return {aktywnosc:{type:typ,name:nazwa,start_date:new Date(utc).toISOString()},strumienie:s,interwaly:interwaly?lapy.filter(x=>!x.stop).map((x,nr,l)=>({start_index:i(x.od),end_index:i(x.do),type:x.praca?'WORK':nr===0?'WARMUP':nr===l.length-1?'COOLDOWN':'RECOVERY'})):[]}
}

// Miejsca do galerii stylów: publiczne, ogólnie znane okolice. Trasy są zmyślone i nie idą po prawdziwych drogach; chodzi o to, jak styl mapy wygląda w mieście, lesie, górach i nad wodą.
export const MIEJSCA={miasto:{lat:51.1,lon:17.03,nazwa:'miasto (Wrocław, centrum)'},las:{lat:52.33,lon:20.6,nazwa:'las (Puszcza Kampinoska)'},stadion:{lat:51.1192,lon:17.0965,nazwa:'stadion (Wrocław, Stadion Olimpijski)'},
  gory:{lat:49.255,lon:19.87,nazwa:'góry (Tatry Zachodnie)'},jezioro:{lat:52.4035,lon:16.975,nazwa:'jezioro (Poznań, Jezioro Maltańskie)'},stolica:{lat:52.2318,lon:21.006,nazwa:'miasto (Warszawa, centrum)'}}
// Przenosi gotowy przebieg w inne miejsce bez zmiany kształtu i odległości.
export function przenies(p,m){
  const k=Math.cos(POCZATEK.lat*Math.PI/180)/Math.cos(m.lat*Math.PI/180)
  return {...p,probki:p.probki.map(x=>x.lat===undefined?x:{...x,lat:x.lat-POCZATEK.lat+m.lat,lon:(x.lon-POCZATEK.lon)*k+m.lon})}
}
