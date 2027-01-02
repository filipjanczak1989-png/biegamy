import { kadr as sprawdzKadr,mozliwosci,akcent } from './urzadzenie.mjs';
import { ekrany } from '../strefy/widok.mjs';
import { szkielet,makieta,prezentacja,rozdzialy } from './prezentacja.mjs';
let pokazSlajdow=null;
import { publiczne,wyzwanie,powtorka } from './klub.mjs';
import { ruchy,zestawy } from '../body/biblioteka.mjs';
import { sylwetka } from '../body/sylwetka.mjs';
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
import { proba,nazwyBiegow,rozpiska } from './proba.mjs';
import { strefy } from '../run/zawody.mjs';

import { rejestrProb,pasek } from './jakosc.mjs';
const proby=rejestrProb();
import { repertuar,kwestieStudia } from './repertuar.mjs';
const zdanie=repertuar();
const $=id=>document.getElementById(id);
const pulpit=$('miejsce');
const funkcja=funkcje(window);
const obs=new URL(location.href).searchParams.get('obs')==='1';
const domyslne=()=>({glos:0,tempo:1,glosnosc:.8,ton:1,mowa:false,lekki:!funkcja.ruch||navigator.deviceMemory<=4,sygnal:false,wibracja:false});
const opcje=domyslne();
const teraz=()=>performance.now();
const scena=$('scena');
const poza=(id,n=1)=>BM_NEXT_ALIVE.ustaw(scena,id,n);
const napis=t=>$('dymek').textContent=t;
const aktywnoscGlosu=czy=>{$('cisza').hidden=!czy;};
let mowa=kanal(window,opcje,napis,poza,(e,t)=>akcent(scena,e,t),aktywnoscGlosu);
let mozg,glowny,stan='Start',tryb,pauza,dodaj,koniec;
let powrotO=null;
let spojrzenieO=0;
function mimika() {
  scena.dataset.mimika='lokalna';
  if(document.hidden || opcje.lekki || !funkcja.ruch || teraz()<spojrzenieO) return;
  spojrzenieO=teraz()+2200+Math.random()*4900;
  if(['ziewa','taniec','gazeta'].includes(scena.dataset.stan)) return;
  // Obie powieki ruszają się razem. Nie odczytujemy pozycji rozmówcy.
  const gest=Math.random();
  const kierunek=gest<.5?-1:1;
  for(const oko of scena.querySelectorAll('.cz-oko')) {
    if(gest<.8) oko.animate?.([{transform:'scaleY(1)'},{transform:'scaleY(.04)',offset:.42},{transform:'scaleY(1)'}],
      {duration:185,easing:'ease-in-out',iterations:gest<.09?2:1});
    else oko.animate?.([{translate:'0px'},{translate:kierunek*1.6+'px 0px',offset:.27},{translate:kierunek*1.6+'px 0px',offset:.77},{translate:'0px'}],
      {duration:1050,easing:'ease-in-out'});
  }
}
let bledy=0,diagKamery=null,poprzedni=0;
const zasoby=new Set();
function cykl(fn,ms=100) {
  const id=setInterval(fn,ms);
  zasoby.add(()=>clearInterval(id));
}

function sprzataj() {
  proby.wyczysc();
  delete document.body.dataset.uklad;
  $('metryki').hidden=true;
  $('metryki').textContent='';
  document.body.classList.remove('lustro','obs');
  document.documentElement.classList.remove('obs');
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
    if(!b.isConnected) return;
    try { f(b); } catch { bledy++; poza('zdziwienie'); napis('Sprawdź ustawienia i spróbuj ponownie.'); }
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
  const h=el(pulpit,'h1',t);
  h.tabIndex=-1;
  if(!pokazSlajdow && !obs && location.pathname!=='/ekrany') h.focus({preventScroll:true});
}
function pokaz(id) {
  sprzataj();
  mozg=nowaSesja();
  stan=id;
  tryb='';
  poprzedni=teraz();
  $('menu').hidden=false;
  wiecej.open=false;
  for (const b of $('menu').querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.textContent===id));
  poza('gotowy');
  napis(podpowiedzi[id]??'Zaczynamy?');
  strony[id]();
  window.scrollTo(0,0);
}
function recepcja() {
  koniecPokazu();
  sprzataj();
  document.body.classList.remove('obs');
  Object.assign(opcje,domyslne());
  mowa=kanal(window,opcje,napis,poza,(e,t)=>akcent(scena,e,t),aktywnoscGlosu);
  scena.classList.toggle('oszczedny',opcje.lekki);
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
    mowa.powiedz(tryb==='podsumowanie' && ['Body','Studio','Lustro'].includes(stan)?zdanie('meta'):'meta');
  } else {
    poza('gotowy');
    napis('Sesja zakończona.');
  }
  guzik(rzad(),'Wróć do recepcji',recepcja,'glowny');
  powrotO=teraz()+15000;
}
function zatrzymaj() {
  if(pokazSlajdow) return recepcja();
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
  ekran('Co dziś robimy?','Studio BiegaMy   /   Recepcja');
  poza('witaj');
  napis(kwestieStudia[zdanie('powitanie')]);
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
  const akcje=rzad();
  guzik(akcje,'▶ Zobacz prezentację',zacznijPokaz,'glowny');
  guzik(akcje,'Smart Mirror',()=>pokaz('Lustro'));
  guzik(akcje,'Jak zacząć?',()=>{
    napis('Wybierz ćwiczenie. W menu Więcej wybierz Głos. Stop jest zawsze u góry.');
    poza('macha');
  });
}
function cwiczenie(div,id) {
  const k=id==='deska'?'plank':id;
  if (Object.hasOwn(BM_CWICZENIA_PLYNNE.opisy,k)) {
    div.replaceChildren(BM_CWICZENIA_PLYNNE.ilustracja(k,{ruch:funkcja.ruch}));
  } else if (['birdDog','wspinaczka'].includes(id)) div.replaceChildren(dodatkowy(id,funkcja.ruch));
  else if(ruchy[id]?.nazwa) div.replaceChildren(sylwetka(id,funkcja.ruch));
  else div.textContent=widoki[id]?.[1]??'Brak ilustracji.';
}
function studio() {
  ekran(stan==='Body'?'Ćwiczenia wzmacniające':'Twój trening',stan==='Body'?'Body   /   zestawy':'Studio   /   panel trenera');
  napis(kwestieStudia[zdanie('wybor')]);
  const a=pola();
  const profil=wybor(a,'Uczestnik',{brak:'Bez zapisu',A:'Przykład A',B:'Przykład B'});
  const ids=Object.keys(ruchy);
  const lista={...programy,...Object.fromEntries(ids.map(k=>[k,nazwa(k)])),wlasny:'Zestaw trenera'};
  const co=wybor(a,'Program lub ruch',lista);
  co.value=stan==='Body'?'wykrok':'przysiad';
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
  const opisRuchu=el(pulpit,'details','','karta-ruchu');
  const etykieta=el(opisRuchu,'summary');
  const opisTresc=el(opisRuchu,'div');
  const akcje=rzad();
  const dane=()=>({profil:profil.disabled?'brak':profil.value,program:co.value,grupa:rodzaj.value==='grupa',
    zestaw:co.value==='wlasny'?ids.filter((k,i)=>wybrane[i].checked):ids.includes(co.value)?[co.value]:undefined,
    rundy:+rundy.value,serie:+serie.value,sekundy:+sek.value,powtorzenia:+powt.value,
    przerwa:+odp.value,strony:strony.checked});
  guzik(akcje,'Ćwicz bez kamery',()=>prowadzenie(dane()),'glowny');
  const zgoda=opis('Czesław patrzy przez kamerę, żeby liczyć powtórzenia i poprawiać technikę. Obraz zostaje na tym komputerze. Nigdzie go nie wysyłamy i nie zapisujemy.');
  const kamera=rzad();
  el(kamera,'p','Tylko podgląd. Powtórzenia potwierdzasz ręcznie.');
  guzik(kamera,'Włącz kamerę',()=>prowadzenie({...dane(),kamera:true}));
  guzik(kamera,'Nie teraz',()=>{kamera.hidden=zgoda.hidden=true;});
  function odswiez() {
    wlasny.hidden=co.value!=='wlasny';
    kamera.hidden=zgoda.hidden=true;
    const zCzasem=Object.hasOwn(zestawy,co.value);
    b.hidden=zCzasem;
    powt.disabled=dane().grupa;
    opisRuchu.hidden=true;
    profil.disabled=dane().grupa;
    if(profil.disabled) profil.value='brak';
    try {
      const etapy=plan(dane());
      const rozne=[...new Set(etapy.map(e=>e.id))];
      const pierwszy=etapy[0];
      powt.disabled=etapy.every(e=>e.czas);
      sek.disabled=etapy.every(e=>!e.czas);
      const stronyMozliwe=rozne.some(id=>['wykrok','plankBok','jaskolka','birdDog','deadBug','wspinaczka'].includes(id));
      strony.disabled=!stronyMozliwe;
      pod.textContent=zCzasem?'Zegar · '+etapy.length+' min z pokazami i przerwami.':
        etapy.length+' '+(etapy.length===1?'etap':'etapów')+' · '+rozne.map(nazwa).join(', ');
      opisTresc.replaceChildren();
      opisRuchu.hidden=false;
      etykieta.textContent=rozne.length===1?'Jak ćwiczyć · '+nazwa(pierwszy.id):'Przejrzyj ruchy · '+rozne.length;
      const wybrany=wybor(opisTresc,'Ruch',Object.fromEntries(rozne.map(id=>[id,nazwa(id)])));
      wybrany.parentElement.hidden=rozne.length===1;
      const karta=el(opisTresc,'div','','instrukcja');
      function pokazRuch() {
        karta.replaceChildren();
        const id=wybrany.value;
        const ruch=ruchy[id];
        const e=etapy.find(x=>x.id===id);
        const box=el(karta,'div','','pokaz');
        cwiczenie(box,id);
        const tekst=el(karta,'div');
        el(tekst,'strong',ruch.kategoria+' · '+e.cel+(e.czas?' s':' powt.'));
        el(tekst,'p',ruch.opis+' '+ruch.rada);
        el(tekst,'p','Łatwiej · '+ruch.latwiej);
        el(tekst,'p',ruch.ograniczenie);
        el(tekst,'small',widoki[id]?'Możliwy podgląd • bez oceny':'Bez analizy obrazu');
      }
      wybrany.onchange=pokazRuch;
      opisRuchu.ontoggle=()=>{
        if(opisRuchu.open) pokazRuch();
        else karta.replaceChildren();
      };
      if(opisRuchu.open) pokazRuch();
      if(profil.value!=='brak') pod.textContent+=' · Wynik testowy można zachować do powrotu do recepcji.';
      if (!funkcja.kamera || pokazSlajdow) pod.textContent+=' · Kamera dostępna po uruchomieniu serwera z wagami w obsługiwanej przeglądarce.';
      else if(dane().grupa) pod.textContent+=' · Tylko wspólny zegar.';
      else if(etapy.every(e=>widoki[e.id])) kamera.hidden=zgoda.hidden=false;
      else pod.textContent+=' · Dostępne bez kamery.';
    } catch { pod.textContent='Wybierz ruchy i sprawdź dawkę.'; }
  }
  for(const x of [a,b,wlasny]) x.oninput=odswiez;
  odswiez();
}
function prowadzenie(o) {
  // Kamera w produkcie służy wyłącznie jako lustro.
  const s=sesja({...o,kamera:false},teraz);
  if(o.lustro) {
    document.body.classList.add('lustro');
    document.body.dataset.uklad=o.uklad||'scena';
  }
  let start=teraz(),przerwano=null;

  tryb='body';
  mozg.polecenie('trening');
  ekran('Przygotuj się',o.grupa?'Trening grupowy':'Studio');
  $('menu').hidden=true;
  const nag=pulpit.querySelector('h1');
  const obszar=el(pulpit,'div','','pokaz');
  const zegar=el(pulpit,'strong','00:00','stoper');
  const kadr=el(obszar,'div','','kadr');
  const ocena=sprawdzKadr();
  const statusKadru=el(kadr,'strong','Ustaw się w kadrze','status-kadru');
  kadr.hidden=!o.kamera;
  const v=el(kadr,'video');
  const linie=el(kadr,'canvas');
  linie.hidden=true;
  let ostatniaPoza=-Infinity;
  v.hidden=!o.kamera;
  v.muted=v.playsInline=true;
  const ilustracja=el(obszar,'div');
  ilustracja.className='pokaz';
  const licznik=el(pulpit,'div','','wynik');
  const wsk=opis('');
  const info=opis('');
  const akcje=rzad();
  let komunikat='',cam,poprzedni='',ostatni=-1,gotowy=!o.kamera;
  if(o.kamera) {
    const guzikLinii=guzik(akcje,'Szkielet',()=>{
      linie.hidden=!linie.hidden;
      guzikLinii.setAttribute('aria-pressed',String(!linie.hidden));
      szkielet(linie,v,[],0);
    });
    guzikLinii.setAttribute('aria-pressed','false');
  }
  function rysuj() {
    if (o.kamera && teraz()-ostatniaPoza>250 && ostatniaPoza!==-Infinity) {
      szkielet(linie,v,[],0);
      ostatniaPoza=-Infinity;
      statusKadru.textContent='Czekam na aktualny obraz';
      ocena.reset();
    }
    if (!gotowy) return;
    const sekundy=Math.floor(((przerwano??teraz())-start)/1000);
    zegar.textContent=format(sekundy).slice(sekundy>=3600?0:3);
    const w=s.krok();
    if (w.faza==='koniec') return koniec();
    const e=w.etap;
    const kod=[w.faza,e.runda,e.seria,e.id,e.strona].join();
    if (kod!==poprzedni) {
      poprzedni=kod;
      nag.textContent=nazwa(e.id)+' '+e.strona;
      cwiczenie(ilustracja,e.id);
      mowa.powiedz(zdanie(w.faza));
      poza(w.faza==='przerwa'?'zegarek':'skupienie');
    }
    const praca=w.faza==='praca';
    if(w.pauza) ilustracja.querySelector('svg')?.pauseAnimations?.();
    else if(ilustracja.querySelector('svg')?.animationsPaused?.()) ilustracja.querySelector('svg')?.unpauseAnimations?.();
    plus.hidden=!praca || e.czas || w.pauza;
    const zostalo=praca?Math.ceil(e.cel-w.wartosc):w.pozostalo;
    if (e.czas && praca && zostalo<=3 && zostalo>0 && zostalo!==ostatni && !w.pauza) {
      mowa.powiedz(['','jeden','dwa','trzy'][zostalo]);
    }
    ostatni=zostalo;
    licznik.textContent=w.pauza?'Pauza':praca?(e.czas?zostalo+' s':w.wartosc+' / '+e.cel):
      (w.faza==='przerwa'?'Przerwa ':'Start za ')+w.pozostalo+' s';
    const karta=ruchy[e.id];
    const podpowiedz=w.faza==='pokaz'?karta?.opis:w.faza==='przerwa'?'Odpocznij. Przygotuj się na kolejny ruch.':karta?.rada;
    wsk.textContent=komunikat || (o.kamera?widoki[e.id]?.[1]:podpowiedz) || w.widok || '';
    const nastepny=w.faza==='przerwa'?e:w.kolejny;
    info.textContent=(e.czas?'Na czas':'Ręcznie')+' · Runda '+e.runda+' · Seria '+e.seria+' · '+(nastepny?'Dalej '+nazwa(nastepny.id):'Ostatni etap');
  }
  const plus=guzik(akcje,'+ Powtórzenie',()=>dodaj(),'glowny');
  plus.hidden=true;
  dodaj=()=>{if(!plus.hidden && gotowy) {s.krok('dodaj');rysuj();}};
  const przycisk=guzik(akcje,'Pauza',()=>pauza());
  przycisk.disabled=!gotowy;
  pauza=()=>{
    if (!gotowy) return;
    const akcja=s.stan().pauza?'wznow':'pauza';
    const w=s.krok(akcja);
    if(w.pauza) {
      przerwano=teraz();
      ocena.reset();
      statusKadru.textContent='Pauza';
      ostatniaPoza=-Infinity;
      szkielet(linie,v,[],0);
    } else if(przerwano!==null) {
      start+=teraz()-przerwano;
      przerwano=null;
    }
    if(w.pauza) {
      mowa.przerwij();
      poza('zegarek');
      mowa.powiedz(zdanie('pauza'));
    } else {
      poza('skupienie');
      mowa.powiedz(zdanie('wznowienie'));
    }
    cam?.wstrzymaj(w.pauza);
    mozg.polecenie(akcja);
    przycisk.textContent=w.pauza?'Wznów':'Pauza';
    rysuj();
  };
  koniec=()=>{
    if(!gotowy) return recepcja();
    const w=s.krok('stop');
    const wynik=s.raport().map(e=>nazwa(e.id)+' '+e.strona+' '+Math.floor(e.wynik)+'/'+e.cel+(e.czas?' s':'')).join(' · ');
    const komplet=w.wykonane===w.razem;
    podsumuj(w.wykonane+' z '+w.razem+' etapów',wynik || 'Seria przerwana.',komplet);
    if(komplet && !o.grupa && ['A','B'].includes(o.profil) && !pokazSlajdow) {
      const zapis=proby.otworz(o.profil);
      const status=opis('Przykład '+o.profil+' · tylko w pamięci do opuszczenia podsumowania.');
      status.setAttribute('role','status');
      guzik(rzad(),'Zapisz wynik testowy',b=>{
        if(!zapis.zapisz(s.raport())) return napis('Nie udało się potwierdzić wyniku.');
        b.disabled=true;
        const d=zapis.odczyt();
        status.textContent='Zapisano · Przykład '+d.profil+' · '+d.etapy.map(x=>x.wykonano+' '+x.jednostka).join(' / ');
        powrotO=teraz()+15000;
      });
    }
  };
  guzik(akcje,'Coś boli',alarm);
  if (o.kamera) {
    wsk.textContent='Czekam na kamerę.';
    cam=podglad(v,(osoby,wiek)=>{
      const t=teraz();
      ostatniaPoza=Number.isFinite(wiek)?t-wiek:-Infinity;
      const wynik=ocena.probka(osoby,v.videoWidth,v.videoHeight,ostatniaPoza,wiek);
      statusKadru.textContent=wynik==='widoczna'?'Sylwetka w kadrze':wynik==='ustawianie'?'Zostań chwilę w miejscu':'Pokaż całą sylwetkę';
      return szkielet(linie,v,osoby,wiek);
    },()=>{
      pokaz(o.lustro?'Lustro':'Studio');
      poza('zdziwienie');
      napis('Pomiar niedostępny. Możemy ćwiczyć bez kamery.');
    },(d,metryki)=>{
      diagKamery={...d,...metryki};
      if(!diag.hidden) {
        $('metryki').hidden=false;
        $('metryki').textContent=pasek(diagKamery);
      }
      komunikat=d.stan==='blokada'?'Brak nowych klatek.':d.jakosc==='kilka osób'?'W kadrze może zostać jedna osoba.':
        d.jakosc==='przeciążenie'?'Za wolny pomiar. Nie liczę.':['pusto','częściowa','niepewna'].includes(d.jakosc)?'Sprawdź, czy widać całe ciało.':'';
      if (!gotowy && d.model==='gotowy') {
        start=teraz();
        gotowy=true;
        przycisk.disabled=false;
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
      if (funkcja.ruch && !opcje.lekki) k.style.transform='scale('+w.skala+')';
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
  x.onfocus=()=>poza('slucha');
  function zapytaj(t) {
    const k=mozg.odpowiedz(t);
    x.value='';
    if (k==='bol') return alarm();
    if (k==='stop') return recepcja();
    if (k==='przerwij') return mowa.przerwij();
    const wynik=['pauza','wznow'].includes(k)?'dopytaj':k;
    tekst.textContent=wiedza[wynik];
    poza(wynik.startsWith('zart')?'smiech':wynik==='nieWiem'?'mysli':'gotowy');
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
    if(pokazSlajdow) return;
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
    '50km':'50 km','100km':'100 km','100mil':'100 mil','6h':'6 godzin','12h':'12 godzin','24h':'24 godziny','48h':'48 godzin',dni:'Wiele dni',czas:'Własny czas',dystans:'Własny dystans'});
  if(stan==='Ultra') typ.value='24h';
  const tempo=pole(p,'Tempo w s/km',360,150,900);
  const petla=pole(p,'Pętla (m)',400,100,10000);
  const dni=pole(p,'Dni',3,2,30);
  const minuty=pole(p,'Limit (min)',90,1,43200);
  const metry=pole(p,'Dystans (m)',15000,100,500000);
  const wymiary=new Map([['dni',dni],['czas',minuty],['dystans',metry]]);
  typ.onchange=()=>{
    for(const [format,pole] of wymiary) pole.parentElement.hidden=typ.value!==format;
  };
  typ.onchange();
  const awaria=pole(p,'Symuluj awarie',true);
  const akcept=pole(p,'Zatwierdzam symulację',false);
  const opcje=el(pulpit,'details');
  el(opcje,'summary','Strategia i przypomnienia');
  const grupa=el(opcje,'div','','pola');
  const podzial=wybor(grupa,'Tempo na połówkach',{rowne:'Równe',szybciej:'Druga szybciej o 10 s/km'});
  const proba=wybor(grupa,'Symulacja od połowy dystansu',{
    0:'Według planu',10:'Tempo wolniejsze o 10%',20:'Tempo wolniejsze o 20%'
  });
  const zdarzenia=[
    ['picie','Picie'],['jedzenie','Jedzenie'],['przerwa','Przerwa'],
  ].map(([typ,nazwa])=>[typ,pole(grupa,nazwa+' · minuta',0,0,43200)]);
  el(opcje,'p','Minuty od startu. Zero wyłącza przypomnienie. Planowana przerwa nie zatrzymuje zegara.');
  function zmiana(e) {
    if(e.target!==akcept) akcept.checked=false;
    wynik.replaceChildren();
  }
  p.oninput=zmiana;
  grupa.oninput=zmiana;
  opis('Przed startem sprawdź regulamin elektroniki, komunikacji i pomocy. Tu GPS jest symulowany. Głos i pomoc zewnętrzna są wyłączone.');
  const wynik=el(pulpit,'section','','raport-startu');
  guzik(rzad(),'Rozegraj zawody',()=>{
    if(!akcept.checked) return napis('Najpierw potwierdź strategię symulacji.');
    const o={format:typ.value,tempo:+tempo.value,petla:+petla.value,dni:+dni.value,
      sekundy:+minuty.value*60,metry:+metry.value,
      zatwierdzona:true,elektronika:true,gps:true,ultra:true};
    if(![tempo,petla,...(wymiary.has(typ.value)?[wymiary.get(typ.value)]:[]),...zdarzenia.map(x=>x[1])].every(x=>x.value!=='' && x.checkValidity())) {
      return napis('Sprawdź zakres i jednostki wpisanych liczb.');
    }
    let cel;
    try {
      cel=strategiaPlus(o);
    } catch (blad) {
      if(!(blad instanceof RangeError)) throw blad;
      return napis('Limit symulacji to 50 000 okrążeń. Wydłuż pętlę lub skróć czas.');
    }
    if(podzial.value==='szybciej') {
      o.odcinki=[{do:cel.cel/2,tempo:o.tempo+5},{do:cel.cel,tempo:o.tempo-5}];
    }
    o.harmonogram=zdarzenia.filter(([,x])=>+x.value>0).map(([typ,x])=>({typ,s:+x.value*60}));
    if(o.harmonogram.some(e=>e.s>=cel.czas)) return napis('Wybierz minutę przed planowaną metą.');
    const w=symuluj(o,awaria.checked,+proba.value);
    opcje.open=false;
    wynik.replaceChildren();
    miary([['Dystans',(w.m/1000).toFixed(2)+' km'],['Czas',format(w.s)],['Okrążenia',w.okrazenia]],wynik);
    const roznica=w.odchylenieS===null?'Luka GPS · bez porównania':(w.odchylenieS>0?'+':'')+Math.round(w.odchylenieS)+' s względem planu';
    el(wynik,'p','Plan '+format(cel.czas)+' · aktywnie '+format(w.aktywny)+' · '+roznica);
    if(+proba.value) el(wynik,'p','Symulacja od połowy planowanego dystansu · '+proba.value+'% więcej czasu na kilometr. Plan bez zmian.');
    if(w.zdarzenia.length) {
      const nazwy={picie:'Picie',jedzenie:'Jedzenie',przerwa:'Przerwa'};
      el(wynik,'p','Przypomnienia bez potwierdzenia · '+w.zdarzenia.map(x=>nazwy[x.typ]+' '+format(x.s)).join(' / '));
    }
    if(w.okrazenia) {
      const odcinki=el(wynik,'details');
      el(odcinki,'summary','Międzyczasy · '+w.okrazenia+' okr.');
      const suwak=pole(odcinki,'Numer okrążenia',1,1,w.okrazenia);
      suwak.type='range';
      const dane=el(odcinki,'p');
      suwak.oninput=()=>{
        const k=w.miedzyczasy[+suwak.value-1];
        dane.textContent='Okrążenie '+suwak.value+' · '+k.metr+' m · plan '+format(Math.round(k.plan))+
          ' · '+(k.s===null?'brak międzyczasu':'symulacja '+format(Math.round(k.s)));
      };
      suwak.oninput();
    }
    poza('brawo');
  },'glowny');
}
function run() {
  ekran('Bieg według planu','Run   /   symulator GPS i tętna');
  const [czas,km,puls]=miary([['Aktywnie','00:00:00'],['Dystans','0 m'],['Tętno','brak']]);
  const r=rzad();
  const wyborPlanu=wybor(r,'Plan próbny',nazwyBiegow);
  const gps=pole(r,'GPS',true);
  const ble=pole(r,'Pulsometr',true);
  const plan=opis(rozpiska(wyborPlanu.value));
  wyborPlanu.onchange=()=>{plan.textContent=rozpiska(wyborPlanu.value);};
  const p=opis('Rozpocznij, aby zatwierdzić przykład. Zegar symulacji ×10.');
  const trasa=el(pulpit,'canvas');
  trasa.width=900;
  trasa.height=180;
  let b;
  trasa.hidden=true;
  let stop=false;
  function krok() {
    if (stop) return;
    const w=b.krok(gps.checked,ble.checked);
    if(w.zakonczony) return koniec();
    plan.textContent=nazwyBiegow[wyborPlanu.value]+' · Odcinek '+(w.etap+1)+' z '+b.liczba;
    if(w.mowa.length) napis(w.mowa[0]);
    const st=strefy(w,{tempo:[390,350,330,300],tetno:[120,135,150,165]});
    czas.textContent=format(w.ms/1000);
    km.textContent=Math.round(w.m)+' m';
    puls.textContent=w.brakBpm?'brak':w.bpm??'brak';
    p.textContent=(w.brakGPS?'Brak GPS. ':'Tempo '+(w.wygladzone?Math.round(w.wygladzone)+' s/km':'brak'))+
      ' · Strefa tętna '+(st.tetno??'brak')+' · Średnio '+(w.srednie?Math.round(w.srednie)+' s/km':'brak');
    const historia=b.historia;
    const c=trasa.getContext('2d');
    c.clearRect(0,0,900,180);
    const skala=870/Math.max(1,historia.length-1);
    c.setLineDash([6,8]);
    c.strokeStyle='#85858f';
    c.lineWidth=2;
    c.beginPath();
    historia.forEach((v,j)=>c.lineTo(15+j*skala,55+(v[2]-330)*0.63));
    c.stroke();
    c.setLineDash([]);
    for(const i of [0,1]) {
      c.strokeStyle=i?'#80d9ca':'#ff793d';
      c.lineWidth=5;
      c.beginPath();
      let luka=true;
      historia.forEach((v,j)=>{
        if(v[i]==null) {
          luka=true;
          return;
        }
        const x=15+j*skala;
        const y=i?144-(v[i]-139)*2:55+(v[i]-330)*0.63;
        if(luka) c.moveTo(x,y);
        else c.lineTo(x,y);
        luka=false;
      });
      c.stroke();
    }
  }
  opis('Tempo · pomarańczowe   /   Plan · przerywany   /   Tętno · miętowe');
  const z=rzad();
  guzik(z,'Rozpocznij',x=>{
    b=proba(wyborPlanu.value,true);
    wyborPlanu.disabled=true;
    x.hidden=true;
    trasa.hidden=false;
    tryb='run';
    mozg.polecenie('trening');
    cykl(krok);
    pauza=()=>{
      stop=!stop;
      if (stop) b.pauza();
      else b.wznow();
      mozg.polecenie(stop?'pauza':'wznow');
      przycisk.textContent=stop?'Wznów':'Pauza';
    };
    const przycisk=guzik(z,'Pauza',()=>pauza());
    guzik(z,'Okrążenie',()=>napis('Okrążenia · '+b.okrazenie().okrazenia.length));
    koniec=()=>{
      const w=b.stop();
      podsumuj(nazwyBiegow[wyborPlanu.value],Math.round(w.m)+' m · '+format(w.ms/1000)+' · Ukończone odcinki '+w.etap+' z '+b.liczba,w.etap===b.liczba);
      if (b.historia.length) guzik(rzad(),'Odtwórz ostatnie próbki',()=>replay(b.replay()));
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
  const wykres=el(pulpit,'canvas');
  wykres.width=900;
  wykres.height=175;
  wykres.setAttribute('aria-label','Tempo i tętno w kolejnych próbkach');
  opis('Pomarańczowa linia · tempo w s/km     /     Miętowa · tętno w ud./min');
  const g=wykres.getContext('2d');
  const x=j=>15+870*j/Math.max(1,r.ilosc-1);
  function historia(n) {
    g.clearRect(0,0,900,175);
    for(const [pole,kolor] of [['tempo','#ff793d'],['bpm','#80d9ca']]) {
      g.strokeStyle=kolor;
      g.lineWidth=4;
      g.beginPath();
      let luka=true;
      for(let j=0;j<r.ilosc;j++) {
        const d=r.klatka(j)[pole];
        if(d===null) {luka=true;continue;}
        const y=pole==='tempo'?55+(d-330)*0.63:144-(d-139)*2;
        if(luka) g.moveTo(x(j),y);
        else g.lineTo(x(j),y);
        luka=false;
      }
      g.stroke();
    }
    g.fillStyle='#fff';
    g.fillRect(x(n),0,2,175);
  }
  const suwak=pole(rzad(),'Próbka',0,0,r.ilosc-1);
  suwak.type='range';
  function rysuj(n) {
    const k=r.klatka(n);
    if(!k) return;
    tempo.textContent=k.tempo?Math.round(k.tempo)+' s/km':'brak';
    tetno.textContent=k.bpm??'brak';
    delta.textContent=k.roznica===null?'brak':k.roznica+' s/km';
    suwak.value=n;
    historia(n);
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
  const przyczyny={rozlaczenie:'Utrata połączenia',awaria:'Awaria ramienia',stop:'Ramiona zatrzymane'};
  let s=makieta(stanowisko3d());
  const wariant=el(pulpit,'details');
  el(wariant,'summary','Wariant budżetowy · tylko symulacja');
  el(wariant,'p','Komputer i monitor recepcji · ramię wydawcze klasy RoArm-M2-S · prostsze ramię gestów · kamera USB · mikrofon i głośnik · niezależne zatrzymanie awaryjne. Model nie odwzorowuje udźwigu ani rzeczywistego zasięgu.');
  let animujDo=0;
  let budzik;
  function ruch(k) {
    const t=teraz();
    if(k!=='tik') animujDo=t+4500;
    const w=s(k,t);
    if(w.blokada) animujDo=0;
    clearTimeout(budzik);
    if(t<animujDo) budzik=setTimeout(()=>ruch('tik'),funkcja.ruch?60:500);
    rysuj3d(c,w,+kat.value);
    if(k!=='tik'||w.blokada||w.naTacy) tekst.textContent=przyczyny[w.blokada]||w.blokada||(w.naTacy?'Przedmiot na tacy':w.stan);
  }
  ruch('tik');
  const akcje=rzad();
  for(let i=0;i<6;i++) guzik(akcje,(i<3?'Butelka ':'Ręcznik ')+(1+i%3),()=>ruch(i));
  const b=rzad();
  for(const [k,v] of Object.entries({machanie:'Pomachaj',wskazanie:'Wskaż',gratulacje:'Brawo',odbierz:'Odbierz',przeszkoda:'Przeszkoda',awaria:'Awaria',rozlaczenie:'Rozłącz',stop:'Stop ramion'})) {
    guzik(b,v,()=>ruch(k));
  }
  guzik(p,'Nowa próba',()=>{s=makieta(stanowisko3d(+zasieg.value));ruch('tik');});
  zasieg.onchange=()=>napis('Nowy zasięg obowiązuje od nowej próby.');
  kat.oninput=()=>ruch('tik');
  zasoby.add(()=>clearTimeout(budzik));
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
  const sprzet=el(pulpit,'div','','sprzet');
  const etykiety={lokalnie:'Plik offline',kamera:'Podgląd Vision',mowa:'Interfejs mowy',wibracje:'Wibracja',dzwiek:'Sygnały',pelny:'Pełny ekran',ruch:'Animacja'};
  for(const [k,v] of Object.entries(funkcja)) el(sprzet,'span',etykiety[k]+' · '+(v?'tak':'nie'));
  opis(polskie(window).length?'Polski głos lokalny dostępny.':'Brak lokalnego głosu polskiego. Użyj napisów.');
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
  const pokazGest=()=>{mowa.przerwij();poza(BM_NEXT_ALIVE.stany[gest.value],7);};
  gest.onchange=pokazGest;
  guzik(p,'Pokaż',pokazGest);
  const odsluch=repertuar();
  const proby=el(pulpit,'div','','pola');
  const kontekst=wybor(proby,'Sytuacja',{powitanie:'Powitanie',wybor:'Plan',pokaz:'Pokaz ruchu',praca:'Start serii',przerwa:'Odpoczynek',pauza:'Pauza',wznowienie:'Wznowienie',meta:'Gratulacje',blad:'Błąd ustawień',kadr:'Ustawienie',recznie:'Ręczne liczenie',analiza:'Analiza',zart:'Żart',grupa:'Grupa',koniec:'Zakończenie'});
  guzik(proby,'Kolejna kwestia',()=>{
    const k=kontekst.value;
    const id=odsluch(k);
    const gesty={zart:'smiech',blad:'zdziwienie',powitanie:'macha',meta:'brawo',analiza:'mysli',koniec:'zegnaj',pauza:'zegarek'};
    mowa.przerwij();
    poza(gesty[k]??'skupienie');
    mowa.powiedz(id);
  });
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
    if(!polskie(window)[opcje.glos]) return napis('Głos niedostępny. Sprawdź listę głosów.');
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
function pokazLustro() {
  ekran('Smart Mirror','Studio   /   pionowy ekran');
  const p=pola();
  const ruch=wybor(p,'Pierwszy ruch',Object.fromEntries(Object.keys(widoki).map(k=>[k,nazwa(k)])));
  opis('Ustaw ekran pionowo. Sprawdź, czy widać głowę i stopy. Powtórzenia potwierdzasz samodzielnie.');
  const uklad=wybor(p,'Układ pionowy',{scena:'Ruch w centrum',liczba:'Licznik na górze',bok:'Licznik obok'});
  const start=kamera=>prowadzenie({lustro:true,uklad:uklad.value,kamera,zestaw:[ruch.value,ruch.value==='wykrok'?'przysiad':'wykrok'],powtorzenia:5,sekundy:20,przerwa:8});
  const przyciski=rzad();
  guzik(przyciski,'Uruchom bez kamery',()=>start(false),'glowny');
  guzik(przyciski,'Ustaw serię',()=>pokaz('Studio'));
  guzik(przyciski,'Spokojny oddech',()=>pokaz('Oddech'));
  if(funkcja.kamera && !pokazSlajdow) {
    opis('Czesław patrzy przez kamerę, żeby liczyć powtórzenia i poprawiać technikę. Obraz zostaje na tym komputerze. Nigdzie go nie wysyłamy i nie zapisujemy.');
    opis('Teraz działa tylko podgląd. Liczenie automatyczne jest zablokowane.');
    const a=rzad();
    guzik(a,'Włącz kamerę',()=>start(true));
    guzik(a,'Nie teraz',()=>start(false));
  } else opis('Podgląd Vision wymaga serwera z wagami. Bez kamery zobaczysz animację ruchu.');
}
function poranek() {
  ekran('Dzień dobry!','Morning   /   przykładowy plan dnia');
  miary([['Start','17:30'],['Plan','30 min'],['Cel','Spokojnie']]);
  opis('Dziś bieg spokojny. Przed wyjściem sprawdź, czy masz czas na rozgrzewkę.');
  const a=rzad();
  guzik(a,'Odprawa',()=>mowa.powiedz('rano'),'glowny');
  guzik(a,'Przejdź do biegu',()=>pokaz('Run'));
  poza('macha');
}
function naZywo() {
  ekran('BiegaMy.tv','Live   /   podgląd nakładki');
  const box=el(pulpit,'section','','antena');
  el(box,'small','BIEGAMY   /   STUDIO');
  el(box,'h2','Kibicujemy razem!');
  el(box,'p','Oczekiwanie na zatwierdzony wynik wydarzenia');
  poza('macha');
  if(pokazSlajdow) return;
  guzik(rzad(),'Pokaż nakładkę',()=>{
    if(pokazSlajdow) return;
    transmisja();
    const powrot=guzik(pulpit,'Wróć do recepcji',recepcja);
    powrot.focus();
  });
}
function diagnostyka() {
  ekran('Stan urządzenia','Diagnostyka lokalna');
  const dane=mozliwosci(window);
  opis(pasek(diagKamery));
  const mozliwe=el(pulpit,'div','','sprzet');
  el(mozliwe,'strong',dane.system+' · '+dane.zrodlo);
  for(const [k,v] of Object.entries({gl:'WebGL',gpu:'Interfejs WebGPU',wasm:'WASM',watek:'Wątek obrazu',dotyk:'Dotyk'})) {
    el(mozliwe,'span',v+' · '+(dane[k]?'tak':'nie'));
  }
  const [a,b,c]=miary([['Sesja',''],['Błędy',''],['Mowa','']]);
  const p=opis('');
  function odswiez() {
    a.textContent=stan;
    b.textContent=bledy;
    c.textContent=mowa.zajety()?'Trwa':'Cisza';
    p.textContent='Dostępność funkcji nie potwierdza wydajności. Vision · '+(funkcja.kamera?'Podgląd dostępny':'Podgląd niedostępny')+' · automatyczne liczenie wyłączone';
  }
  odswiez();
  cykl(odswiez,1000);
  guzik(rzad(),'Ustawienia urządzeń',()=>pokaz('Ustawienia'));
}
function wizja() {
  ekran('Ustaw kadr','Vision   /   przykład ustawienia');
  const box=el(pulpit,'div','','pokaz rama');
  cwiczenie(box,'przysiad');
  opis('Zostaw zapas nad głową i pod stopami. W kadrze tylko jedna osoba. Ilustracja nie jest pomiarem.');
  guzik(rzad(),'Smart Mirror',()=>pokaz('Lustro'),'glowny');
}
function slajd(id,i) {
  $('numer').textContent='DEMO   '+i+' / '+rozdzialy.length+'   ·   '+id;
  pokaz(id);
  const klik=t=>Array.from(pulpit.querySelectorAll('button')).find(b=>b.textContent===t)?.click();
  if(id==='Run'||id==='Oddech') klik('Rozpocznij');
  if(id==='Lustro') klik('Uruchom bez kamery');
  if(id==='Body') klik('Ćwicz bez kamery');
  if(id==='Rozmowa') {
    klik('Co to tempo?');
    ekran('Rozmowa','Brain   /   pytanie demonstracyjne');
    el(pulpit,'h2','Co to tempo?');
    opis($('dymek').textContent);
  }
  if(id==='Głos') {
    poza('brawo');
    mowa.powiedz('witaj');
  }
  if(id==='Robot') klik('Butelka 1');
  if(id==='Klub') poza('brawo');
  if(id==='Vision') poza('skupienie');
  if(id==='Poranek') klik('Odprawa');
  if(id==='Race'||id==='Ultra') {
    // Odrębny przykład. Nie przestawia zgody ani strategii użytkownika.
    const formatBiegu=id==='Race'?'5km':'24h';
    const w=symuluj({format:formatBiegu,tempo:360,elektronika:true,gps:true,zatwierdzona:true});
    ekran(id==='Race'?'Pięć kilometrów':'Doba na trasie','Wyłącznie symulacja   /   '+formatBiegu);
    miary([['Czas',format(w.s)],['Dystans',(w.m/1000).toFixed(1)+' km'],['Okrążenia',w.okrazenia]]);
    opis('Przykład równego tempa 6:00 min/km. Pętla ma kilometr.');
    poza('brawo');
  }
  $('pulpit').inert=true;
}
function koniecPokazu() {
  pokazSlajdow?.stop();
  pokazSlajdow=null;
  $('trasa').hidden=true;
  $('pulpit').inert=false;
}
function zacznijPokaz() {
  koniecPokazu();
  $('trasa').hidden=false;
  pokazSlajdow=prezentacja(slajd,recepcja);
  pokazSlajdow.dalej();
}

const strony={Start:dom,Studio:studio,Lustro:pokazLustro,Vision:wizja,Body:studio,Oddech:oddechy,
  Run:run,Race:race,Ultra:race,Replay:()=>replay(powtorka(Array.from({length:90},(_,i)=>
    [Math.round(330+20*Math.sin(i/10)),132+Math.floor(i/6)]),330)),
  Coach:coach,Poranek:poranek,Rozmowa:rozmowa,Głos:glos,Robot:robot,Klub:klub,Live:naZywo,
  Ustawienia:ustawienia,Diagnostyka:diagnostyka};
const podpowiedzi={Start:'Cześć! Wybierz, co chcesz dziś zrobić.',Studio:'Najpierw pokażę ruch. Potem ćwiczymy razem.',
  Oddech:'Wybierz wygodny rytm. Możesz przerwać w dowolnej chwili.',
  Coach:'Tu pracujemy na przykładowych treningach.',Robot:'To tylko symulacja. Żadne ramię się nie poruszy.',
  Run:'Sprawdź, co się stanie po utracie sygnału.',Race:'Ty ustalasz strategię. Ja pilnuję liczb.',
  Głos:'Jak brzmię? Wybór należy do ciebie.'};
const glowne=['Start','Studio','Lustro','Oddech','Run','Race','Coach','Ustawienia'];
for(const k of glowne) guzik($('menu'),k,()=>pokaz(k));
const wiecej=el($('menu'),'details','','wiecej');
el(wiecej,'summary','Więcej');
const podmenu=el(wiecej,'div');
for(const k of Object.keys(strony)) {
  if(!glowne.includes(k)) guzik(podmenu,k,()=>pokaz(k));
}
document.addEventListener('pointerdown',e=>{
  if(!wiecej.contains(e.target)) wiecej.open=false;
});
$('status').textContent=funkcja.lokalnie?'● Offline':'● Wersja lokalna';
$('dalej').onclick=()=>pokazSlajdow?.dalej();
$('logo').onclick=recepcja;
$('stop').onclick=zatrzymaj;
$('cisza').onclick=()=>{mozg.polecenie('przerwij');mowa.przerwij();poza('gotowy');};
$('pelny').hidden=!funkcja.pelny;
$('pelny').onclick=async()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    bledy++;
    napis('Pełny ekran niedostępny. Możesz zostać w oknie.');
  }
};
document.onfullscreenchange=()=>{
  $('pelny').textContent=document.fullscreenElement?'Wyjdź z pełnego ekranu':'Pełny ekran';
};
document.onkeydown=e=>{
  if(e.repeat && ['ArrowRight','ArrowLeft','MediaTrackNext'].includes(e.key)) return;
  poprzedni=teraz();
  if(pokazSlajdow && (e.key==='ArrowRight'||e.key==='MediaTrackNext')) return pokazSlajdow.dalej();
  if(pokazSlajdow && e.key!=='Escape' && e.key!=='MediaStop') return;
  if(e.key==='Escape' && wiecej.open) {
    wiecej.open=false;
    wiecej.querySelector('summary').focus();
    return;
  }
  if(e.key==='Escape') return zatrzymaj();
  if (e.repeat || ['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)) return;
  if (e.key===' ' && pauza && e.target.tagName!=='BUTTON') {
    e.preventDefault();
    pauza();
  }
  if (e.key==='ArrowRight' && dodaj) dodaj();
  if(e.key==='ArrowLeft' && pauza) pauza();
  if(e.key==='MediaPlayPause' && pauza) pauza();
  if(e.key==='MediaStop') zatrzymaj();
};
document.onpointerdown=()=>poprzedni=teraz();
document.onvisibilitychange=()=>{if(document.hidden) recepcja();};
window.onpagehide=recepcja;
const diag=$('diag');
diag.hidden=new URL(location.href).searchParams.get('diag')!=='1';
if(location.pathname==='/ekrany' && ['http:','https:'].includes(location.protocol)) {
  ekrany({pulpit,ekran,opis,rzad,pole,wybor,guzik,poza,napis,mowa,opcje,sprzataj,
    robot,transmisja,cwiczenie,el,widoki,podglad,szkielet,funkcja,cykl});
} else {
setInterval(()=>{
  mimika();
  if(powrotO!==null && teraz()>=powrotO) recepcja();
  if(!diag.hidden && !obs)diag.querySelector('pre').textContent=JSON.stringify({stan,tryb,bledy,zadania:zasoby.size,
    mowa:mowa.statystyki(),kamera:diagKamery},null,2);
  if(!pokazSlajdow && !tryb && teraz()-poprzedni>120000 && stan!=='Start')recepcja();
  if(!obs && stan==='Start' && teraz()-poprzedni>2300 && ['witaj','macha','czapka','zegarek'].includes(scena.dataset.stan) && !mowa.zajety()) poza('gotowy');
  if(!obs && !pokazSlajdow && !opcje.lekki && stan==='Start' && teraz()-poprzedni>30000 && !mowa.zajety()) {
    const odpoczynek=['gazeta','czapka','zegarek','gotowy'];
    const mozliwe=odpoczynek.filter(id=>id!==scena.dataset.stan);
    poza(mozliwe[Math.floor(Math.random()*mozliwe.length)]);
    poprzedni=teraz();
  }
},1000);
recepcja();
}
