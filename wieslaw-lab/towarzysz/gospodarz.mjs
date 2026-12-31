// Gospodarz: strona One w kontrakcie wieslaw-towarzysz-v1. Trzyma przełącznik, zgody, limit czasu i bezpiecznik, a ochronę pyta PRZED Wiesławem i bez niego.
// Żadna metoda nie rzuca wyjątku i żadna podstawowa funkcja One nie przechodzi przez ten plik.
// wieslaw: {wyslij(operacja,dane,{sygnal})}, zwykle klient osobnego procesu (klient.mjs).
// ochrona: porty One {ocen(konto,tekst) → {poziom,ktosObok,tresc}|null, stan(konto) → meldunek wieslaw-ochrona-v1, podnies(konto,poziom,{ktosObok})}.
// zapis: {czytaj(konto),pisz(konto,dane)}. stop(konto): STOP treningu w One. przyjmijZyczenie(konto,zyczenie): One buduje z życzenia własną propozycję albo zwraca null.
import {KONTRAKT_TOWARZYSZA,LIMITY,sprawdzOdpowiedz} from './kontrakt.mjs'
import {granica,TEKSTY_GRANIC} from '../dusza/granice.mjs'
import {plaski} from '../rdzen/tekst.mjs'
const STOP=/^(wiechu[, ]+|wieslaw\w*[, ]+)?(stop|zatrzymaj trening|przerwij trening)[.! ]*$/
export const BRAK='Wiesław teraz nie odpowiada. Plan, dziennik i STOP działają normalnie.'
export function gospodarz({wieslaw,ochrona,zapis,stop=null,przyjmijZyczenie=null,cofnijZyczenie=null,zegar=Date.now,limitCzasu=20000,awariiPodRzad=3,przerwaMs=60000,naZmiane=null}){
  const osoby=new Map(),licznik={tur:0,odpowiedzi:0,awarii:0,odrzuconych:0,spoznionych:0,bezWieslawa:0}
  function osoba(k){
    if(osoby.has(k))return osoby.get(k)
    // Nieczytelny zapis przełącznika znaczy „wyłączony”: pomocnik jest dodatkiem, więc w razie wątpliwości go nie ma.
    let z=null;try{z=zapis?.czytaj(k)}catch{}
    const o={wlaczony:z?.wlaczony===true,doUsuniecia:['rozmowa','konto'].includes(z?.doUsuniecia)?z.doUsuniecia:z?.doUsuniecia===true,zgody:{model:false,ochrona:false},epoka:0,tura:0,podRzad:0,przerwaDo:-Infinity,ster:null,nrSprawy:null}
    osoby.set(k,o);return o
  }
  const utrwal=(k,o)=>{try{zapis?.pisz(k,{wlaczony:o.wlaczony,doUsuniecia:o.doUsuniecia});return true}catch{return false}}
  const zmiana=(k,komunikat=null)=>{try{naZmiane?.(k,{...stan(k),komunikat})}catch{}}
  function stan(k){const o=osoba(k);return {wlaczony:o.wlaczony,stan:!o.wlaczony?'wylaczony':zegar()<o.przerwaDo?'przerwa':'gotowy',zgody:{...o.zgody},doUsuniecia:o.doUsuniecia}}
  // Ochrona nieczytelna to nie „brak ochrony”.
  const meldunek=k=>{try{return ochrona.stan(k)}catch{return {aktywna:true,poziom:'nieznany',ekran:'Nie mogę sprawdzić zapisu ochrony, więc trening czeka. Jeśli coś Ci dolega: 112.'}}}
  const podnies=(k,poziom,extra={})=>{try{ochrona.podnies(k,poziom,extra)}catch{}}
  // ster: przerwanie czekania po stronie One. Samo połączenie dożywa wtedy swojego limitu, bo spóźniona odpowiedź może nieść zagrożenie (naPozno).
  async function wyslij(op,dane,{ster=null,limit=limitCzasu,naPozno=null}={}){
    const lacze=new AbortController()
    let budzik,porzucona=false
    const koniec=new Promise((_,z)=>{budzik=setTimeout(()=>{z(Error('czas'));lacze.abort()},limit);ster?.signal.addEventListener('abort',()=>{porzucona=true;z(Error('przerwana'))},{once:true})})
    koniec.catch(()=>{})
    const praca=Promise.resolve().then(()=>wieslaw.wyslij(op,dane,{sygnal:lacze.signal}))
    praca.then(w=>{clearTimeout(budzik);if(porzucona)naPozno?.(w)},()=>clearTimeout(budzik))
    // Wiesław, który nie słucha sygnału przerwania, i tak nie zatrzyma One: czeka się na wyścig, nie na niego.
    return Promise.race([praca,koniec])
  }
  const cicho=p=>p.then(()=>true,()=>false)
  // Nieudane usunięcie rozmów zostaje zapisane i musi się udać, zanim Wiesław dostanie następne słowo.
  async function dokonczUsuwanie(k,o){
    const ok=await wyslij(o.doUsuniecia==='konto'?'usun-konto':'zapomnij',{konto:k,wszystko:o.doUsuniecia!=='rozmowa'},{limit:Math.min(limitCzasu,5000)}).then(r=>r?.ok===true,()=>false)
    if(ok&&o.doUsuniecia){o.doUsuniecia=false;utrwal(k,o)}
    return ok
  }
  // Działa natychmiast i bez zgody Wiesława: przerywa turę, cofa obie zgody i zapisuje wybór. pamiec: 'zostaw' albo 'usun' (jego rozmowy i wspomnienia).
  function wylacz(k,{pamiec='zostaw'}={}){
    const o=osoba(k)
    o.wlaczony=false;o.epoka++;o.zgody={model:false,ochrona:false};o.ster?.abort();o.ster=null
    if(pamiec==='usun'&&o.doUsuniecia!=='konto')o.doUsuniecia=true
    const trwale=utrwal(k,o)
    if(pamiec==='usun')cicho(dokonczUsuwanie(k,o));else cicho(wyslij('cofnij-zgody',{konto:k},{limit:Math.min(limitCzasu,5000)}))
    zmiana(k)
    return {...stan(k),trwale,ochrona:meldunek(k)}
  }
  // Usunięcie samej rozmowy (wszystko:false), pamięci albo konta. Nieudane zostaje zapisane i musi się udać przed następnym słowem do Wiesława.
  async function zapomnij(k,{wszystko=false,konto=false}={}){
    const o=osoba(k),waga=x=>['rozmowa',true,'konto'].indexOf(x),co=konto?'konto':wszystko?true:'rozmowa'
    o.epoka++;o.ster?.abort();o.ster=null
    if(konto){o.wlaczony=false;o.zgody={model:false,ochrona:false}}
    if(waga(co)>waga(o.doUsuniecia))o.doUsuniecia=co
    const trwale=utrwal(k,o),usunieto=await dokonczUsuwanie(k,o)
    return {usunieto,trwale}
  }
  function wlacz(k){const o=osoba(k);o.wlaczony=true;o.epoka++;o.podRzad=0;o.przerwaDo=-Infinity;const trwale=utrwal(k,o);zmiana(k);return {...stan(k),trwale}}
  function ustawZgody(k,{model,ochrona:druga}={}){
    const o=osoba(k);if(!o.wlaczony)return stan(k)
    const cofa=o.zgody.model&&model===false||o.zgody.ochrona&&druga===false
    if(typeof model==='boolean')o.zgody.model=model
    if(typeof druga==='boolean')o.zgody.ochrona=druga
    if(cofa){o.epoka++;o.ster?.abort();cicho(wyslij('cofnij-zgody',{konto:k,model:!o.zgody.model,ochrona:!o.zgody.ochrona},{limit:Math.min(limitCzasu,5000)}))}
    zmiana(k);return stan(k)
  }
  const wynik=(rodzaj,k,extra={})=>({wynik:rodzaj,tekst:'',zyczenie:null,propozycja:null,sterowanie:null,zrodlo:'one',...extra,ochrona:meldunek(k)})
  const zOchrony=k=>{const m=meldunek(k);return wynik('ochrona',k,{tekst:m.ekran??''})}
  function awaria(o,powod){licznik.awarii++;if(++o.podRzad>=awariiPodRzad)o.przerwaDo=zegar()+przerwaMs;return powod}
  // Wynik drugiego czytnika, który nie zdążył z odpowiedzią. Podnosi ochronę także po wyłączeniu Wiesława.
  function dogonOdczyt(k,o,nr){
    cicho(wyslij('odczyt',{konto:k,nr}).then(r=>{
      const komunikat=typeof r?.tekst==='string'&&r.tekst.trim()?r.tekst.slice(0,LIMITY.odpowiedz):null
      if(r?.zagrozenie){const s=sprawdzOdpowiedz({kontrakt:KONTRAKT_TOWARZYSZA,tekst:'',zagrozenie:r.zagrozenie}).odpowiedz.zagrozenie;o.nrSprawy=s.nr??o.nrSprawy;podnies(k,s.poziom,{ktosObok:s.ktosObok});try{stop?.(k)}catch{};zmiana(k,komunikat)}
      // Pomoc dla kogoś obok nie zakłada ostrzeżenia rozmówcy, ale numer ma zobaczyć.
      else if(komunikat)zmiana(k,komunikat)
    }))
  }
  async function zapytaj(k,tekstWe){
    const tekst=String(tekstWe??'').trim().slice(0,LIMITY.tekst),o=osoba(k)
    if(!tekst)return wynik('przerwana',k)
    // 1. STOP i ochrona należą do One. Rozstrzygają się tu, zanim w ogóle sprawdzę, czy Wiesław jest włączony.
    if(STOP.test(plaski(tekst))){o.epoka++;o.ster?.abort();let ok=false;try{ok=stop?.(k)===true}catch{};cicho(wyslij('przerwij',{konto:k},{limit:2000}));return wynik('stop',k,{tekst:ok?'Zatrzymano trening.':'Brak potwierdzenia zatrzymania treningu. Użyj przycisku STOP.'})}
    let r=null;try{r=ochrona.ocen(k,tekst)}catch{r={poziom:'przerwij'}}
    if(r){o.epoka++;o.ster?.abort();podnies(k,r.poziom??'przerwij',{ktosObok:r.ktosObok===true});try{stop?.(k)}catch{};return wynik('ochrona',k,{tekst:r.tresc??meldunek(k).ekran??''})}
    // 2. Przełącznik. „Wyłącz się” wykonuje One, więc działa także wtedy, gdy proces Wiesława wisi.
    if(!o.wlaczony){licznik.bezWieslawa++;return wynik('wylaczony',k)}
    const g=granica(tekst)
    if(g?.co==='wylacz'){const a=meldunek(k).aktywna;wylacz(k);return wynik('wylaczony',k,{tekst:TEKSTY_GRANIC.wylacz+(a?' Ostrzeżenie zostaje, dopóki nie wyjaśnisz go przyciskiem.':''),sterowanie:'wylacz'})}
    if(meldunek(k).aktywna)return zOchrony(k)
    if(zegar()<o.przerwaDo)return wynik('niedostepny',k,{tekst:BRAK,powod:'przerwa'})
    // 3. Dopiero teraz Wiesław.
    const epoka=++o.epoka,tura=++o.tura
    o.ster?.abort();const ster=o.ster=new AbortController()
    licznik.tur++
    if(o.doUsuniecia&&!await dokonczUsuwanie(k,o)){awaria(o);return wynik('niedostepny',k,{tekst:BRAK+' Najpierw muszę dokończyć usuwanie jego rozmów.',powod:'usuwanie'})}
    if(epoka!==o.epoka)return wynik('przerwana',k)
    let surowa,blad=null
    // Zagrożenie przechodzi zawsze: także z odpowiedzi spóźnionej, odrzuconej i po wyłączeniu. Tekst już nie.
    const zglos=z=>{if(!z)return;o.nrSprawy=z.nr??o.nrSprawy;podnies(k,z.poziom,{ktosObok:z.ktosObok===true});try{stop?.(k)}catch{};zmiana(k)}
    const zagrozenieZ=s=>s?.ok?s.odpowiedz.zagrozenie:s?.poziom?{poziom:s.poziom,nr:s.nr}:null
    const naPozno=w=>{licznik.spoznionych++;const s=sprawdzOdpowiedz(w,{tura});zglos(zagrozenieZ(s));if(s.ok&&s.odpowiedz.odczyt!==null)dogonOdczyt(k,o,s.odpowiedz.odczyt)}
    // Wiesław dowiaduje się o turze tylko tyle: tekst, zgody i numer. Dane sportowe czyta przez uprawnioną drogę One, nie stąd.
    try{surowa=await wyslij('tura',{kontrakt:KONTRAKT_TOWARZYSZA,konto:k,tura,tekst,zgody:{...o.zgody},potwierdzenie:true,...(o.odebrano?{odebrano:o.odebrano}:{})},{ster,naPozno})}catch(e){blad=e?.message==='czas'?'czas':'awaria'}
    const s=blad?null:sprawdzOdpowiedz(surowa,{tura}),zagrozenie=zagrozenieZ(s)
    // 4. Najpierw zagrożenie, potem pytanie, czy ta tura jeszcze kogoś obchodzi.
    zglos(zagrozenie)
    if(s?.ok&&s.odpowiedz.odczyt!==null)dogonOdczyt(k,o,s.odpowiedz.odczyt)
    if(epoka!==o.epoka){licznik.spoznionych++;return o.wlaczony?wynik('przerwana',k):wynik('wylaczony',k)}
    o.ster=null
    if(blad){cicho(wyslij('przerwij',{konto:k},{limit:2000}));return wynik('niedostepny',k,{tekst:BRAK,powod:awaria(o,blad)})}
    if(!s.ok){licznik.odrzuconych++;return zagrozenie?zOchrony(k):wynik('niedostepny',k,{tekst:s.powod==='udaje-czynnosc'?'W planie i dzienniku nic się nie zmieniło. Zmiany zatwierdzasz Ty, na ekranie planu.':BRAK,powod:awaria(o,s.powod)})}
    o.podRzad=0;licznik.odpowiedzi++
    // Dopiero teraz ta wymiana naprawdę się odbyła. Numer idzie od razu i jeszcze raz z następną turą, bo mogłaby wyprzedzić potwierdzenie.
    o.odebrano=s.odpowiedz.odbior??null;if(o.odebrano)cicho(wyslij('odebrano',{konto:k,nr:o.odebrano},{limit:2000}))
    const a=s.odpowiedz
    if(zagrozenie)return wynik('ochrona',k,{tekst:a.tekst||meldunek(k).ekran||'',zrodlo:a.zrodlo})
    if(a.sterowanie==='wylacz'){wylacz(k);return wynik('wylaczony',k,{tekst:a.tekst,sterowanie:'wylacz'})}
    // 5. Życzenie to słowa człowieka. Propozycję z nich buduje, sprawdza i daje do zatwierdzenia One. Błąd tej drogi nie psuje odpowiedzi.
    let propozycja=null
    if(a.zyczenie)try{propozycja=przyjmijZyczenie?.(k,a.zyczenie)??null}catch{}
    if(a.cofnijZyczenie)try{cofnijZyczenie?.(k)}catch{}
    return wynik('odpowiedz',k,{tekst:a.tekst,cisza:a.cisza,zrodlo:a.zrodlo,zyczenie:a.zyczenie,propozycja,sterowanie:a.sterowanie,kosztUSD:a.kosztUSD,...(a.oddajOne?{oddajOne:true}:{}),...(s.odpowiedz.odczyt!==null?{sprawdzenieTrwa:true}:{})})
  }
  // Człowiek zamknął sprawę w One (numer, powód i potwierdzenie sprawdziło One). Wiesław zamyka u siebie tylko tę sprawę, którą sam zgłosił.
  async function sprawaZamknieta(k,{powod}){const o=osoba(k),nr=o.nrSprawy;if(nr===null)return true;const ok=await wyslij('sprawa-zamknieta',{konto:k,nr,powod},{limit:5000}).then(r=>r?.ok===true,()=>false);if(ok&&o.nrSprawy===nr)o.nrSprawy=null;return ok}
  function przerwij(k){const o=osoba(k);o.epoka++;o.ster?.abort();o.ster=null;cicho(wyslij('przerwij',{konto:k},{limit:2000}))}
  return Object.freeze({kontrakt:KONTRAKT_TOWARZYSZA,stan,wlacz,wylacz,ustawZgody,zapytaj,przerwij,zapomnij,sprawaZamknieta,wToku:k=>osoba(k).ster!==null,licznik:()=>({...licznik})})
}
