// Demonstrator treningu na nagraniu trasy. Wszystko dzieje się w tej karcie: brak bieżni, brak zapisu, brak sieci poza własnym serwerem.
// Prędkość pochodzi z czujnika laboratoryjnego (udaje pomiar) albo z ręcznego sterowania (symulacja). Film idzie za dystansem biegacza.
import {el} from '/signature.mjs'
import {osFilmu,nastawFilm,nowaSesja,start,pauza,wznow,zakoncz,krok,obraz,podsumowanie,replay,czujnikLab,TRENINGI,POZIOMY,naPoziomie,czasTreningu,PROWADZACY} from '/world-reality/sesja.mjs'
import {szlaki} from '/world/trasy.mjs'

const q=new URLSearchParams(location.search),main=document.getElementById('wr')
// Krótki trening tylko do odbioru w przeglądarce: te same mechanizmy, sekundy zamiast minut.
const PROBA={id:'proba',nazwa:'Próba laboratoryjna (krótka)',kroki:[{nazwa:'Rozbieg',rodzaj:'rozgrzewka',sekundy:6,tempo:{od:330,do:400}},{nazwa:'Odcinek 60 m',rodzaj:'praca',metry:60,tempo:{od:230,do:270}},{nazwa:'Przerwa',rodzaj:'przerwa',sekundy:5,tempo:null},{nazwa:'Odcinek 8 s',rodzaj:'praca',sekundy:8,tempo:{od:230,do:270}}]}
const LISTA=[...TRENINGI,PROBA]
const pl=(v,n=0)=>v.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
const zegar=s=>{const x=Math.max(0,Math.round(s));return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')}
const tempo=t=>t?zegar(t)+'/km':'—'
const wybor=(p,opis,opcje,wartosc)=>{const l=el(p,'label',opis),s=el(l,'select');for(const [v,n] of opcje){const o=el(s,'option',n);o.value=v}s.value=wartosc;return s}
const przycisk=(p,tekst,klasa='')=>{const b=el(p,'button',tekst,klasa);b.type='button';return b}

const uklad=el(main,'div','','wr-uklad'),scena=el(uklad,'section','','wr-scena'),ster=el(uklad,'section','','wr-ster')
scena.setAttribute('aria-label','Nagranie trasy')
const film=el(scena,'video');film.muted=true;film.playsInline=true;film.loop=true;film.preload='auto';film.setAttribute('aria-label','Nagranie laboratoryjne trasy')
const plotno=el(scena,'canvas'),hudG=el(scena,'div','','wr-hud wr-hud-gora'),hudD=el(scena,'div','','wr-hud wr-hud-dol'),odl=el(scena,'div','','wr-odliczanie')
const liczba=(nazwa)=>{const d=el(hudG,'div','','wr-liczba');el(d,'small',nazwa);return el(d,'b','—')}
const lDystans=liczba('Dystans'),lCzas=liczba('Czas'),lTempo=liczba('Tempo'),znaki=el(hudG,'div','','wr-znaki'),zFaza=el(znaki,'span','gotowa','wr-znak'),zZrodlo=el(znaki,'span','','wr-znak')
const lKrok=el(hudD,'div','','wr-krok'),lZdanie=el(hudD,'div','','wr-zdanie')
lZdanie.setAttribute('aria-live','polite')

const sSzlak=wybor(ster,'Szlak',szlaki.map(s=>[s.id,s.nazwa]),q.get('szlak')??'polska')
const sTrening=wybor(ster,'Trening',LISTA.map(t=>[t.id,t.nazwa]),q.get('trening')??'swobodny')
const sPoziom=wybor(ster,'Poziom',POZIOMY.map(p=>[p[0],p[1]]),q.get('poziom')??'standard')
const sProw=wybor(ster,'Prowadzący',PROWADZACY.map(p=>[p.id,p.nazwa]),q.get('prowadzacy')??'lab-a')
const sTryb=wybor(ster,'Skąd prędkość',[['pomiar','Pomiar (czujnik laboratoryjny)'],['symulacja','Symulacja (sterowanie ręczne)']],q.get('tryb')??'pomiar')
const opisPlanu=el(ster,'p','','wr-uwaga')
const rzP=el(ster,'div','','wr-rzad'),bWolniej=przycisk(rzP,'− 0,5 km/h'),lPredkosc=el(rzP,'span','','wr-predkosc'),bSzybciej=przycisk(rzP,'+ 0,5 km/h')
const suwakL=el(ster,'label','Prędkość biegacza'),suwak=el(suwakL,'input');suwak.type='range';suwak.min=0;suwak.max=22;suwak.step=.5;suwak.value=q.get('kmh')??10
const rzA=el(ster,'div','','wr-rzad'),bStart=przycisk(rzA,'Start','wr-glowny'),bPauza=przycisk(rzA,'Pauza'),bKoniec=przycisk(rzA,'Zakończ')
ster.prepend(rzA,rzP)
const rzC=el(ster,'div','','wr-rzad'),bUtrata=przycisk(rzC,'Utrać pomiar'),bOdzysk=przycisk(rzC,'Odzyskaj pomiar')
el(ster,'p','Strzałki w górę i w dół zmieniają prędkość, spacja pauzuje. Demonstrator niczym nie steruje: nie łączy się z bieżnią, zegarkiem ani serwerem.','wr-uwaga')
const wynik=el(main,'section');wynik.id='wr-wynik'

let trasa=null,os=null,sesja=null,czujnik=czujnikLab(),poprz=null,powtorka=null,ostTempo=1,klatki={ile:0,dlugie:0,maks:0}
const kmh=()=>Number(suwak.value),wybranyTrening=()=>naPoziomie(LISTA.find(t=>t.id===sTrening.value),sPoziom.value)
function opiszPlan(){
  const t=wybranyTrening(),c=czasTreningu(t)
  opisPlanu.textContent=!t.kroki.length?'Bieg bez planu: kończysz, kiedy chcesz.':t.kroki.length+' kroków. Czas całego treningu: '+(c.calosc!==null?zegar(c.calosc):c.zakres?zegar(c.zakres.od)+'–'+zegar(c.zakres.do)+' (zależy od tempa odcinków na dystans)':'nieznany')+'. W tym przerwy: '+zegar(c.przerwy)+'.'
  lPredkosc.textContent=pl(kmh(),1)+' km/h · '+tempo(kmh()?3600/kmh():null)
}
async function wczytajSzlak(){
  trasa=await (await fetch('/world-reality/zasoby/'+sSzlak.value+'.json')).json();os=osFilmu(trasa)
  plotno.width=trasa.film.szerokosc;plotno.height=trasa.film.wysokosc
  film.src='/world-reality/zasoby/'+trasa.film.plik
  await new Promise(ok=>film.addEventListener('loadeddata',ok,{once:true}))
  nowa()
}
function nowa(){
  sesja=nowaSesja({trasa,trening:wybranyTrening(),prowadzacy:sProw.value});czujnik=czujnikLab();powtorka=null;poprz=null;film.pause();film.currentTime=0;wynik.replaceChildren();opiszPlan();maluj()
}
// Sylwetka prowadzącego w perspektywie nagrania: te same liczby kamery, którymi narysowano film.
function rysujProwadzacego(roznica,d,barwa,litera){
  const g=plotno.getContext('2d'),k=trasa.kamera,W=plotno.width,H=plotno.height
  g.clearRect(0,0,W,H)
  if(roznica===null)return
  const osX=s=>k.os.zakret*k.os.skladowe.reduce((n,[a,o])=>n+a*Math.sin(2*Math.PI*s/o),0),w=k.os.wyprzedzenie
  if(roznica<4){
    // Obok albo za plecami: znacznik przy dolnej krawędzi, bo kamera patrzy do przodu.
    g.fillStyle=barwa;g.beginPath();g.moveTo(W-70,H-40);g.lineTo(W-58,H-22);g.lineTo(W-82,H-22);g.fill()
    g.font='700 11px Arial';g.fillStyle='#fff';g.textAlign='center';g.fillText(roznica>-4?'obok':Math.round(-roznica)+' m za Tobą',W-70,H-44);return
  }
  const z=Math.min(roznica,140),x=W/2+k.f*(1+osX(d+z)-osX(d)-(osX(d+w)-osX(d))*z/w)/z,ziemia=k.horyzont+k.f*k.oko/z,wys=k.f*1.75/z,sz=wys*.3
  g.fillStyle=barwa;g.strokeStyle='#fff';g.lineWidth=Math.max(1,wys*.03)
  g.beginPath();g.roundRect(x-sz/2,ziemia-wys*.78,sz,wys*.78,sz*.4);g.fill();g.stroke()
  g.beginPath();g.arc(x,ziemia-wys*.89,wys*.11,0,7);g.fill();g.stroke()
  if(wys>26){g.fillStyle='#111';g.font='800 '+Math.round(wys*.2)+'px Arial';g.textAlign='center';g.fillText(litera,x,ziemia-wys*.38)}
  g.fillStyle='#fff';g.font='700 11px Arial';g.textAlign='center';g.fillText(Math.round(roznica)+' m',x,ziemia-wys-4)
}
const NAZWY={gotowa:'gotowa',odliczanie:'odliczanie',bieg:'bieg',pauza:'pauza',utrata:'utrata pomiaru',wstrzymana:'film wstrzymany',koniec:'koniec'}
function maluj(){
  const o=powtorka?powtorka.obraz():obraz(sesja),p=PROWADZACY.find(x=>x.id===sProw.value)
  lDystans.textContent=pl(o.dystans/1000,2)+' km';lCzas.textContent=zegar(o.czas);lTempo.textContent=tempo(o.tempo)
  zFaza.textContent=powtorka?'Replay · '+NAZWY[o.faza]:NAZWY[o.faza];zFaza.dataset.rodzaj=o.faza
  zZrodlo.hidden=!o.zrodlo;zZrodlo.textContent=o.zrodlo==='pomiar'?'POMIAR':'SYMULACJA';zZrodlo.dataset.rodzaj=o.zrodlo??''
  odl.textContent=o.odliczanie??''
  const k=o.krok
  lKrok.textContent=k?'Krok '+(k.nr+1)+' z '+k.ile+' · '+k.nazwa+' · zostało '+(k.zostalo?k.zostalo.metry!==undefined?Math.ceil(k.zostalo.metry)+' m':zegar(k.zostalo.sekundy):'—')+(k.tempo?' · cel '+zegar(k.tempo.od)+'–'+zegar(k.tempo.do)+'/km'+(k.wobec?' · '+k.wobec:''):''):'Okrążenie '+o.okrazenie+' · realne '+pl(o.realne)+' m · symulowane '+pl(o.symulowane)+' m'
  lZdanie.textContent=o.prowadzacy?.zdanie?p.nazwa.split(' (')[0]+': '+o.prowadzacy.zdanie:''
  rysujProwadzacego(o.prowadzacy?.roznica??null,o.dystans,p?.barwa,p?.nazwa.split(' ')[1]??'')
  const f=sesja.faza,trwa=['odliczanie','bieg','utrata','wstrzymana','pauza'].includes(f)
  bStart.disabled=f!=='gotowa'&&f!=='koniec';bStart.textContent=f==='koniec'?'Nowa sesja':'Start'
  bPauza.disabled=!trwa||f==='odliczanie';bPauza.textContent=f==='pauza'?'Wznów':'Pauza';bKoniec.disabled=!trwa
  bUtrata.disabled=sTryb.value!=='pomiar'||!czujnik.czyWlaczony();bOdzysk.disabled=sTryb.value!=='pomiar'||czujnik.czyWlaczony()
  for(const s of [sSzlak,sTrening,sPoziom,sProw])s.disabled=trwa
}
function ustawFilm(d,v,graj){
  const n=nastawFilm(os,{d,v,czasFilmu:film.currentTime,graj})
  if(n.skok!==null)film.currentTime=n.skok
  if(n.pauza){if(!film.paused)film.pause()}
  else{if(Math.abs(n.tempo-ostTempo)>.01){film.playbackRate=n.tempo;ostTempo=n.tempo}if(film.paused)film.play().catch(()=>{})}
  return n
}
function pokazWynik(){
  const p=podsumowanie(sesja),r=replay(sesja.zapis)
  wynik.replaceChildren();el(wynik,'h2','Podsumowanie')
  const k=el(wynik,'div','','wr-kafle'),kafel=(n,w,o='')=>{const d=el(k,'div','','wr-kafel');el(d,'span',n);el(d,'b',w);if(o)el(d,'i',o)}
  kafel('Dystans razem',pl(p.dystans.razem/1000,2)+' km',p.dystans.okrazenia!==null?pl(p.dystans.okrazenia,2)+' okrążenia':'')
  kafel('Realny (z pomiaru)',pl(p.dystans.realne)+' m',p.dystans.udzialRealnych!==null?pl(p.dystans.udzialRealnych,1)+'% dystansu':'')
  kafel('Symulowany',pl(p.dystans.symulowane)+' m','nie wchodzi do statystyk')
  kafel('Czas całkowity',zegar(p.czas.calkowity),'w ruchu '+zegar(p.czas.ruch))
  kafel('Pauzy',zegar(p.czas.pauzy));kafel('Bez pomiaru',zegar(p.czas.bezPomiaru),'w tym postój '+zegar(p.czas.postoj))
  kafel('Tempo średnie',tempo(p.tempoSrednie),'z czasu w ruchu')
  if(p.prowadzacy)kafel('Prowadzący',p.prowadzacy.roznica>=0?pl(p.prowadzacy.roznica)+' m przed Tobą':pl(-p.prowadzacy.roznica)+' m za Tobą')
  el(wynik,'p',p.doStatystyk.uwaga?'Do statystyk biegowych: '+pl(p.doStatystyk.metry)+' m. Uwaga: '+p.doStatystyk.uwaga+'.':'Do statystyk biegowych: '+pl(p.doStatystyk.metry)+' m, wszystko z pomiaru.','wr-uwaga').id='wr-statystyki'
  if(p.kroki.length){
    const t=el(el(wynik,'div','','wr-tabela'),'table'),g=el(el(t,'thead'),'tr');for(const n of ['Krok','Stan','Czas','Dystans','Tempo','Cel','W celu'])el(g,'th',n)
    const b=el(t,'tbody');for(const x of p.kroki){const w=el(b,'tr');for(const v of [x.nazwa,x.stan,zegar(x.sekundy),pl(x.metry)+' m',tempo(x.tempo),x.cel.tempo?zegar(x.cel.tempo.od)+'–'+zegar(x.cel.tempo.do):'—',x.wCelu===null?'—':x.wCelu+'%'])el(w,'td',v)}
  }
  el(wynik,'h2','Replay')
  const rz=el(wynik,'div','','wr-rzad'),bGraj=przycisk(rz,'Odtwórz ×8','wr-glowny'),bStop=przycisk(rz,'Zatrzymaj'),opis=el(rz,'span','0:00 z '+zegar(r.czasTrwania))
  const osCzasu=el(wynik,'div','','wr-os'),znacznik=document.createElement('u')
  for(const pas of r.pasma()){if(pas.rodzaj==='postój')continue;const i=el(osCzasu,'i');i.dataset.rodzaj=pas.rodzaj;i.style.left=pas.od/r.czasTrwania*100+'%';i.style.width=Math.max(.3,(pas.do-pas.od)/r.czasTrwania*100)+'%'}
  osCzasu.append(znacznik)
  const lg=el(wynik,'ul','','wr-legenda');for(const [rodz,n] of [['pomiar','pomiar (kilometry realne)'],['symulacja','symulacja'],['pauza','pauza'],['postój','postój']])el(lg,'li',n).dataset.rodzaj=rodz
  const sl=el(wynik,'label','Chwila zapisu'),pasek=el(sl,'input');pasek.type='range';pasek.min=0;pasek.max=r.czasTrwania;pasek.step=.1;pasek.value=0;pasek.style.width='100%'
  const ustaw=t=>{const x=r.w(t),kk=x.krok===null?null:p.kroki[x.krok]
    powtorka={...(powtorka??{gra:false}),t,obraz:()=>({faza:x.faza,odliczanie:null,czas:x.t,dystans:x.d,realne:0,symulowane:0,tempo:x.v?1000/x.v:null,zrodlo:x.v?x.zrodlo:null,okrazenie:Math.floor(x.d/trasa.dlugosc)+1,
      krok:kk?{nr:kk.nr,ile:p.kroki.length,nazwa:kk.nazwa,tempo:kk.cel.tempo,zostalo:null,wobec:null}:null,prowadzacy:x.p===null?null:{roznica:x.p-x.d,zdanie:null}})}
    pasek.value=t;znacznik.style.left='calc('+t/r.czasTrwania*100+'% - 1px)';opis.textContent=zegar(t)+' z '+zegar(r.czasTrwania)
    film.pause();const cel=os.czas(x.d);if(Math.abs(film.currentTime-cel)>.04)film.currentTime=cel
    maluj()}
  pasek.oninput=()=>{powtorka&&(powtorka.gra=false);ustaw(Number(pasek.value))}
  bGraj.onclick=()=>{ustaw(powtorka&&powtorka.t<r.czasTrwania?powtorka.t:0);powtorka.gra=true;powtorka.krok=ustaw;powtorka.koniec=r.czasTrwania}
  bStop.onclick=()=>{if(powtorka)powtorka.gra=false}
  el(wynik,'h2','Zdarzenia')
  const ul=el(wynik,'ul','','wr-lista');for(const z of p.zdarzenia)el(ul,'li',zegar(z.t)+' · '+pl(z.d)+' m · '+z.rodzaj+(z.powod?': '+z.powod:'')+(z.podtrzymano?' (podtrzymano '+pl(z.podtrzymano)+' m jako symulowane)':''))
}
function petla(teraz){
  requestAnimationFrame(petla)
  if(poprz===null){poprz=teraz;return}
  let dt=(teraz-poprz)/1000;poprz=teraz
  klatki.ile++;if(dt>.034)klatki.dlugie++;klatki.maks=Math.max(klatki.maks,dt)
  if(powtorka){
    if(powtorka.gra){const t=Math.min(powtorka.koniec,powtorka.t+dt*8);powtorka.krok(t);powtorka.gra=t<powtorka.koniec;if(powtorka)powtorka.t=t}
    return
  }
  if(!sesja||sesja.faza==='gotowa'||sesja.faza==='koniec')return
  // Karta w tle albo zacięcie dłuższe niż sekunda: sesja przechodzi w pauzę i niczego nie nadrabia.
  if(dt>1){if(sesja.faza!=='pauza'&&sesja.faza!=='odliczanie'){pauza(sesja);sesja.zdarzenia.push({t:Math.round(sesja.t*10)/10,d:Math.round(sesja.d*10)/10,rodzaj:'przerwa w odświeżaniu',powod:'karta była w tle '+pl(dt,1)+' s'})}dt=.016}
  const v=kmh()/3.6,przed=sesja.faza
  // Czujnik pytamy dopiero po odliczaniu: inaczej pierwsza próbka przepadłaby przed startem.
  krok(sesja,dt,sTryb.value==='pomiar'?{tryb:'pomiar',pomiar:przed==='odliczanie'?undefined:czujnik.probka(sesja.t,v)}:{tryb:'symulacja',reczna:v})
  ustawFilm(sesja.d,sesja.v,sesja.faza==='bieg'||sesja.faza==='utrata')
  maluj()
  if(sesja.faza==='koniec'&&przed!=='koniec'){film.pause();pokazWynik()}
}
bStart.onclick=()=>{if(sesja.faza==='koniec')nowa();start(sesja);maluj()}
bPauza.onclick=()=>{sesja.faza==='pauza'?wznow(sesja):pauza(sesja);film.pause();maluj()}
bKoniec.onclick=()=>{zakoncz(sesja);film.pause();maluj();pokazWynik()}
bUtrata.onclick=()=>{czujnik.wlacz(false);maluj()}
bOdzysk.onclick=()=>{czujnik.wlacz(true);maluj()}
const zmien=o=>{suwak.value=Math.min(22,Math.max(0,kmh()+o));opiszPlan()}
bWolniej.onclick=()=>zmien(-.5);bSzybciej.onclick=()=>zmien(.5);suwak.oninput=opiszPlan
sSzlak.onchange=wczytajSzlak;for(const s of [sTrening,sPoziom,sProw])s.onchange=nowa
sTryb.onchange=()=>{czujnik.wlacz(true);maluj()}
addEventListener('keydown',e=>{
  if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement||e.target instanceof HTMLButtonElement)return
  if(e.key==='ArrowUp'){zmien(.5);e.preventDefault()}else if(e.key==='ArrowDown'){zmien(-.5);e.preventDefault()}else if(e.key===' '&&!bPauza.disabled){bPauza.click();e.preventDefault()}
})
// Odczyt paska maszynowego z bieżącej klatki filmu: dystans w metrach, który naprawdę widać na ekranie. Służy odbiorowi synchronizacji.
const proba=document.createElement('canvas')
function odczytPaska(){
  const p=trasa.film.pasek;proba.width=p.pol*p.krok+4;proba.height=14
  const g=proba.getContext('2d',{willReadFrequently:true});g.drawImage(film,0,trasa.film.wysokosc-14,proba.width,14,0,0,proba.width,14)
  const bity=Array.from({length:p.pol},(_,i)=>{const [r,gg,b]=g.getImageData(p.x+i*p.krok+4,7,1,1).data;return r+gg+b>384?1:0})
  if(bity[0]!==1||bity[1]!==0)return null
  return bity.slice(2).reduce((n,b)=>n*2+b,0)/10
}
globalThis.__wr={obraz:()=>obraz(sesja),podsumowanie:()=>podsumowanie(sesja),film:()=>({czas:film.currentTime,tempo:film.playbackRate,pauza:film.paused,jakosc:(j=>j?{wszystkie:j.totalVideoFrames,zgubione:j.droppedVideoFrames}:null)(film.getVideoPlaybackQuality?.())}),odczytPaska,klatki:()=>({...klatki}),zerujKlatki:()=>{klatki={ile:0,dlugie:0,maks:0}},
  uchyb:()=>{const w=odczytPaska();if(w===null)return null;let u=w-((sesja.d%trasa.dlugosc)+trasa.dlugosc)%trasa.dlugosc;if(Math.abs(u)>trasa.dlugosc/2)u-=Math.sign(u)*trasa.dlugosc;return u},powtorka:()=>powtorka?{t:powtorka.t,gra:powtorka.gra}:null}
await wczytajSzlak()
requestAnimationFrame(petla)
main.dataset.gotowe='1'
