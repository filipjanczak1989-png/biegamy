// Strona dla urządzenia w studiu: ekran na ścianie, tablet przy maszynie, kiosk recepcji, głos prowadzącego.
// Mówi wyłącznie kontraktem urządzeń, więc jest też działającym wzorem dla adapterów Astry. Nie zna kont ani nazwisk.
import {zegar,zepsute} from './wspolny.mjs'
import {rysujArene} from './tory.mjs'
import {postac} from './postac.mjs'
import {silaNaEkranie} from './lustro.mjs'

const root=document.querySelector('main'),stan=document.getElementById('stan'),KLUCZ='studio-urzadzenie'
let ja=null,nr=0,logo=null,wersjaLogo,ostatni=null,rysunek='',glos=false,powiedziane=''
try{ja=JSON.parse(localStorage.getItem(KLUCZ))}catch{}
const el=(p,t,v='',c='')=>{const n=document.createElement(t);n.textContent=v;if(c)n.className=c;p.append(n);return n}
const guzik=(p,v,fn,c='')=>{const b=el(p,'button',v,c);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){stan.textContent=e.opis??zepsute(e)??'Nie udało się. Spróbuj ponownie.'}finally{b.disabled=false}};return b}
const wieslaw=postac({rozmiar:300}),mowi=w=>{if(w)root.append(wieslaw.mow(w))}
const sila=silaNaEkranie({el,guzik,krok:async q=>{stan.textContent='';await zdarzenie('sesja',q);odebrano=performance.now();rysuj(true)}})
async function wyslij(q){
  const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(6000),body:JSON.stringify({typ:'urzadzenie',q:{wersja:1,...q}})}),d=await r.json().catch(()=>({}))
  if(!r.ok)throw Object.assign(Error(String(r.status)),d)
  return d
}
async function zdarzenie(nazwa,dane){
  nr=Math.max(nr+1,Date.now())
  const o=await wyslij({zeton:ja.zeton,nr,zdarzenie:nazwa,dane})
  ostatni=o.stan
  for(const p of o.polecenia)wykonaj(p)
  return o
}
function wykonaj(p){
  if(p.typ==='stop'){speechSynthesis?.cancel();glos=false;stan.textContent='Zatrzymano z panelu studia.'}
  if(p.typ==='powitaj')stan.textContent=p.dane.tekst
  if(p.typ==='gest')stan.textContent='Gest: '+p.dane.gest
}
// Wspólne przygotowanie tekstu dla głosu. Gdy strona działa bez One, zostaje tekst z ekranu.
let doMowy=t=>t
import('/wymowa.mjs').then(m=>{doMowy=m.wymowa},()=>{})
// Głos tylko z polskiego silnika tego urządzenia. Tekst nie wychodzi do sieci.
function powiedz(t){
  if(!glos||t===powiedziane||!globalThis.speechSynthesis)return
  const v=speechSynthesis.getVoices().find(x=>x.localService&&x.lang.startsWith('pl'))
  if(!v)return
  powiedziane=t
  const u=new SpeechSynthesisUtterance(doMowy(t));u.voice=v;u.lang='pl-PL';speechSynthesis.cancel();speechSynthesis.speak(u)
}
function marka(m){
  if(!m)return
  if('logo' in m){logo=m.logo;wersjaLogo=m.wersja}
  document.documentElement.style.setProperty('--marka',m.kolor)
  const g=el(root,'header','','u-marka')
  if(logo){const i=el(g,'img');i.src=logo;i.alt=''}
  const t=el(g,'div');el(t,'strong',m.powitanie);el(t,'span',m.haslo||m.nazwa)
  return g
}
function krok(p,k,razem,zostalo,nast){
  const d=el(p,'section','','u-krok')
  el(d,'span','Krok '+(k.nr+1)+(razem?' z '+razem:'')+' · wysiłek '+k.wysilek+' na 10')
  el(d,'h1',k.nazwa);el(d,'strong',zegar(zostalo));el(d,'p',k.wskazowka||'Własne tempo.')
  if(nast)el(d,'span','Potem: '+nast.nazwa)
  return d
}
// Liczby z maszyny stoją duże i z jednostką. Gdy pomiaru nie ma, ekran milczy, zamiast pokazywać zero.
const POMIAR=[['predkosc','km/h','prędkość'],['dystans','m','dystans maszyny'],['kadencja','/min','kadencja'],['moc','W','moc'],['powtorzenia','','powtórzenia'],['ciezar','kg','ciężar']]
function pomiary(s){
  if(s.pomiar){const d=el(root,'section','','u-pomiary');for(const [k,j,n] of POMIAR)if(s.pomiar[k]!==undefined){const x=el(d,'div');el(x,'strong',s.pomiar[k].toLocaleString('pl-PL')+(j?' '+j:''));el(x,'span',n)}}
  if(s.tor){const t=s.tor,d=el(root,'section','','u-tor');el(d,'b',t.arena+' · Twój cel '+t.procent+'%');el(d,'span',' '+t.metry.toLocaleString('pl-PL')+' z '+t.cel.toLocaleString('pl-PL')+' m'+(t.zrodlo==='symulacja'?' · symulacja':''));el(el(d,'div','','tor'),'i').style.width=t.procent+'%'}
}
// Lustro mówi, ile powtórzeń widzi i na ile jest tego pewne. Techniki nie ocenia.
function cwiczenie(c){
  const d=el(root,'section');el(d,'strong',String(c.powtorzen),'u-licznik')
  el(d,'p',c.pewnosc<60?'Nie widzę dobrze. Stań w polu kamery, a powtórzenia policz też na głos.':'powtórzenia, pewność '+c.pewnosc+'%')
  if(c.zakres)el(d,'p',({pelny:'Zakres ruchu wygląda na pełny.',niepelny:'Ruch był krótszy niż wcześniej. Tak też wolno.',niepewny:'Zakresu ruchu nie da się teraz ocenić.'})[c.zakres])
}
const WIDOKI={
  ekran(s){
    el(marka(s.marka),'b',s.czas)
    if(s.arena){rysujArene(root,s.arena);mowi(s.wieslaw);return}
    if(s.zywa){
      const z=s.zywa,d=el(root,'div','','u-dwie')
      if(z.krok)krok(d,z.krok,z.krokow,z.krok.zostaloMs/1000,z.nastepny);else el(el(d,'section','','u-krok'),'h1','Koniec. Dziękujemy!')
      if(z.stan==='pauza')el(d.firstChild,'p','Przerwa. Napij się wody.')
      const t=el(d,'section');el(t,'h2','Grupa · '+z.tablica.wspolnie+'%');const l=el(t,'ol','','u-lista')
      for(const w of z.tablica.wiersze.slice(0,12)){const x=el(l,'li');el(x,'b',w.kto);el(x,'span',w.kroki+' z '+z.krokow+(w.metry?' · '+w.metry+' m':''))}
      mowi(s.wieslaw)
      return
    }
    el(root,'h2','Dzisiaj')
    const l=el(root,'ul','','u-lista')
    if(!s.zajecia.length)el(root,'p','Na dziś to już wszystko. Do zobaczenia jutro!')
    for(const z of s.zajecia){const x=el(l,'li','',z.odwolany?'odwolane':'');el(x,'b',z.godzina);const t=el(x,'div');el(t,'strong',z.nazwa);el(t,'span',z.prowadzi?'prowadzi '+z.prowadzi:'');el(x,'span',z.odwolany?'odwołane':z.trwa?'trwa':z.wolne>0?'wolne miejsca: '+z.wolne:'komplet')}
    mowi(s.wieslaw)
  },
  trening(s){
    marka(s.marka)
    el(root,'h2',s.stanowisko??ja.nazwa)
    if(s.niedostepne){el(el(root,'section','','u-krok'),'h1','To stanowisko jest teraz nieczynne');el(root,'p',s.niedostepne);return}
    if(s.sila){root.append(sila.el);sila.rysuj(s.sila,s.wieslaw);return}
    const t=s.trening
    pomiary(s)
    if(s.cwiczenie&&t?.stan==='trwa')cwiczenie(s.cwiczenie)
    if(!t){
      const d=el(root,'section','','u-krok');el(d,'h1','Wolne stanowisko')
      if(s.silaMozliwa)guzik(d,'Ćwicz bez konta',async()=>{await zdarzenie('sesja',{co:'gosc'});odebrano=performance.now();rysuj(true)},'glowny')
      el(root,'p','Trening przypisze recepcja. Możesz też zacząć w aplikacji, z planu od trenera.')
    }else if(t.stan==='czeka'){
      const d=el(root,'section','','u-krok');el(d,'span','Cześć, '+t.imie+'!');el(d,'h1',t.nazwa);el(d,'p',zegar(t.kroki.reduce((a,x)=>a+x.sekundy,0))+' · '+t.kroki.length+' kroków')
      guzik(d,'Zacznij',async()=>{await zdarzenie('start',{trening:t.id});rysuj(true)},'glowny')
    }else{
      const ms=t.teraz-t.start+(performance.now()-odebrano);let od=0,i=0
      while(i<t.kroki.length&&ms>=od+t.kroki[i].sekundy*1000){od+=t.kroki[i].sekundy*1000;i++}
      const k=t.kroki[i]
      if(k)krok(root,{nr:i,...k},t.kroki.length,(od+k.sekundy*1000-ms)/1000,t.kroki[i+1]);else el(el(root,'section','','u-krok'),'h1','Wszystkie kroki za Tobą!')
      guzik(root,'Zakończ trening',async()=>{await zdarzenie('wykonanie',{trening:t.id,krokow:i,sekundy:Math.min(14400,Math.round(ms/1000))});stan.textContent='Zapisano. Dobra robota!';rysuj(true)},'glowny')
      el(root,'p','To kończy zapis. Maszynę zatrzymaj jej własnym przyciskiem.')
    }
    mowi(s.wieslaw)
    const d=el(root,'details');el(d,'summary','Coś nie działa');const i=el(d,'input');i.maxLength=300;i.placeholder='Napisz, co się dzieje';i.setAttribute('aria-label','Opis usterki')
    guzik(d,'Zgłoś obsłudze',async()=>{if(i.value.trim().length<3){stan.textContent='Napisz kilka słów.';return}await zdarzenie('usterka',{opis:i.value.trim()});i.value='';d.open=false;stan.textContent='Zgłoszono obsłudze. Dziękujemy!'})
  },
  recepcja(s){
    marka(s.marka)
    const d=el(root,'section','','u-krok');el(d,'h1','Zeskanuj kod z aplikacji');el(d,'p','Albo wpisz osiem cyfr spod kodu.')
    const i=el(d,'input');i.inputMode='numeric';i.autocomplete='off';i.maxLength=14;i.setAttribute('aria-label','Kod wejścia')
    const wynik=el(d,'div','','u-wybor')
    const sprawdz=async()=>{
      const kod=i.value.replace(/\s/g,'').toUpperCase()
      i.value=''
      const {wynik:o}=await zdarzenie('kod',{kod}),wejdz=async cel=>{await zdarzenie('wejscie',{odprawa:o.odprawa,...cel});wynik.replaceChildren();el(wynik,'h2','Wejście zapisane. Miłego treningu, '+o.imie+'!');stan.textContent='';setTimeout(()=>rysuj(true),6000)}
      stan.textContent=''
      wynik.replaceChildren();el(wynik,'h2','Cześć, '+o.imie+'!')
      for(const z of o.zajecia)guzik(wynik,z.godzina+' · '+z.nazwa,()=>wejdz({zajecia:z.id}),'glowny')
      for(const r of o.rezerwacje)guzik(wynik,r.od+' · '+r.stanowisko,()=>wejdz({rezerwacja:r.id}),'glowny')
      if(o.wolne)guzik(wynik,'Wejście na salę',()=>wejdz({}))
      if(!o.zajecia.length&&!o.rezerwacje.length&&!o.wolne)el(wynik,'p','Nie widzę karnetu na teraz. Zapytaj w recepcji.')
    }
    mowi(s.wieslaw)
    const b=guzik(d,'Dalej',sprawdz,'glowny');i.after(b)
    i.onkeydown=e=>{if(e.key==='Enter')b.click()}
    i.focus()
  },
  // Czytnik kart i kodów przy wejściu. Działa jak klawiatura, a numer karty nie zostaje w polu ani na ekranie.
  czytnik(s){
    marka(s.marka)
    const d=el(root,'section','','u-krok');el(d,'h1','Przyłóż kartę albo telefon')
    const i=el(d,'input');i.autocomplete='off';i.maxLength=64;i.setAttribute('aria-label','Numer karty albo kod');i.type='password'
    const w=el(d,'div','','u-wybor'),sprawdz=async wyj=>{
      const t=i.value.trim();i.value='';w.replaceChildren();stan.textContent=''
      if(t.length<6)return
      try{
        if(wyj){await zdarzenie('wyjscie',{numer:t});el(w,'h2','Do zobaczenia!');return}
        const {wynik:o}=await zdarzenie(/^BMS1-/i.test(t)||/^\d{8}$/.test(t)?'kod':'identyfikator',/^BMS1-/i.test(t)||/^\d{8}$/.test(t)?{kod:t.toUpperCase()}:{numer:t})
        const cel=o.zajecia[0]?{zajecia:o.zajecia[0].id}:o.rezerwacje[0]?{rezerwacja:o.rezerwacje[0].id}:o.wolne?{}:null
        if(!cel){el(w,'h2','Cześć, '+o.imie+'. Podejdź do recepcji.');return}
        await zdarzenie('wejscie',{odprawa:o.odprawa,...cel});el(w,'h2','✓ Zapraszamy, '+o.imie+'!')
      }catch(e){el(w,'h2',e.opis??'Nie udało się. Podejdź do recepcji.')}
      finally{setTimeout(()=>{if(w.isConnected)w.replaceChildren();i.focus()},5000)}
    }
    guzik(d,'Wejście',()=>sprawdz(false),'glowny');guzik(d,'Wyjście',()=>sprawdz(true))
    i.onkeydown=e=>{if(e.key==='Enter')void sprawdz(false)};i.focus()
  },
  trener(s){
    const z=s.zywa
    if(!z)el(el(root,'section','','u-krok'),'h1','Czekam na zajęcia')
    else{if(z.krok)krok(root,z.krok,null,z.krok.zostaloMs/1000,z.nastepny).querySelector('p').remove();el(root,'p','„'+z.kwestia+'”','u-kwestia');powiedz(z.kwestia)}
    guzik(root,glos?'Wyłącz głos':'Włącz głos',async()=>{glos=!glos;powiedziane='';if(!glos)speechSynthesis?.cancel();rysuj(true);if(glos&&!speechSynthesis?.getVoices().some(x=>x.localService&&x.lang.startsWith('pl')))stan.textContent='To urządzenie nie ma polskiego głosu. Zostają napisy.'})
  },
  inne(s){
    const d=el(root,'section','','u-krok');el(d,'span',ja.nazwa);el(d,'h1','Połączono ze studiem')
    if(s.zywa)el(d,'p','Na trasie: '+s.zywa.uczestnicy.length+' · wspólnie '+s.zywa.wspolnie+'%')
    el(d,'p','Sterownik tego urządzenia rozmawia ze studiem tym samym kontraktem.')
  }
}
const widok=()=>({ekran:'ekran',tablet:'trening',lustro:'trening',cardio:'trening',sila:'trening',czytnik:'czytnik',recepcja:'recepcja',trener:'trener'})[ja.rola]??'inne'
let odebrano=0
function rysuj(wymus=false){
  // Kiosk przerysowuje się tylko na życzenie: ktoś może właśnie wpisywać kod.
  if(!wymus&&(['recepcja','czytnik'].includes(widok())&&rysunek===widok()||root.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'))return
  rysunek=widok()
  // Trening siłowy odświeża się sam w sobie. Przebudowa strony zabrałaby przycisk spod palca.
  if(ostatni?.sila&&sila.el.isConnected&&!ostatni.niedostepne){sila.rysuj(ostatni.sila,ostatni.wieslaw);return}
  const otwarte=!!root.querySelector('details[open]')
  if(otwarte&&!wymus)return
  root.replaceChildren()
  root.dataset.widok=rysunek
  WIDOKI[rysunek](ostatni??{})
}
function parowanie(tekst=''){
  root.replaceChildren();root.dataset.widok='parowanie'
  const d=el(root,'section','','u-krok');el(d,'h1','Połącz to urządzenie');el(d,'p','Wpisz kod z panelu studia: Stanowiska, Urządzenia, Sparuj.')
  const i=el(d,'input');i.inputMode='numeric';i.maxLength=10;i.autocomplete='off';i.setAttribute('aria-label','Kod parowania')
  const b=guzik(d,'Połącz',async()=>{const o=await wyslij({paruj:i.value.trim()});ja={zeton:o.zeton,rola:o.rola,nazwa:o.nazwa};localStorage.setItem(KLUCZ,JSON.stringify(ja));stan.textContent='';await petla()},'glowny')
  i.onkeydown=e=>{if(e.key==='Enter')b.click()}
  stan.textContent=tekst
}
let zegarek=null
async function petla(){
  clearTimeout(zegarek)
  if(!ja)return parowanie()
  try{
    await zdarzenie('obecnosc',{stan:'gotowe',program:'strona-1',...(wersjaLogo===undefined?{}:{logo:wersjaLogo})})
    odebrano=performance.now()
    document.body.classList.remove('bez-sieci')
    rysuj()
  }catch(e){
    if(e.message==='401'){ja=null;localStorage.removeItem(KLUCZ);return parowanie('To urządzenie nie ma już dostępu. Poproś o nowy kod.')}
    if(e.message==='403')stan.textContent=e.opis??'Funkcja jest poza pakietem studia.'
    else document.body.classList.add('bez-sieci')
  }
  zegarek=setTimeout(petla,2000)
}
// Odliczanie płynie między odpowiedziami serwera.
setInterval(()=>{if(ja&&rysunek==='trening'&&ostatni?.trening?.stan==='trwa'&&!ostatni.sila)rysuj()},1000)
await petla()
