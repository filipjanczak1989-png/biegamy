// Analiza jednego treningu (Sports Brain X). Z próbek pliku albo z samego wpisu buduje raport: fakty, rozkład tempa, tętno, kadencja, profil trasy, momenty,
// charakter i powtórzenia. Działa w przeglądarce i w Node, bez sieci, modelu i zapisu. Miary fragmentów, kilometry, strefy i powtórzenia liczy One
// (przebieg.mjs, interwaly.mjs, nauka-biegu.mjs). Ten plik wybiera, co wolno porównać, i mówi, czego nie wiadomo.
// Raport nie zawiera współrzędnych. Moment ma czas, dystans i numery próbek, a miejsce na mapie znajduje mapa z pliku, który ma przed sobą osoba.
import {czasW,dystansW,okrazenia,czasWStrefach} from '../przebieg.mjs'
import {dryf as dryfOne} from '../nauka-biegu.mjs'
import {sladObokLicznika} from '../lapy.mjs'
import {odleglosc} from '../przebieg.mjs'
import {UMOWY,KATEGORIE,ZAPISY,suma,sr,mediana,pl,zegar,zapisz,fakt,punktZmiany,dystansu} from './fakty-biegu.mjs'
import {miary,kilometry,odProbki,odciskDanych} from './zakresy-biegu.mjs'
import {czesciBiegu,strataCzasu,wysilekNaPodbiegach,jakoscPrzerw,ciagleOdcinki} from './fragmenty-biegu.mjs'
import {charakterBiegu} from './charakter-biegu.mjs'
import {powtorzeniaBiegu} from './powtorzenia-biegu.mjs'
export {UMOWY,KATEGORIE,ZAPISY,zapisz,zegar,fakt,punktZmiany}
export const KONTRAKT_ANALIZY='biegamy-analiza-biegu-v1'
const zakresF=(p,od,ko)=>({odS:od,doS:ko,...(p.metry!==null?{odM:dystansW(p,od),doM:dystansW(p,ko)}:{})})

// ── Wiarygodność zapisu ──
export function jakoscBiegu(p){
  const u=[],l=p.probki,slad=l.filter(x=>x.lat!==undefined),luki=[]
  let a=null,gps=0,skoki=0
  for(const x of slad){if(a){const m=odleglosc(a,x),dt=x.t-a.t;if(dt>10&&!p.przerwy.some(q=>q.od<=a.t+1&&q.do>=x.t-1))luki.push({od:a.t,do:x.t});else if(m/Math.max(1,dt)>15)skoki++;else gps+=m}a=x}
  if(slad.length&&slad[0].t>10)luki.unshift({od:0,do:slad[0].t})
  if(slad.length&&p.czas-slad.at(-1).t>10)luki.push({od:slad.at(-1).t,do:p.czas})
  // Licznik urządzenia i ślad liczone są osobno. Porównanie robi One (lapy.mjs), więc próg jest jeden.
  const obok=p.dystans==='urządzenie'&&slad.length>=2?sladObokLicznika(l.map(x=>({t:x.t,...(x.d===undefined?{}:{cm:Math.round(x.d*100)}),...(x.lat===undefined?{}:{sz:x.lat,dl:x.lon})}))):null
  if(obok)u.push({co:'dystans',waga:'do wyjaśnienia',liczby:[[obok.licznik,'m'],[obok.slad,'m']],opis:'Zegarek zapisał '+dystansu(obok.licznik)+', a ślad GPS ma '+dystansu(obok.slad)+'. Nie potrafię potwierdzić tego dystansu, więc nie nadaje się na rekord bez wyjaśnienia.'})
  if(luki.length)u.push({co:'ślad',waga:'uwaga',liczby:[[luki.length,'szt.'],[suma(luki,x=>x.do-x.od),'s']],opis:'Ślad GPS ma '+luki.length+(luki.length===1?' przerwę':' przerwy')+', razem '+zegar(suma(luki,x=>x.do-x.od))+'. Nie wiadomo, którędy biegła trasa w tym czasie.'})
  if(skoki)u.push({co:'ślad',waga:'uwaga',liczby:[[skoki,'szt.']],opis:'Pozycja przeskoczyła '+skoki+(skoki===1?' raz':' razy')+' szybciej, niż da się biec.'})
  // Kadencję nie do wybiegania One usuwa już przy czytaniu pliku i mówi o tym w uwagach.
  const przerwyZapisu=[];for(let i=1;i<l.length;i++)if(l[i].t-l[i-1].t>10&&!p.przerwy.some(q=>q.od<=l[i-1].t+1&&q.do>=l[i].t-1))przerwyZapisu.push({od:l[i-1].t,do:l[i].t})
  if(przerwyZapisu.length)u.push({co:'zapis',waga:'uwaga',liczby:[[suma(przerwyZapisu,x=>x.do-x.od),'s']],opis:'W pliku brakuje '+zegar(suma(przerwyZapisu,x=>x.do-x.od))+' zapisu. To nie jest postój.'})
  // Zatrzymany stoper, a licznik biegnie dalej: plik zgubił chwilę wznowienia. Taki „postój” zjada czas ruchu i robi tempo, którego nikt nie pobiegł.
  const zgubione=p.przerwy.filter(q=>q.skad==='stoper'&&p.metry!==null&&dystansW(p,q.do)-dystansW(p,q.od)>100)
  if(zgubione.length)u.push({co:'postoje',waga:'do wyjaśnienia',liczby:[[suma(zgubione,q=>dystansW(p,q.do)-dystansW(p,q.od)),'m']],opis:'W pliku stoper stoi, a licznik dolicza '+dystansu(suma(zgubione,q=>dystansW(p,q.do)-dystansW(p,q.od)))+'. Brakuje chwili wznowienia, więc czasu ruchu i tempa odcinków nie podaję jako pewnych.'})
  const wys=l.filter(x=>x.wys!==undefined);let pion=0
  for(let i=1;i<wys.length;i++)if(Math.abs(wys[i].wys-wys[i-1].wys)>3*Math.max(1,wys[i].t-wys[i-1].t))pion++
  const wysokosc=!wys.length?'brak':wys.length<l.length*.8||pion>Math.max(2,wys.length*.005)?'niepewna':'dobra'
  if(wysokosc==='niepewna')u.push({co:'wysokość',waga:'uwaga',opis:'Pomiar wysokości skacze albo ma dziury, więc podbiegów nie oceniam.'})
  const zT=l.filter(x=>x.tetno!==undefined).length/l.length
  for(const x of p.uwagi)if(/[Kk]adencja|cofn|strefy/.test(x))u.push({co:/adencja/.test(x)?'kadencja':/strefy/.test(x)?'start':'licznik',waga:'uwaga',liczby:/adencja/.test(x)?[[+(x.match(/około (\d+)/)?.[1]??0),'kroki/min']]:[],opis:x})
  return {dystans:p.metry===null?'brak':obok?'do wyjaśnienia':p.dystans==='ślad GPS'&&(luki.length||skoki)?'niepewna':'dobra',slad:!slad.length?'brak':luki.length||skoki||obok?'niepewna':'dobra',wysokosc,
    czasRuchu:zgubione.length?'do wyjaśnienia':'dobra',tetno:!zT?'brak':zT<UMOWY.pokrycieTetna?'niepewna':'dobra',kadencja:kadencjaZmierzona(p)?'dobra':'brak',luki,przerwyZapisu,metrySladu:slad.length>=2?gps:null,obok,uwagi:u}
}

// ── Odcinki do porównań ──
export function odcinkiBiegu(p){
  if(!(p.metry>0))return {krok:null,lista:[],pelne:[]}
  const krok=p.metry>=4500?1000:p.metry>=1500?500:200,nach=p.ma.wysokosc&&p.metry?(o,k)=>{const a=dystansW(p,o),b=dystansW(p,k),w=t=>{let s=0,n=0;for(let i=odProbki(p.probki,t-6);i<p.probki.length&&p.probki[i].t<=t+6;i++)if(p.probki[i].wys!==undefined){s+=p.probki[i].wys;n++}return n?s/n:null},x=w(o),y=w(k);return b-a>50&&x!==null&&y!==null?(y-x)/(b-a)*100:null}:()=>null
  const lista=kilometry(p,krok).map(x=>({nr:x.nr,od:x.od,do:x.do,metry:x.metry,czas:x.czas,ruch:x.ruch,postoj:x.czas-x.ruch,tempo:x.tempo,tempoCalkowite:x.tempoCalkowite,tetno:x.tetno&&x.tetno.pokrycie>=.8?x.tetno.srednia:null,
    kadencja:x.kadencja?.srednia||null,wGore:x.wGore,wDol:x.wDol,nachylenie:nach(x.od,x.do),niepelny:!!x.niepelny}))
  return {krok,lista,pelne:lista.filter(x=>x.tempo&&(!x.niepelny||x.metry>=krok*UMOWY.minCzesc))}
}
const czesc=(p,a,b)=>p.metry>0?miary(p,czasW(p,p.metry*a),b===1?p.czas:czasW(p,p.metry*b)):null
export function tempoBiegu(p,o=odcinkiBiegu(p)){
  const l=o.pelne,cale=l.filter(x=>!x.niepelny)
  if(l.length<2)return {stan:'za krótki bieg',odcinki:o,powod:'do porównania tempa potrzeba co najmniej dwóch równych odcinków'}
  const [h1,h2]=[czesc(p,0,.5),czesc(p,.5,1)],[q1,q4]=[czesc(p,0,.25),czesc(p,.75,1)],rp=(h2.tempo-h1.tempo)/h1.tempo,t=cale.map(x=>x.tempo),m=mediana(t),s=sr(t)
  const przed=cale.slice(0,-1),ost=cale.at(-1),konc=przed.length>=2?(ost.tempo-sr(przed.map(x=>x.tempo)))/sr(przed.map(x=>x.tempo)):null,z=punktZmiany(cale)
  const gwaltowne=[];for(let i=1;i<cale.length;i++){const r=(cale[i].tempo-cale[i-1].tempo)/cale[i-1].tempo;if(Math.abs(r)>=UMOWY.odstaje*1.5)gwaltowne.push({miedzy:[cale[i-1].nr,cale[i].nr],roznica:cale[i].tempo-cale[i-1].tempo,udzial:r})}
  return {stan:'policzone',odcinki:o,polowy:{pierwsza:h1,druga:h2,roznica:h2.tempo-h1.tempo,rodzaj:rp<=-UMOWY.polowy?'negative split':rp>=UMOWY.polowy?'positive split':'równe połowy'},cwiartki:{pierwsza:q1,ostatnia:q4,roznica:q4.tempo-q1.tempo},
    pierwszy:cale[0],ostatni:ost,najszybszy:cale.reduce((a,b)=>b.tempo<a.tempo?b:a),najwolniejszy:cale.reduce((a,b)=>b.tempo>a.tempo?b:a),
    // Równość: odchylenie standardowe temp pełnych odcinków w procentach średniej. Mniejsza liczba to równiejszy bieg.
    zmiennosc:cale.length>=3?Math.sqrt(sr(t.map(x=>(x-s)**2)))/s*100:null,rozrzut:Math.max(...t)-Math.min(...t),mediana:m,
    koncowka:konc===null?null:{roznica:ost.tempo-sr(przed.map(x=>x.tempo)),rodzaj:konc<=-UMOWY.koncowka?'przyspieszenie':konc>=UMOWY.koncowka?'zwolnienie':'bez zmiany'},zwolnienie:z&&{odNr:cale[z.k].nr,od:cale[z.k].od,przed:z.a,po:z.b,roznica:z.roznica},
    odstajace:cale.filter(x=>Math.abs(x.tempo-m)/m>=UMOWY.odstaje).map(x=>({nr:x.nr,roznica:x.tempo-m})),gwaltowne}
}
// Najrówniejszy i najmocniejszy fragment: okno trzech pełnych odcinków.
function okna(l){
  if(l.length<5)return {rowne:null,mocne:null}
  const w=l.slice(0,-2).map((_,i)=>{const x=l.slice(i,i+3),t=x.map(y=>y.tempo),s=sr(t);return {od:x[0].od,do:x[2].do,nr:[x[0].nr,x[2].nr],tempo:suma(x,y=>y.ruch)/suma(x,y=>y.metry)*1000,cv:Math.sqrt(sr(t.map(y=>(y-s)**2)))/s*100}})
  return {rowne:w.reduce((a,b)=>b.cv<a.cv?b:a),mocne:w.reduce((a,b)=>b.tempo<a.tempo?b:a)}
}

// ── Tętno ──
// Zera w kadencji podczas biegu to brak czujnika, a nie bieg bez kroków. Wymagamy kroków przez co najmniej połowę próbek w ruchu.
const kadencjaZmierzona=p=>{if(!p.ma.kadencja)return false;let w=0,k=0;for(const x of p.probki)if(x.v===undefined||x.v>.8){w++;if(x.kad>0)k++}return w>0&&k>=w/2}
const kawalki=(p,od,ko,dt=60)=>{const w=[];for(let t=od;t<ko-dt/2;t+=dt){const m=miary(p,t,Math.min(ko,t+dt));if(m.metry>0&&m.ruch>0)w.push(m)}return w}
export function tetnoBiegu(p,{tempo,strefy=null,ciagly=true,jakosc}){
  const m=miary(p)
  if(!m.tetno)return {stan:'brak pomiaru',powod:'plik nie ma tętna'}
  const pokrycie=m.tetno.pokrycie,w={stan:'policzone',srednie:m.tetno.srednia,maks:m.tetno.max,pokrycie}
  w.strefy=!strefy?{stan:'brak stref',powod:'Nie znam Twoich stref tętna, a cudzych nie zakładam.'}:pokrycie<UMOWY.pokrycieTetna?{stan:'niepełny pomiar',powod:'tętno jest tylko z części biegu'}:
    (()=>{const c=czasWStrefach(p,'tetno',strefy.granice);const l=c.strefy;return {stan:'policzone',granice:strefy.granice,skad:strefy.skad??'strefy podane przez osobę',sekundy:l,udzial:l.map(x=>x/suma(l)*100)}})()
  // Dryf: tylko bieg ciągły, dość długi, równy, prawie bez postojów i bez dużych podejść. Rozgrzewkę odcinamy. Wzór jest w One.
  const od=UMOWY.dryfRozgrzewkaS,nie=[]
  if(!ciagly)nie.push('to nie był bieg ciągły')
  if(pokrycie<UMOWY.pokrycieTetna)nie.push('tętno jest tylko z '+Math.round(pokrycie*100)+'% czasu')
  if(m.ruch-od<UMOWY.dryfS)nie.push('bieg po rozgrzewce trwał krócej niż 40 minut')
  if((m.czas-m.ruch)/m.czas>UMOWY.dryfPostoje)nie.push('postoje zajęły zbyt dużo czasu')
  if(jakosc.dystans!=='dobra')nie.push('dystans jest niepewny')
  if(p.czas>od+120&&p.metry>0){
    const sro=(od+p.czas)/2,a=miary(p,od,sro),b=miary(p,sro,p.czas)
    if(a.tempo&&b.tempo&&Math.abs(b.tempo-a.tempo)/a.tempo>UMOWY.dryfTempo)nie.push('tempo obu części za bardzo się różni')
    if(jakosc.wysokosc!=='dobra')nie.push('nie znam profilu trasy')
    else if(Math.max(a.wGore/a.metry,b.wGore/b.metry)*1000>UMOWY.dryfPodejscia)nie.push('trasa miała za dużo podbiegów')
    if(!nie.length){const d=dryfOne(kawalki(p,od,p.czas).map(x=>({metry:x.metry,sekundy:x.ruch,tetno:x.tetno?.srednia??0})));w.dryf=d.stan==='policzone'?{stan:'policzone',procent:d.dryf,tetno:d.tetno,od,do:p.czas}:{stan:'nie nadaje się',powod:'za mało odcinków z tętnem'}}
  }
  w.dryf??={stan:'nie nadaje się',powod:nie.join(', ')||'za krótki bieg'}
  // Podobne tempo na początku i na końcu: odcinki z pierwszej i ostatniej trzeciej części, różnica tempa do 2%, podobne nachylenie.
  const l=tempo.odcinki?.pelne.filter(x=>x.tetno!==null)??[],n=Math.floor(l.length/3),pary=[]
  if(n)for(const a of l.slice(0,n))for(const b of l.slice(-n))if(Math.abs(a.tempo-b.tempo)/a.tempo<=.02&&(a.nachylenie===null||b.nachylenie===null||Math.abs(a.nachylenie-b.nachylenie)<1))pary.push({a:a.nr,b:b.nr,roznica:b.tetno-a.tetno})
  w.przyTymSamymTempie=pary.length?{par:pary.length,roznica:sr(pary.map(x=>x.roznica)),pary:pary.slice(0,5)}:null
  const r=(x,y)=>{const a=sr(x),b=sr(y),g=suma(x,(v)=>(v-a)**2)*suma(y,v=>(v-b)**2);return g>0?suma(x.map((v,i)=>(v-a)*(y[i]-b)))/Math.sqrt(g):null}
  w.zaleznosc=l.length>=6?{r:r(l.map(x=>1000/x.tempo),l.map(x=>x.tetno)),odcinkow:l.length}:null
  return w
}

// ── Kadencja i krok ──
export function kadencjaBiegu(p,tempo){
  const m=miary(p)
  if(!(m.kadencja?.srednia>0)||!kadencjaZmierzona(p)||!['bieg','marsz'].includes(p.dyscyplina))return {stan:'brak pomiaru',powod:p.uwagi.find(x=>/adencja/.test(x))??'plik nie ma kadencji'}
  const v=p.probki.filter(x=>x.kad>=UMOWY.kadencjaMin&&x.v>1.5).map(x=>x.kad).sort((a,b)=>a-b),q=u=>v.length?v[Math.min(v.length-1,Math.floor(u*v.length))]:null,s=sr(v),l=tempo.odcinki?.pelne.filter(x=>x.kadencja&&!x.niepelny)??[]
  const n=Math.max(1,Math.floor(l.length/4)),a=l.slice(0,-n),b=l.slice(-n),zm=l.length>=4?sr(b.map(x=>x.kadencja))-sr(a.map(x=>x.kadencja)):null
  return {stan:'policzone',srednia:m.kadencja.srednia,maks:v.length?q(.99):null,odchylenie:v.length?Math.sqrt(sr(v.map(x=>(x-s)**2))):null,rozklad:v.length?{p10:q(.1),p50:q(.5),p90:q(.9)}:null,
    koniec:zm===null?null:{roznica:zm,roznicaTempa:sr(b.map(x=>x.tempo))-sr(a.map(x=>x.tempo))},krok:m.krok?{srednia:m.krok.srednia*100,liczony:!!p.krokLiczony}:null,oscylacja:m.oscylacja?.srednia??null,kontakt:m.kontakt?.srednia??null}
}

// ── Profil trasy ──
export function trasaBiegu(p,jakosc){
  const m=miary(p)
  if(jakosc.wysokosc!=='dobra'||!(p.metry>300))return {stan:jakosc.wysokosc==='dobra'?'za krótki bieg':'brak wiarygodnej wysokości',wGore:jakosc.wysokosc==='dobra'?m.wGore:null,wDol:jakosc.wysokosc==='dobra'?m.wDol:null,podbiegi:[],zbiegi:[]}
  // Wysokość co 50 m, wygładzona oknem 150 m. Krótsze odcinki pokazują szum barometru, a nie górkę.
  const K=50,n=Math.floor(p.metry/K),h=[],ws=p.probki.filter(x=>x.wys!==undefined);let j=0
  for(let i=0;i<=n;i++){let s=0,c=0;while(j<ws.length&&ws[j].d<i*K-75)j++;for(let k=j;k<ws.length&&ws[k].d<=i*K+75;k++){s+=ws[k].wys;c++}h.push(c?s/c:h.at(-1)??ws[0].wys)}
  const znak=h.slice(1).map((x,i)=>{const g=(x-h[i])/K*100;return g>=UMOWY.nachylenie?1:g<=-UMOWY.nachylenie?-1:0}),seg=[]
  znak.forEach((z,i)=>{const o=seg.at(-1);if(o&&o.z===z)o.b=i+1;else seg.push({z,a:i,b:i+1})})
  // Krótkie wypłaszczenie do 100 m w środku podbiegu go nie dzieli.
  for(let i=1;i<seg.length-1;i++)if(seg[i].z===0&&(seg[i].b-seg[i].a)*K<=100&&seg[i-1].z===seg[i+1].z&&seg[i-1].z!==0){seg[i-1].b=seg[i+1].b;seg.splice(i,2);i--}
  const opis=x=>{const od=czasW(p,x.a*K),ko=czasW(p,Math.min(p.metry,x.b*K)),q=miary(p,od,ko),zm=h[x.b]-h[x.a];return {od,do:ko,odM:x.a*K,doM:Math.min(p.metry,x.b*K),metry:(x.b-x.a)*K,zmiana:zm,nachylenie:zm/((x.b-x.a)*K)*100,tempo:q.tempo,tetno:q.tetno?.pokrycie>=.8?q.tetno.srednia:null}}
  const dosc=x=>(x.b-x.a)*K>=UMOWY.podbiegM&&Math.abs(h[x.b]-h[x.a])>=UMOWY.podbiegWGore,pod=seg.filter(x=>x.z===1&&dosc(x)).map(opis),zb=seg.filter(x=>x.z===-1&&dosc(x)).map(opis)
  const plaskie=seg.filter(x=>x.z===0&&(x.b-x.a)*K>=200).map(opis).filter(x=>x.tempo),razem=l=>l.length&&suma(l,x=>x.metry)>=300?suma(l,x=>x.tempo*x.metry)/suma(l,x=>x.metry):null,tet=l=>{const z=l.filter(x=>x.tetno);return z.length?suma(z,x=>x.tetno*(x.do-x.od))/suma(z,x=>x.do-x.od):null}
  const podT=pod.filter(x=>x.tempo),zbT=zb.filter(x=>x.tempo)
  return {stan:'policzone',wGore:m.wGore,wDol:m.wDol,naKm:m.wGore/p.metry*1000,podbiegi:pod,zbiegi:zb,plaskie,najwiekszy:pod.length?pod.reduce((a,b)=>b.zmiana>a.zmiana?b:a):null,
    tempo:{podbiegi:razem(podT),zbiegi:razem(zbT),plasko:razem(plaskie)},tetno:{podbiegi:tet(pod),zbiegi:tet(zb),plasko:tet(plaskie)},udzial:{podbiegi:suma(pod,x=>x.metry)/p.metry*100,zbiegi:suma(zb,x=>x.metry)/p.metry*100}}
}

// Trasa tam i z powrotem: najdalszy punkt leży blisko połowy dystansu, a droga powrotna biegnie śladem pierwszej. Wynik to czas i dystans nawrotu, bez miejsca.
export function nawrotBiegu(p,jakosc){
  const l=p.probki.filter(x=>x.lat!==undefined)
  if(jakosc.slad!=='dobra'||l.length<60||!(p.metry>=1000))return null
  const s=l[0],n=l.reduce((a,b)=>odleglosc(s,b)>odleglosc(s,a)?b:a)
  if(Math.abs(n.d/p.metry-.5)>.08||odleglosc(s,l.at(-1))>Math.max(60,p.metry*.05))return null
  const tam=l.filter(x=>x.t<=n.t),z=l.filter(x=>x.t>n.t),probka=z.filter((_,i)=>i%Math.max(1,Math.floor(z.length/25))===0),blisko=probka.filter(x=>tam.some(y=>odleglosc(x,y)<30)).length
  return blisko/probka.length>=.85?{t:n.t,d:n.d}:null
}

// ── Momenty ──
// Indeks próbki, od której zaczyna się moment. Mapa i wykres znajdują miejsce po nim albo po sekundzie.
const indeks=(p,t)=>{let a=0,b=p.probki.length-1;while(a<b){const s=a+b>>1;if(p.probki[s].t<t)a=s+1;else b=s}return a}
export function momentyBiegu(p,{klucz,wersja=null,tempo,tetno,kadencja,trasa,jakosc,powtorzenia,czesci=null,strata=null,wysilek=null,ciagle=[]}){
  const w=[],licz={},dane=odciskDanych(p),typowe=tempo.mediana??null,medPowt=powtorzenia?.porownywalne?mediana(powtorzenia.lista.filter(x=>x.tempo).map(x=>x.tempo)):null,wobecT=x=>typowe&&x.tempo?[['tempo',x.tempo-typowe,'s/km','typowy odcinek tego biegu'],['czas',(x.tempo-typowe)*x.metry/1000,'s','typowy odcinek tego biegu']]:[],slad=(od,ko)=>{const a=indeks(p,od),b=indeks(p,ko);for(let i=a;i<=b;i++)if(p.probki[i].lat!==undefined&&!jakosc.luki.some(q=>p.probki[i].t>q.od&&p.probki[i].t<q.do))return true;return false}
  const dodaj=(typ,od,ko,opis,{zrodlo=p.dystans??'plik treningu',pole='tempo',jak='dobra',kategoria='obliczenie',liczby=[],roznice=[],nr=null}={})=>{
    if(!(ko>=od))return;const i=licz[typ]=(licz[typ]??0)+1,mapa=slad(od,ko)
    w.push({id:klucz+'#'+typ+'-'+(nr??i),bieg:klucz,typ,...(nr!==null?{nr}:{}),odS:od,doS:ko,odM:p.metry===null?null:dystansW(p,od),doM:p.metry===null?null:dystansW(p,ko),odProbki:indeks(p,od),doProbki:indeks(p,ko),zrodlo,jakosc:jak,kategoria,opis,liczby,wersja:{bieg:wersja,dane},
      roznice:roznice.filter(x=>Number.isFinite(x[1])).map(([co,wartosc,jednostka,wobec])=>({co,wartosc,jednostka,wobec})),
      zgoda:['tetno'].includes(pole)?'zdrowie':'sport',dzialania:{wykres:pole==='tempo'&&p.metry===null?null:{pole,od,do:ko},mapa:mapa?{od,do:ko}:null,powtorka:mapa?{od}:null}})
  }
  const km=x=>tempo.odcinki.krok===1000?x+'. kilometr':'odcinek '+x+' ('+tempo.odcinki.krok+' m)'
  for(const x of tempo.odcinki?.lista??[])dodaj('odcinek',x.od,x.do,(x.niepelny?'Niepełny '+km(x.nr)+', '+zapisz(x.metry,'mKrotko'):km(x.nr))+(x.tempo?': '+zapisz(x.tempo,'s/km'):'')+'.',{nr:x.nr,roznice:wobecT(x),liczby:[[x.nr,'szt.'],...(x.niepelny?[[x.metry,'m']]:[]),...(tempo.odcinki.krok===1000?[]:[[tempo.odcinki.krok,'m']]),...(x.tempo?[[x.tempo,'s/km']]:[])]})
  if(tempo.stan==='policzone'){
    if(tempo.zwolnienie){const z=tempo.zwolnienie;dodaj('zwolnienie',z.od,p.czas,'Od '+z.odNr+'. '+(tempo.odcinki.krok===1000?'kilometra':'odcinka')+' tempo jest trwale wolniejsze: '+zapisz(z.przed,'s/km')+' przed i '+zapisz(z.po,'s/km')+' potem.',{roznice:[['tempo',z.roznica,'s/km','tempo przed zwolnieniem']],liczby:[[z.odNr,'szt.'],[z.przed,'s/km'],[z.po,'s/km']]})}
    const o=tempo.porownywalne===false?{}:okna(tempo.odcinki.pelne.filter(x=>!x.niepelny))
    if(o.rowne)dodaj('najrowniejszy',o.rowne.od,o.rowne.do,'Najrówniejsze trzy odcinki z rzędu: od '+o.rowne.nr[0]+'. do '+o.rowne.nr[1]+'.',{liczby:o.rowne.nr.map(x=>[x,'szt.'])})
    if(o.mocne)dodaj('najmocniejszy',o.mocne.od,o.mocne.do,'Najszybsze trzy odcinki z rzędu: od '+o.mocne.nr[0]+'. do '+o.mocne.nr[1]+'., '+zapisz(o.mocne.tempo,'s/km')+'.',{liczby:[...o.mocne.nr.map(x=>[x,'szt.']),[o.mocne.tempo,'s/km']]})
  }
  for(const x of p.przerwy)if(x.do-x.od>=UMOWY.postojS)dodaj('postoj',x.od,x.do,'Zatrzymanie na '+zegar(x.do-x.od)+(x.skad==='stoper'?', stoper był zatrzymany.':', rozpoznane po braku ruchu.'),{kategoria:x.skad==='stoper'?'pomiar':'obliczenie',liczby:[[x.do-x.od,'s']]})
  for(const x of jakosc.luki)dodaj('utrata-gps',x.od,x.do,'Przez '+zegar(x.do-x.od)+' nie ma położenia.',{jak:'niepewna',kategoria:'pomiar',zrodlo:'ślad GPS',liczby:[[x.do-x.od,'s']]})
  for(const x of jakosc.przerwyZapisu)dodaj('brak-zapisu',x.od,x.do,'Przez '+zegar(x.do-x.od)+' w pliku nie ma żadnego pomiaru.',{jak:'niepewna',kategoria:'pomiar',liczby:[[x.do-x.od,'s']]})
  for(const x of p.probki)if(x.skok&&(licz['niepewny-pomiar']??0)<5)dodaj('niepewny-pomiar',Math.max(0,x.t-2),x.t,'Pomiar skoczył tu szybciej, niż da się biec.',{jak:'niepewna',kategoria:'pomiar'})
  if(trasa.najwiekszy){const x=trasa.najwiekszy;dodaj('najwiekszy-podbieg',x.od,x.do,'Największy podbieg: '+zapisz(x.metry,'mKrotko')+', '+pl(x.zmiana)+' m w górę, średnio '+pl(x.nachylenie,1)+'%.',{pole:'wysokosc',liczby:[[x.metry,'m'],[x.zmiana,'m'],[x.nachylenie,'%']]})}
  trasa.podbiegi.forEach((x,i)=>dodaj('podbieg',x.od,x.do,'Podbieg '+(i+1)+': '+zapisz(x.metry,'mKrotko')+', średnio '+pl(x.nachylenie,1)+'%.',{pole:'wysokosc',nr:i+1,roznice:[['tempo',x.tempo&&trasa.tempo.plasko?x.tempo-trasa.tempo.plasko:null,'s/km','tempo na płaskim']],liczby:[[i+1,'szt.'],[x.metry,'m'],[x.nachylenie,'%']]}))
  // Nietypowy wzrost tętna: w ciągu minuty, przy tempie, które nie wzrosło, i bez podbiegu. Opis, nie diagnoza.
  if(tetno.stan==='policzone'&&p.metry>0){const k=kawalki(p,180,p.czas,30).filter(x=>x.tetno&&x.tempo);let ost=-1e9;for(let i=2;i<k.length;i++){const a=k[i-2],b=k[i];if(b.tetno.srednia-a.tetno.srednia>=UMOWY.skokTetna&&b.tempo>=a.tempo*.98&&b.ruch>=b.czas*.9&&a.ruch>=a.czas*.9&&!trasa.podbiegi.some(x=>x.od<b.do&&x.do>a.od)&&b.od-ost>120&&!p.przerwy.some(x=>x.do>a.od-180&&x.od<b.do)&&!(powtorzenia?.lista??[]).some(x=>x.od<b.do&&x.do>a.od)){ost=b.od;dodaj('wzrost-tetna',a.od,b.do,'Tętno wzrosło o '+zapisz(b.tetno.srednia-a.tetno.srednia,'ud./min')+' w około minutę, chociaż tempo nie wzrosło.',{pole:'tetno',zrodlo:'czujnik tętna',liczby:[[b.tetno.srednia-a.tetno.srednia,'ud./min']]})}}}
  if(kadencja.stan==='policzone'&&kadencja.koniec&&Math.abs(kadencja.koniec.roznica)/kadencja.srednia>=UMOWY.zmianaKadencji){const l=tempo.odcinki.pelne.filter(x=>x.kadencja&&!x.niepelny),n=Math.max(1,Math.floor(l.length/4)),x=l.at(-n);dodaj('zmiana-kadencji',x.od,p.czas,'Kadencja na końcu była '+(kadencja.koniec.roznica<0?'niższa':'wyższa')+' o '+zapisz(Math.abs(kadencja.koniec.roznica),'kroki/min')+'.',{pole:'kadencja',liczby:[[Math.abs(kadencja.koniec.roznica),'kroki/min']]})}
  for(const x of powtorzenia?.lista??[])dodaj('powtorzenie',x.od,x.do,'Powtórzenie '+x.nr+': '+(x.metry?zapisz(x.metry,x.metry<1000?'mKrotko':'m')+', ':'')+zegar(x.czas)+(x.tempo?', '+zapisz(x.tempo,'s/km'):'')+'.',{nr:x.nr,roznice:[['tempo',medPowt&&x.tempo?x.tempo-medPowt:null,'s/km','typowe powtórzenie'],['czas',medPowt&&x.tempo?(x.tempo-medPowt)*x.metry/1000:null,'s','typowe powtórzenie']],liczby:[[x.nr,'szt.'],...(x.metry?[[x.metry,'m']]:[]),[x.czas,'s'],...(x.tempo?[[x.tempo,'s/km']]:[])]})
  for(const x of powtorzenia?.lista??[])if(x.przerwa?.czas&&x.nr<powtorzenia.lista.length)dodaj('przerwa',x.do,x.do+x.przerwa.czas,'Przerwa po powtórzeniu '+x.nr+': '+zegar(x.przerwa.czas)+'.',{nr:x.nr,roznice:[['czas',x.przerwa.czas-sr(powtorzenia.lista.slice(0,-1).map(y=>y.przerwa?.czas).filter(Boolean)),'s','średnia przerwa']],liczby:[[x.nr,'szt.'],[x.przerwa.czas,'s']]})
  for(const x of czesci?.bloki??[])dodaj('czesc',x.od,x.do,x.rodzaj+': '+zapisz(x.metry,x.metry<1000?'mKrotko':'m')+(x.tempo?', '+zapisz(x.tempo,'s/km'):'')+'.',{kategoria:czesci.skad==='plan'?'obliczenie':'hipoteza',roznice:[['tempo',x.tempo&&x.obok?x.tempo-czesci.glowna.tempo:null,'s/km','część główna']],liczby:[[x.metry,'m'],...(x.tempo?[[x.tempo,'s/km']]:[])]})
  ;(strata?.lista??[]).slice(0,3).forEach((x,i)=>{if(x.co==='wolniejszy fragment')dodaj('strata',x.od,x.do,'Tu bieg trwał dłużej o '+zegar(x.sekundy)+' niż w typowym tempie ('+zapisz(strata.wobec,'s/km')+').',{nr:i+1,roznice:[['czas',x.sekundy,'s',strata.wobecCzego],['tempo',x.tempo-strata.wobec,'s/km',strata.wobecCzego]],liczby:[[x.sekundy,'s'],[strata.wobec,'s/km']]})})
  for(const x of wysilek?.lista??[])if(x.po)dodaj('po-podbiegu',x.poOd,x.poDo,'Pierwsze 300 m po podbiegu '+x.nr+': '+zapisz(x.po,'s/km')+'.',{nr:x.nr,roznice:[['tempo',x.przed?x.po-x.przed:null,'s/km','300 m przed podbiegiem']],liczby:[[300,'m'],[x.nr,'szt.'],[x.po,'s/km']]})
  for(const x of ciagle)dodaj('najszybszy-ciagly',x.od,x.do,'Najszybszy ciągły odcinek '+x.nazwa+': '+zegar(x.czas)+'.',{nr:Math.round(x.metry),liczby:[[x.metry,'m'],[x.czas,'s']],roznice:[['tempo',p.metry?x.czas/x.metry*1000-miary(p).tempo:null,'s/km','średnie tempo biegu']]})
  return w.sort((a,b)=>a.odS-b.odS||a.id.localeCompare(b.id))
}

// ── Raport ──
// bieg: {klucz:'dostawca/id', wersja, dzien, utc, metry, czas, ruch, rodzaj, doWyjasnienia, poprawiony, urzadzenie, srodowisko}. przebieg: wynik przebieg() z One albo null.
// plan: patrz plan-biegu.mjs. strefyTetna: {granice:[…], skad}. Bez pliku powstaje raport z samego wpisu: krótszy, ale prawdziwy.
export function analizaBiegu({bieg,przebieg:p=null,plan=null,strefyTetna=null,historia=null}){
  if(!bieg?.klucz||!Number.isSafeInteger(bieg.wersja))throw TypeError('Analiza potrzebuje klucza i wersji biegu.')
  const zr='wpis w dzienniku',zW=(v,j)=>({zrodlo:zr,metoda:'liczba z dziennika, bez przeliczeń',kategoria:'pomiar',jakosc:bieg.doWyjasnienia?'do wyjaśnienia':'dobra'})
  const baza={kontrakt:KONTRAKT_ANALIZY,bieg:{klucz:bieg.klucz,wersja:bieg.wersja,dzien:bieg.dzien,utc:bieg.utc??null,rodzaj:bieg.rodzaj??null,poprawiony:!!bieg.poprawiony},zPliku:!!p}
  const f=[],F=(...a)=>f.push(fakt(...a)),metryW=bieg.metry>0?bieg.metry:null,czasW_=bieg.czas>0?bieg.czas:null,ruchW=bieg.ruch>0&&!(czasW_&&bieg.ruch>czasW_)?bieg.ruch:null
  // Dystans i czas wyniku bierzemy z dziennika, bo to on decyduje o statystykach. Plik opisuje przebieg.
  F('dystans','dystans przyjęty do statystyk',metryW,'m',{...zW(),powod:'wpis nie ma dystansu'});F('czas','czas całkowity',czasW_,'s',{...zW(),powod:'wpis nie ma czasu'})
  F('ruch','czas ruchu',ruchW??(p?miary(p).ruch:null),'s',ruchW?zW():{metoda:'czas bez zatrzymanego stopera i bez postojów od 10 s',powod:'wpis nie podaje czasu ruchu'})
  const mR=f.find(x=>x.id==='ruch').wartosc,tp=metryW&&(mR??czasW_)?(mR??czasW_)/metryW*1000:null
  F('tempo','średnie tempo',tp,'s/km',{zrodlo:zr,metoda:(mR?'czas ruchu':'czas całkowity')+' podzielony przez dystans',jakosc:bieg.doWyjasnienia?'do wyjaśnienia':'dobra',powod:'brak dystansu albo czasu'})
  F('tempo-calkowite','tempo z postojami',metryW&&czasW_?czasW_/metryW*1000:null,'s/km',{zrodlo:zr,metoda:'czas całkowity podzielony przez dystans',powod:'brak dystansu albo czasu'})
  F('predkosc','średnia prędkość',tp?3600/tp:null,'km/h',{zrodlo:zr,metoda:'odwrotność średniego tempa',powod:'brak tempa'})
  const plan0=plan??null
  if(!p){
    F('postoje','czas postojów',ruchW&&czasW_?czasW_-ruchW:null,'s',{zrodlo:zr,metoda:'czas całkowity minus czas ruchu',powod:'nie znam czasu ruchu'})
    const ch=charakterBiegu({sporny:!!bieg.doWyjasnienia,bieg,plan:plan0,historia});return zamknij({...baza,fakty:f,jakosc:{dystans:bieg.doWyjasnienia?'do wyjaśnienia':metryW?'dobra':'brak',uwagi:bieg.doWyjasnienia?[{co:'dystans',waga:'do wyjaśnienia',opis:'Dystans tego biegu czeka na potwierdzenie, więc nie nadaje się jeszcze na rekord.'}]:[]},
      tempo:{stan:'brak pliku',powod:'wpis nie ma przebiegu'},tetno:{stan:'brak pomiaru',powod:'wpis nie ma przebiegu'},kadencja:{stan:'brak pomiaru',powod:'wpis nie ma przebiegu'},trasa:{stan:'brak pomiaru',podbiegi:[],zbiegi:[]},charakter:ch,powtorzenia:null,momenty:[],najlepsze:[]})
  }
  const jakosc=jakoscBiegu(p),m=miary(p),tempo=tempoBiegu(p),powt=powtorzeniaBiegu(p),trasa=trasaBiegu(p,jakosc),czesci=powt.wiarygodne||jakosc.dystans==='do wyjaśnienia'?null:czesciBiegu(p,{plan:plan0,tempo,rodzaj:bieg.rodzaj??null,srodowisko:bieg.srodowisko??null}),charakter=charakterBiegu({czesci,sporny:jakosc.dystans==='do wyjaśnienia',bieg,plan:plan0,historia,p,tempo,powtorzenia:powt,trasa,jakosc})
  baza.bieg.dane=odciskDanych(p)
  const ciagly=!powt.wiarygodne&&!czesci&&!charakter.zarejestrowane.includes('marsz i bieg na zmianę'),tetno=tetnoBiegu(p,{tempo,strefy:strefyTetna,ciagly,jakosc}),kadencja=kadencjaBiegu(p,tempo)
  const J=jakosc.dystans==='dobra'&&jakosc.czasRuchu!=='dobra'?jakosc.czasRuchu:jakosc.dystans,cale=zakresF(p,0,p.czas)
  F('dystans-urzadzenia','dystans z urządzenia',p.dystans==='urządzenie'?p.metry:null,'m',{metoda:'licznik urządzenia',kategoria:'pomiar',jakosc:J,zakres:cale,powod:'urządzenie nie podało dystansu'})
  F('dystans-gps','dystans ze śladu GPS',jakosc.metrySladu,'m',{metoda:'suma odległości między punktami, bez przerw i przeskoków',jakosc:jakosc.slad,zakres:cale,powod:'brak śladu GPS'})
  F('czas-pliku','czas od startu do mety w pliku',p.czas,'s',{metoda:'ostatnia próbka minus pierwsza',kategoria:'pomiar',zakres:cale})
  F('postoje','czas postojów',m.czas-m.ruch,'s',{metoda:'zatrzymany stoper i postoje od 10 s',zakres:cale});F('postoje-ile','liczba postojów',p.przerwy.length,'szt.',{metoda:'zatrzymany stoper albo co najmniej 10 s prawie bez ruchu',zakres:cale})
  // W serii połowy, końcówka i „zwolnienie” pokazują układ treningu, a nie wykonanie. Zostają kilometry, resztę mówią powtórzenia.
  if((powt.wiarygodne||czesci)&&tempo.stan==='policzone'){tempo.porownywalne=false;tempo.zwolnienie=null;tempo.koncowka=null}
  if(tempo.stan==='policzone'){
    const T=(id,n,x,slowa)=>F('tempo-'+id,'tempo: '+n,x.tempo,'s/km',{metoda:'czas ruchu odcinka podzielony przez jego dystans',zakres:zakresF(p,x.od,x.do),jakosc:J,slowa}),R=(id,n,v,slowa,z=['wolniej','szybciej'])=>F('roznica-'+id,n,v,'s/km',{metoda:'różnica temp, druga wartość minus pierwsza',jakosc:J,slowa,naRozniceZnak:z})
    if(!powt.wiarygodne&&!czesci){
    T('polowa-1','pierwsza połowa',tempo.polowy.pierwsza,['pierwsza połowa']);T('polowa-2','druga połowa',tempo.polowy.druga,['druga połowa']);R('polowy','druga połowa wobec pierwszej',tempo.polowy.roznica,['druga połowa'])
    T('cwiartka-1','pierwsza ćwiartka',tempo.cwiartki.pierwsza,['pierwsza ćwiartka','początek']);T('cwiartka-4','ostatnia ćwiartka',tempo.cwiartki.ostatnia,['ostatnia ćwiartka','końcówka']);R('cwiartki','ostatnia ćwiartka wobec pierwszej',tempo.cwiartki.roznica,['ostatnia ćwiartka'])
    }
    for(const x of tempo.odcinki.lista)F('tempo-odcinek-'+x.nr,(x.niepelny?'niepełny ':'')+(tempo.odcinki.krok===1000?'kilometr ':'odcinek ')+x.nr,x.tempo,'s/km',{metoda:'czas ruchu odcinka podzielony przez jego dystans',zakres:zakresF(p,x.od,x.do),jakosc:J,slowa:['kilometr '+x.nr],powod:'według pliku cały ten odcinek minął przy zatrzymanym stoperze'})
    F('najszybszy-nr','numer najszybszego pełnego odcinka',tempo.najszybszy.nr,'szt.',{metoda:'najniższe tempo wśród pełnych odcinków',slowa:['najszybszy']});F('najwolniejszy-nr','numer najwolniejszego pełnego odcinka',tempo.najwolniejszy.nr,'szt.',{metoda:'najwyższe tempo wśród pełnych odcinków',slowa:['najwolniejszy']})
    F('zmiennosc-tempa','zmienność tempa',tempo.zmiennosc,'%',{metoda:'odchylenie standardowe temp pełnych odcinków przez ich średnią',jakosc:J,powod:'mniej niż trzy pełne odcinki'})
    F('rozrzut-tempa','różnica między najszybszym i najwolniejszym odcinkiem',tempo.rozrzut,'s/km',{metoda:'najwolniejszy minus najszybszy pełny odcinek',jakosc:J})
    if(tempo.koncowka)R('koncowka','ostatni pełny odcinek wobec średniej wcześniejszych',tempo.koncowka.roznica,['końcówka','ostatni'])
    if(tempo.zwolnienie){const z=tempo.zwolnienie;F('zwolnienie-nr','odcinek, od którego bieg jest wolniejszy',z.odNr,'szt.',{metoda:'podział na dwie średnie z najmniejszym błędem; zmiana trwała i co najmniej 3%',slowa:['zwolnienie']});R('zwolnienie','tempo po zwolnieniu wobec wcześniejszego',z.roznica,['zwolnienie'])
      F('tempo-przed-zwolnieniem','tempo przed zwolnieniem',z.przed,'s/km',{metoda:'średnia pełnych odcinków przed zmianą',jakosc:J,slowa:['przed zwolnieniem']});F('tempo-po-zwolnieniu','tempo po zwolnieniu',z.po,'s/km',{metoda:'średnia pełnych odcinków po zmianie',jakosc:J,slowa:['po zwolnieniu']})}
  }
  F('tetno-srednie','średnie tętno',tetno.srednie,'ud./min',{zrodlo:'czujnik tętna w pliku',metoda:'średnia ważona czasem',jakosc:jakosc.tetno,kategoria:'pomiar',powod:tetno.powod});F('tetno-maks','najwyższe tętno',tetno.maks,'ud./min',{zrodlo:'czujnik tętna w pliku',metoda:'największa próbka',jakosc:jakosc.tetno,kategoria:'pomiar',powod:tetno.powod})
  if(tetno.stan==='policzone'){
    F('dryf','dryf tętna',tetno.dryf.stan==='policzone'?tetno.dryf.procent:null,'%',{metoda:'spadek stosunku prędkości do tętna między połowami biegu po 10 minutach rozgrzewki',powod:'nie liczę dryfu: '+tetno.dryf.powod})
    if(tetno.strefy.stan==='policzone')tetno.strefy.sekundy.forEach((s,i)=>F('strefa-'+(i+1),'czas w strefie '+(i+1),s,'s',{metoda:'czas między granicami stref osoby',slowa:['strefa '+(i+1)]}));else F('strefy','czas w strefach',null,'s',{metoda:'czas między granicami stref osoby',powod:tetno.strefy.powod})
    if(tetno.przyTymSamymTempie)F('roznica-tetna','tętno pod koniec przy tym samym tempie co na początku',tetno.przyTymSamymTempie.roznica,'ud./min',{metoda:'pary odcinków z tempem różnym najwyżej o 2% i podobnym nachyleniem',naRozniceZnak:['wyżej','niżej']})
  }
  F('kadencja','średnia kadencja',kadencja.srednia,'kroki/min',{metoda:'średnia ważona czasem biegu, obie nogi',kategoria:'pomiar',powod:kadencja.powod});F('kadencja-maks','wysoka kadencja',kadencja.maks,'kroki/min',{metoda:'99. percentyl próbek w biegu, żeby jedna błędna próbka nie była wynikiem',powod:kadencja.powod})
  if(kadencja.koniec)F('roznica-kadencji','kadencja w ostatniej ćwiartce wobec wcześniejszej',kadencja.koniec.roznica,'kroki/min',{metoda:'różnica średnich odcinków',naRozniceZnak:['wyżej','niżej']})
  if(kadencja.krok)F('krok','długość kroku',kadencja.krok.srednia,'cm',{metoda:kadencja.krok.liczony?'prędkość podzielona przez kadencję':'pomiar urządzenia',kategoria:kadencja.krok.liczony?'obliczenie':'pomiar'})
  if(kadencja.oscylacja)F('oscylacja','ruch góra-dół',kadencja.oscylacja,'mm',{metoda:'pomiar urządzenia',kategoria:'pomiar'});if(kadencja.kontakt)F('kontakt','czas kontaktu z podłożem',kadencja.kontakt,'ms',{metoda:'pomiar urządzenia',kategoria:'pomiar'})
  F('w-gore','suma podejść',trasa.wGore,'mKrotko',{metoda:'zmiany wysokości od 2 m',jakosc:jakosc.wysokosc,powod:jakosc.wysokosc==='brak'?'plik nie ma wysokości':'pomiar wysokości jest niepewny'});F('w-dol','suma zejść',trasa.wDol,'mKrotko',{metoda:'zmiany wysokości od 2 m',jakosc:jakosc.wysokosc,powod:'brak wiarygodnej wysokości'})
  if(trasa.stan==='policzone'){F('podbiegi-ile','liczba podbiegów',trasa.podbiegi.length,'szt.',{metoda:'co najmniej 150 m, 5 m w górę i średnio 2%'});for(const [k,n] of [['podbiegi','na podbiegach'],['zbiegi','na zbiegach'],['plasko','na płaskim']])if(trasa.tempo[k])F('tempo-'+k,'tempo '+n,trasa.tempo[k],'s/km',{metoda:'średnia ważona dystansem',slowa:[n]})
    for(const [k,n] of [['podbiegi','na podbiegach'],['plasko','na płaskim']])if(trasa.tetno[k])F('tetno-'+k,'tętno '+n,trasa.tetno[k],'ud./min',{metoda:'średnia ważona czasem',slowa:[n]})}
  const nawrot=nawrotBiegu(p,jakosc);trasa.nawrot=nawrot
  if(nawrot&&!powt.wiarygodne&&!czesci){const a=miary(p,0,nawrot.t),b=miary(p,nawrot.t,p.czas);F('tempo-tam','tempo w stronę nawrotu',a.tempo,'s/km',{metoda:'czas ruchu do nawrotu przez dystans',zakres:zakresF(p,0,nawrot.t),slowa:['tam']});F('tempo-powrot','tempo na powrocie',b.tempo,'s/km',{metoda:'czas ruchu od nawrotu przez dystans',zakres:zakresF(p,nawrot.t,p.czas),slowa:['powrót']});F('roznica-powrot','powrót wobec drogi tam',b.tempo-a.tempo,'s/km',{metoda:'różnica temp',naRozniceZnak:['wolniej','szybciej'],slowa:['powrót']})}
  if(m.moc)F('moc','średnia moc',m.moc.srednia,'W',{metoda:'średnia ważona czasem; moc liczy urządzenie własnym modelem',kategoria:'pomiar'});if(m.temperatura)F('temperatura','temperatura z czujnika',m.temperatura.srednia,'°C',{metoda:'średnia; czujnik na ręce bywa cieplejszy od powietrza',kategoria:'pomiar',jakosc:'niepewna'})
  for(const x of powt.fakty)F(...x)
  // Fragmenty: części treningu, strata czasu, podbiegi, przerwy i najszybsze ciągłe odcinki.
  const P=powt.wiarygodne?powt:null,strata=strataCzasu(p,{tempo,powtorzenia:P,czesci,trasa}),wysilek=wysilekNaPodbiegach(p,trasa,jakosc.tetno),ciagle=J==='do wyjaśnienia'||J==='niepewna'?[]:ciagleOdcinki(p),przerwy=P?jakoscPrzerw(P,plan0):null
  if(czesci){
    const g=czesci.glowna,zk=zakresF(p,g.od,g.do),skad='część główna '+(czesci.skad==='plan'?'według planu':'rozpoznana po tempie'),o=(m,s=[])=>({metoda:skad+'; '+m,zakres:zk,jakosc:J,slowa:['część główna',...s]})
    F('glowna-metry','część główna: dystans',g.metry,'m',o('dystans odcinka'));F('glowna-czas','część główna: czas',g.czas,'s',o('czas ruchu'));F('glowna-tempo','część główna: tempo',g.tempo,'s/km',o('czas ruchu przez dystans'));if(g.tetno)F('tetno-glowna','średnie tętno części głównej',g.tetno,'ud./min',o('średnia ważona czasem'))
    if(g.polowy){F('glowna-polowa-1','część główna, pierwsza połowa',g.polowy.pierwsza,'s/km',o('połowa dystansu części głównej',['pierwsza połowa']));F('glowna-polowa-2','część główna, druga połowa',g.polowy.druga,'s/km',o('połowa dystansu części głównej',['druga połowa']));F('roznica-glowna','druga połowa części głównej wobec pierwszej',g.polowy.roznica,'s/km',{...o('różnica temp',['druga połowa']),naRozniceZnak:['wolniej','szybciej']})}
  }
  if(strata.stan==='policzone'){
    F('strata-wobec','typowe tempo, do którego porównuję',strata.wobec,'s/km',{metoda:strata.wobecCzego==='mediana powtórzeń'?'mediana temp powtórzeń':'mediana temp pełnych odcinków',jakosc:J});F('strata-razem','razem dłużej niż w typowym tempie, z postojami',strata.razem,'s',{metoda:'suma wolniejszych fragmentów i postojów od 5 s',jakosc:J})
    strata.lista.slice(0,3).forEach((x,i)=>{F('strata-'+(i+1),x.co==='postój'?'postój':'dłużej niż w typowym tempie: '+x.co,x.sekundy,'s',{metoda:x.co==='postój'?'czas bez ruchu':'(tempo fragmentu minus typowe tempo) razy dystans fragmentu',zakres:zakresF(p,x.od,x.do),jakosc:J});if(x.nr)for(const [k,n] of [['od',0],['do',1]])F('strata-'+(i+1)+'-'+k,'numer odcinka: '+k,x.nr[n],'szt.',{metoda:'kolejny odcinek biegu'})})
  }
  if(tempo.zwolnienie){const z=tempo.zwolnienie,l=tempo.odcinki.lista.filter(x=>x.od>=z.od-1&&x.tempo);F('strata-zwolnienie','dłużej niż w tempie sprzed zwolnienia',suma(l,x=>(x.tempo-z.przed)*x.metry/1000),'s',{metoda:'(tempo odcinka minus tempo sprzed zwolnienia) razy dystans, do końca biegu',zakres:zakresF(p,z.od,p.czas),jakosc:J,slowa:['zwolnienie']})}
  if(wysilek.ztetna)F('tetno-podbiegi-wysilek','tętno na podbiegach po pierwszych 45 s',wysilek.ztetna.podbiegi,'ud./min',{metoda:'podbiegi od 90 s, bez pierwszych 45 s, bo tętno spóźnia się za wysiłkiem',slowa:['na podbiegach']}),F('tetno-plasko-wysilek','tętno na płaskim po pierwszych 45 s',wysilek.ztetna.plasko,'ud./min',{metoda:'płaskie odcinki od 60 s, bez początku',slowa:['na płaskim']}),F('roznica-tetno-podbiegi','tętno na podbiegach wobec płaskiego',wysilek.ztetna.roznica,'ud./min',{metoda:'różnica średnich',naRozniceZnak:['wyżej','niżej'],slowa:['na podbiegach']})
  if(wysilek.zmocy)F('moc-podbiegi','moc na podbiegach',wysilek.zmocy.podbiegi,'W',{metoda:'średnia ważona czasem; moc liczy urządzenie',slowa:['na podbiegach']}),F('moc-plasko','moc na płaskim',wysilek.zmocy.plasko,'W',{metoda:'średnia ważona czasem; moc liczy urządzenie',slowa:['na płaskim']})
  for(const x of wysilek.lista.slice(0,20)){const g=trasa.podbiegi[x.nr-1];F('podbieg-tempo-'+x.nr,'tempo na podbiegu '+x.nr,x.tempo,'s/km',{metoda:'czas ruchu przez dystans',zakres:zakresF(p,x.od,x.do),slowa:['podbieg '+x.nr]});F('podbieg-metry-'+x.nr,'długość podbiegu '+x.nr,g.metry,'m',{metoda:'wysokość wygładzona co 50 m'});if(x.przed)F('podbieg-przed-'+x.nr,'tempo 300 m przed podbiegiem '+x.nr,x.przed,'s/km',{metoda:'czas ruchu przez dystans',slowa:['przed podbiegiem']});if(x.po)F('podbieg-po-'+x.nr,'tempo 300 m po podbiegu '+x.nr,x.po,'s/km',{metoda:'czas ruchu przez dystans',zakres:zakresF(p,x.poOd,x.poDo),slowa:['po podbiegu']});if(x.po&&x.przed)F('roznica-podbieg-'+x.nr,'tempo po podbiegu '+x.nr+' wobec tempa przed nim',x.po-x.przed,'s/km',{metoda:'różnica temp',naRozniceZnak:['wolniej','szybciej'],slowa:['po podbiegu']})}
  if(przerwy){F('przerwa-rozrzut','różnica między najdłuższą i najkrótszą przerwą',przerwy.rozrzut,'s',{metoda:'najdłuższa minus najkrótsza'});F('roznica-przerwa-koniec','przerwy w drugiej połowie serii wobec pierwszej',przerwy.koniec,'s',{metoda:'różnica średnich',naRozniceZnak:['dłużej','krócej']});if(przerwy.cel){F('przerwa-nadmiar','przerwy ponad plan, razem',przerwy.nadmiar,'s',{metoda:'suma czasu ponad przerwę z planu'});F('przerwa-cel','przerwa z planu',przerwy.cel,'s',{zrodlo:'plan',metoda:'liczba z planu',kategoria:'pomiar'})}
    if(przerwy.spadek){F('tetno-spadek-poczatek','spadek tętna w pierwszych przerwach',przerwy.spadek.poczatek,'ud./min',{metoda:'średnia z pierwszej połowy przerw'});F('tetno-spadek-koniec','spadek tętna w ostatnich przerwach',przerwy.spadek.koniec,'ud./min',{metoda:'średnia z drugiej połowy przerw'})}}
  for(const x of ciagle)F('ciagly-'+Math.round(x.metry),'najszybszy ciągły odcinek: '+x.nazwa,x.czas,'s',{metoda:'najkrótszy czas na tym dystansie w środku biegu, z postojami',zakres:zakresF(p,x.od,x.do),slowa:['najszybszy']})
  const momenty=momentyBiegu(p,{klucz:bieg.klucz,wersja:bieg.wersja,tempo,tetno,kadencja,trasa,jakosc,powtorzenia:P,czesci,strata,wysilek,ciagle})
  // Plik i wpis muszą mówić o tym samym biegu. Różnicę pokazujemy, niczego nie poprawiamy.
  if(metryW&&p.metry&&Math.abs(p.metry-metryW)>Math.max(50,metryW*.01))jakosc.uwagi.push({co:'dystans',waga:'uwaga',liczby:[[metryW,'m'],[p.metry,'m']],opis:'W dzienniku jest '+zapisz(metryW,'m')+', a w pliku '+zapisz(p.metry,'m')+'. '+(bieg.poprawiony?'Obowiązuje Twoja poprawka. Odcinki liczę z pliku.':'Statystyki biorą liczbę z dziennika. Odcinki liczę z pliku.')})
  return zamknij({...baza,fakty:f,jakosc,tempo,tetno,kadencja,trasa,charakter,powtorzenia:powt.wiarygodne?powt:null,odrzuconePowtorzenia:!powt.wiarygodne&&powt.powod?powt.powod:null,momenty,czesci,strata,wysilek,przerwy,
    najlepsze:ciagle,okrazenia:okrazenia(p).slice(0,200).map(x=>({nr:x.nr,rodzaj:x.rodzaj,metry:x.metry,czas:x.czas,tempo:x.tempo}))})
}
// Dystans ma kilka znaczeń. Każde stoi osobno i ma powiedziane, do czego wolno go użyć.
export function dystanse(r,{oficjalny=null}={}){
  const w=id=>r.fakty.find(f=>f.id===id)?.wartosc??null,sporny=r.jakosc.dystans==='do wyjaśnienia'
  return {urzadzenie:w('dystans-urzadzenia'),gps:w('dystans-gps'),osoba:r.bieg.poprawiony?w('dystans'):null,zawody:oficjalny,statystyki:w('dystans'),rekord:sporny?null:w('dystans'),klasyfikacja:oficjalny??(sporny?null:w('dystans')),
    opis:{statystyki:'liczba z dziennika',rekord:sporny?'czeka na potwierdzenie osoby':'liczba z dziennika; pełny dystans sprawdza One (rekordy.mjs)',klasyfikacja:oficjalny!==null?'dystans organizatora':sporny?'czeka na potwierdzenie osoby':'liczba z dziennika; zasady akcji sprawdza One'}}
}
function zamknij(r){r.braki=r.fakty.filter(f=>f.wartosc===null).map(f=>({id:f.id,nazwa:f.nazwa,powod:f.powod}));return r}
export const zRaportu=(r,id)=>r.fakty.find(f=>f.id===id)??null
