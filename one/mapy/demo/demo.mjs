// Demonstrator map i analizy trasy. Osobna strona z własnym serwerem (serwer.mjs), poza panelem One. Wszystkie treningi są zmyślone,
// a plik wczytany z dysku zostaje w przeglądarce: strona niczego nie wysyła.
import {el,rysuj,karta,plytki,kafel,wykres,KOLORY} from '../../signature.mjs'
import {miary} from '../../przebieg.mjs'
import {los} from '../../swiat-przebieg.mjs'
import * as silnik from '../../../native-run/wzorzec/silnik.mjs'
import {zPliku} from '../zrodla.mjs'
import {analiza,skorygowane} from '../analiza.mjs'
import {mapaTrasy,zegar} from '../mapa.mjs'
import {sterowaniePodkladem} from '../podklad.mjs'
import {nowaStrefa,ukryj,miniatura,doUdostepnienia} from '../prywatnosc.mjs'
import {scena,klatka,karta as kartaSportowa,prezentacja,animacja} from '../kontrakty.mjs'
import {SCENARIUSZE,zbuduj} from '../scenariusze.mjs'
import {MIEJSCA,przenies} from '../trasy-probne.mjs'
import {BARWIENIE} from '../geometria.mjs'

const T=p=>p.probki.some(x=>x.lat!==undefined)
const main=document.querySelector('#demo'),adres=new URLSearchParams(location.search)
const ile=(x,n=0)=>x.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
const tempo=s=>s===null||s===undefined?'brak':zegar(s)+'/km'
const stan={id:adres.get('s')??'spokojny-10km',widok:adres.get('widok')??'wlasciciel',barwa:adres.get('barwa')??'tempo',zazn:null,wlasny:null,podklad:['night','day','minimal'].includes(adres.get('podklad'))?adres.get('podklad'):null,miejsce:MIEJSCA[adres.get('miejsce')]?adres.get('miejsce'):null}
// Pamięć widoku i stylu na czas wizyty: po powrocie do treningu mapa stoi tam, gdzie ją zostawiono. Trwały zapis należy do One.
const pamiec=new Map
if(adres.get('motyw')==='jasny')document.querySelector('#ds-jasny').checked=true
const FORMAT={
  dystans:m=>[ile(m.wartosc/1000,2),'km'],czasCalkowity:m=>[zegar(m.wartosc),''],czasRuchu:m=>[zegar(m.wartosc),''],tempoSrednie:m=>[zegar(m.wartosc),'/km'],tempoCalkowite:m=>[zegar(m.wartosc),'/km'],
  tempoSkorygowane:m=>[zegar(m.wartosc),'/km'],tetnoSrednie:m=>[ile(m.wartosc),'ud./min'],tetnoMaks:m=>[ile(m.wartosc),'ud./min'],kadencja:m=>[ile(m.wartosc),'kroków/min'],
  podejscia:m=>[ile(m.wartosc),'m'],zejscia:m=>[ile(m.wartosc),'m'],polozenie:m=>[ile(m.wartosc),'% czasu']
}
const NAZWY={dystans:'Dystans',czasRuchu:'Czas ruchu',czasCalkowity:'Czas całkowity',tempoSrednie:'Tempo w ruchu',tempoCalkowite:'Tempo z postojami',tempoSkorygowane:'Tempo na płaskim',tetnoSrednie:'Tętno średnie',tetnoMaks:'Tętno najwyższe',kadencja:'Kadencja',podejscia:'Podejścia',zejscia:'Zejścia',polozenie:'Ślad GPS'}

el(main,'h1','Mapy i analiza trasy')
const pasek=el(main,'div','','dm-pasek')
const wybor=el(el(pasek,'label','Trening próbny'),'select')
for(const s of SCENARIUSZE){const o=el(wybor,'option',s.nazwa);o.value=s.id}
wybor.value=stan.id
const grupa=(nazwa,pozycje,pole)=>{
  const g=el(el(pasek,'label',nazwa),'div','','dm-grupa')
  g.setAttribute('role','group')
  for(const [id,napis] of pozycje){const b=el(g,'button',napis);b.type='button';b.dataset.id=id;b.onclick=()=>{stan[pole]=id;pole==='barwa'?odswiezBarwe():pokaz()}}
  return g
}
const gBarwa=grupa('Kolor trasy',[['jednolita','Jeden'],['tempo','Tempo'],['tetno','Tętno'],['wysokosc','Wysokość'],['nachylenie','Nachylenie'],['odcinki','Odcinki']],'barwa')
const gWidok=grupa('Kto patrzy',[['wlasciciel','Ja'],['inni','Inni']],'widok')
const plik=el(el(pasek,'label','Albo własny plik FIT, GPX, TCX (zostaje w przeglądarce)'),'input')
plik.type='file';plik.accept='.fit,.gpx,.tcx'
const tresc=el(main,'div','','dm-kolumna')
let mapa=null,podklad=null,odswiezBarwe=()=>{}
wybor.onchange=()=>{stan.id=wybor.value;stan.wlasny=null;stan.zazn=null;pokaz()}
plik.onchange=async()=>{
  const f=plik.files[0]
  if(!f)return
  try{stan.wlasny={przebieg:zPliku(new Uint8Array(await f.arrayBuffer()),f.name),nazwa:f.name,opis:'Plik wczytany z dysku. Nie został nigdzie wysłany.'};stan.zazn=null;pokaz()}
  catch(e){tresc.replaceChildren();el(tresc,'p',e.message||'Nie umiem odczytać tego pliku.','dm-opis').setAttribute('role','alert')}
}

function pokaz(){
  podklad?.zniszcz()
  mapa?.zniszcz()
  tresc.replaceChildren()
  const sc0=stan.wlasny??zbuduj(stan.id,{silnik}),sc=stan.miejsce&&!stan.wlasny?{...sc0,przebieg:przenies(sc0.przebieg,MIEJSCA[stan.miejsce]),opis:sc0.opis+' Okolica do pokazu stylu: '+MIEJSCA[stan.miejsce].nazwa+'; trasa jest zmyślona i nie idzie po prawdziwych drogach.'}:sc0,pelny=sc.przebieg
  // Zmyślony dom: miejsce startu. Strefa powstaje na urządzeniu właściciela i nie trafia do żadnego wyniku dla innych.
  const start=pelny.probki.find(x=>x.lat!==undefined),strefy=start?[nowaStrefa({lat:start.lat,lon:start.lon,promien:300},los(5))]:[]
  const inni=stan.widok==='inni',p=inni?ukryj(pelny,strefy):pelny,a=analiza(pelny,{tetno:{maks:186}}),aWidok=inni?analiza(p,{tetno:{maks:186}}):a
  for(const b of gWidok.children)b.setAttribute('aria-pressed',b.dataset.id===stan.widok)
  for(const b of gBarwa.children){const pole=BARWIENIE[b.dataset.id]?.pole;b.disabled=b.dataset.id==='odcinki'?!(a.interwaly?.powtorzenia?.length||a.plan?.some(x=>x.wykonano)):!!pole&&!pelny.probki.some(x=>x.lat!==undefined&&x[pole]!==undefined)}
  if([...gBarwa.children].find(b=>b.dataset.id===stan.barwa)?.disabled)stan.barwa='jednolita'
  el(tresc,'p',sc.opis+' Źródło: '+a.zrodlo+'.'+(inni?' Widok dla innych: okolica domu jest ukryta przy każdym przejściu, a liczby zostają.':''),'dm-opis')
  if(a.uwagi.length){const u=el(tresc,'ul','','dm-uwagi');for(const x of a.uwagi)el(u,'li',x)}

  const uklad=el(tresc,'div','','dm-uklad'),lewa=el(uklad,'div','','dm-kolumna'),prawa=el(uklad,'div','','dm-kolumna')
  const host=el(lewa,'div')
  mapa=mapaTrasy(host,{przebieg:p,analiza:aWidok,barwa:stan.barwa,podklad:adres.get('podklad')==='probny'?{adres:(z,x,y,jasny)=>'/kafle/'+z+'/'+x+'/'+y+'.svg'+(jasny?'':'?ciemny'),maks:19,opis:'Kafle próbne z serwera demonstratora. To nie jest mapa.'}:null,strefy:inni?[]:strefy,opis:'Mapa trasy: '+sc.nazwa,pamiec,klucz:(stan.wlasny?'plik':stan.id)+'/'+stan.widok+'/'+(stan.miejsce??'')})
  // Podkład online: domyślnie wyłączony. Włączenie pyta o zgodę; parametr adresu tylko otwiera to pytanie, nie odpowiada na nie.
  podklad=T(pelny)?sterowaniePodkladem(mapa,{biblioteka:{skrypt:'/mapy/biblioteka/maplibre-gl.js',robotnik:'/mapy/biblioteka/maplibre-gl-worker.js',arkusz:'/mapy/biblioteka/maplibre-gl.css'},dostawca:'/mapy/podklad/openfreemap.json',tryb:stan.podklad??undefined,pamiec,naZmiane:()=>{stan.podklad=null}}):null
  odswiezBarwe=()=>{mapa.ustaw({barwa:stan.barwa});for(const b of gBarwa.children)b.setAttribute('aria-pressed',b.dataset.id===stan.barwa)}
  odswiezBarwe()

  // Odtwarzanie: suwak czyta scenę przez klatka(), czyli dokładnie to, co dostanie przyszły Replay.
  const s=scena(p,aWidok,{dla:inni?'inni':'wlasciciel',strefy}),odt=el(lewa,'div','','dm-odtwarzanie'),graj=el(odt,'button','Odtwórz'),suwak=el(odt,'input'),odczyt=el(odt,'p')
  graj.type='button';suwak.type='range';suwak.min=0;suwak.max=Math.round(s.czas);suwak.step=1;suwak.value=0;suwak.setAttribute('aria-label','Chwila treningu')
  const chwila=(t,naMape=true)=>{
    const k=klatka(s,t)
    odczyt.textContent=zegar(k.t)+(k.d===null?'':' · '+ile(k.d/1000,2)+' km')+(k.tempo===null?'':' · '+tempo(k.tempo))+(k.tetno===null?'':' · tętno '+ile(k.tetno))+(k.wys===null?'':' · '+ile(k.wys)+' m n.p.m.')+(k.naPostoju?' · postój':'')+(s.ma.polozenie&&k.x===null?' · miejsce nieznane albo ukryte':'')
    if(naMape)mapa.ustaw({wskaz:t})
  }
  let klatkaId=0
  suwak.oninput=()=>{cancelAnimationFrame(klatkaId);graj.textContent='Odtwórz';chwila(Number(suwak.value))}
  graj.onclick=()=>{
    if(graj.textContent==='Zatrzymaj'){cancelAnimationFrame(klatkaId);graj.textContent='Odtwórz';return}
    graj.textContent='Zatrzymaj'
    let od=performance.now(),t0=Number(suwak.value)>=s.czas-1?0:Number(suwak.value)
    const krok=teraz=>{const t=Math.min(s.czas,t0+(teraz-od)/1000*s.czas/20);suwak.value=t;chwila(t);if(t<s.czas)klatkaId=requestAnimationFrame(krok);else graj.textContent='Odtwórz'}
    klatkaId=requestAnimationFrame(krok)
  }
  chwila(0,false)

  // Miary: wartość, jednostka, źródło i kompletność. Brak pomiaru jest napisany słowem.
  const kafle=plytki(prawa)
  for(const [k,nazwa] of Object.entries(NAZWY)){
    const m=a.miary[k]
    if(m.wartosc===null){kafel(kafle,{nazwa,wartosc:'brak',opis:m.kompletnosc.powod??'brak pomiaru'});continue}
    const [w,j]=FORMAT[k](m)
    kafel(kafle,{nazwa,wartosc:w,jednostka:j,opis:m.zrodlo+(m.kompletnosc.stan==='częściowe'?' · częściowe: '+ile(m.kompletnosc.pokrycie*100)+'%'+(m.kompletnosc.powod?', '+m.kompletnosc.powod:''):m.kompletnosc.powod?' · '+m.kompletnosc.powod:'')})
  }

  // Zaznaczony fragment.
  const frag=el(lewa,'p','','dm-fragment')
  const zaznacz=z=>{
    stan.zazn=z
    mapa.ustaw({zaznaczenie:z})
    frag.replaceChildren()
    for(const r of tresc.querySelectorAll('tbody tr'))r.setAttribute('aria-selected',!!z&&Number(r.dataset.od)===z[0]&&Number(r.dataset.do)===z[1])
    if(!z){el(frag,'span','Kliknij wiersz tabeli albo przeciągnij po wykresie, żeby podświetlić fragment na mapie.');return}
    const m=miary(pelny,z[0],z[1]),g=pelny.ma.wysokosc&&pelny.metry?skorygowane(pelny,z[0],z[1]):null
    el(frag,'b','Fragment '+zegar(z[0])+' – '+zegar(z[1]))
    el(frag,'span',[m.metry===null?'':ile(m.metry/1000,2)+' km',zegar(m.ruch)+' ruchu',m.tempo?tempo(m.tempo):'',g?.tempo?'na płaskim '+tempo(g.tempo):'',m.tetno?'tętno '+ile(m.tetno.srednia):'',m.wGore!==null?'+'+m.wGore+' m':''].filter(Boolean).join(' · '))
    if(p.probki.some(x=>x.lat!==undefined&&x.t>=z[0]&&x.t<=z[1]))el(frag,'button','Przybliż fragment').onclick=()=>mapa.dopasuj(z)
    el(frag,'button','Wyczyść').onclick=()=>zaznacz(null)
  }

  // Wykresy na wspólnej osi czasu. Kubełek bez pomiaru zostaje pusty: linia się urywa, zamiast łączyć brzegi luki.
  const obraz=el(lewa,'div','','dm-wykresy'),N=Math.min(480,pelny.probki.length),dl=pelny.czas/N,x=Array.from({length:N},(_,i)=>i),t=i=>(i+.5)*dl
  const seria=(pole,f=v=>v)=>{
    const s=Array(N).fill(0),n=Array(N).fill(0)
    for(const q of pelny.probki){const v=q[pole]===undefined?null:f(q[pole]);if(v===null)continue;const i=Math.min(N-1,Math.floor(q.t/dl));s[i]+=v;n[i]++}
    return s.map((v,i)=>n[i]?v/n[i]:null)
  }
  const etykieta=i=>zegar(t(i))
  for(const [nr,[tytul,opis,w,fmt,odwrotnie]] of [['Tempo','min/km',seria('v',v=>v>.8?v:null).map(v=>v===null?null:1000/v),zegar,true],['Tętno','ud./min',seria('tetno'),v=>ile(v),false],['Wysokość','m n.p.m.',seria('wys'),v=>ile(v,a.miary.wysokoscMaks.wartosc-a.miary.wysokoscMin.wartosc<8?1:0),false]].entries()){
    if(!w.some(v=>v!==null))continue
    const k=wykres(obraz,{tytul,opis,x,etykieta,krotko:etykieta,serie:[{nazwa:tytul,wartosci:w,kolor:[KOLORY.forma,KOLORY.druga,KOLORY.reszta][nr]}],wartosc:v=>fmt(v)+(tytul==='Tempo'?'/km':' '+opis),osY:fmt,wysokosc:160,odwrotnie})
    let pierwszy=null,ostatni=null
    const svg=k.querySelector('svg')
    obraz.addEventListener('ds-odczyt',e=>{if(e.detail.k===k)ostatni=e.detail.i})
    svg.style.touchAction='pan-y'
    svg.addEventListener('pointerdown',e=>{pierwszy=ostatni;svg.setPointerCapture(e.pointerId)})
    // W trakcie przeciągania fragment od razu świeci na mapie, a nie dopiero po puszczeniu.
    svg.addEventListener('pointermove',()=>{if(pierwszy!==null&&ostatni!==null&&Math.abs(ostatni-pierwszy)>2)mapa.ustaw({zaznaczenie:[t(Math.min(pierwszy,ostatni))-dl/2,t(Math.max(pierwszy,ostatni))+dl/2]})})
    svg.addEventListener('pointerup',()=>{if(pierwszy!==null&&ostatni!==null&&Math.abs(ostatni-pierwszy)>2)zaznacz([Math.round(t(Math.min(pierwszy,ostatni))-dl/2),Math.round(t(Math.max(pierwszy,ostatni))+dl/2)]);pierwszy=null})
  }
  if(!obraz.children.length)el(obraz,'p','Ten trening nie ma tempa, tętna ani wysokości, więc nie ma wykresów.','dm-opis')
  // Jedno wskazanie dla mapy, wykresów i suwaka.
  obraz.addEventListener('ds-odczyt',e=>{if(e.detail.k!==host&&e.detail.x===x){const c=e.detail.i===null?null:t(e.detail.i);mapa.ustaw({wskaz:c});if(c!==null){suwak.value=c;chwila(c,false)}}})
  host.addEventListener('mapa-wskaz',e=>{
    const c=e.detail.t
    mapa.ustaw({wskaz:c})
    obraz.dispatchEvent(new CustomEvent('ds-odczyt',{detail:{i:c===null?null:Math.min(N-1,Math.floor(c/dl)),x,k:host}}))
    if(c!==null){suwak.value=c;chwila(c,false)}
  })

  // Tabele. Każdy wiersz podświetla swój fragment na mapie.
  const tabela=(tytul,kolumny,wiersze,pusto)=>{
    const k=karta(prawa,tytul,{poziom:'h3'})
    if(!wiersze.length){el(k,'p',pusto,'dm-opis');return}
    const tb=el(el(k,'div','','dm-tabela'),'table'),g=el(el(tb,'thead'),'tr'),c=el(tb,'tbody')
    for(const n of kolumny)el(g,'th',n).scope='col'
    for(const w of wiersze){
      const r=el(c,'tr')
      r.dataset.od=w.od;r.dataset.do=w.do;r.tabIndex=0
      for(const [i,v] of w.pola.entries())el(r,i?'td':'th',v)
      const wybierz=()=>zaznacz(stan.zazn&&stan.zazn[0]===w.od&&stan.zazn[1]===w.do?null:[w.od,w.do])
      r.onclick=wybierz;r.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();wybierz()}}
    }
  }
  const tt=m=>m.tetno?ile(m.tetno.srednia):'brak',wys=m=>m.wGore===null?'brak':'+'+m.wGore+' / −'+m.wDol
  tabela('Kilometry',['Km','Czas','Tempo','Na płaskim','Tętno','Wysokość'],a.kilometry.map(k=>({od:k.od,do:k.do,pola:[k.nr+(k.niepelny?' (niepełny)':''),zegar(k.czas),tempo(k.tempo),tempo(k.tempoSkorygowane),tt(k),wys(k)]})),'Bez dystansu nie ma podziału na kilometry.')
  if(a.interwaly?.powtorzenia?.length)tabela('Powtórzenia (podział: '+a.interwaly.skad+')',['Nr','Dystans','Czas','Tempo','Tętno'],a.interwaly.powtorzenia.map(k=>({od:k.od,do:k.do,pola:[String(k.nr),k.metry===null?'brak':ile(k.metry)+' m',zegar(k.czas),tempo(k.tempo),k.tetno?ile(k.tetno.srednia??k.tetno):'brak']})),'')
  if(a.okrazenia.length>1)tabela('Okrążenia',['Nr','Dystans','Czas','Tempo','Tętno'],a.okrazenia.map(k=>({od:k.od,do:k.do,pola:[k.nr+(['przerwa','rozgrzewka','schłodzenie'].includes(k.rodzaj)?' ('+k.rodzaj+')':k.przerwa?' (przerwa)':''),k.metry===null?'brak':ile(k.metry)+' m',zegar(k.czas),tempo(k.tempo),tt(k)]})),'')
  if(a.plan?.length)tabela('Plan a wykonanie',['Odcinek','Plan','Wykonano','Tempo','Ocena'],a.plan.filter(k=>k.wykonano).map(k=>({od:k.od,do:k.do,pola:[k.nr+'. '+k.plan.rodzaj,k.plan.metry?ile(k.plan.metry)+' m':zegar(k.plan.sekundy),ile(k.wykonano.metry)+' m w '+zegar(k.wykonano.czas),tempo(k.wykonano.tempo),k.wTempie??k.stan]})),'')
  tabela('Postoje i luki',['Co','Od','Trwało','Skąd wiadomo'],[...a.postoje.map(k=>({od:k.od,do:k.do,pola:['Postój',zegar(k.od),zegar(k.sekundy),k.skad]})),...aWidok.luki.filter(k=>k.rodzaj!=='ukryte').map(k=>({od:k.od,do:k.do,pola:['Luka położenia',zegar(k.od),zegar(k.sekundy),k.rodzaj+(k.metry===null?'':', '+ile(k.metry)+' m w tym czasie')]}))].sort((x,y)=>x.od-y.od),'Bez postojów i bez luk w śladzie.')
  tabela('Najlepsze odcinki',['Dystans','Czas','Tempo','Początek'],a.najlepsze.map(k=>({od:Math.round(k.od),do:Math.round(k.do),pola:[k.metry>=1000?ile(k.metry/1000,k.metry%1000?3:0)+' km':k.metry+' m',zegar(k.czas),tempo(k.tempo),zegar(k.od)]})),'Trening jest krótszy niż najkrótszy z liczonych odcinków.')
  if(a.strefyTetna.stan==='policzone')tabela('Strefy tętna ('+a.strefyTetna.zrodloGranic+')',['Strefa','Zakres','Czas'],a.strefyTetna.sekundy.map((sek,i)=>({od:0,do:0,pola:['Strefa '+(i+1),(i?a.strefyTetna.granice[i-1]:'do')+(i<4?(i?' – ':' ')+a.strefyTetna.granice[i]:' i więcej'),zegar(sek)]})),'')

  // Kontrakty na przyszłość: karta sportowa, prezentacja, scena i opis animacji. Tu tylko podgląd danych.
  const k=karta(prawa,'Dane dla kart, Wiesława i Replay',{poziom:'h3'}),ks=kartaSportowa(pelny,a,{strefy}),blok=el(k,'div','','dm-karta'),mini=miniatura(pelny,{strefy})
  const svg=rysuj(blok,'svg',{viewBox:'-60 -60 1120 1120',role:'img','aria-label':'Kształt trasy bez współrzędnych, okolica domu ucięta'})
  for(const o of mini?.odcinki??[])rysuj(svg,'path',{d:o.map((q,i)=>(i?'L':'M')+q.join(' ')).join(''),fill:'none',stroke:KOLORY.forma,'stroke-width':26,'stroke-linejoin':'round','stroke-linecap':'round'})
  const ud=doUdostepnienia(pelny,{strefy,zgoda:true})
  el(blok,'p','Karta: '+Object.entries(ks.liczby).filter(([,v])=>v).map(([n])=>NAZWY[n].toLowerCase()).join(', ')+'. Kształt bez współrzędnych. Udostępnienie bez zgody: „'+doUdostepnienia(pelny).stan+'”, ze zgodą: „'+ud.stan+'”'+(ud.odcinki.length?' ('+ud.odcinki.reduce((n,o)=>n+o.length,0)+' punktów, bez czasu)':'')+'.','dm-opis')
  const pr=prezentacja(a),an=animacja(s)
  el(k,'pre',JSON.stringify({scena:{wersja:s.wersja,dla:s.dla,klatek:s.tor.t.length,zdarzen:s.zdarzenia.length,ma:s.ma},prezentacja:{wersja:pr.wersja,plansze:pr.plansze.map(x=>x.id),brakuje:pr.brakuje},animacja:{wersja:an.wersja,klatek:an.klatek,przyspieszenie:Math.round(an.przyspieszenie)},karta:{wersja:ks.wersja,najlepsze:ks.najlepsze.length}},null,1))
  zaznacz(stan.zazn)
  if(adres.get('km')){const w=a.kilometry[Number(adres.get('km'))-1];if(w)zaznacz([w.od,w.do])}
  if(adres.get('t'))host.dispatchEvent(new CustomEvent('mapa-wskaz',{detail:{t:Number(adres.get('t')),stale:true}}))
  globalThis.demoMapy={mapa,analiza:a,przebieg:p,podklad}
}
pokaz()
