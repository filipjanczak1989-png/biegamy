import { publiczne,wyzwanie,powtorka } from './klub.mjs';
import { dodatkowy } from './ruch.mjs';
import { asystent,wiedza } from '../brain/kontekst.mjs';
import { funkcje,polskie,kanal,podglad } from './system.mjs';
import { sesja,plan,programy,widoki,nazwa,oddech } from '../body/sesja.mjs';
import '../body/rysunki.js';
import '../body/plynne.js';
import '../body/wykresy.js';
import { analiza,atrapa,tryby,podobne,konsultacja,wydarzenie } from '../analizy/fakty.mjs';
import { trening } from '../coach/raport.mjs';
import { zawody,symuluj,strategiaPlus } from '../race/etapy.mjs';
import { stanowisko3d,rysuj3d } from '../robotyka/model.mjs';
import { planuj } from '../planer/planer.mjs';
import { bieg,symulator } from '../run/bieg.mjs';
import { strefy } from '../run/zawody.mjs';

const $=id=>document.getElementById(id);
const pulpit=$('miejsce');
const funkcja=funkcje(window);
const obs=new URL(location.href).searchParams.get('obs')==='1';
const domyslne=()=>({glos:0,tempo:1,glosnosc:.8,ton:1,mowa:false,lekki:true,sygnal:false,wibracja:false});
const opcje=domyslne();
const teraz=()=>performance.now();
const scena=$('scena');
const poza=(id,n=1)=>BM_NEXT_ALIVE.ustaw(scena,id,n);
const napis=t=>$('dymek').textContent=t;
let mowa=kanal(window,opcje,napis,poza);
let mozg,glowny,stan='Start',tryb,pauza,dodaj,koniec;
let powrotO=null;
let bledy=0,diagKamery=null,poprzedni=0;
const zasoby=new Set();
function cykl(fn,ms=100) {
  const id=setInterval(fn,ms);
  zasoby.add(()=>clearInterval(id));
}

function sprzataj() {
  for (const f of zasoby) {
    try { f(); } catch { bledy++; }
  }
  zasoby.clear();
  powrotO=null;
  pauza=dodaj=koniec=null;
  diagKamery=null;
  mozg?.zakoncz();
  mowa.przerwij();
}
function nowaSesja() {
  const a=asystent(e=>{
    if (e.typ==='anuluj') return mowa.przerwij();
    const klucz=Object.keys(wiedza).find(k=>wiedza[k]===e.tekst);
    a.audio({typ:'start',sesja:e.sesja,id:e.id});
    mowa.powiedz(klucz,()=>a.audio({typ:'koniec',sesja:e.sesja,id:e.id}));
  });
  return a;
}
function el(p,tag,tekst='',klasa='') {
  const x=document.createElement(tag);
  x.textContent=tekst;
  x.className=klasa;
  p.append(x);
  return x;
}
function guzik(p,t,f,klasa='') {
  const b=el(p,'button',t,klasa);
  b.onclick=()=> {
    try { f(b); } catch { bledy++; napis('Sprawdź ustawienia i spróbuj ponownie.'); }
  };
  return b;
}
const rzad=()=>el(pulpit,'div','','rzad');
const pola=()=>el(pulpit,'div','','pola');
const opis=t=>el(pulpit,'p',t);
const tytul=t=>el(pulpit,'h2',t);
function wybor(p,t,opcje) {
  const s=el(el(p,'label',t),'select');
  for(const [k,v] of Object.entries(opcje)) el(s,'option',v).value=k;
  return s;
}
function pole(p,t,v,min,max) {
  const x=el(el(p,'label',t),'input');
  x.type=typeof v==='boolean'?'checkbox':typeof v==='string'?'text':'number';
  if(x.type==='checkbox') x.checked=v;
  else x.value=v;
  if (min!==undefined) Object.assign(x,{min,max});
  return x;
}
function miary(pary,p=pulpit) {
  const div=el(p,'div','','miary');
  return pary.map(([k,v])=>el(el(div,'div',k,'miara'),'strong',v));
}
function ekran(t,k) {
  pulpit.replaceChildren();
  el(pulpit,'small',k);
  el(pulpit,'h1',t);
}
function pokaz(id) {
  sprzataj();
  mozg=nowaSesja();
  stan=id;
  tryb='';
  poprzedni=teraz();
  $('menu').hidden=false;
  for (const b of $('menu').children) b.setAttribute('aria-pressed',String(b.textContent===id));
  poza('gotowy');
  napis(podpowiedzi[id]??'Zaczynamy?');
  strony[id]();
  window.scrollTo(0,0);
}
function recepcja() {
  sprzataj();
  document.body.classList.remove('obs');
  Object.assign(opcje,domyslne());
  mowa=kanal(window,opcje,napis,poza);
  scena.classList.add('oszczedny');
  pokaz('Start');
  if(obs) transmisja();
}
function podsumuj(t,wynik,sukces=true) {
  sprzataj();
  ekran(t,'Podsumowanie');
  opis(wynik);
  tryb='podsumowanie';
  if(sukces) {
    poza('brawo');
    mowa.powiedz('meta');
  } else {
    poza('gotowy');
    napis('Sesja zakończona.');
  }
  guzik(rzad(),'Wróć do recepcji',recepcja,'glowny');
  powrotO=teraz()+15000;
}
function zatrzymaj() {
  if (koniec) koniec();
  else recepcja();
}
const ikony=[
  'M4 5v14M8 3v18M16 3v18M20 5v14M8 12h8',
  'M2 8h13a3 3 0 1 0-3-3M2 12h18a2 2 0 1 1-2 2M2 16h10a3 3 0 1 1-3 3',
  'M2 20h20M4 16l5-6 4 3 7-9M15 4h5v5',
  'M4 5h16v12H9l-5 4zM8 10h8M8 13h5',
  'M4 21V4l8 3 8-3v11l-8 3-8-3',
  'M2 13h5l4-9 4 16 3-7h4',
];
function dom() {
  ekran('Co dziś robimy?','Recepcja   /   01');
  poza('witaj');
  const box=el(pulpit,'div','','kafelki');
  const karty=[['Studio','Trening','Samodzielnie lub w grupie'],['Oddech','Oddech','Rytm i wyciszenie'],
    ['Coach','Analiza','Historia przykładowa'],['Rozmowa','Rozmowa','Polecenia i pytania'],
    ['Race','Zawody','Strategia i symulacja'],['Run','Bieganie','Symulator urządzeń']];
  karty.forEach(([id,t,o],i)=>{
    const b=guzik(box,'',()=>pokaz(id),i?'':'glowny');
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    const path=document.createElementNS(ns,'path');
    for (const [k,v] of Object.entries({d:ikony[i],fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linejoin':'round','stroke-linecap':'round'})) path.setAttribute(k,v);
    svg.append(path);
    b.append(svg);
    el(b,'strong',t);
    el(b,'span',o);
  });
  guzik(rzad(),'Jak zacząć?',()=>{
    napis('Wybierz ćwiczenie. W ustawieniach włączysz głos. Stop jest zawsze u góry.');
    poza('macha');
  });
}
function cwiczenie(div,id) {
  const k=id==='deska'?'plank':id;
  if (Object.hasOwn(BM_CWICZENIA_PLYNNE.opisy,k)) {
    div.replaceChildren(BM_CWICZENIA_PLYNNE.ilustracja(k,{ruch:funkcja.ruch}));
  } else if (['birdDog','wspinaczka'].includes(id)) div.replaceChildren(dodatkowy(id,funkcja.ruch));
  else div.textContent=widoki[id][1];
}
function studio() {
  ekran('Twój trening','Studio   /   panel trenera');
  const a=pola();
  const ids=Object.keys(widoki);
  const lista={...programy,...Object.fromEntries(ids.map(k=>[k,nazwa(k)])),wlasny:'Zestaw trenera'};
  const co=wybor(a,'Program lub ruch',lista);
  co.value='przysiad';
  const rodzaj=wybor(a,'Prowadzenie',{sam:'Indywidualne',grupa:'Grupowe na czas'});
  const wlasny=el(pulpit,'div','','pola');
  const wybrane=ids.map(k=>pole(wlasny,nazwa(k),false));
  const b=pola();
  const rundy=pole(b,'Rundy',1,1,8);
  const serie=pole(b,'Serie',1,1,6);
  const powt=pole(b,'Powtórzenia',5,1,99);
  const sek=pole(b,'Czas (s)',20,1,600);
  const odp=pole(b,'Przerwa (s)',10,0,300);
  const strony=pole(b,'Obie strony',false);
  const pod=opis('');
  const akcje=rzad();
  const dane=()=>({program:co.value,grupa:rodzaj.value==='grupa',
    zestaw:co.value==='wlasny'?ids.filter((k,i)=>wybrane[i].checked):ids.includes(co.value)?[co.value]:undefined,
    rundy:+rundy.value,serie:+serie.value,sekundy:+sek.value,powtorzenia:+powt.value,
    przerwa:+odp.value,strony:strony.checked});
  guzik(akcje,'Ćwicz bez kamery',()=>prowadzenie(dane()),'glowny');
  const zgoda=opis('Czesław patrzy przez kamerę, żeby liczyć powtórzenia i poprawiać technikę. Obraz zostaje na tym komputerze. Nigdzie go nie wysyłamy i nie zapisujemy.');
  const kamera=rzad();
  guzik(kamera,'Włącz kamerę',()=>prowadzenie({...dane(),kamera:true}));
  guzik(kamera,'Nie teraz',()=>{kamera.hidden=zgoda.hidden=true;});
  function odswiez() {
    wlasny.hidden=co.value!=='wlasny';
    kamera.hidden=zgoda.hidden=true;
    powt.disabled=dane().grupa;
    try {
      const etapy=plan(dane());
      pod.textContent=etapy.length+' etapów · '+[...new Set(etapy.map(e=>nazwa(e.id)))].join(', ');
      if (!funkcja.kamera) pod.textContent+=' · Kamera dostępna po uruchomieniu serwera z wagami w obsługiwanej przeglądarce.';
      else if(dane().grupa) pod.textContent+=' · Tylko wspólny zegar.';
      else if(etapy.every(e=>widoki[e.id])) kamera.hidden=zgoda.hidden=false;
      else pod.textContent+=' · Dostępne bez kamery.';
    } catch { pod.textContent='Wybierz ruchy i sprawdź dawkę.'; }
  }
  for(const x of [a,b,wlasny]) x.oninput=odswiez;
  odswiez();
}
function prowadzenie(o) {
  const s=sesja(o,teraz);
  tryb='body';
  mozg.polecenie('trening');
  ekran('Przygotuj się',o.grupa?'Trening grupowy':'Studio');
  $('menu').hidden=true;
  const nag=pulpit.querySelector('h1');
  const obszar=el(pulpit,'div','','pokaz');
  const v=el(obszar,'video');
  v.hidden=!o.kamera;
  v.muted=v.playsInline=true;
  const ilustracja=el(obszar,'div');
  ilustracja.className='pokaz';
  const licznik=el(pulpit,'div','','wynik');
  const wsk=opis('');
  const info=opis('');
  const akcje=rzad();
  let komunikat='',cam,poprzedni='',ostatni=-1,gotowy=!o.kamera;
  function rysuj() {
    if (!gotowy) return;
    const w=s.krok();
    if (w.faza==='koniec') return koniec();
    const e=w.etap;
    const kod=[w.faza,e.runda,e.seria,e.id,e.strona].join();
    if (kod!==poprzedni) {
      poprzedni=kod;
      nag.textContent=nazwa(e.id)+' '+e.strona;
      cwiczenie(ilustracja,e.id);
      mowa.powiedz(({pokaz:'pokaz',praca:'praca',przerwa:'odpoczynek'})[w.faza]);
      poza(w.faza==='przerwa'?'zegarek':'skupienie');
    }
    const praca=w.faza==='praca';
    plus.hidden=!praca || e.czas || o.kamera || w.pauza;
    const zostalo=praca?Math.ceil(e.cel-w.wartosc):w.pozostalo;
    if (e.czas && praca && zostalo<=3 && zostalo>0 && zostalo!==ostatni && !w.pauza) {
      mowa.powiedz(['','jeden','dwa','trzy'][zostalo]);
    }
    ostatni=zostalo;
    licznik.textContent=w.pauza?'Pauza':praca?(e.czas?zostalo+' s':w.wartosc+' / '+e.cel):
      (w.faza==='przerwa'?'Przerwa ':'Pokaz ')+w.pozostalo;
    wsk.textContent=komunikat || w.widok || widoki[e.id]?.[1] || '';
    const nastepny=w.faza==='przerwa'?e:w.kolejny;
    info.textContent='Runda '+e.runda+' · Seria '+e.seria+' · '+(nastepny?'Dalej '+nazwa(nastepny.id):'Ostatni etap');
  }
  const plus=guzik(akcje,'+ Powtórzenie',()=>dodaj(),'glowny');
  plus.hidden=true;
  dodaj=()=>{s.krok('dodaj');rysuj();};
  const przycisk=guzik(akcje,'Pauza',()=>pauza());
  pauza=()=>{
    if (!gotowy) return;
    const akcja=s.stan().pauza?'wznow':'pauza';
    const w=s.krok(akcja);
    cam?.wstrzymaj(w.pauza);
    mozg.polecenie(akcja);
    przycisk.textContent=w.pauza?'Wznów':'Pauza';
    rysuj();
  };
  koniec=()=>{
    const w=s.krok('stop');
    const wynik=s.raport().map(e=>nazwa(e.id)+' '+e.strona+' '+Math.floor(e.wynik)+'/'+e.cel+(e.czas?' s':'')).join(' · ');
    podsumuj(w.wykonane+' z '+w.razem+' etapów',wynik || 'Seria przerwana.',w.wykonane===w.razem);
  };
  guzik(akcje,'Coś boli',alarm);
  if (o.kamera) {
    wsk.textContent='Czekam na kamerę.';
    cam=podglad(v,s,()=>{
      pokaz('Studio');
      napis('Pomiar niedostępny. Możemy ćwiczyć bez kamery.');
    },(d,metryki)=>{
      diagKamery={...d,...metryki};
      komunikat=d.stan==='blokada'?'Brak nowych klatek.':d.jakosc==='kilka osób'?'W kadrze może zostać jedna osoba.':
        d.jakosc==='przeciążenie'?'Za wolny pomiar. Nie liczę.':'';
      if (!gotowy && d.model==='gotowy') {
        gotowy=true;
        s.krok('wznow');
      }
      if (!gotowy) wsk.textContent=d.model==='ładowanie'?'Czesław się rozgrzewa…':d.stan;
    },opcje.lekki);
    s.krok('pauza');
    zasoby.add(()=>cam.stop());
    cam.start();
  }
  cykl(rysuj);
  rysuj();
}
function oddechy() {
  ekran('Złap rytm','Regeneracja');
  const p=pola();
  const id=wybor(p,'Technika',{spokojny:'Spokojny',przepona:'Przeponowy',wydech:'Wydłużony wydech',box:'Pudełkowy','478':'4-7-8',wlasny:'Własny rytm'});
  id.value='spokojny';
  const kiedy=wybor(p,'Sesja',{przed:'Przed treningiem',po:'Po treningu',relaks:'Relaks'});
  kiedy.onchange=()=>{id.value=({przed:'spokojny',po:'wydech',relaks:'przepona'})[kiedy.value];id.onchange();};
  const u=pola();
  const wdech=pole(u,'Wdech (s)',4,3,6);
  const wydech=pole(u,'Wydech (s)',5,4,8);
  const zgoda=pole(u,'Rytm zatwierdzony',false);
  u.hidden=true;
  id.onchange=()=>{u.hidden=id.value!=='wlasny';};
  wdech.oninput=wydech.oninput=()=>{zgoda.checked=false;};
  opis('Koło pokazuje rytm. Kamera jest wyłączona. W każdej chwili możesz przerwać.');
  guzik(rzad(),'Rozpocznij',()=>{
    const s=oddech(id.value,teraz,{zatwierdzony:zgoda.checked,wdech:+wdech.value,wydech:+wydech.value});
    const ton=opcje.sygnal && funkcja.dzwiek ? new AudioContext():null;
    if (ton) zasoby.add(()=>ton.close());
    if (opcje.wibracja) zasoby.add(()=>navigator.vibrate(0));
    tryb='oddech';
    ekran('Wdech',kiedy.selectedOptions[0].textContent);
    const h=pulpit.querySelector('h1');
    const k=el(pulpit,'div','','kolo');
    const info=opis('');
    function render(w) {
      if (w.stan==='koniec') return koniec();
      h.textContent=w.stan==='pauza'?'Pauza':w.faza+' · '+w.pozostalo;
      if (funkcja.ruch) k.style.transform='scale('+w.skala+')';
      info.textContent='Cykl '+w.cykl+' / '+w.cykle;
      if (w.mowa.length && w.stan==='trwa') {
        mowa.powiedz(w.faza==='Wstrzymaj'?'wstrzymaj':w.faza.toLowerCase());
        if (opcje.wibracja && funkcja.wibracje) navigator.vibrate(45);
        if (ton) {
          const osc=ton.createOscillator(), gain=ton.createGain();
          gain.gain.value=.035;
          osc.connect(gain).connect(ton.destination);
          osc.start();
          osc.stop(ton.currentTime+.09);
        }
      }
    }
    const b=guzik(rzad(),'Pauza',()=>pauza());
    pauza=()=>{
      mowa.przerwij();
      const w=s.krok().stan==='pauza'?s.wznow():s.pauza();
      b.textContent=w.stan==='pauza'?'Wznów':'Pauza';
      render(w);
    };
    koniec=()=>{
      const w=s.stop();
      podsumuj('Koniec sesji','Ukończone cykle '+w.ukonczone+' / '+w.cykle,w.ukonczone===w.cykle);
    };
    render(s.start());
    cykl(()=>render(s.krok()),80);
  },'glowny');
}
function rozmowa() {
  ekran('Słucham','Rozmowa lokalna · tekst');
  mozg.polecenie('rozmowa');
  const a=rzad();
  const x=pole(a,'Pytanie','');
  x.maxLength=200;
  x.autocomplete='off';
  const tekst=opis('');
  function zapytaj(t) {
    const k=mozg.odpowiedz(t);
    x.value='';
    if (k==='bol') return alarm();
    if (k==='stop') return recepcja();
    if (k==='przerwij') return mowa.przerwij();
    const wynik=['pauza','wznow'].includes(k)?'dopytaj':k;
    tekst.textContent=wiedza[wynik];
    mowa.powiedz(wynik);
  }
  guzik(a,'Zapytaj',()=>zapytaj(x.value),'glowny');
  x.onkeydown=e=>{if(e.key==='Enter')zapytaj(x.value);};
  const p=rzad();
  for(const t of ['Co to tempo?','Jak ustawić kamerę?','Żart']) guzik(p,t,()=>zapytaj(t));
  opis('Używaj krótkich pytań. Nie wpisuj danych osobowych. Tekst pozostaje na tej stronie.');
}
function alarm() {
  sprzataj();
  ekran('Przerywamy','Przerwa');
  poza('zdziwienie');
  mowa.powiedz('bol');
  guzik(rzad(),'Wróć do recepcji',recepcja);
}
function coach() {
  ekran('Historia biegania','Coach   /   dane syntetyczne');
  const h=atrapa();
  const p=pola();
  const tryb=wybor(p,'Raport',tryby);
  tryb.value='3';
  const wyborTyg=wybor(p,'Koniec okresu',Object.fromEntries(h.filter((_,i)=>i%5===4).reverse().map(w=>[w.dzien,w.dzien])));
  const panel=el(pulpit,'section');
  function odswiez() {
    panel.replaceChildren();
    const d=wyborTyg.value;
    const r=analiza(h,d,35);
    const w=h.find(x=>x.dzien===d);
    const t=trening(w);
    const ostatnie=r.tygodnie.slice(-4);
    const p=r.tydzien.razem;
    const delta=podobne(w,h[h.indexOf(w)-5]);
    const roznica=r.tygodnie.at(-2).razem.km;
    const tekst=[
      'Plan dnia · '+w.planKm+' km · '+w.planTempo+' min/km',
      'Wykonano '+t.km+' km · różnica '+t.roznicaKm+' km · '+(t.tempoWPlanie?'tempo w planie':'tempo poza planem'),
      'Dzień dobry! Cel tygodnia 35 km. Plan na dziś '+w.planKm+' km.',
      'Cel 35 km · '+r.tydzien.procentCelu+'% · najdłuższy bieg '+p.najdluzszyZnanyKm+' km',
      'Strefy 1 do 5 w roku, liczby biegów · '+r.rok.strefy.slice(1).join(' / ')+' · braki '+r.rok.braki.length,
      roznica===null?'Brakuje poprzedniego tygodnia.':'Zmiana względem poprzedniego tygodnia '+(p.km-roznica)+' km · tempo w podobnym biegu '+(delta?.zmianaTempa??'brak porównania'),
    ];
    el(panel,'p',tekst[+tryb.value]);
    miary([['Tydzień',p.km+' km'],['Miesiąc',r.miesiac.razem.km+' km'],['Rok',r.rok.km+' km']],panel);
    const box=el(panel,'div','','karta');
    const wykres=BM_CZESLAW_WYKRESY.kilometry(document,ostatnie.map(x=>x.razem.km));
    if(wykres) box.append(wykres);
    el(panel,'p','Dni biegania w tygodniu '+p.dni+' · dobre odczucia '+p.odczucia.good+' · średnie tętno '+p.tetno+' ud./min');
    for(const [km,czas] of r.rok.rekordy) el(panel,'p','Najlepszy start w historii okresu · '+km+' km w '+format(czas));
    guzik(panel,'Podgląd dla trenera',b=>{
      b.disabled=true;
      el(panel,'p',konsultacja('plan').tekst+' Zapis jest wyłączony. Potrzebne jest potwierdzenie uprawnionego trenera.');
    });
  }
  tryb.onchange=wyborTyg.onchange=odswiez;
  odswiez();
}
function format(s) {
  return [Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function race() {
  ekran('Strategia startu','Race & Ultra   /   symulacja');
  const p=pola();
  const typ=wybor(p,'Format',{'5km':'5 km','10km':'10 km',polmaraton:'Półmaraton',maraton:'Maraton',
    '50km':'50 km','100km':'100 km','100mil':'100 mil','6h':'6 godzin','12h':'12 godzin','24h':'24 godziny','48h':'48 godzin',dni:'Wiele dni'});
  const tempo=pole(p,'Tempo w s/km',360,150,900);
  const petla=pole(p,'Pętla (m)',400,100,10000);
  const dni=pole(p,'Dni',3,2,30);
  dni.parentElement.hidden=true;
  typ.onchange=()=>{dni.parentElement.hidden=typ.value!=='dni';};
  const awaria=pole(p,'Symuluj awarie',true);
  const akcept=pole(p,'Zatwierdzam symulację',false);
  p.oninput=e=>{if(e.target!==akcept)akcept.checked=false;};
  opis('Przed startem sprawdź regulamin elektroniki, komunikacji i pomocy. Tu GPS jest symulowany. Głos i pomoc zewnętrzna są wyłączone.');
  const wynik=el(pulpit,'section');
  guzik(rzad(),'Rozegraj zawody',()=>{
    if(!akcept.checked) return napis('Najpierw potwierdź strategię symulacji.');
    const o={format:typ.value,tempo:+tempo.value,petla:+petla.value,dni:+dni.value,
      zatwierdzona:true,elektronika:true,gps:true,ultra:true};
    const cel=strategiaPlus(o);
    const w=symuluj(o,awaria.checked);
    wynik.replaceChildren();
    miary([['Dystans',(w.m/1000).toFixed(2)+' km'],['Czas',format(w.s)],['Okrążenia',w.okrazenia]],wynik);
    el(wynik,'p','Plan '+format(cel.czas)+' · aktywnie '+format(w.aktywny)+' · '+(w.luka?'Luka GPS, brak prognozy.':'Bez luki GPS.'));
    poza('brawo');
  },'glowny');
}
function run() {
  ekran('Bieg spokojny','Run   /   symulator GPS i tętna');
  const [czas,km,puls]=miary([['Aktywnie','00:00:00'],['Dystans','0 m'],['Tętno','brak']]);
  const r=rzad();
  const gps=pole(r,'GPS',true);
  const ble=pole(r,'Pulsometr',true);
  const p=opis('Bieg z przyspieszonym zegarem. Urządzenia nie są podłączone.');
  const trasa=el(pulpit,'canvas');
  trasa.width=900;
  trasa.height=180;
  const historia=[];
  trasa.hidden=true;
  const b=bieg();
  let t=0,stop=false;
  function krok() {
    if (stop) return;
    t++;
    const test=symulator(t,330+30*Math.sin(t/36),Math.round(139+12*Math.sin(t/30)));
    const w=b.krok(t*1000,{gps:gps.checked?test.gps:undefined,bpm:ble.checked?test.bpm:undefined});
    const st=strefy(w,{tempo:[390,350,330,300],tetno:[120,135,150,165]});
    czas.textContent=format(w.ms/1000);
    km.textContent=Math.round(w.m)+' m';
    puls.textContent=w.brakBpm?'brak':w.bpm??'brak';
    p.textContent=(w.brakGPS?'Brak GPS. ':'Tempo '+(w.wygladzone?Math.round(w.wygladzone)+' s/km':'brak'))+
      ' · Strefa tętna '+(st.tetno??'brak')+' · Średnio '+(w.srednie?Math.round(w.srednie)+' s/km':'brak');
    historia.push([w.brakGPS?null:w.wygladzone,w.brakBpm?null:w.bpm]);
    if(historia.length>300) historia.shift();
    const c=trasa.getContext('2d');
    c.clearRect(0,0,900,180);
    for(const i of [0,1]) {
      c.fillStyle=i?'#80d9ca':'#ff793d';
      historia.forEach((v,j)=>{if(v[i]!=null)c.fillRect(3*j, i?170-(v[i]-120)*1.8:90-(v[i]-300),3,4);});
    }
  }
  opis('Po starcie zobaczysz tempo na pomarańczowo i tętno na zielono.');
  const z=rzad();
  guzik(z,'Rozpocznij',x=>{
    x.disabled=true;
    trasa.hidden=false;
    tryb='run';
    mozg.polecenie('trening');
    cykl(krok);
    pauza=()=>{
      stop=!stop;
      if (stop) b.pauza(t*1000);
      else b.wznow(t*1000);
      mozg.polecenie(stop?'pauza':'wznow');
      przycisk.textContent=stop?'Wznów':'Pauza';
    };
    const przycisk=guzik(z,'Pauza',()=>pauza());
    guzik(z,'Okrążenie',()=>napis('Okrążenia · '+b.okrazenie().okrazenia.length));
    koniec=()=>{
      const w=b.stop(t*1000);
      podsumuj('Bieg próbny',Math.round(w.m)+' m · '+format(w.ms/1000),w.m>0);
      if (historia.length) guzik(rzad(),'Odtwórz ostatnie próbki',()=>replay(powtorka(historia,330)));
    };
  },'glowny');
}
function replay(r) {
  sprzataj();
  mozg=nowaSesja();
  ekran('Powtórka biegu','Symulator · ostatnie '+r.ilosc+' próbek');
  const [tempo,tetno,delta]=miary([['Tempo',''],['Tętno',''],['Od planu','']]);
  let i=0;
  let ostatni=-Infinity;
  const suwak=pole(rzad(),'Próbka',0,0,r.ilosc-1);
  suwak.type='range';
  function rysuj(n) {
    const k=r.klatka(n);
    if(!k) return;
    tempo.textContent=k.tempo?Math.round(k.tempo)+' s/km':'brak';
    tetno.textContent=k.bpm??'brak';
    delta.textContent=k.roznica===null?'brak':k.roznica+' s/km';
    suwak.value=n;
    if(k.klucz==='gps' && k.tempo===null) napis('W tej próbce nie ma tempa.');
    else if(k.klucz==='cisza' && !mowa.zajety()) napis('Odtwarzam próbki biegu.');
    else if(k.klucz!=='cisza' && teraz()-ostatni>=20000) {
      mowa.powiedz(k.klucz);
      ostatni=teraz();
    }
  }
  suwak.oninput=()=>{i=+suwak.value;rysuj(i);};
  rysuj(0);
  cykl(()=>{if(i+1<r.ilosc)rysuj(++i);},180);
  guzik(rzad(),'Wróć do recepcji',recepcja);
}
function robot() {
  ekran('Dwa ramiona','Robot   /   symulacja 3D');
  const p=pola();
  const kat=pole(p,'Obrót',0,-65,65);
  kat.type='range';
  const zasieg=pole(p,'Zasięg umowny',3.6,1,5);
  zasieg.step=.1;
  zasieg.type='range';
  const c=el(pulpit,'canvas');
  c.width=800;
  c.height=460;
  const tekst=opis('Trzy butelki i trzy ręczniki. Bez sterowania sprzętem.');
  let s=stanowisko3d();
  function ruch(k) {
    const w=s(k,teraz());
    rysuj3d(c,w,+kat.value);
    if(k!=='tik'||w.blokada||w.naTacy) tekst.textContent=w.blokada||(w.naTacy?'Przedmiot na tacy':w.stan);
  }
  ruch('tik');
  const akcje=rzad();
  for(let i=0;i<6;i++) guzik(akcje,(i<3?'Butelka ':'Ręcznik ')+(1+i%3),()=>ruch(i));
  const b=rzad();
  for(const [k,v] of Object.entries({machanie:'Pomachaj',wskazanie:'Wskaż',gratulacje:'Brawo',odbierz:'Odbierz',przeszkoda:'Przeszkoda',awaria:'Awaria',rozlaczenie:'Rozłącz',stop:'Stop ramion'})) {
    guzik(b,v,()=>ruch(k));
  }
  guzik(b,'Nowa próba',()=>{s=stanowisko3d(+zasieg.value);ruch('tik');});
  zasieg.onchange=()=>napis('Nowy zasięg obowiązuje od nowej próby.');
  cykl(()=>ruch('tik'),funkcja.ruch?60:500);
}
function ustawienia() {
  ekran('Twoje urządzenie','Konfiguracja');
  const p=pola();
  const lekki=pole(p,'Oszczędny',opcje.lekki);
  lekki.onchange=()=>{
    opcje.lekki=lekki.checked;
    scena.classList.toggle('oszczedny',opcje.lekki);
  };
  if(funkcja.wibracje) pole(p,'Wibracja oddechu',opcje.wibracja).onchange=e=>opcje.wibracja=e.target.checked;
  if(funkcja.dzwiek) pole(p,'Sygnał oddechu',opcje.sygnal).onchange=e=>opcje.sygnal=e.target.checked;
  for(const [k,v] of Object.entries(funkcja)) opis(k+' · '+(v?'tak':'nie'));
  opis('GPS i BLE działają tu w symulatorze. Sterowanie głosem wymaga lokalnego rozpoznawania. Nie wysyłamy dźwięku do usług zewnętrznych.');
  const a=pola();
  const wzrost=pole(a,'Wzrost w cm',175,80,240);
  const kat=pole(a,'Kąt poziomy w °',75,20,160);
  const wynik=opis('');
  guzik(a,'Policz kadr',()=>{
    const w=planuj({wzrost:+wzrost.value/100,poziom:+kat.value});
    wynik.textContent='Odległość '+w.dystans.toFixed(2)+' m · oś kamery '+w.os.toFixed(2)+' m. Geometria nie gwarantuje rozpoznania.';
  });
}
function glos() {
  ekran('Głos i gesty','Laboratorium   /   lokalnie');
  const p=pola();
  const gest=wybor(p,'Postać',BM_NEXT_ALIVE.stany);
  const pokazGest=()=>poza(BM_NEXT_ALIVE.stany[gest.value],7);
  gest.onchange=pokazGest;
  guzik(p,'Pokaż',pokazGest);
  const glosy=polskie(window);
  if (!glosy.length) {
    opis('Brak lokalnego polskiego głosu. Dostępne są napisy.');
    guzik(p,'Sprawdź głosy ponownie',()=>pokaz('Głos'));
    return;
  }
  const b=pola();
  const g=wybor(b,'Polski głos',glosy.map((v,i)=>'Głos '+(i+1)+' · '+v.lang));
  g.value=String(opcje.glos);
  g.onchange=()=>opcje.glos=Number(g.value);
  const aktywny=pole(b,'Czytaj na głos',opcje.mowa);
  aktywny.onchange=()=>{
    opcje.mowa=aktywny.checked;
    if(!opcje.mowa)mowa.przerwij();
  };
  for (const [k,v,min,max] of [['tempo','Tempo',.6,1.5],['glosnosc','Głośność',0,1],['ton','Wysokość',.7,1.3]]) {
    const x=pole(b,v,opcje[k],min,max);
    x.step=.05;
    x.type='range';
    x.oninput=()=>opcje[k]=+x.value;
  }
  const przyklad=wybor(b,'Kwestia',{witaj:'Powitanie',cel:'Gratulacje',zart2:'Żart',kamera:'Kamera'});
  guzik(rzad(),'Odsłuchaj',()=>{
    opcje.mowa=aktywny.checked=true;
    mowa.powiedz(przyklad.value);
  },'glowny');
  const czasy=opis('');
  cykl(()=>czasy.textContent='Start syntezy p50 / p95 · '+mowa.statystyki().map(x=>x===null?'brak':Math.round(x)+' ms').join(' / '),500);
  opis('Pomiar zdarzenia syntezy. Bez mikrofonu, pomiaru akustycznego i klonowania głosu.');
}
function klub() {
  ekran('Wspólny cel','BiegaMy   /   próba lokalna');
  const a=analiza(atrapa(),'2026-04-26',35);
  miary([['Tydzień',a.tydzien.razem.km+' km'],['Cel','35 km'],['Postęp',a.tydzien.procentCelu+'%']]);
  opis('Wyzwanie demonstracyjne na sztucznej historii. Bez przyznawania odznak na koncie.');
  const b=rzad();
  guzik(b,'Odprawa',()=>mowa.powiedz('rano'));
  guzik(b,'Regeneracja',()=>pokaz('Oddech'));
  const cel=wyzwanie(a.tydzien,BM_PROGI_ODZNAK);
  opis('Podgląd progów katalogu akcji · '+cel.progi.join(', '));
  if (cel.cel) guzik(b,'Gratulacje',()=>{mowa.powiedz('cel');poza('taniec');});
  tytul('Widok wydarzenia');
  const dane=publiczne(null);
  opis(dane?dane.km+' km':'Brak zatwierdzonych wyników publicznych. Licznik akcji pozostaje wyłączony.');
}
function transmisja() {
  const d=publiczne(null);
  document.body.classList.add('obs');
  document.documentElement.classList.add('obs');
  ekran('BiegaMy.tv','Tryb prezentacji · bez danych prywatnych');
  opis(d?d.km+' km · '+d.procent+'%':'Oczekiwanie na zatwierdzony wynik wydarzenia');
  poza('macha');
  napis('Kibicujemy razem!');
}
const strony={Start:dom,Studio:studio,Oddech:oddechy,Run:run,Coach:coach,Race:race,
  Robot:robot,Głos:glos,Klub:klub,Ustawienia:ustawienia,Rozmowa:rozmowa};
const podpowiedzi={Start:'Cześć! Wybierz, co chcesz dziś zrobić.',Studio:'Najpierw pokażę ruch. Potem ćwiczymy razem.',
  Oddech:'Wybierz wygodny rytm. Możesz przerwać w dowolnej chwili.',
  Coach:'Tu pracujemy na przykładowych treningach.',Robot:'To tylko symulacja. Żadne ramię się nie poruszy.',
  Run:'Sprawdź, co się stanie po utracie sygnału.',Race:'Ty ustalasz strategię. Ja pilnuję liczb.',
  Głos:'Jak brzmię? Wybór należy do ciebie.'};
for (const k of Object.keys(strony)) {
  if (k!=='Rozmowa') guzik($('menu'),k,()=>pokaz(k));
}
$('status').textContent=funkcja.lokalnie?'● Offline':'● Wersja lokalna';
$('logo').onclick=recepcja;
$('stop').onclick=zatrzymaj;
$('cisza').onclick=()=>{mozg.polecenie('przerwij');mowa.przerwij();poza('gotowy');};
$('pelny').hidden=!funkcja.pelny;
$('pelny').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.onkeydown=e=>{
  poprzedni=teraz();
  if (e.key==='Escape') return zatrzymaj();
  if (e.repeat || ['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)) return;
  if (e.key===' ' && pauza && e.target.tagName!=='BUTTON') {
    e.preventDefault();
    pauza();
  }
  if (e.key==='ArrowRight' && dodaj) dodaj();
  if(e.key==='MediaPlayPause' && pauza) pauza();
  if(e.key==='MediaStop') zatrzymaj();
};
document.onpointerdown=()=>poprzedni=teraz();
document.onvisibilitychange=()=>{if(document.hidden) recepcja();};
window.onpagehide=recepcja;
const diag=$('diag');
diag.hidden=new URL(location.href).searchParams.get('diag')!=='1';
setInterval(()=>{
  if(powrotO!==null && teraz()>=powrotO) recepcja();
  if(!diag.hidden && !obs)diag.querySelector('pre').textContent=JSON.stringify({stan,tryb,bledy,zadania:zasoby.size,
    mowa:mowa.statystyki(),kamera:diagKamery},null,2);
  if(!tryb && teraz()-poprzedni>120000 && stan!=='Start')recepcja();
  if(!obs && stan==='Start' && teraz()-poprzedni>30000 && !mowa.zajety()) {
    poza('gazeta');
    poprzedni=teraz();
  }
},1000);
recepcja();
