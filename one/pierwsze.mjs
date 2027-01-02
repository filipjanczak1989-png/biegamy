import {zapytaj} from './pytanie.mjs'
import {poraDnia,powitanieDnia} from './polski.mjs'
import {wejscieDoWorld} from './laboratorium.mjs'
import {el,ikona,rysuj} from './signature.mjs'
import {dzienPl,km,czas,opis} from './widok-planu.mjs'
import {wpisReczny} from './wpis-biegu.mjs'
import {BIEGI} from './rodzaje.mjs'

const PLAN='Plan i wykonanie', HIST='Dziennik treningów', LUDZIE='Społeczność', CHAT='Wiesław', DOM='Dzisiaj'
const trening={'Kalendarz':PLAN,Historia:HIST,Analiza:'Forma i analiza','Cele i zawody':'Cele'}
const profil=['Profil','Profil sportowy','Odznaki','Sprzęt','Ból i dyskomfort','Jedzenie','Dziennik żywieniowy']
const ludzie=[LUDZIE,'Powiadomienia','Wiadomości','Wyzwania','Pojedynki','Miasto Dobra']
const etykieta={'Profil':'Mój profil i znajomi','Historia':'Importy i mobilność','Kalendarz':'Wszystkie wydarzenia','Odznaki':'Medale i odznaki','Jedzenie':'Posiłki','Generator planu':'Ułóż plan','Mój dzień':'Szczegóły dnia'}
// Po F5 One wraca przez Genesis. Przenosimy tylko nawigację bieżącej karty.
// Bez treści wpisów, szkiców, wiadomości, komend zapisu i sekretów sesji.
const sekcje=[DOM,PLAN,HIST,'Forma i analiza',CHAT,LUDZIE,'Ja','Odznaki','Starty','Miasto Dobra','Profil sportowy','Cele','Profil','Kalendarz','Wyzwania','Porównywarka','Powiadomienia','Wiadomości']
const kluczSekcji='one-powrot-v2'
// Zamknięcie okna aplikacji kasuje pamięć karty, więc to samo miejsce czeka pół godziny na urządzeniu: numer ekranu, wpis i przewinięcie, z podpisem
// konta, bez treści. Szukane słowo tylko wtedy, gdy jest nazwą rodzaju biegu. Urządzenie wspólne nie zachowuje niczego.
const POWROT=30*60000
const prywatne=()=>{try{return localStorage.getItem('one-wspolne-urzadzenie')!=='1'}catch{return false}}
export const naUrzadzenie=({szukaj,...m})=>({...m,...(BIEGI.some(b=>b.toLowerCase()===String(szukaj??'').trim().toLowerCase())?{szukaj}:{})})
async function wlasciciel({konto,org,rola}){
 if(!konto||!org||!rola||!globalThis.crypto?.subtle)return null
 const bajty=new TextEncoder().encode(JSON.stringify([konto,org,rola]))
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bajty))).join('.')
}
export function zgodnyPowrot(dane,kto,teraz,limit=30000){
 if(!kto||dane?.kto!==kto||!Number.isFinite(dane.czas)||dane.czas>teraz||teraz-dane.czas>=limit)return false
 return Number.isInteger(dane.nr)&&dane.nr>=0&&dane.nr<sekcje.length
}
function powrotDoSekcji(kto){
 try{
   const dane=sessionStorage.getItem(kluczSekcji)
   sessionStorage.removeItem(kluczSekcji)
   const punkt=JSON.parse(dane)
   if(zgodnyPowrot(punkt,kto,Date.now()))return punkt
 }catch{}
 try{
   const punkt=JSON.parse(localStorage.getItem(kluczSekcji))
   localStorage.removeItem(kluczSekcji)
   if(prywatne()&&zgodnyPowrot(punkt,kto,Date.now(),POWROT))return punkt
 }catch{}
}
const wskazane=(root,sel,dotkniete)=>{
 const widoczne=[...root.querySelectorAll(sel)].filter(e=>e.offsetHeight)
 const wKadrze=e=>e.getBoundingClientRect().bottom>70&&e.getBoundingClientRect().top<innerHeight-60
 return widoczne.find(e=>dotkniete&&e.contains(dotkniete)&&wKadrze(e))??widoczne.find(e=>e.contains(document.activeElement)&&wKadrze(e))??
   widoczne.find(e=>e.hasAttribute('data-wybrany')&&wKadrze(e))??widoczne.find(wKadrze)
}
function pozycjaWidoku(root,typ,dotkniete=null){
 const ekran=root.querySelector('.pf-screen:not([hidden])')
 const wynik={nr:sekcje.indexOf(typ),y:Math.round(scrollY)}
 if(!ekran)return wynik
 if(typ===PLAN){
   wynik.dzien=ekran.querySelector('[data-dzien]:not([hidden])')?.dataset.dzien
   wynik.pelny=!ekran.classList.contains('pf-skrot')
 }
 if(typ==='Ja')wynik.grupy=[...ekran.querySelectorAll('.pf-view>.pf-more')].map(e=>e.open)
 if(typ===HIST){
   wynik.strona=ekran.stronaDziennika
   const pole=ekran.querySelector('.ds-filtr input[type=search]')
   if(pole?.closest('details')?.open)wynik.szukaj=pole.value.slice(0,100)
 }
 if(typ===LUDZIE||typ==='Profil')wynik.filtr=ekran.filtrOsob
 if(typ===HIST||typ===LUDZIE){
   const wpis=wskazane(ekran,typ===HIST?'[data-trening]':'.pf-post',dotkniete)
   if(wpis){
     wynik.id=wpis.wpis??wpis.dataset.trening
     wynik.gora=Math.round(wpis.getBoundingClientRect().top)
     wynik.analiza=!!wpis.querySelector('[data-analiza-wpisu][open]')
     wynik.ocen=!!wpis.querySelector('details.odczucia[open]')
     wynik.komentarze=!!wpis.querySelector('details.pf-komentarz[open]')
   }
 }
 return wynik
}
function ustawWidok(root,typ,punkt){
 const ekran=root.querySelector('.pf-screen:not([hidden])')
 if(!ekran)return
 if(typ===PLAN&&punkt.pelny)ekran.querySelector('.pf-links button[aria-expanded=false]')?.click()
 if(typ==='Ja')ekran.querySelectorAll('.pf-view>.pf-more').forEach((e,i)=>{if(punkt.grupy?.[i]===true)e.open=true})
 if(typ===HIST&&typeof punkt.szukaj==='string'){
   const pole=ekran.querySelector('.ds-filtr input[type=search]')
   if(pole){
     const details=pole.closest('details')
     if(details)details.open=true
     pole.value=punkt.szukaj
     pole.dispatchEvent(new Event('input'))
   }
 }
 const wpis=punkt.id!=null&&[...ekran.querySelectorAll('[data-trening],.pf-post')].find(e=>(e.wpis??e.dataset.trening)===punkt.id)
 if(wpis&&punkt.komentarze){
   const d=wpis.querySelector('details.pf-komentarz')
   if(d)d.open=true
 }
 // Po ustawieniu fokusu przez powłokę. Nie przenosimy zaznaczenia na sąsiedni wpis.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!ekran.isConnected||root.querySelector('dialog[open]'))return
   if(wpis&&wpis.offsetHeight){
     wpis.setAttribute('data-wybrany','')
     wpis.tabIndex=-1
     wpis.focus({preventScroll:true})
     scrollTo({top:scrollY+wpis.getBoundingClientRect().top-punkt.gora,behavior:'instant'})
   }else if(punkt.id!=null){
     const info=el(ekran,'p','Ten wpis nie jest już widoczny na tej stronie.','uwaga')
     info.setAttribute('role','status')
     ekran.prepend(info)
     scrollTo(0,0)
   }else if(Number.isFinite(punkt.y))scrollTo({top:punkt.y,behavior:'instant'})
 }))
}
export function dzisiaj({t,tr,startDzis}){
 if(!t)return ['Nie udało się odczytać planu','Spróbuj odświeżyć dzień.','Odśwież',DOM]
 // Wstrzymany trening jest ważniejszy niż plan, start i wynik. Powodu tu nie ma, bo ekran widzą też inni.
 if(t.wstrzymane)return ['Treningi są wstrzymane','Plan zostaje w kalendarzu, ale na razie nie zaczynaj żadnego treningu. Dalszy krok jest w „Pomoc i bezpieczeństwo”.','Zobacz, co dalej','Pomoc i bezpieczeństwo']
 const plan=t.jednostki.filter(j=>j.data===t.dzis),w=tr?.wpisy[0]
 const bieg=w?.dzien===t.dzis?w:plan.find(j=>j.wykonanie)?.wykonanie??t.pozaPlanem.find(j=>j.dzien===t.dzis)
 const czeka=plan.find(j=>['zaplanowany','brak danych'].includes(j.stan))
 if(bieg?.grupa&&bieg.grupa!=='bieg'&&bieg.czas){
   const nazwa=bieg.rodzaj||bieg.nazwa||'Aktywność'
   const ile=bieg.czas%60===0?bieg.czas/60+' min':czas(bieg.czas)
   return [nazwa+' · '+ile,[bieg.metry?km(bieg.metry):'',czeka?'Sprawdź też pozostały plan.':'Aktywność jest w dzienniku.'].filter(Boolean).join(' · '),'Zobacz trening',HIST,'wynik']
 }
 if(bieg||plan.some(j=>j.stan==='wykonany'))return [bieg?.metry?km(bieg.metry)+' za Tobą':'Trening za Tobą',[bieg?.czas?czas(bieg.czas):'Zapisano wykonanie',czeka?'Sprawdź też pozostały plan.':'Zobacz wynik i zapisz, jak Ci poszło.'].join(' · '),'Zobacz trening',HIST,'wynik']
 if(startDzis)return [startDzis.nazwa,'Dziś start. Sprawdź szczegóły zawodów.','Zobacz start','Starty']
 if(czeka)return [czeka.typ,(t.bolTrwa?.length?'Masz zgłoszony ból, który trwa. Plan mógł go nie uwzględnić. / ':'')+(opis(czeka).split(' · ').slice(1).join(' · ')||'Sprawdź szczegóły i zapisz wykonanie.'),'Otwórz trening',PLAN]
 if(plan.some(j=>j.stan==='niewykonany'))return ['Zmiana planów','Trening oznaczono jako pominięty. Sprawdź kolejny dzień.','Przejrzyj tydzień',PLAN]
 if(plan.length)return ['Dzień odpoczynku','Dziś masz wolne. Możesz zajrzeć do planu na kolejne dni.','Zobacz tydzień',PLAN]
 if(tr?.ile===0)return ['Zacznij od spaceru','Nie masz jeszcze treningów. Po spacerze wystarczy wpisać, ile minut trwał.','Wybierz dzień',PLAN,'poczatek']
 if(w&&Date.parse(t.dzis)-Date.parse(w.dzien)>=14*86400000)return ['Dobrze Cię widzieć','Dziś bez planu. Wybierz, kiedy chcesz wrócić do treningu.','Zaplanuj trening',PLAN]
 return ['Dziś bez planu','Masz wolny dzień. Możesz też dopisać własny trening.','Zaplanuj trening',PLAN]
}
const btn=(p,label,run,cls='')=>{
 const b=el(p,'button',label,cls)
 b.type='button'; b.onclick=run
 return b
}
const rozwin=(p,n)=>{const d=el(p,'details','','pf-more');el(d,'summary',n);return d}
const cel=e=>{e.tabIndex=-1;e.focus({preventScroll:true});e.scrollIntoView({block:'start'})}
export async function start({root,nav,pokaz,api,wykonaj,przycisk,lista,sekcja,signal,doJa,k,beta,celZawodnika,dostepTrenera,odprawa,powrotZWorld,doWorld,generatorPlanu,studio,narzedzia}){
 if(signal.aborted||!nav)return
 const jezioro=wejscieDoWorld(doWorld)
 const offline='Brak połączenia. Nie zamykaj karty. Zapis wymaga potwierdzenia.'
 const skrotWorld=p=>{
   if(jezioro)btn(p,'World · '+jezioro.oznaczenie,()=>idz('World')).dataset.drzwi='jezioro'
 }
 let dzien,aktywny,sprawdzenieSzkicu
 // Jedna droga powrotna: „Wróć” w aplikacji, Wstecz przeglądarki i gest telefonu cofają ten sam krok (Zero Dead Ends, 29.12.2026).
 // Historia przeglądarki ma tylko nazwę ekranu, losowy klucz i numer kroku. Filtr, dzień, wpis i przewinięcie czekają w pamięci karty, do zmiany konta.
 const miejsca=new Map()
 let tu={pf:DOM,klucz:crypto.randomUUID(),nr:0},dotkniete=null,prosbaPowrotu=0,bezCzytania=0
 root.addEventListener('click',e=>{dotkniete=e.target},{capture:true,signal})
 const miejsce=(klucz,dane)=>{
   const w={...miejsca.get(klucz),...dane}
   miejsca.delete(klucz)
   miejsca.set(klucz,w)
   if(miejsca.size>60)miejsca.delete(miejsca.keys().next().value)
 }
 // Co jest na ekranie w chwili wyjścia. Woła się przed zmianą ekranu, bo potem pola i wpisy już nie istnieją.
 const zapiszMiejsce=(dane={})=>{
   if(stan()!==tu.pf)return
   miejsce(tu.klucz,{punkt:{...pozycjaWidoku(root,tu.pf,dotkniete),...dane}})
   dotkniete=null
 }
 // Nowy krok. otworz: jak pokazać ten ekran od nowa, gdy nie wystarcza sama nazwa (znajomy, wątek, tydzień). skad: to samo dla ekranu, z którego się wychodzi.
 function krokDalej(typ,otworz=null,skad=null){
   zapiszMiejsce()
   if(skad)miejsce(tu.klucz,{otworz:skad})
   const poprzedni=tu
   tu={pf:typ,klucz:crypto.randomUUID(),nr:tu.nr+1}
   if(otworz)miejsce(tu.klucz,{otworz})
   history.pushState(tu,'')
   return poprzedni
 }
 // Przejście się nie udało i na ekranie został poprzedni widok. Historia wraca do niego, żeby następne Wstecz nie było martwe.
 function cofnijKrok(poprzedni){
   if(signal.aborted||history.state?.klucz!==tu.klucz)return
   tu=poprzedni
   bezCzytania++
   history.back()
 }
 async function przejdz(typ,otworz,skad,akcja){
   const poprzedni=krokDalej(typ,otworz,skad),krok=tu
   try{return await akcja()}
   finally{if(tu===krok&&stan()!==typ&&root.isConnected&&!signal.aborted)cofnijKrok(poprzedni)}
 }
 async function naMiejsce(typ,klucz){
   const {punkt,otworz}=miejsca.get(klucz)??{}
   if(typ===HIST&&punkt&&!otworz)root.pf.doWpisu={id:punkt.id,ocen:punkt.ocen===true,analiza:punkt.analiza===true,strona:Number.isSafeInteger(punkt.strona)?punkt.strona:0}
   if(otworz)await otworz()
   else if(punkt?.filtr&&(typ===LUDZIE||typ==='Profil'))await sekcja(typ,null,null,false,null,punkt.filtr)
   else await wejdz(typ,typ===PLAN?punkt?.dzien:undefined)
   if(!signal.aborted&&stan()===typ&&punkt)setTimeout(()=>{if(!signal.aborted&&tu.klucz===klucz&&stan()===typ)ustawWidok(root,typ,punkt)},0)
 }
 function wroc(){
   if(tu.nr>0)return void history.back()
   // Aplikacja otwarta od razu na szczegółach: droga prowadzi do działu, a potem do ekranu Dzisiaj.
   const dom={'Trening':PLAN,'Społeczność':LUDZIE,'Ja':'Ja'}[obecny()]??DOM,cel=stan()===dom?DOM:dom
   tu={pf:cel,klucz:crypto.randomUUID(),nr:0}
   history.replaceState(tu,'')
   return wejdz(cel)
 }
 const znacznik=document.querySelector('header>span')
 if(znacznik&&znacznik.textContent==='Laboratorium')znacznik.textContent='Dane przykładowe'
 // Wyłączenie opcjonalnego interfejsu w karcie nigdy nie wyłącza ochrony One.
 const html=document.documentElement
 const kluczModulu='pf-bez-wieslawa'
 if(html.hasAttribute('data-czeslaw')){
   try{if(sessionStorage.getItem(kluczModulu)==='1'){
     html.removeAttribute('data-czeslaw')
     html.dataset.pfBezWieslawa=''
   }}catch{}
 }
 const przelaczWieslawa=gdzie=>{
   const bez=html.hasAttribute('data-pf-bez-wieslawa')
   if(!bez&&!html.hasAttribute('data-czeslaw'))return
   const d=rozwin(gdzie,bez?'Włącz Wiesława w tej karcie':'Wyłącz Wiesława w tej karcie')
   el(d,'p','Strona otworzy się ponownie. Niewysłany tekst zniknie. Ochrona i lokalna analiza biegu pozostają dostępne. Zmiana dotyczy tej karty do jej zamknięcia.')
   btn(d,bez?'Włącz i odśwież':'Wyłącz i odśwież',()=>{
     try{
       if(bez)sessionStorage.removeItem(kluczModulu)
       else sessionStorage.setItem(kluczModulu,'1')
     }catch{return el(d,'p','Przeglądarka nie pozwala zapisać ustawienia tej karty.')}
     location.reload()
   })
 }
 // Opcjonalny Wiesław na prywatnym serwerze (prywatne/wieslaw-sport.mjs). Domyślnie wyłączony: bez włącznika w ustawieniach nie ma go na żadnym ekranie.
 const naSerwerze=document.querySelector('meta[name="one-serwer"]')!==null&&k.rola==='zawodnik',wieslaw=()=>{try{return naSerwerze&&localStorage.getItem('one-wieslaw-'+k.konto)==='tak'}catch{return false}}
 const otworzWieslawa=async wybrany=>{
   try{(await import('/wieslaw-sport.mjs')).rozmowa({api,k,signal,wybrany,idz})}
   catch{if(!signal.aborted)komunikatWieslawa()}
 }
 const komunikatWieslawa=()=>{const p=el(root,'p','Wiesław jest chwilowo niedostępny. Dziennik działa dalej.','sub');p.setAttribute('role','status');setTimeout(()=>p.remove(),8000)}
 const znakWieslawa=()=>{
   if(!naSerwerze)return
   document.documentElement.dataset.wieslaw=wieslaw()?'tak':'nie'
   if(!wieslaw())for(const b of root.querySelectorAll('[data-pytaj-wieslawa]'))b.remove()
 }
 znakWieslawa()
 addEventListener('one-wieslaw-ustawienie',znakWieslawa,{signal})
 if(naSerwerze)document.addEventListener('one-wieslaw-pytanie',e=>{if(wieslaw())void otworzWieslawa(e.detail)},{signal})
 const trasy=[DOM,'Ja',PLAN,HIST,'Mój dzień','Historia','Jedzenie','Odznaki',...(document.documentElement.hasAttribute('data-dom')?[]:['Miasto Dobra']),LUDZIE,
  'Forma i analiza','Dziennik żywieniowy','Ból i dyskomfort','Pomoc i bezpieczeństwo','Profil sportowy','Porównywarka','Profil','Cele','Wyzwania','Pojedynki','Starty','Kalendarz',
  ...(beta?['Siła','Sprzęt','Powiadomienia']:[]),...(document.documentElement.hasAttribute('data-czeslaw')?[CHAT]:[])]
 const wejdz=async(n,d)=>{
   if(n===DOM||n==='Ja')return pokaz(n)
   if(n==='World')return jezioro?.otworz()
   if(n==='Generator planu')return generatorPlanu()
   if(n==='Moje studio'&&studio)return studio()
   return sekcja(n,null,d)
 }
 const idz=(n,d,zDnia)=>{
   if(root.inert||signal.aborted)return
   if(n==='Dodaj')return dodaj(d)
   // World, generator i studio mają własne wyjście i nie są krokiem w tej historii.
   if(n===stan()||!trasy.includes(n)&&!sekcje.includes(n)&&n!=='Kronika')return wykonaj(()=>wejdz(n,d))
   const poprzedni=krokDalej(n),krok=tu
   if(zDnia&&poprzedni.pf===PLAN)miejsce(poprzedni.klucz,{punkt:{...miejsca.get(poprzedni.klucz)?.punkt,dzien:zDnia}})
   return Promise.resolve(wykonaj(()=>wejdz(n,d))).finally(()=>{if(tu===krok&&stan()!==n&&root.pf)cofnijKrok(poprzedni)})
 }
 const stan=()=>root.dataset.ekran||DOM
 const obecny=()=>stan()===DOM?DOM:stan()===CHAT?CHAT:(ludzie.includes(stan())||stan()==='Profil')?LUDZIE:[...profil,'Ja'].includes(stan())?'Ja':'Trening'
 // Pomiar GPS jest w osobnej aplikacji. Przycisk prowadzi do wyjaśnienia i do wczytania biegu, i jest tylko tam, gdzie serwer to przyjmuje.
 // W domu aplikacji na telefon jeszcze nie ma. Plik z niej wchodzi przez „Wczytaj plik”.
 const zTelefonu=document.documentElement.hasAttribute('data-bieg-telefon')&&!document.documentElement.hasAttribute('data-dom')&&!!document.querySelector('header a[href="/genesis#konto"]')
 // Prywatny serwer i połączony telefon: „Dzisiaj” otwiera aplikację pomiaru. Pomiar rusza dopiero tam, po pytaniu, na które odpowiada człowiek.
 const bieganie=naSerwerze&&/Android/.test(navigator.userAgent)&&(()=>{try{return localStorage.getItem('one-telefon-'+k.konto)==='tak'}catch{return false}})()
 const zacznijBieg=()=>location.assign('intent://start#Intent;scheme=biegamy-bieg;package=run.biegamy.bieg.lab;S.browser_fallback_url='+encodeURIComponent(location.origin+'/genesis#telefon')+';end')
 function dodaj(data,przywroc=false){
   if(data>dzien)data=dzien
   const okno=el(root,'dialog','','pf-add')
   okno.setAttribute('aria-label','Dodaj aktywność')
   const komunikat=el(okno,'output')
   const siec=el(okno,'output')
   const ostrzez=()=>{siec.textContent=navigator.onLine?'':'Brak sieci. Zostaw formularz otwarty. Zapis wymaga potwierdzenia serwera.'}
   const lacze=new AbortController()
   for(const stan of ['offline','online'])addEventListener(stan,ostrzez,{signal:lacze.signal})
   ostrzez()
   // Otwarcie klawiatury zmniejsza widok bez ponownego focusin.
   const pokazPole=()=>{
     const pole=document.activeElement
     if(!okno.open||!okno.contains(pole)||!pole.matches('input,textarea,select'))return
     const v=window.visualViewport, ramka=okno.getBoundingClientRect(), r=pole.getBoundingClientRect()
     const gora=Math.max(ramka.top,v?.offsetTop??0)+8
     const dol=Math.min(ramka.bottom,v?v.offsetTop+v.height:innerHeight)-8
     if(dol>gora&&(r.top<gora||r.bottom>dol))okno.scrollTop+=(r.top+r.bottom-gora-dol)/2
   }
   for(const widok of [window,window.visualViewport])widok?.addEventListener('resize',pokazPole,{signal:lacze.signal})
   const status=document.querySelector('body>aside')
   const zmiany=new MutationObserver(()=>{
     komunikat.textContent=!navigator.onLine&&status.textContent===offline?'':status.textContent
     if(komunikat.textContent&&!['Aktualizuję…','Wczytuję dane…','Niezapisane zmiany','Zapisywanie…'].includes(komunikat.textContent))okno.scrollTop=0
     else if(okno.querySelector('[aria-live] button'))okno.scrollTop=okno.scrollHeight
   })
   if(status)zmiany.observe(status,{childList:true,subtree:true})
   let zmiana=false
   const przedWyjsciem=e=>{if(zmiana&&okno.open){e.preventDefault();e.returnValue=true}}
   addEventListener('beforeunload',przedWyjsciem,{signal})
   const zamknij=()=>{lacze.abort();removeEventListener('beforeunload',przedWyjsciem);signal.removeEventListener('abort',zamknij);zmiany.disconnect();okno.remove()}
   okno.posprzataj=okno.onclose=zamknij
   signal.addEventListener('abort',zamknij,{once:true})
   const r=el(okno,'div','','pf-row')
   el(r,'h2','Dodaj aktywność')
   okno.addEventListener('input',()=>{zmiana=true})
   const zamknac=async()=>!zmiana||zapytaj('Porzucić niezapisany trening?',{tak:'Porzuć',nie:'Wróć do wpisu'})
   okno.oncancel=async e=>{if(!zmiana||e.target!==okno)return;e.preventDefault();if(await zamknac())okno.close()}
   btn(r,'Zamknij',async()=>{if(await zamknac())okno.close()})
   const opcje=el(okno,'div','','pf-links dr-zrodla')
   const inne=(tytul,sel,wybor)=>btn(opcje,tytul,async()=>{
     if(!await zamknac())return
     okno.close();await idz(HIST)
     const x=root.querySelector(sel)
     if(x){
       const rodzic=x.parentElement.closest('details')
       if(rodzic)rodzic.open=true
       x.open=true
       const dzien=x.querySelector('input[type=date]')
       if(data&&dzien)dzien.value=data
       if(wybor){
         const rodzaj=x.querySelector('select')
         rodzaj.value=wybor
         rodzaj.dispatchEvent(new Event('change'))
       }
       cel(x)
     }
   })
   for(const [nazwa,typ] of [['Spacer','Spacer'],['Rower','Rower'],['Pływanie','Pływanie'],['Siła','Trening siłowy'],['Inne','Inna aktywność']]){
     inne(nazwa,'[data-wpis="inny"]',typ)
   }
   const biezna=btn(opcje,'Bieżnia',()=>{
     const tak=biezna.getAttribute('aria-pressed')!=='true'
     biezna.setAttribute('aria-pressed',String(tak))
     okno.dataset.bieznia=String(tak)
     wskazowka.hidden=!tak
     okno.querySelector('details.reczny').open=true
   })
   biezna.setAttribute('aria-pressed','false')
   biezna.setAttribute('aria-label','Bieżnia mechaniczna')
   btn(opcje,'Zawody',async()=>{
     if(!await zamknac())return
     okno.close()
     await idz('Starty')
     const formularz=root.querySelector('[data-dodaj-start]')
     if(formularz){formularz.open=true;cel(formularz)}
   })
   if(zTelefonu)btn(opcje,'Z telefonu',async()=>{if(await zamknac()){okno.close();location.assign('/genesis#telefon')}})
   const wskazowka=el(okno,'p','Wpisz czas i dystans z bieżni. Po zapisie biegu zatwierdź teren w szczegółach.','u-podpowiedz')
   wskazowka.hidden=true
   if(beta){
     // Jedno wejście dla pliku: podgląd, zapis i analiza z tego samego wczytania.
     btn(opcje,'Wczytaj plik',async()=>{
       if(!await zamknac())return
       okno.close()
       await idz(HIST)
       const d=root.querySelector('.samodzielny-gpx')
       if(!d)return
       d.open=true;cel(d)
       // Okno wyboru od razu, dopóki przeglądarka pamięta to dotknięcie. Jeśli się spóźnimy, czeka przycisk „Wybierz pliki”.
       for(let i=0;i<20;i++){
         const plik=d.querySelector('input[type=file]')
         if(plik){if(navigator.userActivation?.isActive)plik.click();return}
         await new Promise(r=>setTimeout(r,50))
       }
     })
   }
   const zakres=rozwin(okno,'Co mogę dodać do biegu?')
   if(document.documentElement.hasAttribute('data-beta'))el(zakres,'p','W analizie pliku sprawdzisz międzyczasy, wysokość i tętno, jeśli zegarek je zarejestrował.')
   el(zakres,'p','Po zapisie możesz ocenić bieg i zdecydować, czy pokazać komentarz trenerowi. Zdjęcie dodasz do wpisu w społeczności. Ręczny zapis nie obsługuje kalorii ani linku.')
   // Zapis odtwarza ekran dnia i usuwa dialog. Podsumowanie należy do nowego widoku.
   wpisReczny(okno,async()=>(await api('porownaj')).wersja,{
     el,przycisk,lista,api,odswiez:pokaz,poZapisie:()=>root.querySelector('.pf-view'),
     idz:(typ,kto,opcje)=>{
       history.pushState({pf:typ},'')
       return sekcja(typ,kto,null,false,opcje?.pytanie)
     }
   })
   okno.append(zakres)
   if(przywroc)okno.querySelector('.reczny').dataset.przywroc='tak'
   okno.querySelector('details.reczny').open=true
   const dataBiegu=okno.querySelector('input[type=date]')
   dataBiegu.value=data||dzien
   dataBiegu.max=dzien
   const czasStartu=okno.querySelector('input[type=time]')
   const [,czasBiegu,sekundy]=okno.querySelectorAll('input[type=number]')
   let zmienionoGodzine=false
   czasStartu.oninput=()=>{zmienionoGodzine=true}
   const poczatek=()=>{
     if(zmienionoGodzine)return
     if(dataBiegu.value!==dzien){czasStartu.value='';return}
     const teraz=new Date(Number(document.documentElement.dataset.director)||Date.now()).toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'})
     const [h,m]=teraz.split(':').map(Number),min=h*60+m-Math.ceil(Number(czasBiegu.value)+Number(sekundy.value)/60)
     czasStartu.value=min<0?'':String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')
   }
   for(const pole of [czasBiegu,sekundy,dataBiegu])pole.addEventListener('input',poczatek)
   poczatek()
   const rzad=okno.querySelector('.reczny .wiersz')
   const dodatki=rozwin(rzad,'Sekundy i rodzaj biegu')
   dodatki.append(sekundy.parentElement,rzad.querySelector('select').parentElement)
   rzad.insertBefore(dodatki,rzad.querySelector('button'))
   const tytul=r.querySelector('h2')
   tytul.tabIndex=-1
   tytul.autofocus=true
   const ulica=okno.querySelector('.reczny>button')
   if(ulica)ulica.addEventListener('click',async e=>{
     if(!zmiana)return okno.close()
     e.stopImmediatePropagation()
     if(await zamknac()){zmiana=false;ulica.click()}
   },true)
   okno.showModal()
   okno.scrollTop=0
 }
 // Moduły potrzebują podłączonego DOM. Bieżący ekran trwa aż do zatwierdzenia następnego.
 async function montuj(typ,rysuj){
   const nastepny=new AbortController(),poprzedni=aktywny
   const ekran=document.createElement('div')
   ekran.hidden=true
   ekran.className='pf-screen'
   ekran.dataset.rola='zawodnik'
   ekran.dataset.ekran=typ
   ekran.pf=root.pf
   if('studio' in root.dataset)ekran.dataset.studio=''
   ekran.zycie=nastepny.signal
   root.append(ekran)
   try{
     const wynik=await rysuj(ekran)
     if(signal.aborted||!ekran.isConnected||aktywny!==poprzedni)return
     if(typ===PLAN)uproscPlan(ekran,idz)
     poprzedni?.abort()
     aktywny=nastepny
     ekran.hidden=false
     root.querySelector('dialog.pf-add')?.posprzataj?.()
     root.replaceChildren(ekran)
     root.dataset.ekran=ekran.dataset.ekran
     root.pf.fokus=ekran.querySelector('[data-wybrany]')??ekran.querySelector('h1')??ekran
     oznacz()
     return wynik
   }finally{
     if(aktywny!==nastepny){nastepny.abort();ekran.remove()}
   }
 }
 root.pf={przelaczWieslawa,dzis:()=>dzien,trasy,idz,dodaj,signal,montuj,wroc,przejdz,sekcja,dom:n=>montuj(n==='Ja'?'Ja':DOM,ekran=>render(ekran,n==='Ja'))}
 root.classList.add('pf')
 nav.hidden=false
 nav.replaceChildren();nav.classList.add('pf-nav')
 const nazwy=[DOM,'Trening',...(trasy.includes(CHAT)||wieslaw()?[CHAT]:[]),LUDZIE,'Ja']
 for(const n of nazwy){
   const b=btn(nav,'',()=>n===CHAT&&!trasy.includes(CHAT)?otworzWieslawa():idz(n==='Trening'?PLAN:n))
   if(n===CHAT&&!trasy.includes(CHAT))addEventListener('one-wieslaw-ustawienie',()=>{if(!wieslaw()&&b.isConnected){nazwy.splice(nazwy.indexOf(CHAT),1);b.remove()}},{signal})
   ikona(b,({Dzisiaj:'bieg',Trening:'tydzien',Wiesław:'wiadomosc',Społeczność:'ludzie',Ja:'cel'})[n])
   b.append(n)
 }
 // Numer alarmowy pod ręką na każdym ekranie, niezależnie od przewinięcia. Nie mówi nic o stanie zdrowia, bo stoi zawsze (Astra II, 17ae2277).
 const pomoc=el(nav,'a','112','pf-sos')
 pomoc.href='tel:112'
 pomoc.setAttribute('aria-label','Zadzwoń pod numer alarmowy 112')
 const oznacz=()=>[...nav.children].forEach((b,i)=>nazwy[i]===obecny()?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
 nav.obserwator=new MutationObserver(oznacz)
 nav.obserwator.observe(root,{attributes:true,attributeFilter:['data-ekran']})
 const konto=document.querySelector('header>nav')
 if(konto){
   const elementy=[...konto.children]
   const panel=rozwin(konto,'Konto i rola')
   panel.classList.add('pf-account')
   const zawartosc=el(panel,'div')
   zawartosc.append(...elementy)
   document.addEventListener('click',e=>{if(!panel.contains(e.target))panel.open=false},{signal})
   document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.open=false},{signal})
 }
 addEventListener('popstate',e=>{
   const modal=root.querySelector('dialog[open]')
   if(bezCzytania){bezCzytania--;return}
   if(modal){
     // Wstecz zamyka okno. Krok wraca na miejsce, więc ekran pod oknem zostaje.
     history.pushState(tu,'')
     if(modal.requestClose)modal.requestClose()
     else if(modal.dispatchEvent(new Event('cancel',{cancelable:true})))modal.close()
     return
   }
   if(!konto?.children.length)return
   const s=e.state,zna=miejsca.has(s?.klucz)
   const nowe={pf:zna||trasy.includes(s?.pf)||s?.pf==='Ja'?s.pf:DOM,klucz:s?.klucz??crypto.randomUUID(),nr:Number.isInteger(s?.nr)?s.nr:0}
   const nr=++prosbaPowrotu
   // Historia już się przesunęła, więc dotknięcie w trakcie wczytywania czeka na swoją kolej, zamiast zginąć.
   const ruszaj=async()=>{
     if(nr!==prosbaPowrotu||signal.aborted||!root.pf)return
     if(root.inert)return void setTimeout(ruszaj,60)
     zapiszMiejsce()
     const poprzedni=tu
     tu=nowe
     if(!s?.klucz)history.replaceState(tu,'')
     await wykonaj(()=>naMiejsce(nowe.pf,nowe.klucz))
     if(tu===nowe&&!signal.aborted&&root.pf&&stan()!==nowe.pf&&stan()===poprzedni.pf&&poprzedni.nr!==nowe.nr){
       tu=poprzedni
       bezCzytania++
       history.go(poprzedni.nr-nowe.nr)
     }
   }
   ruszaj()
 },{signal})
 signal.addEventListener('abort',()=>{aktywny?.abort();nav.obserwator.disconnect();nav.classList.remove('pf-nav');root.classList.remove('pf');delete root.pf},{once:true})
 const siec=()=>{
   for(const karta of root.querySelectorAll('.pf-bieg'))karta.dispatchEvent(new Event('stan-sieci'))
   const zapis=document.querySelector('body>aside')
   if(root.querySelector('.pf-odzysk'))return
   if(!navigator.onLine)zapis.textContent=offline
   else if(zapis.textContent===offline)zapis.textContent='Połączenie wróciło. Sprawdź stan przed ponowieniem.'
 }
 for(const typ of ['online','offline'])addEventListener(typ,siec,{signal})
 async function render(ekran,ja){
   const akcje=new Map()
   const soul=document.documentElement.hasAttribute('data-soul')?import('./miasto/soul.mjs').then(m=>m.wejscie({root:ekran,k,t:'zawodnik',api,wykonaj,pokaz,sekcja,lista,przycisk,akcje})):null
   const [a,t,tr,st,info]=await Promise.all([api('wlasne',{tydzien:true}),
    !ja&&api('tydzienPlanu',{}),!ja&&api('treningi',{}),!ja&&api('mojeStarty',{}),!ja&&beta&&api('powiadomienia',{}),soul])
   if(!ekran.isConnected||signal.aborted)return
   if(t)dzien=t.dzis
   if(!dzien)dzien=(await api('tydzienPlanu',{})).dzis
   if((beta||a.zgoda)&&!trasy.includes('Wiadomości'))trasy.push('Wiadomości')
   const widok=el(ekran,'div','','pf-view'),scena=ekran.querySelector('.so-scena')
   const linki=(p,nazwy)=>{
     const w=el(p,'div','','pf-links')
     for(const n of nazwy){
       if(akcje.has(n))btn(w,n,akcje.get(n))
       else if(trasy.includes(n))btn(w,etykieta[n]??n,()=>idz(n))
     }
     return w
   }
   if(ja){
     el(widok,'h1','Ja')
     const skr=linki(widok,['Odznaki','Kronika','Profil sportowy','Cele','Po treningu'])
     btn(skr,'Starty i rekordy',()=>idz('Starty'))
     btn(skr,'Znajomi',()=>idz('Profil'))
     const ustawienia=rozwin(widok,'Konto i prywatność')
     przelaczWieslawa(ustawienia)
     if(naSerwerze)btn(ustawienia,'Wiesław · ustawienia',()=>location.assign('/genesis#aplikacja'))
     for(const [id,nazwa] of [['one-mobile','Wydanie i aktualizacje'],['one-plan','Plan bez internetu']]){
       const panel=document.getElementById(id)
       if(panel&&!panel.hidden)btn(ustawienia,nazwa,()=>{panel.open=true;cel(panel)})
     }
     btn(skr,'Ustawienia',()=>{ustawienia.open=true;cel(ustawienia)})
     if(beta)btn(ustawienia,'Powiadomienia',()=>idz('Powiadomienia'))
     linki(ustawienia,['Profil','Mój start'])
     dostepTrenera(a,ustawienia)
     if(beta)el(ustawienia,'a','Dostępne funkcje i ograniczenia').href='/ograniczenia'
     const zdrowie=rozwin(widok,'Zdrowie, żywienie i sprzęt')
     linki(zdrowie,['Ból i dyskomfort','Jedzenie','Dziennik żywieniowy','Sprzęt'])
     const dodatkowe=rozwin(widok,'Planowanie i aktywności')
     const l=linki(dodatkowe,['Mój dzień','Kalendarz','Historia','Siła','Porównywarka','Pojedynki'])
     for(const nazwa of ['Generator planu',...(a.studio?['Moje wizyty',...(studio?['Moje studio']:[])]:[])])btn(l,etykieta[nazwa]??nazwa,()=>idz(nazwa))
     skrotWorld(l)
     await narzedzia(a,l)
     if(scena){widok.append(scena);await akcje.get('Moja historia')?.()}
     return
   }
   const jutro=new Date(Date.parse(dzien)+86400000).toISOString().slice(0,10)
   const kolejny=jutro>t.do?await api('tydzienPlanu',{od:jutro}):t
   const startDzis=st.starty.find(x=>x.dzien===dzien&&['plan','zapisany'].includes(x.stan))
   const teraz=()=>new Date(Number(document.documentElement.dataset.director)||Date.now())
   const [tytul,opisDnia,akcja,n,etap]=dzisiaj({t,tr,startDzis})
   const wynik=etap==='wynik',poczatek=etap==='poczatek'
   const gora=el(widok,'div','','pf-row')
   const powitanie=el(gora,'h1',powitanieDnia(teraz().getTime()))
   el(gora,'span',dzienPl(dzien))
   powrotZWorld(widok)
   // Serwer wyznacza dzień planu. Zegar urządzenia jedynie sygnalizuje przejście północy.
   const dataLokalna=()=>teraz().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
   const otwarto=dataLokalna()
   let odswiezono=false
   const sprawdzDzien=()=>{
     if(document.hidden||ekran.zycie.aborted)return
     // Karta otwarta od rana wieczorem mówi „Dobry wieczór”.
     const teraznizej=powitanieDnia(teraz().getTime())
     if(powitanie.textContent!==teraznizej)powitanie.textContent=teraznizej
     if(otwarto===dataLokalna()||widok.querySelector('[data-nowy-dzien]'))return
     // Po północy i po przebudzeniu telefonu ekran sam przechodzi na nowy dzień. Otwarty formularz ma pierwszeństwo: wtedy tylko o tym mówimy.
     if(!document.querySelector('dialog[open]')&&navigator.onLine!==false&&!odswiezono){odswiezono=true;return void idz(DOM)}
     const komunikat=el(widok,'div','','pf-start')
     komunikat.dataset.nowyDzien=''
     komunikat.setAttribute('role','status')
     el(komunikat,'p','Zaczął się nowy dzień. Oglądasz plan z '+dzienPl(dzien)+'.')
     btn(komunikat,'Odśwież dzień',()=>idz(DOM))
     grid.before(komunikat)
   }
   const zegar=setInterval(sprawdzDzien,30000)
   ekran.zycie.addEventListener('abort',()=>clearInterval(zegar),{once:true})
   document.addEventListener('visibilitychange',sprawdzDzien,{signal:ekran.zycie})
   window.addEventListener('pageshow',sprawdzDzien,{signal:ekran.zycie})
   // Bieg wpisany, a nie zapisany: po utracie sieci, zamknięciu aplikacji albo rozładowaniu telefonu czeka tutaj.
   if(document.documentElement.hasAttribute('data-beta')){
     const miejsce=el(widok,'div')
     sprawdzenieSzkicu=import('/szkic.mjs').then(m=>m.niedokonczony(api)).then(bieg=>{
       if(!bieg||!miejsce.isConnected)return miejsce.remove()
       miejsce.className='pf-start pf-niedokonczony'
       el(miejsce,'h2','Niedokończony bieg')
       el(miejsce,'p',bieg+'. Sprawdź dziennik przed ponownym zapisem.')
       btn(miejsce,'Dokończ bieg',()=>dodaj(undefined,true),'pf-primary')
     }).catch(()=>miejsce.remove())
   }
   const grid=el(widok,'div','','pf-grid'),hero=el(grid,'section','','pf-hero')
   el(hero,'small',wynik?'Dzisiaj · zapisano':akcja==='Otwórz trening'?'Dzisiaj · w planie':'Dzisiaj')
   el(hero,'h2',tytul)
   const [pierwsza,...reszta]=opisDnia.split(' / ')
   const [dystans,...pierwszyEtap]=pierwsza.split(' · ')
   const krotszy=reszta.length&&pierwszyEtap.length&&akcja==='Otwórz trening'
   el(hero,'p',krotszy?dystans:pierwsza)
   if(krotszy)reszta.unshift(pierwszyEtap.join(' · '))
   if(reszta.length){
     const etapy=rozwin(hero,'Przebieg treningu')
     for(const etap of reszta)el(etapy,'p',etap)
   }
   const przyciski=el(hero,'div','','pf-today')
   const glowna=btn(przyciski,akcja,()=>{
     if(n===PLAN)root.pf.dzienNaStart=true
     if(wynik&&w?.dzien===dzien)root.pf.doWpisu={id:w.dostawca+'/'+w.id,analiza:true}
     return idz(n,n===PLAN?dzien:undefined)
   },'pf-primary')
   if(poczatek){
     glowna.classList.remove('pf-primary')
     const spacer=btn(przyciski,'Zapisz spacer',async()=>{
       await idz(HIST)
       const formularz=root.querySelector('[data-wpis="inny"]')
       if(!formularz)return
       const panel=formularz.parentElement.closest('details')
       if(panel)panel.open=true
       formularz.open=true
       const rodzaj=formularz.querySelector('select')
       rodzaj.value='Spacer'
       rodzaj.dispatchEvent(new Event('change'))
       formularz.querySelector('[data-pole=minuty]').focus()
     },'pf-primary')
     przyciski.prepend(spacer)
   }
   celZawodnika(a,widok)
   const celKm=widok.querySelector('.cel-tygodnia')
   if(poczatek){
     const start=el(widok,'section','','pf-start')
     grid.after(start)
     el(start,'h2','Jak chcesz zacząć?')
     const drogi=el(start,'div','','pf-links')
     if(celKm){
       if(!a.wersjaCelu)celKm.querySelector('input').value=''
       btn(drogi,'Zaczynam biegać',()=>{celKm.open=true;celKm.querySelector('input').focus()})
       start.append(celKm)
       el(celKm,'p','Wybierz własny dystans na cały tydzień. Możesz też usunąć cel i zacząć bez liczb.')
     }
     btn(drogi,'Już trenuję',()=>dodaj())
     btn(drogi,'Forma i analiza',()=>idz('Forma i analiza'))
     dostepTrenera(a,start)
     const trener=start.querySelector('.sig-dostep')
     const pomoc=rozwin(start,'Mam trenera')
     if(trener)pomoc.append(trener)
     else if(document.documentElement.hasAttribute('data-dom')){
      el(pomoc,'p','Możesz poprosić drugą osobę z tego komputera, żeby układała Twoje treningi. Zobaczy tylko to, na co pozwolisz.')
      el(pomoc,'a','Otwórz zakładkę Dom','centrum-link').href='/genesis#dom'
     }
     else el(pomoc,'p','Nie masz jeszcze połączenia z trenerem. Poproś klub o przypisanie do grupy. Do tego czasu możesz prowadzić własny dziennik.')
   }

   const planJutra=kolejny?.jednostki.filter(j=>j.data===jutro)??[]
   const jutroTekst=!kolejny?'Sprawdź plan':planJutra.length?planJutra.map(j=>j.stan==='odpoczynek'?'Odpoczynek':opis(j).split(' · ').slice(0,2).join(' · ')).join(' + '):'Bez planu'
   const jutroBtn=btn(widok,'',()=>{root.pf.dzienNaStart=true;return idz(PLAN,jutro)},'pf-next')
   el(jutroBtn,'span','Jutro')
   el(jutroBtn,'b',jutroTekst)
   el(jutroBtn,'span','→').setAttribute('aria-hidden','true')
   if(['Wieczór','Noc'].includes(poraDnia(teraz().getTime()))||wynik)jutroBtn.classList.add('pf-evening')
   const inne=t.jednostki.filter(x=>x.data===dzien)
   if(inne.length>1){
     const pozostale=rozwin(hero,'Plan dnia · '+inne.length+' jednostki')
     for(const j of inne)el(pozostale,'p',[j.pora,opis(j),j.stan].filter(Boolean).join(' · '))
   }
   grid.append(jutroBtn)
   const boczny=el(grid,'div','','pf-side')
   const w=tr?.wpisy[0]
   const ruch=w&&w.grupa!=='bieg'&&w.czas
   grid.dataset.dzienny=poczatek?'start':ruch?'ruch':wynik?'wynik':'plan'
   void odprawa(boczny,api,przycisk,sekcja,{jednostka:akcja==='Otwórz trening'?tytul:null})
   const tydz=btn(boczny,'',()=>idz(PLAN),'pf-week')
   const m=a.metry.reduce((s,v)=>s+v,0)
   const grupy=Object.entries(tr?.tydzien?.grupy??{}).filter(([,g])=>g.czas>0)
   const lacznie=grupy.reduce((s,[,g])=>s+g.czas,0)
   if(lacznie&&(ruch||!m)){
     el(tydz,'small','Ten tydzień · czas treningów')
     el(tydz,'strong',czas(lacznie))
     el(tydz,'span',' · liczba treningów: '+grupy.reduce((s,[,g])=>s+g.ile,0))
   }else if(poczatek&&!m){
     el(tydz,'small','Twój tydzień')
     el(tydz,'strong','Kalendarz')
     el(tydz,'span',' · wybierz dzień')
   }else{
     el(tydz,'small','Ten tydzień · bieganie')
     el(tydz,'strong',km(m))
     if(a.cel){
       el(tydz,'span',' z '+km(a.cel))
       const pr=el(tydz,'progress');pr.max=a.cel;pr.value=Math.min(m,a.cel);pr.setAttribute('aria-label','Cel tygodniowy')
     }else el(tydz,'span',' · otwórz kalendarz')
   }
   if(lacznie&&(!ruch||grupy.length>1)){
     const pas=el(tydz,'span','','dr-czas')
     for(const [typ,g] of grupy){
       const wiersz=el(pas,'span')
       const nazwa=({bieg:'Bieg',rower:'Rower',sila:'Siła',inne:'Inny ruch'})[typ]??'Inny ruch'
       el(wiersz,'span',nazwa)
       const pr=el(wiersz,'meter')
       pr.max=lacznie;pr.value=g.czas;pr.setAttribute('aria-label',nazwa+' · udział w czasie ruchu')
       pr.setAttribute('aria-valuetext',czas(g.czas))
       el(wiersz,'span',czas(g.czas))
     }
   }
   if(!poczatek&&celKm)widok.append(celKm)
   const dol=el(widok,'div','','pf-row')
   const ostatnie=el(grid,'div','','pf-ostatnie pf-last')
   const karta=(x,od=0)=>{
     const b=btn(ostatnie,'',()=>{
       root.pf.doWpisu={id:x.dostawca+'/'+x.id,analiza:true,strona:od}
       return idz(HIST)
     })
     el(b,'small',x.grupa==='bieg'?'Ostatni bieg':'Ostatni trening')
     el(b,'span',dzienPl(x.dzien))
     el(b,'b',[x.rodzaj||x.nazwa||x.grupa,x.metry?km(x.metry):'',x.czas?czas(x.czas):''].filter(Boolean).join(' · ')+' →')
   }
   if(w){
     karta(w)
     if(w.grupa!=='bieg'){
       // Starsze strony pobieramy dopiero na żądanie.
       const bieg=tr.wpisy.find(x=>x.grupa==='bieg')
       if(bieg)karta(bieg)
       else if(tr.dalej){
         const status=el(ostatnie,'output')
         status.setAttribute('aria-live','polite')
         let trwa=false,przerwij=false
         const szukaj=btn(ostatnie,'Ostatni bieg',async()=>{
           if(trwa)return
           trwa=true
           przerwij=false
           szukaj.disabled=true
           anuluj.disabled=false
           anuluj.hidden=false
           status.textContent='Szukam biegu…'
           const stop=()=>przerwij||ekran.zycie.aborted||!ostatnie.isConnected
           try{
             const znaleziony=await znajdzBieg(tr,od=>api('treningi',{od}),stop,
               ile=>{status.textContent='Sprawdzam starsze treningi · '+ile+' z '+tr.ile})
             if(stop())return
             if(znaleziony){
               const {wpis:x,od}=znaleziony
               root.pf.doWpisu={id:x.dostawca+'/'+x.id,analiza:true,strona:od}
               return await idz(HIST)
             }
             status.textContent='Brak biegów w dzienniku'
             szukaj.hidden=true
           }catch{
             if(!stop())status.textContent='Nie udało się sprawdzić historii. Spróbuj ponownie.'
           }finally{
             trwa=false
             anuluj.hidden=true
             szukaj.disabled=false
           }
         })
         const anuluj=btn(ostatnie,'Przerwij szukanie',()=>{
           przerwij=true
           status.textContent='Przerwano szukanie.'
           anuluj.disabled=true
         })
         anuluj.hidden=true
       }else el(ostatnie,'span','W dzienniku nie ma jeszcze biegów.')
     }
   }else if(!poczatek)btn(dol,'Zobacz kalendarz',()=>idz(PLAN))
   if(a.maTrenera&&!t.sam&&trasy.includes('Wiadomości'))btn(ostatnie,'Napisz do trenera',async()=>{
     await idz('Wiadomości')
     if(stan()==='Wiadomości')root.querySelector('textarea[maxlength="1000"]')?.focus()
   })
   if(w)grid.append(jutroBtn)
   if(!ostatnie.childElementCount)ostatnie.remove()
   else if(!w)ostatnie.classList.remove('pf-last')
   if(wynik&&w?.dzien===dzien&&w.grupa==='bieg')btn(dol,'Udostępnij znajomym',()=>{root.pf.udostepnij=true;idz(LUDZIE)})
   for(const [ile,nazwa,cel] of [[(info?.nowe||0)+(info?.znajomi||0)+(info?.odpowiedzi||0),'Wiadomości','Wiadomości'],[info?.spolecznosc,'Powiadomienia','Powiadomienia'],[info?.podTreningami,'Odpowiedzi pod treningami',HIST]])if(ile)btn(dol,nazwa+' · '+ile,()=>idz(cel))
   const zawod=st.starty.find(x=>x.dzien>dzien&&['plan','zapisany'].includes(x.stan))
   if(zawod)btn(dol,zawod.nazwa+' · '+dzienPl(zawod.dzien),()=>idz('Starty'))
   // Tylko bieżąca, autoryzowana strona. Licznik nie ujawnia autora reakcji.
   void api('heritage',{typ:'strona',lista:'wpisy',po:null,szukaj:''}).then(r=>{
     if(!dol.isConnected||signal.aborted)return
     const x=r.wpisy.find(w=>w.autor===r.kto&&!w.ukryty&&w.brawa)
     if(x)btn(dol,'Brawa za wpis · '+x.brawa,()=>{root.pf.wpis=x.id;idz(LUDZIE)})
   }).catch(()=>{})
   const szybkie=el(widok,'div','','pf-links')
   btn(gora,'Dodaj aktywność',()=>dodaj(),'pf-add-link')
   if(wynik)btn(szybkie,'Historia treningów',()=>idz(HIST))
   const przeniesiony=inne.find(x=>x.przesunieto)
   if(przeniesiony)el(hero,'small','Przesunięty z '+dzienPl(przeniesiony.przesunieto))
   if(w)btn(szybkie,'Jak się czuję?',()=>{root.pf.doWpisu={id:w.dostawca+'/'+w.id,ocen:true};return idz(HIST)})
   if(n!=='Pomoc i bezpieczeństwo')btn(szybkie,'Pomoc i bezpieczeństwo',()=>idz('Pomoc i bezpieczeństwo'))
   if(!poczatek)btn(szybkie,'Forma i analiza',()=>idz('Forma i analiza'),'pf-forma')
   if((zTelefonu||bieganie)&&n!=='Pomoc i bezpieczeństwo'){
     const plan=akcja==='Otwórz trening'
     const pomiar=btn(plan||bieganie?przyciski:szybkie,bieganie?'Zacznij bieg':'Pomiar biegu na Androidzie',bieganie?zacznijBieg:()=>location.assign('/genesis#telefon'),'pf-pomiar')
     if(plan||bieganie){
       const opis=el(hero,bieganie?'p':'small',bieganie?'Otworzy się aplikacja BiegaMy Bieg':'Start w aplikacji BiegaMy Bieg · zobacz jak','pf-instrukcja')
       opis.id='start-telefon'
       pomiar.setAttribute('aria-describedby',opis.id)
     }
   }
   if(naSerwerze&&!zTelefonu&&!bieganie&&n!=='Pomoc i bezpieczeństwo'){
     const pomiar=rozwin(hero,'Jak rozpocząć bieg?')
     pomiar.classList.add('pf-start-biegu')
     el(pomiar,'p','One w przeglądarce nie mierzy trasy. Włącz pomiar na zegarku lub w aplikacji do biegania. Po powrocie wczytaj plik albo dodaj wynik ręcznie.')
     btn(pomiar,'Wczytaj trening',async()=>{
       await idz(HIST)
       const pole=root.querySelector('.samodzielny-gpx')
       if(pole){pole.open=true;cel(pole)}
     })
     btn(pomiar,'Pomiar na telefonie z Androidem',()=>location.assign('/genesis#telefon'))
   }
   // Sen i tętno spoczynkowe przychodzą z zegarka. W domu i na prywatnym serwerze zegarek się nie łączy, więc skrót prowadziłby donikąd.
   if(!poczatek&&!document.documentElement.hasAttribute('data-dom')){
     const skroty=el(grid,'div','','pf-po-biegu')
     btn(skroty,'Regeneracja · sen i tętno',async()=>{
       await idz('Forma i analiza')
       const dane=root.querySelector('[data-regeneracja]')
       if(dane)cel(dane.previousElementSibling??dane)
     })
   }
   // W domu nie ma wspólnych akcji ani ich licznika.
   if(trasy.includes('Miasto Dobra'))btn(szybkie,'Miasto Dobra',()=>idz('Miasto Dobra'))
   skrotWorld(szybkie)
 }
 const kto=await wlasciciel(k).catch(()=>null)
 if(signal.aborted)return
 const punkt=powrotDoSekcji(kto)
 const powrot=punkt&&sekcje[punkt.nr]
 // Odświeżenie w trakcie powrotu zapisuje miejsce, do którego strona wraca, a nie ekran startowy.
 let wraca=powrot?punkt:null
 addEventListener('pointerdown',()=>{wraca=null},{once:true,capture:true,signal})
 const zachowajMiejsce=trwale=>{
   try{
     if(!trwale)sessionStorage.removeItem(kluczSekcji)
     if(!prywatne())localStorage.removeItem(kluczSekcji)
     if(!kto||!wraca&&(root.inert||root.querySelector('dialog[open]')))return
     const miejsce=wraca??pozycjaWidoku(root,stan())
     if(miejsce.nr<0)return
     if(!trwale)sessionStorage.setItem(kluczSekcji,JSON.stringify({...miejsce,kto,czas:Date.now()}))
     if(prywatne())localStorage.setItem(kluczSekcji,JSON.stringify({...naUrzadzenie(miejsce),kto,czas:Date.now()}))
   }catch{}
 }
 addEventListener('beforeunload',()=>zachowajMiejsce(false),{capture:true,signal})
 // Telefon zamyka aplikację bez ostrzeżenia. Ostatnia pewna chwila to schowanie jej z ekranu.
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')zachowajMiejsce(true)},{capture:true,signal})
 // Odświeżenie strony zachowuje historię karty: numer kroku zostaje, więc „Wróć” nadal ma dokąd prowadzić.
 tu={pf:doJa?'Ja':DOM,klucz:crypto.randomUUID(),nr:history.state?.pf&&Number.isInteger(history.state.nr)?history.state.nr:0}
 await root.pf.dom(doJa?'Ja':DOM)
 history.replaceState(tu,'')
 if(powrot)await sprawdzenieSzkicu
 if(!doJa&&!signal.aborted&&stan()===DOM&&trasy.includes(powrot)&&!root.querySelector('.pf-odzysk,.pf-niedokonczony,dialog[open]')){
   if(powrot===HIST)root.pf.doWpisu={id:punkt.id,ocen:punkt.ocen===true,analiza:punkt.analiza===true,strona:Number.isSafeInteger(punkt.strona)?punkt.strona:0}
   if(powrot===LUDZIE||powrot==='Profil')await sekcja(powrot,null,null,false,null,punkt.filtr)
   else if(powrot!==DOM)await wejdz(powrot,powrot===PLAN?punkt.dzien:undefined)
   if(!signal.aborted&&stan()===powrot){
     tu={...tu,pf:powrot}
     history.replaceState(tu,'')
     ustawWidok(root,powrot,punkt)
   }
 }
 wraca=null

}
export function zakladki(root,typ){
 if(!root.pf)return
 const w=el(root,'div','','pf-links')
 const grupa=[...Object.values(trening),'Starty','Kalendarz','Historia','Porównywarka','Siła'].includes(typ)?trening:
 ludzie.includes(typ)||typ==='Profil'?{'Aktualności':LUDZIE,'Znajomi':'Profil','Wiadomości':'Wiadomości','Powiadomienia':'Powiadomienia','Miasto Dobra':'Miasto Dobra'}:null
 if(grupa){
   for(const [n,t] of Object.entries(grupa)){
     if(!root.pf.trasy.includes(t))continue
     const b=btn(w,n,()=>root.pf.idz(t))
     if(typ===PLAN)b.dataset.plan=t===HIST?'historia':t==='Forma i analiza'?'analiza':'pelny'
     if(t===typ)b.setAttribute('aria-current','page')
   }
   if(typ==='Starty'){
     btn(w,'Medale i odznaki',()=>root.pf.idz('Odznaki'))
     btn(w,'Kronika',()=>root.pf.idz('Kronika'))
   }
   if(typ==='Cele')btn(w,'Moje starty',()=>root.pf.idz('Starty'))
   if(typ===HIST)btn(w,'Dodaj aktywność',()=>root.pf.dodaj())
   if(typ===HIST)btn(w,'Udostępnij trening',()=>{root.pf.udostepnij=true;root.pf.idz(LUDZIE)})
   if(typ==='Profil')btn(w,'Prywatność',()=>{
     const d=root.querySelector('[data-ustawienia-profilu]')
     if(!d)return
     const panel=d.closest('details')
     if(panel)panel.open=true
     cel(d)
   })
   if(typ==='Miasto Dobra'){
     btn(w,'Dziennik treningów',()=>root.pf.idz(HIST))
     btn(w,'Medale i odznaki',()=>root.pf.idz('Odznaki'))
   }
   if(typ===LUDZIE){
     btn(w,'Wyzwania',()=>root.pf.idz('Wyzwania'))
     btn(w,'Dziennik treningów',()=>root.pf.idz(HIST))
   }
   if(typ===PLAN){
     btn(w,'Dodaj aktywność',()=>root.pf.dodaj(root.querySelector('[data-dzien]:not([hidden])')?.dataset.dzien)).dataset.dodajDzien=''
     btn(w,'Wydarzenia',()=>root.pf.idz('Kalendarz')).dataset.plan='pelny'
   }
 }else if(typ===CHAT){
   btn(w,'Otwórz kalendarz',()=>root.pf.idz(PLAN))
   btn(w,'Dziennik treningów',()=>root.pf.idz(HIST))
 }
 else if(typ==='Odznaki'){
   btn(w,'Kronika',()=>root.pf.idz('Kronika'))
   btn(w,'Cele',()=>root.pf.idz('Cele'))
   btn(w,'Dziennik treningów',()=>root.pf.idz(HIST))
 }else w.remove()
}


// Nawigacja po datach cywilnych. Dodanie do północy UTC nie zależy od długości doby w Polsce.
export function przesunDate(dzien,ile){
 const data=new Date(dzien+'T00:00:00Z')
 data.setUTCDate(data.getUTCDate()+ile)
 return data.toISOString().slice(0,10)
}

function uproscPlan(ekran,idz){
 const spis=ekran.querySelector('.pf-selected'),linki=ekran.querySelector('.pf-links')
 if(!spis||!linki)return
 const dzien=()=>spis.querySelector('[data-dzien]:not([hidden])')
 const pas=()=>[...spis.querySelectorAll('.sig-dni button')]
 if(!dzien()||pas().length!==7)return
 // Pełny edytor zachowuje oryginalne elementy i ich stan. Nie rozpoznajemy akcji po napisach.
 const panel=el(ekran,'div','','pf-daty')
 linki.after(panel)
 // Wstrzymanie, ból i sprzeczny dzień mają stać przed listą dni, a nie pod nią.
 const uwagi=ekran.querySelector('[data-uwagi]')
 if(uwagi)linki.after(uwagi)
 // Cały tydzień naraz, tak jak w pierwszym BiegaMy: co, ile i czy zrobione. Dotknięcie otwiera dzień pod listą.
 const dni=el(panel,'div','','pf-tygodnie')
 const tydzien=el(panel,'ol','','pf-tydzien')
 tydzien.setAttribute('aria-label','Plan tygodnia')
 function lista(){
   const wierszeDni=[...spis.querySelectorAll('[data-dzien]')]
   tydzien.replaceChildren()
   for(const [i,b] of pas().entries()){
     const [data,...reszta]=b.getAttribute('aria-label').split(' · '),[skrot,nr]=data.split(' ')
     const calosc=reszta.join(' · '),stan=/(?:, )?(w planie|zrobion\p{L}*|wykonan\p{L}*|częściowo|pominięt\p{L}*|niewykonan\p{L}*|bez planu)\.?$/iu.exec(calosc)
     const tresc=(stan?calosc.slice(0,stan.index):calosc).replace(/[.,\s]+$/,'')
     const w=el(el(tydzien,'li'),'button')
     w.type='button'
     w.dataset.dzienTygodnia=wierszeDni[i]?.dataset.dzien??''
     w.setAttribute('aria-description',data)
     w.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')==='true'))
     if(wierszeDni[i]?.hasAttribute('data-dzis'))w.setAttribute('aria-current','date')
     const kiedy=el(w,'span','','pf-kiedy')
     el(kiedy,'b',skrot);el(kiedy,'span',nr)
     // Najpierw to, po co się tu zagląda: rodzaj i ile. Szczegóły w jednej linii pod spodem, całość po dotknięciu.
     const [rodzaj,ile,...opis]=tresc.split(' · '),co=el(w,'span','','pf-co')
     el(co,'b',tresc?[rodzaj,ile].filter(Boolean).join(' · '):'Wolne')
     if(opis.length)el(co,'span',opis.join(' · '))
     if(!tresc)w.dataset.wolne=''
     const s=stan?.[1].toLowerCase()??''
     const napis=!tresc||s==='bez planu'?'':/^(?:zrobion|wykonan)/.test(s)?'✓ zrobione':s==='w planie'?'':s
     if(napis)el(w,'small',napis).dataset.stan=/^✓/.test(napis)?'tak':'nie'
     if(s==='w planie'||s==='bez planu')w.setAttribute('aria-description',data+' · '+s)
     w.onclick=()=>{
       pas()[i]?.click()
       for(const x of tydzien.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===w))
       dzien()?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
     }
   }
 }
 const skok=ile=>{
   const cel=ile?przesunDate(dzien().dataset.dzien,ile):undefined
   return idz(PLAN,cel)
 }
 btn(dni,'Poprzedni tydzień',()=>skok(-7))
 btn(dni,'Dziś',()=>skok(0))
 btn(dni,'Następny tydzień',()=>skok(7))
 const opis=el(panel,'small','W „Więcej” znajdziesz edycję dnia, kalendarz i raporty.')
 opis.id='pf-opis-planu'
 const skroty=el(ekran,'div','','pf-przejscia')
 panel.after(skroty)
 btn(skroty,'Przejdź do wybranego dnia',()=>cel(dzien()))
 const raport=ekran.querySelector('section.zapis')
 if(raport)btn(skroty,'Przejdź do raportu',()=>cel(raport))
 const wiecej=btn(linki,'Więcej',()=>rozwin(wiecej.getAttribute('aria-expanded')!=='true'))
 wiecej.setAttribute('aria-describedby',opis.id)
 function rozwin(tak){
   if(!tak){
     lista()
     for(const blok of ekran.children){
       if(blok.matches('section.zapis,details.reczny')||blok.querySelector('.s4-kontakt')||
         blok.matches('.wiersz')&&blok.querySelector('h2'))blok.dataset.plan='pelny'
     }
     for(const blok of spis.children){
       if(blok.matches('.sig-dni,.ds-miesiac,button'))blok.dataset.plan='pelny'
     }
     for(const b of spis.querySelectorAll('[data-dzien] button')){
       if(!b.closest('details'))b.dataset.plan='pelny'
     }
   }
   ekran.classList.toggle('pf-skrot',!tak)
   skroty.classList.toggle('pf-links',tak)
   skroty.hidden=!tak
   panel.hidden=tak
   wiecej.setAttribute('aria-expanded',String(tak))
   wiecej.textContent=tak?'Mniej':'Więcej'
 }
 ekran.addEventListener('keydown',e=>{
   if(!panel.hidden||e.key!=='Escape'||e.defaultPrevented||e.target.closest('dialog,select,input,textarea'))return
   rozwin(false)
   wiecej.focus()
 })
 rozwin(false)
}

// Jedno żądanie naraz. Nie pobieramy kolejnych stron po zmianie ekranu.
export async function znajdzBieg(pierwsza,pobierz,stop,postep){
 let strona=pierwsza
 for(;;){
   if(stop())return
   const wpis=strona.wpisy.find(w=>w.grupa==='bieg')
   if(wpis)return {wpis,od:strona.od}
   const od=strona.dalej
   if(od==null)return
   if(!Number.isSafeInteger(od)||od<=strona.od||od>=pierwsza.ile)throw Error('Zmiana strony')
   postep(od)
   strona=await pobierz(od)
   if(strona.od!==od||strona.ile!==pierwsza.ile)throw Error('Zmiana dziennika')
 }
}
