// Okno rozmowy przy biegu. Nie zasłania ekranu na stałe: „Pokaż” zwija je do paska, a rozmowa czeka w tym samym miejscu.
// Treść żyje tylko w tej karcie. Nie ma tu mikrofonu, głosu, zapisu na dysku ani żadnego czasomierza, który sam coś powie.
import {mysl,PYTANIA} from './mysl.mjs'
import {daneOne,danePliku,refKlucz} from './dane.mjs'
import {zewnetrzny} from './zewnetrzny.mjs'
const DLUGO=30*60000,dzis=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())
const el=(p,n,text='',cls='')=>{const x=document.createElement(n);if(cls)x.className=cls;if(text)x.textContent=text;p.append(x);return x}
const btn=(p,t,f,cls='')=>{const b=el(p,'button',t,cls);b.type='button';b.onclick=f;return b}
const opis=w=>new Date(w.dzien+'T12:00:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long'})+' · '+(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
let otwarte=null
// Arkusz stylów wchodzi razem z modułem, żeby rozmowa o pliku wyglądała tak samo bez internetu.
if(globalThis.document&&!document.querySelector('#wiechu-css'))Object.assign(el(document.head,'link'),{id:'wiechu-css',rel:'stylesheet',href:'/wiechu/wiechu.css'})
// To samo wejście, którego używa adapter Wicedyrektora. api:null oznacza sam plik (poziom A). model: opcjonalne {zapytaj} dla poziomu C.
export function rozmowa({api=null,k=null,signal=new AbortController().signal,wybrany=null,model=null}){
  if(signal.aborted||api&&k?.rola!=='zawodnik')return null
  if(otwarte){if(otwarte.api===api){otwarte.otworz(wybrany);return otwarte}otwarte.koniec()}
  const karty=new Map,skad=document.activeElement,poziom=api?'B':'A',zew=model?zewnetrzny(model):null
  let praca=null,ukrytoO=null,zamkniete=false,biezacy=null,pauza=false
  const rozum=mysl({dane:api?daneOne(api,karty):danePliku(karty),dzis,historia:!!api,ujmij:zew?x=>zew.ujmij(x,praca?.signal):null})
  const box=el(document.body,'section');box.id='wiechu-live';box.setAttribute('role','dialog');box.setAttribute('aria-label','Rozmowa z Wiesławem')
  const gora=el(box,'div','','wl-row wl-gora'),tytul=el(gora,'strong','Wiesław')
  const sos=el(gora,'a','112');sos.href='tel:112';sos.setAttribute('aria-label','Zadzwoń pod numer 112')
  const zwin=btn(gora,'Zwiń',()=>zwiniete(!box.hasAttribute('data-zwiniete')))
  btn(gora,'Zakończ',()=>koniec())
  const cialo=el(box,'div','','wl-cialo'),oCzym=el(cialo,'p','','wl-note'),log=el(cialo,'div','','wl-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.tabIndex=0
  const podp=el(cialo,'div','','wl-row wl-podp'),form=el(cialo,'form','','wl-row wl-form'),pole=el(form,'input')
  Object.assign(pole,{type:'text',placeholder:'Zapytaj o ten bieg…',maxLength:400,autocomplete:'off',enterKeyHint:'send'});pole.setAttribute('aria-label','Pytanie do Wiesława')
  const wyslij=el(form,'button','Wyślij','wl-main');wyslij.type='submit'
  const wiecej=el(cialo,'details'),ust=(el(wiecej,'summary','Pamięć i dane'),el(wiecej,'div','','wl-ust'))
  el(ust,'p',api?'Czytam ten bieg, dziennik i plan, tylko do odczytu. Liczę na tym urządzeniu. Rozmowa znika po zakończeniu.':'Widzę tylko ten jeden plik. Działam bez internetu i niczego nie wysyłam. Rozmowa znika po zakończeniu.','wl-note')
  const przelacznik=(t,wl,f)=>{const l=el(ust,'label','','wl-zgoda'),x=el(l,'input');x.type='checkbox';x.checked=wl;l.append(' '+t);x.onchange=()=>f(x.checked,x);return x}
  const tetno=przelacznik('Mów też o tętnie',true,tak=>{przerwij();rozum.ustawZdrowie(tak);if(!tak)log.querySelectorAll('[data-zdrowie]').forEach(x=>x.remove());say(tak?'Dobrze, tętno znów wchodzi do rozmowy.':'Dobrze, o tętnie nie mówię i nie pamiętam.')})
  if(zew){
    const m=przelacznik('Pozwól modelowi z zewnątrz układać zdania (wysyła liczby z tego biegu, bez trasy)',false,tak=>{zd.disabled=!tak;if(!tak){zd.checked=false;przerwij()}zew.ustaw({model:tak,zdrowie:zd.checked})})
    const zd=przelacznik('Model może dostać też tętno',false,tak=>zew.ustaw({model:m.checked,zdrowie:tak}));zd.disabled=true
  }
  const pam=el(ust,'div','','wl-row');btn(pam,'Zapomnij ten bieg',()=>ask('Zapomnij ten bieg'));btn(pam,'Zapomnij wszystko',()=>ask('Zapomnij wszystko'))
  // ── Zachowanie okna ──
  const miejsce=()=>{const n=document.querySelector('nav.pf-nav'),r=n?.getBoundingClientRect(),dol=r&&getComputedStyle(n).position==='fixed'&&r.bottom>=innerHeight-4&&r.width>innerWidth/2?innerHeight-r.top:0;box.style.setProperty('--wl-dol',Math.max(0,Math.round(dol))+'px')}
  const zwiniete=tak=>{box.toggleAttribute('data-zwiniete',tak);cialo.hidden=tak;zwin.textContent=tak?'Wróć do rozmowy':'Zwiń';zwin.setAttribute('aria-expanded',String(!tak));miejsce();if(!tak)log.scrollTop=log.scrollHeight}
  const przerwij=()=>{praca?.abort();praca=null}
  const klawisz=e=>{if(e.key==='Escape'){e.preventDefault();box.hasAttribute('data-zwiniete')?koniec():zwiniete(true)}}
  // Po uśpieniu nic nie wraca samo: niedokończona odpowiedź przepada, a po długiej przerwie rozmowę wznawia człowiek.
  const widac=()=>{if(document.hidden){ukrytoO=Date.now();if(praca){przerwij();say('Przerwałem odpowiedź, bo ekran zgasł. Zapytaj jeszcze raz.')}}else if(ukrytoO&&Date.now()-ukrytoO>=DLUGO)uspij();if(!document.hidden)ukrytoO=null}
  function uspij(){pauza=true;form.hidden=podp.hidden=true;const p=say('Minęło trochę czasu. Wracamy do tego biegu?');btn(p,'Wróć do rozmowy',()=>{pauza=false;form.hidden=podp.hidden=false;p.remove();pole.focus()})}
  function koniec(){
    if(zamkniete)return
    zamkniete=true;przerwij();rozum.zamknij();karty.clear();log.replaceChildren();box.replaceChildren();box.remove();if(otwarte===uchwyt)otwarte=null
    signal.removeEventListener('abort',koniec);removeEventListener('pagehide',koniec);removeEventListener('resize',miejsce);document.removeEventListener('visibilitychange',widac)
    if(skad?.isConnected)skad.focus?.({preventScroll:true})
  }
  signal.addEventListener('abort',koniec,{once:true});addEventListener('pagehide',koniec);addEventListener('resize',miejsce);document.addEventListener('visibilitychange',widac);box.addEventListener('keydown',klawisz)
  // ── Rozmowa ──
  const say=(t,kto='',dane={})=>{const p=el(log,'div','',kto||'wl-on');for(const x of Array.isArray(t)?t:[{tekst:t}]){const a=el(p,'p',x.tekst);if(x.rodzaj)a.dataset.czesc=x.rodzaj}for(const [a,w] of Object.entries(dane))if(w)p.dataset[a]=w;log.scrollTop=log.scrollHeight;return p}
  const naglowek=w=>{tytul.textContent='Wiesław · '+opis(w);oCzym.textContent='Rozmawiamy o biegu: '+opis(w)}
  async function pokazNaKarcie(a){
    const karta=karty.get(a.moment.bieg??biezacy)??karty.get(biezacy)
    if(!karta||!(a.rodzaj==='powtorka'?karta.odtworz:karta.pokaz))return say(poziom==='B'?'Otwórz kartę tego biegu w dzienniku i naciśnij tam „Zapytaj Wiesława o ten bieg”. Wtedy zaznaczę to miejsce.':'Nie mam tu wykresu, na którym mogę to zaznaczyć.')
    if(innerWidth<900)zwiniete(true)
    try{await(a.rodzaj==='powtorka'?karta.odtworz(a.moment.dzialania.powtorka.od):karta.pokaz(a.moment,a.rodzaj==='mapa'?'mapa':undefined))}catch{zwiniete(false);say('Nie udało się zaznaczyć tego miejsca. Liczby zostają w rozmowie.')}
  }
  const podpowiedzi=(l,f)=>{podp.replaceChildren();for(const x of l)btn(podp,x,()=>f(x))}
  async function ask(q){
    q=q.trim();if(!q||zamkniete||pauza)return
    przerwij();const ten=praca=new AbortController;say(q,'wl-me',{bieg:biezacy})
    const moja=log.lastElementChild,czeka=say('Liczę…');czeka.dataset.czeka=''
    try{
      const r=await rozum.powiedz(q,{sygnal:ten.signal});if(zamkniete||ten!==praca)return
      if(r.sterowanie==='wylacz'||r.sterowanie==='koniec')return koniec()
      czeka.remove()
      if(r.zapomnij==='wszystko'){log.replaceChildren()}
      else if(r.zapomnij){moja.remove();for(const x of [...log.children])if(x.dataset.bieg===r.zapomnij.bieg&&(r.zapomnij.temat===undefined||x.dataset.temat===(r.zapomnij.temat??x.dataset.temat)))x.remove()}
      if(r.przelaczono){const w=rozum.stan().bieg;biezacy=w;naglowek(r.opis)}
      if(!r.zapomnij){moja.dataset.temat=r.temat??'';if(r.fakty.some(f=>f.zgoda==='zdrowie'))moja.dataset.zdrowie=''}
      const p=say(r.czesci.filter(c=>c.tekst),r.stop?'wl-stop':'',{bieg:r.zapomnij?null:biezacy,temat:r.temat})
      if(r.fakty.some(f=>f.zgoda==='zdrowie'))p.dataset.zdrowie='1'
      if(r.stop==='112'){const a=el(p,'a','Zadzwoń pod 112','wl-main');a.href='tel:112';podp.replaceChildren()}
      if(r.akcje.length){const d=el(p,'div','','wl-row');for(const a of r.akcje)btn(d,a.nazwa,()=>a.rodzaj==='wybor'?ask(['ten pierwszy','ten drugi','ten trzeci','ten czwarty'][a.nr]):a.rodzaj==='pytanie'?ask(a.nazwa):pokazNaKarcie(a))}
      if(r.model)el(p,'small','Zdanie ułożył model z zewnątrz, liczby są z biegu.')
      log.scrollTop=log.scrollHeight;if(r.wykonaj)await pokazNaKarcie(r.wykonaj)
    }catch(e){
      if(zamkniete||e.powod==='przerwane'||ten!==praca)return void czeka.remove()
      czeka.remove();if(e.powod==='konto')log.replaceChildren();say(e.tekst??(/^40[13]$/.test(e.message)?'Sesja się skończyła. Zaloguj się ponownie i otwórz bieg.':navigator.onLine===false?'Nie ma połączenia z One, więc nie sprawdzę, czy bieg się nie zmienił. Zapytaj, gdy wróci. Dziennik i mapa działają dalej.':'Nie mogę teraz odczytać tego biegu. Spróbuj za chwilę. Dziennik działa dalej.'))
    }finally{if(ten===praca)praca=null}
  }
  async function otworz(w){
    zwiniete(false)
    if(!w?.wpis){if(!biezacy)await wybierzZDziennika();return}
    const klucz=refKlucz(w.wpis);karty.set(klucz,w);if(klucz===biezacy)return pole.focus({preventScroll:true})
    przerwij();biezacy=klucz;naglowek(w.wpis);podpowiedzi(PYTANIA,ask)
    try{await rozum.zacznij({dostawca:w.wpis.dostawca,id:w.wpis.id});if(!zamkniete)await ask('Co sądzisz o tym biegu?')}catch(e){if(!zamkniete)say(e.tekst??'Nie mogę teraz odczytać tego biegu. Dziennik działa dalej.')}
    if(!zamkniete&&matchMedia('(pointer:fine)').matches)pole.focus({preventScroll:true})
  }
  async function wybierzZDziennika(){
    oCzym.textContent='Wybierz bieg albo zapytaj o cały tydzień.'
    try{
      const l=(await api('treningi',{})).wpisy.filter(w=>w.grupa==='bieg'&&w.metry&&w.czas).slice(0,4);if(zamkniete)return
      const p=say(l.length?'Cześć! O którym biegu pogadamy?':'Cześć! W dzienniku nie ma jeszcze biegu. Gdy się pojawi, pogadamy.'),d=el(p,'div','','wl-row');for(const w of l)btn(d,opis(w),()=>otworz({wpis:w}))
      podpowiedzi(['Ile km w tym tygodniu?','Ile km w zeszłym tygodniu?'],ask)
    }catch{if(!zamkniete)say('Nie mogę teraz odczytać dziennika. Spróbuj za chwilę.')}
  }
  form.onsubmit=e=>{e.preventDefault();const q=pole.value;pole.value='';void ask(q)}
  const uchwyt={api,otworz,koniec,zapytaj:ask,stan:()=>({...rozum.stan(),poziom,linie:log.children.length,zwiniete:box.hasAttribute('data-zwiniete')})}
  otwarte=uchwyt;miejsce();void tetno;void otworz(wybrany)
  return uchwyt
}
