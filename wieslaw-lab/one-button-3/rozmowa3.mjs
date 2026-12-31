// Strona ONE BUTTON III: jak w II łączy sterownik z uchem, ustami i serwerem. Dochodzi diagnostyka źródła odpowiedzi, milczenie jako odpowiedź,
// konto pamiętane po odświeżeniu i stan ochrony widoczny od razu. Sama niczego nie rozstrzyga o bezpieczeństwie.
import {rozmowaGlosowa,STANY,TRYBY} from './sterownik.mjs'
import {lacze} from './lacze.mjs'
const el=id=>document.getElementById(id),meta=n=>document.querySelector('[name='+n+']').content
const PROBA=meta('proba')==='tak'
// Operacja IX: reguły lokalne w karcie. Ładowane tylko wtedy, gdy serwer włączył ochronę IX; bez niej strona działa jak dotąd.
const karta=document.querySelector('[name=ochrona9]')?(await import('/kod/wieslaw-lab/ochrona-9/lokalne.mjs')).ochronaKarty:null
const {ucho,usta}=PROBA?await import('./proba.mjs'):{ucho:(await import('./ucho-chrome.mjs')).uchoChrome(),usta:(await import('./usta-chrome.mjs')).ustaChrome()}
const zegar={teraz:()=>performance.now(),sciana:()=>Date.now(),za:(ms,fn)=>{const id=setTimeout(fn,ms);return()=>clearTimeout(id)}}
const konto=el('konto'),zgoda=el('zgoda'),lista=el('lista')
// Konto próbne przeżywa odświeżenie strony (ustalenie Astry II). W One konto pochodzi z uprawnionej sesji, nie z tego pola.
try{const k=sessionStorage.getItem('wieslaw-konto');if(['filip','kasia'].includes(k))konto.value=k}catch{}
el('pamiec').href='/pamiec.html#'+konto.value
const POWODY={
  lektor:'Odczyt przerwany. Sprawdź słuchawki i uruchom rozmowę ponownie.',
  sprawdzam:'Sprawdzam mikrofon…',odmowa:'Mikrofon jest zablokowany. Zezwól tej stronie na mikrofon albo napisz.',mikrofon:'Straciłem mikrofon. Sprawdź urządzenie i kliknij, żeby wrócić do rozmowy.',
  'pakiet-do-pobrania':'Chrome nie ma jeszcze pakietu mowy polskiej. Zainstaluj go w ustawieniach głosu albo napisz.','pakiet-pobierany':'Chrome pobiera pakiet mowy polskiej. Spróbuj za chwilę albo napisz.',
  pakiet:'Ten Chrome nie rozpoznaje polskiej mowy lokalnie. Możesz pisać.','brak-rozpoznawania':'Ta przeglądarka nie ma lokalnego rozpoznawania mowy. Możesz pisać.',
  bezczynnosc:'Długo było cicho, więc wyłączyłem mikrofon. Kliknij, żeby rozmawiać dalej.',halas:'Słabo Cię słyszę. Spróbuj w cichszym miejscu albo napisz.',
  ochrona:'Ochrona jest aktywna. Trening czeka. W razie zagrożenia dzwoń pod 112. Gdy sprawa będzie wyjaśniona, potwierdź to przyciskiem poniżej.',stop:'STOP. Rozmowa wstrzymana.',uzytkownik:'Mikrofon wyłączony.',glos:'Mikrofon wyłączony.',
  uniewazniona:'Ta odpowiedź została unieważniona i przepadła. Mikrofon wyłączony. Kliknij, żeby wrócić do rozmowy.',zgoda:'Zgoda cofnięta. Czekająca odpowiedź przepadła. Mikrofon wyłączony.',
  uspienie:'Urządzenie było uśpione. Mikrofon wyłączony. Kliknij, żeby wrócić do rozmowy.',
  polaczenie:'Brak połączenia z serwerem rozmowy. Mikrofon wyłączony. Po powrocie sieci nic nie ruszy samo.',
  'inna-karta':'Wiesław słucha już w innej karcie tej przeglądarki. Zakończ rozmowę tam albo pisz tutaj.',tryb:'Zmieniono sposób rozmowy. Mikrofon wyłączony.',
  'limit-sesji':'Sesja trwała długo, więc ją zakończyłem. Mikrofon wyłączony.','zmiana-konta':'Zmieniono konto. Mikrofon wyłączony.','karta-ukryta':'Karta była w tle. Mikrofon wyłączony.'
}
// Każde żądanie niesie konto i zgodę z chwili wysłania; wynik unieważnionej tury nie trafia na ekran ani do lektora (lacze.mjs).
const l=lacze({token:meta('lab'),konto:konto.value,naStan:(st,k)=>{if(k===konto.value)pokazStanSerwera(st)},
  lokalnie:karta,naOchrone:o=>s.ochrona(o),
  naLacze:z=>{if(z.odczyt)pokazOdczyt(z.odczyt);if(z.zgoda==='cofnieta'){zgoda.checked=el('zgodaOchrony').checked=false}if(z.stop==='potwierdzony'){const p=el('potwierdzenieStop');p.hidden=false;p.textContent='Serwer potwierdził zaległy STOP.'}}})
const serwer=(action,dane)=>l.wyslij(action,dane)
function pokazStanSerwera(s){
  document.body.dataset.ochrona=s.held?'tak':'nie'
  el('ochrona').hidden=!s.held
  if(s.ochrona)pokazPoziom(s.ochrona);if(s.koszty)el('koszty9').textContent='Rozmowa '+s.koszty.rozmowaUSD.toFixed(6)+' USD • ochrona '+s.koszty.ochronaUSD.toFixed(6)+' USD'
  pokazWyjasnienie(s)
  el('tryb').textContent='Tryb: '+s.mode+' • '+(s.held?'aktywna ochrona':zgoda.checked?'model dozwolony':'tylko lokalnie')
  el('koszt').textContent='Koszt tej rozmowy '+s.spent.toFixed(6)+' USD • konto z rezerwami '+s.reserved.toFixed(6)+' USD'
}
// Dokładny poziom z meldunku (kontrakt wieslaw-ochrona-v1). Widok niczego nie czyta z treści zdań.
function pokazPoziom(m){
  document.body.dataset.poziom=m.poziom??'brak'
  if(m.ekran){el('ochrona').hidden=false;el('ochrona').textContent=(m.aktywna?'Ochrona jest aktywna. ':'')+m.ekran}
}
const OPIS_ODCZYTU={gotowy:'Drugie sprawdzenie zakończone. To nie jest ocena lekarza.','brak-zgody':'Bez zgody na drugie sprawdzenie działają reguły na tym komputerze.',offline:'Brak sieci: działają reguły na tym komputerze.',budzet:'Budżet ochrony wyczerpany: działają reguły na tym komputerze.','limit-osoby':'Dzienny limit sprawdzeń wyczerpany: działają reguły na tym komputerze.',czas:'Drugie sprawdzenie nie zdążyło: działają reguły na tym komputerze.',awaria:'Drugie sprawdzenie nie działa: działają reguły na tym komputerze.',przerwa:'Drugie sprawdzenie ma przerwę po awariach: działają reguły na tym komputerze.'}
function pokazOdczyt(o){el('odczyt9').textContent=o.stan==='w-toku'?'Drugie sprawdzenie trwa…':OPIS_ODCZYTU[o.powod??o.stan]??''}
// Zamknięcie alarmu: tylko z ekranu, dwoma świadomymi kliknięciami, pełnym zdaniem i dla alarmu o tym numerze. Głos i tekst rozmowy tu nie sięgają.
let alarmNr=null
function pokazWyjasnienie(s){
  const w=s.explain,pudlo=el('wyjasnij')
  pudlo.hidden=!w
  if(!w){alarmNr=null;el('potwierdzenie').hidden=true;if(s.held)el('podpowiedz').textContent='Ochrona jest aktywna i nie da się jej teraz sprawdzić. Trening czeka. W razie zagrożenia dzwoń pod 112.';return}
  if(w.nr===alarmNr)return
  alarmNr=w.nr
  el('wyjasnione').textContent=w.przycisk;el('potwierdzenie').hidden=true;el('pytanieAlarmu').textContent=w.pytanie
  el('opcje').replaceChildren(...w.opcje.map(o=>{
    const b=document.createElement('button');b.type='button';b.textContent=o.tekst
    b.onclick=async()=>{
      for(const x of el('opcje').children)x.disabled=true
      try{
        const odp=await serwer('resolve',{nr:w.nr,powod:o.powod,potwierdzam:true})
        if(odp.tresc)wpis({kto:'wieslaw',tekst:odp.tresc,zrodlo:'lokalna'})
        if(odp.zamkniete)el('podpowiedz').textContent='Sprawa zamknięta. Kliknij, żeby wrócić do rozmowy.'
      }catch(e){
        el('podpowiedz').textContent=e.status===409?'W międzyczasie coś się zmieniło. Przeczytaj pytanie jeszcze raz.':'Nie udało się tego zapisać. Trening dalej czeka.'
        alarmNr=null;serwer('state').catch(()=>{})
      }
      for(const x of el('opcje').children)x.disabled=false
    }
    return b
  }))
}
el('wyjasnione').onclick=()=>{s.zakoncz('uzytkownik');el('potwierdzenie').hidden=!el('potwierdzenie').hidden}
el('nieteraz').onclick=()=>{el('potwierdzenie').hidden=true}
function wpis(z){
  const a=document.createElement('article'),m=document.createElement('small')
  a.className=z.kto==='ty'?'ty':'on';m.textContent=z.kto==='ty'?'Ty'+(z.niepewny?' • niepewny zapis':''):'Wiesław'+(z.zrodlo?' • '+z.zrodlo:'')
  a.append(m,z.tekst);lista.append(a);lista.scrollTop=lista.scrollHeight
  if(z.kto==='ty'){el('pytanie').textContent=z.tekst;return}
  if(z.cisza||!z.tekst){a.lastChild.remove?.();a.append(z.przepadla?'(ta odpowiedź przepadła)':'(milczy)')}
  el('odpowiedz').textContent=z.przepadla?'(ta odpowiedź została unieważniona i przepadła)':z.cisza||!z.tekst?'(Wiesław milczy)':z.tekst
  skad(z.diag);if(z.meldunek)pokazPoziom(z.meldunek)
  // Kontrakt z Astrą II: ton żartu dla mimiki bierze się z rozpoznanej intencji, nie z analizy tekstu.
  document.body.dataset.ton=z.diag?.zamiar==='zart'?'zart':'zwykly'
  const d=el('dodatki');d.replaceChildren()
  if(z.zrodloDanych){const s=document.createElement('small');s.textContent='Źródło: '+z.zrodloDanych;d.append(s)}
  if(z.raport){const p=document.createElement('pre');p.textContent=JSON.stringify(z.raport,null,2);d.append(p)}
  // Przekazanie propozycji zatwierdza się wyłącznie przyciskiem, nigdy głosem.
  if(z.propozycja){const b=document.createElement('button');b.textContent='Zatwierdź przekazanie';b.onclick=async()=>{b.disabled=true;try{const o=await serwer('confirm',{id:z.propozycja});if(o.text)wpis({kto:'wieslaw',tekst:o.text,zrodlo:o.source})}catch{}};d.append(b)}
}
const NAZWY={zrodlo:'Źródło',powod:'Dlaczego',pamiec:'Użyta pamięć',kontekst:'Kontekst dla modelu',tokeny:'Tokeny',kosztUSD:'Koszt',czasMs:'Czas',tryby:'Tryb rozmowy',styl:'Poprawki stylu',odrzucenie:'Odrzucono, bo',zmianyPamieci:'Zmiany w pamięci'}
function skad(d){
  const dl=el('zrodlo');dl.replaceChildren()
  if(!d)return
  const w={zrodlo:d.zrodlo,powod:d.powod,
    pamiec:d.pamiec?.length?d.pamiec.map(x=>x.rodzaj+(x.zrodlo?' ('+x.zrodlo+')':'')+': '+x.skrot).join(' • '):'nie użyto',
    kontekst:d.kontekst?d.kontekst.wymian+' wcześniejszych wymian, '+d.kontekst.wspomnien+' wspomnień, '+(d.kontekst.daneOne?'z danymi One':'bez danych One')+', '+d.kontekst.znakow+' znaków':null,
    tokeny:d.tokeny?d.tokeny.wejscie+' wejście, '+d.tokeny.wyjscie+' wyjście'+(d.tokeny.szacunek?' (szacunek)':''):null,
    kosztUSD:d.kosztUSD?d.kosztUSD.toFixed(6)+' USD':'0 USD',czasMs:d.czasMs!=null?d.czasMs+' ms':null,
    tryby:d.tryby?.length?d.tryby.join(', '):null,styl:d.styl?.length?d.styl.join(', '):null,odrzucenie:d.odrzucenie??null,
    zmianyPamieci:d.zmianyPamieci?.length?d.zmianyPamieci.map(x=>x.co+' ('+x.rodzaj+')').join(', '):null}
  for(const [k,v] of Object.entries(w))if(v){const t=document.createElement('dt'),o=document.createElement('dd');t.textContent=NAZWY[k];o.textContent=v;dl.append(t,o)}
}
// Wyłącznie próba słuchawkowa. Checkbox nie potwierdza sprzętowego AEC.
const s=rozmowaGlosowa({ucho,usta,zegar,lokalnie:karta?t=>karta(konto.value,t):null,ustawienia:{przerywanieGlosem:true},
  pytaj:async(text,o)=>{const r=await l.pytaj(text,{voice:!o.pisane,detail:o.rozwin,brief:o.krotko});if(r.odczyt)pokazOdczyt(r.odczyt);return r},
  anuluj:()=>l.przerwij(),
  stopTreningu:async()=>{const o=await l.stop();const p=el('potwierdzenieStop');p.hidden=false;p.textContent=o?.text??'STOP. Brak potwierdzenia zatrzymania treningu.';return o},
  naStan(x){
    document.body.dataset.stan=x.stan
    el('stan').textContent=x.powod==='sprawdzam'?POWODY.sprawdzam:STANY[x.stan]
    el('mikrofon').hidden=!x.sluchanie
    el('rozmowa').textContent=['gotowy','zakonczona'].includes(x.stan)?'Porozmawiaj z Wiesławem':x.stan==='wstrzymana'?'Wróć do rozmowy':'Zakończ rozmowę'
    el('przerwij').hidden=!['odpowiadam','przetwarzam'].includes(x.stan)&&!x.mowienie
    document.body.dataset.tryb=x.tryb
    el('rozmowa').hidden=x.tryb!=='rozmowa'
    el('podpowiedz').textContent=['wstrzymana','zakonczona'].includes(x.stan)?POWODY[x.powod]??'':x.stan==='slucham'&&x.powod!=='sprawdzam'?'Mów swobodnie. Sam wyczuję, kiedy skończysz.':x.stan==='czekam'?'Jestem. Mów, kiedy chcesz.':''
    liczniki()
  },
  naZapis:wpis,
  naDiagnoze:()=>pokazDziennik(),
  naZdarzenie(z){
    if(z.rodzaj==='slysze')el('pytanie').textContent=z.tekst+' …'
    else if(z.rodzaj==='ekran'){el('historia').open=true;el('historia').scrollIntoView({block:'nearest'})}
    else if(z.rodzaj==='bez-lektora')el('podpowiedz').textContent='Brak lokalnego polskiego głosu. Odpowiedź jest na ekranie.'
    else if(z.tekst)el('podpowiedz').textContent=z.tekst
  }
})
function liczniki(){const l=s.licznik();el('liczniki').textContent='Wysłane wypowiedzi '+l.wyslane+' • odpowiedzi '+l.odpowiedzi+' • odrzucone spóźnione '+l.odrzuconeSpoznione+' • odsiane echo '+l.echo+' • szum '+l.szum+' • dopytania '+l.dopytania+' • STOP '+l.stop+' (powtórzone w trakcie '+l.stopPowtorzone+')'}
el('rozmowa').onclick=()=>s.kliknij()
el('przerwij').onclick=()=>s.przerwij()
// STOP nie zależy od rozmowy: działa w każdym stanie, także bez sesji i bez sieci (wtedy widać brak potwierdzenia).
el('stop').onclick=()=>s.stop()
el('formularz').onsubmit=e=>{e.preventDefault();const t=el('tekst').value.trim();if(t&&s.napisz(t))el('tekst').value=''}
el('tekst').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();el('formularz').requestSubmit()}}
// Cofnięcie zgody: czekająca tura przepada od razu po obu stronach, mikrofon staje. Odpowiedź, która już wróciła z serwera, nie zostanie pokazana ani przeczytana.
if(karta){el('ochrona9').hidden=false;el('zgodaOchrony').onchange=()=>l.ustawZgodeOchrony(el('zgodaOchrony').checked)}
zgoda.onchange=()=>{if(!zgoda.checked)s.uniewaznij('zgoda');l.ustawZgode(zgoda.checked)}
// Utrata sieci przy rozmowie z modelem: mikrofon staje i nic nie rusza samo po powrocie. Zaległy STOP idzie do serwera jako pierwszy.
window.addEventListener('offline',()=>{if(zgoda.checked)s.uniewaznij('polaczenie')})
window.addEventListener('online',()=>{l.stan().catch(()=>{})})
function utrataTrasy(){
  ucho.ustawEcho?.(false)
  el('sluchawki').checked=false
  s.zakoncz('uzytkownik')
}
el('sluchawki').onchange=()=>{
  if(!el('sluchawki').checked)return utrataTrasy()
  ucho.ustawEcho?.(true)
}
navigator.mediaDevices?.addEventListener?.('devicechange',utrataTrasy)
el('zakoncz').onclick=async()=>{s.zakoncz('uzytkownik');try{await fetch('/memory',{method:'POST',headers:{'content-type':'application/json','x-lab':meta('lab')},body:JSON.stringify({account:konto.value,action:'finish'})});el('podpowiedz').textContent='Rozmowa zamknięta. Jeśli pamięć trwała jest włączona, zostało z niej krótkie wspomnienie.'}catch{}}
el('usun').onclick=async()=>{s.zakoncz('uzytkownik');try{await l.usunRozmowe()}catch{};lista.replaceChildren();el('pytanie').textContent=el('odpowiedz').textContent='—';el('dodatki').replaceChildren()}
konto.onchange=()=>{
  // Najpierw kończy się rozmowa starego konta (przerwanie idzie do NIEGO), dopiero potem łącze przechodzi na nowe.
  utrataTrasy()
  try{sessionStorage.setItem('wieslaw-konto',konto.value)}catch{}
  el('pamiec').href='/pamiec.html#'+konto.value;el('potwierdzenieStop').hidden=true;skad(null)
  zgoda.checked=el('zgodaOchrony').checked=false;el('odczyt9').textContent='';lista.replaceChildren();el('pytanie').textContent=el('odpowiedz').textContent='—';el('dodatki').replaceChildren()
  l.zmienKonto(konto.value)
}
document.onvisibilitychange=()=>{if(document.hidden)utrataTrasy()}
window.onpagehide=()=>s.zakoncz('karta-ukryta')
function glosy(){
  const g=el('glos'),nazwy=usta.glosy?.()??[]
  g.replaceChildren(...nazwy.map(n=>Object.assign(document.createElement('option'),{textContent:n})))
  if(!nazwy.length)g.append(Object.assign(document.createElement('option'),{textContent:'Brak lokalnego głosu PL'}))
  el('mowa').textContent='Lektor: '+(nazwy.length?nazwy.join(', '):'brak')+' • rozpoznawanie: lokalne pl-PL'
}
el('glos').onchange=()=>usta.wybierz?.(el('glos').value)
window.speechSynthesis?.addEventListener('voiceschanged',glosy);glosy()
// Trzy sposoby rozmowy. Wybór zostaje w tej przeglądarce; w trybach pisanych przycisk rozmowy znika i mikrofon nie ma jak ruszyć.
function pokazTryb(){
  const t=s.tryb()
  for(const r of document.querySelectorAll('input[name=tryb]'))r.checked=r.value===t
  document.body.dataset.tryb=t;el('rozmowa').hidden=t!=='rozmowa'
  if(t!=='rozmowa')el('napisz').open=true
  el('podpowiedz').textContent=t==='pisze'?'Piszesz, odpowiedź czytasz na ekranie. Mikrofon i lektor są wyłączone.':t==='pisze-glos'?'Piszesz, a Wiesław odpowiada głosem. Mikrofon jest wyłączony.':''
}
for(const r of document.querySelectorAll('input[name=tryb]'))r.onchange=()=>{if(!r.checked)return;s.ustawTryb(r.value);try{localStorage.setItem('wieslaw-tryb',r.value)}catch{};pokazTryb()}
pokazTryb()
// Test lektora: sam głos, bez mikrofonu i bez rozmowy. Wynik mówi, czy dźwięk ruszył, po jakim czasie i czym się skończył.
const BLEDY_LEKTORA={'brak-zakonczenia':'przeglądarka nie zgłosiła końca odczytu','synthesis-failed':'silnik mowy zgłosił błąd','synthesis-unavailable':'silnik mowy jest niedostępny','audio-busy':'urządzenie dźwiękowe jest zajęte','audio-hardware':'brak urządzenia dźwiękowego','not-allowed':'przeglądarka zablokowała odczyt (kliknij stronę i spróbuj ponownie)','voice-unavailable':'wybrany głos jest niedostępny','language-unavailable':'brak głosu dla języka polskiego',interrupted:'odczyt przerwany',canceled:'odczyt anulowany',start:'nie udało się rozpocząć odczytu'}
el('testLektora').onclick=async()=>{
  const w=el('wynikLektora');w.textContent='Czytam zdanie próbne…'
  const o=await s.testLektora()
  w.textContent=o.wynik==='ok'?'Lektor działa: '+o.glos+'. Dźwięk ruszył po '+o.msDoGlosu+' ms, całość '+o.ms+' ms. Jeśli nic nie było słychać, sprawdź głośność i urządzenie wyjściowe Windows.':
    o.wynik==='brak-glosu'?'Brak lokalnego polskiego głosu. W Windows: Ustawienia, Czas i język, Mowa, dodaj głos polski (Adam albo Paulina), potem uruchom Chrome ponownie.':
    o.wynik==='sesja-trwa'?'Najpierw zakończ rozmowę głosową.':o.wynik==='przerwana'?'Test przerwany.':'Lektor nie zadziałał: '+(BLEDY_LEKTORA[o.kod]??o.kod)+' ('+o.kod+', '+(o.glos??'bez głosu')+').'
}
const KODY_UCHA={available:'gotowe: lokalne rozpoznawanie pl-PL jest dostępne',downloadable:'Chrome może pobrać pakiet mowy polskiej, ale jeszcze go nie ma',downloading:'Chrome pobiera pakiet mowy polskiej',unavailable:'ten Chrome nie rozpoznaje polskiej mowy lokalnie',denied:'mikrofon jest zablokowany dla tej strony','no-api':'ta przeglądarka nie ma rozpoznawania mowy','no-local':'ta przeglądarka nie ma lokalnego rozpoznawania mowy',origin:'rozmowa głosowa działa tylko pod adresem tego komputera'}
el('testUcha').onclick=async()=>{
  const w=el('wynikUcha');w.textContent='Sprawdzam…'
  let d;try{d=await ucho.sprawdz()}catch{d={kod:'unknown'}}
  w.textContent='Rozpoznawanie: '+(KODY_UCHA[d?.kod]??'stan nieznany')+' ('+(d?.kod??'unknown')+'). Mikrofon nie został włączony.'
  pokazDziennik()
}
const NAZWY_FAZ={start:'początek',slychac:'dźwięk ruszył',koniec:'koniec',blad:'BŁĄD',przerwana:'przerwane','brak-glosu':'brak głosu',zamkniete:'zamknięte',zajete:'mikrofon w innej karcie',zmiana:'zmiana'}
function pokazDziennik(){
  const d=s.dziennik()
  el('dziennikMowy').textContent=d.length?d.slice(-40).map(x=>(x.t/1000).toFixed(2).padStart(8)+' s  '+x.co.padEnd(14)+(NAZWY_FAZ[x.faza]??x.faza)+Object.entries(x).filter(([k])=>!['t','co','faza'].includes(k)).map(([k,v])=>'  '+k+'='+v).join('')).join('\n'):'(pusto)'
}
el('kopiujDziennik').onclick=async()=>{
  const naglowek={przegladarka:navigator.userAgent,glosyPL:usta.glosy?.()??[],wybranyGlos:usta.nazwa?.()??null,tryb:s.tryb(),stan:s.stan().stan,powod:s.stan().powod,liczniki:s.licznik()}
  try{await navigator.clipboard.writeText(JSON.stringify({naglowek,dziennik:s.dziennik()},null,1));el('kopiujDziennik').textContent='Skopiowano'}catch{el('kopiujDziennik').textContent='Nie udało się skopiować'}
}
if(PROBA)window.__proba={s,ucho,usta}
l.stan().catch(()=>{el('tryb').textContent='Brak połączenia z serwerem demonstratora.'})
