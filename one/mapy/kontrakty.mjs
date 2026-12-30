// Kontrakty danych pod to, co powstanie później: prezentacje Wiesława, karty sportowe, odtwarzanie przebiegu, Replay i eksport animacji.
// Tu są same dane i ich wersje. Nie ma zdań, modelu językowego, głosu ani rysowania: to zrobią przyszłe moduły, czytając te postaci.
import {luki,polozenieW} from './analiza.mjs'
import {merkator,metrow} from './geometria.mjs'
import {ukryj,przytnijKonce,miniatura} from './prywatnosc.mjs'

export const WERSJE={scena:'biegamy-scena-v1',karta:'biegamy-karta-v1',prezentacja:'biegamy-prezentacja-v1',animacja:'biegamy-animacja-v1'}
const zaokr=(x,n=0)=>x===null||x===undefined||Number.isNaN(x)?null:Math.round(x*10**n)/10**n

// ── Scena: jeden trening jako oś czasu z kluczowymi klatkami ──
// Położenie jest w metrach względem środka trasy (wschód, północ), bez współrzędnych geograficznych. Dzięki temu scenę można oddać innemu modułowi
// albo wyeksportować i nie da się z niej odczytać, gdzie to było. Właściciel może dołączyć kotwicę, żeby podłożyć mapę u siebie.
// dla: 'wlasciciel' (cały ślad) albo 'inni' (strefy prywatne ukryte, a bez stref ucięty początek i koniec).
export function scena(p,a,{dla='inni',strefy=[],klatek=1500,kotwica=false}={}){
  const u=dla==='wlasciciel'?p:strefy.length?ukryj(p,strefy):przytnijKonce(p),zL=luki(u),l=u.probki,co=Math.max(1,Math.ceil(l.length/klatek))
  const pt=l.filter(x=>x.lat!==undefined)
  let sx=null,sy=null,skala=null
  if(pt.length){const m=pt.map(x=>merkator(x.lat,x.lon)),xs=m.map(q=>q[0]),ys=m.map(q=>q[1]);sx=(Math.min(...xs)+Math.max(...xs))/2;sy=(Math.min(...ys)+Math.max(...ys))/2;skala=metrow(pt[0].lat)}
  const tor={t:[],x:[],y:[],d:[],tempo:[],tetno:[],wys:[],kad:[]}
  for(let i=0;i<l.length;i+=i+co<l.length||i===l.length-1?co:l.length-1-i){
    const x=l[i],m=x.lat===undefined?null:merkator(x.lat,x.lon)
    tor.t.push(zaokr(x.t,1));tor.d.push(zaokr(x.d,1))
    tor.x.push(m?zaokr((m[0]-sx)*skala,1):null);tor.y.push(m?zaokr((sy-m[1])*skala,1):null)
    tor.tempo.push(x.v>.8?zaokr(1000/x.v,1):null);tor.tetno.push(x.tetno??null);tor.wys.push(zaokr(x.wys,1));tor.kad.push(x.kad??null)
  }
  const zdarzenia=[{t:0,rodzaj:'start'},
    ...a.kilometry.filter(k=>!k.niepelny).map(k=>({t:zaokr(k.do,1),rodzaj:'kilometr',nr:k.nr,tempo:zaokr(k.tempo,1)})),
    ...a.okrazenia.map(k=>({t:zaokr(k.do,1),rodzaj:'okrazenie',nr:k.nr,tempo:zaokr(k.tempo,1)})),
    ...a.postoje.map(k=>({t:k.od,do:k.do,rodzaj:'postoj',skad:k.skad})),
    ...zL.map(k=>({t:k.od,do:k.do,rodzaj:k.rodzaj==='ukryte'?'ukryte':'luka',...(k.rodzaj==='ukryte'?{}:{powod:k.rodzaj})})),
    ...a.najlepsze.map(k=>({t:zaokr(k.od,1),do:zaokr(k.do,1),rodzaj:'najlepszy',metry:k.metry,czas:zaokr(k.czas,1)})),
    {t:zaokr(p.czas,1),rodzaj:'meta'}].sort((x,y)=>x.t-y.t)
  return {wersja:WERSJE.scena,dla,nazwa:a.nazwa,dyscyplina:a.dyscyplina,czas:zaokr(p.czas,1),metry:zaokr(p.metry,1),
    uklad:{jednostka:'m',osie:'x na wschód, y na północ',srodek:'środek ramki trasy',...(kotwica&&dla==='wlasciciel'&&pt.length?{kotwica:{...(q=>({lat:zaokr(Math.atan(Math.sinh(Math.PI*(1-2*q[1])))*180/Math.PI,6),lon:zaokr(q[0]*360-180,6)}))([sx,sy])}}:{})},
    ma:{polozenie:pt.length>=2,tempo:u.ma.tempo,tetno:u.ma.tetno,wysokosc:u.ma.wysokosc,kadencja:u.ma.kadencja},tor,zdarzenia,miary:a.miary}
}
// Stan sceny w chwili t: to jest cała „fizyka” odtwarzania. Między klatkami interpolujemy liniowo, a przez lukę i strefę ukrytą nie rysujemy niczego.
export function klatka(s,t){
  const T=s.tor.t,n=T.length
  t=Math.max(0,Math.min(s.czas,t))
  let a=0,b=n-1
  while(a<b){const m=a+b+1>>1;if(T[m]<=t)a=m;else b=m-1}
  const j=Math.min(n-1,a+1),k=T[j]>T[a]?(t-T[a])/(T[j]-T[a]):0,wLuce=s.zdarzenia.some(z=>(z.rodzaj==='luka'||z.rodzaj==='ukryte')&&t>z.t&&t<z.do)
  const miedzy=n=>{const x=s.tor[n][a],y=s.tor[n][j];return x===null||y===null?x??null:x+(y-x)*k}
  return {t,postep:s.czas?t/s.czas:0,d:miedzy('d'),x:wLuce?null:miedzy('x'),y:wLuce?null:miedzy('y'),tempo:miedzy('tempo'),tetno:miedzy('tetno'),wys:miedzy('wys'),
    naPostoju:s.zdarzenia.some(z=>z.rodzaj==='postoj'&&t>=z.t&&t<=z.do),minione:s.zdarzenia.filter(z=>z.t<=t).length}
}
// ── Karta sportowa ──
// Zestaw liczb i kształt trasy do ładnej karty. Bez miejsca, bez godziny startu, bez danych o zdrowiu poza tym, co właściciel sam zaznaczy.
export function karta(p,a,{strefy=[],zTetnem=false}={}){
  const m=k=>a.miary[k].wartosc===null?null:{wartosc:a.miary[k].wartosc,jednostka:a.miary[k].jednostka,kompletnosc:a.miary[k].kompletnosc.stan}
  return {wersja:WERSJE.karta,nazwa:a.nazwa,dyscyplina:a.dyscyplina,dzien:a.utc===null?null:new Date(a.utc).toISOString().slice(0,10),
    liczby:{dystans:m('dystans'),czasRuchu:m('czasRuchu'),tempoSrednie:m('tempoSrednie'),podejscia:m('podejscia'),...(zTetnem?{tetnoSrednie:m('tetnoSrednie')}:{})},
    najlepsze:a.najlepsze.map(x=>({metry:x.metry,czas:zaokr(x.czas,1)})),ksztalt:miniatura(p,{strefy}),zrodlo:a.zrodlo}
}
// ── Prezentacja dla Wiesława ──
// Kolejne plansze z faktami. Każdy fakt niesie wartość, jednostkę, źródło i kompletność, więc Wiesław może powiedzieć „z 80% biegu” zamiast udawać pełny pomiar.
// Plansza bez danych nie powstaje, a jej brak jest zapisany w „brakuje”. Zdania ułoży moduł Wiesława, nie ten plik.
export function prezentacja(a){
  const f=k=>a.miary[k].wartosc===null?null:{miara:k,...a.miary[k]},plansze=[],brakuje=[]
  const dodaj=(id,fakty,reszta={})=>{const l=fakty.filter(Boolean);if(l.length||Object.values(reszta).some(x=>x?.length))plansze.push({id,fakty:l,...reszta});else brakuje.push(id)}
  dodaj('podsumowanie',[f('dystans'),f('czasRuchu'),f('czasCalkowity'),f('tempoSrednie')])
  dodaj('tempo',[f('tempoSrednie'),f('tempoCalkowite'),f('tempoSkorygowane')],{kilometry:a.kilometry.map(k=>({nr:k.nr,tempo:zaokr(k.tempo,1),od:zaokr(k.od,1),do:zaokr(k.do,1),...(k.niepelny?{niepelny:true}:{})}))})
  dodaj('tetno',[f('tetnoSrednie'),f('tetnoMaks')],{strefy:a.strefyTetna.stan==='policzone'?[a.strefyTetna]:[]})
  dodaj('teren',[f('podejscia'),f('zejscia'),f('wysokoscMin'),f('wysokoscMaks')])
  dodaj('najlepsze',[],{odcinki:a.najlepsze.map(x=>({metry:x.metry,czas:zaokr(x.czas,1),od:zaokr(x.od,1),do:zaokr(x.do,1)}))})
  dodaj('interwaly',[],{powtorzenia:a.interwaly?.powtorzenia?.map(x=>({nr:x.nr,metry:zaokr(x.metry,1),czas:zaokr(x.czas,1),tempo:zaokr(x.tempo,1)}))??[]})
  dodaj('wiarygodnosc',[f('polozenie')],{postoje:a.postoje.map(x=>({od:x.od,do:x.do,skad:x.skad})),luki:a.luki.map(x=>({od:x.od,do:x.do,rodzaj:x.rodzaj}))})
  return {wersja:WERSJE.prezentacja,nazwa:a.nazwa,zrodlo:a.zrodlo,plansze,brakuje}
}
// ── Eksport animacji ──
// Opis filmu ze sceny: ile klatek i której chwili treningu odpowiada każda. Samo rysowanie i zapis pliku należą do przyszłego modułu.
export function animacja(s,{fps=30,sekund=20,szerokosc=1080,wysokosc=1920}={}){
  const klatek=Math.max(2,Math.round(fps*sekund))
  return {wersja:WERSJE.animacja,scena:s.wersja,fps,klatek,sekund:klatek/fps,rozdzielczosc:[szerokosc,wysokosc],przyspieszenie:s.czas/(klatek/fps),czasKlatki:'t = czas sceny × numer / (klatek − 1)'}
}
export const czasKlatki=(opis,s,nr)=>s.czas*Math.max(0,Math.min(opis.klatek-1,nr))/(opis.klatek-1)
