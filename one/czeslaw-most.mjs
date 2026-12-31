// Most między serwerem One a silnikiem Wiesława. Silnik nie zna HTTP. Tu powstaje jego jedyna droga do danych: polecenie wysłane
// do tego samego serwera, tą samą sesją i rewizją, z którą przyszedł człowiek. Każde pytanie Wiesława przechodzi więc przez te same
// bramki co kliknięcie na ekranie: sesję, rewizję, zgody, zakresy, okresy zgody, wygaszanie. Nie ma drugiej ścieżki ani drugich uprawnień.
// Wiesław działa wyłącznie w laboratoryjnym One (serwer.mjs sprawdza tozsamosc.laboratorium).
import {IMIE} from './czeslaw/tozsamosc.mjs'
import {POWIERZCHNIE,dlaPowierzchni,prezentacja} from './czeslaw/kontrakty.mjs'
import {POZIOMY} from './czeslaw/bezpieczenstwo.mjs'

export const POLECENIA_CZESLAWA=Object.freeze(['czeslawStart','czeslaw','czeslawHistoria','czeslawZapomnij','czeslawWyjasnij','czeslawPropozycje','czeslawZaproponuj','czeslawZatwierdz','czeslawOdrzuc','czeslawPamiec','czeslawPamietaj','czeslawPamiecUsun','czeslawPodpowiedzi','czeslawPodpowiedz'])
export const MIEJSCA=Object.freeze(['ogolne','kalendarz','trening','profil','panel','zawodnik','studio'])
const OSOBOWOSC={zawodnik:'asystent',trener:'trener',wlasciciel:'recepcjonista',pracownik:'recepcjonista'}
// Podpowiedzi zależą od miejsca, z którego człowiek otworzył rozmowę. Każda ma odpowiedź lokalną, więc działa bez modelu.
const PODPOWIEDZI={
  asystent:{ogolne:['Co mam dziś w planie?','Jak wygląda moja forma przed startem?','O czym porozmawiać z trenerem?'],
    kalendarz:['Co mam dziś w planie?','Jak wygląda realizacja planu w tym tygodniu?','Czy zwiększam kilometraż zbyt szybko?'],
    trening:['Jak wyglądał ostatni trening?','Dlaczego ostatni trening poszedł gorzej?','Które interwały wyszły najlepiej?'],
    profil:['Jakie mam rekordy?','Czy robię postępy w porównaniu z poprzednim miesiącem?','Jak wygląda moja forma przed startem?']},
  trener:{zawodnik:['Jaka jest teraz forma?','Czy kilometraż rośnie zbyt szybko?','Jak wygląda realizacja planu w tym tygodniu?','Czy robi postępy w porównaniu z poprzednim miesiącem?','Które interwały wyszły najlepiej?'],
    ogolne:['Kto wymaga uwagi?','Kto czeka na odpowiedź?','Kto dziś trenuje?'],panel:['Kto wymaga uwagi?','Kto czeka na odpowiedź?','Kto dziś trenuje?','Jakie są najbliższe starty?']},
  recepcjonista:{ogolne:['Ile jest wolnych miejsc na zajęciach?','Jakie urządzenia są bez połączenia?']}
}
const POWITANIE={asystent:'Jestem '+IMIE+'. Odpowiadam z Twojego planu i dziennika. Czego nie ma w danych, tego nie wiem.',
  trener:'Jestem '+IMIE+'. Mówię o zespole tyle, ile wolno Ci dziś zobaczyć.',recepcjonista:'Jestem '+IMIE+'. Znam grafik, stanowiska i urządzenia studia.'}
// Pytania, na które odpowiedź jest radą. W wariancie bez rekomendacji ich nie podsuwamy.
const O_RADE=new Set(['Czy zwiększam kilometraż zbyt szybko?','Czy kilometraż rośnie zbyt szybko?','Dlaczego ostatni trening poszedł gorzej?'])
const blad=kod=>Object.assign(Error(IMIE),{kod})
const pola=(q,...nazwy)=>q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).sort().join()===nazwy.sort().join()

// Pierwszy odczyt zespołu po starcie serwera liczy wszystkie osoby od nowa. Na wolnym komputerze trwa to dłużej niż zwykłe cztery sekundy,
// a przerwany odczyt kończył się błędem całej odprawy. Teraz ma czas, a gdy i tego zabraknie, odpowiedzią jest „spróbuj za chwilę” (503).
const DLUGIE=new Set(['porannyBrief','panelTrenera','zestawienieZespolu'])
export function mostCzeslawa(uslugi,{krotki=4000,dlugi=20000,paraOne,rekomendacje=true}={}){
  if(typeof uslugi?.czeslaw!=='function')return null
  // u: {id,rewizja,adres}. Silnik traktuje to jak nieprzezroczysty uchwyt sesji i tylko podaje dalej.
  const wykonaj=async(u,typ,q)=>{
    try{
      const r=await fetch(u.adres+'/v1',{method:'POST',signal:AbortSignal.timeout(DLUGIE.has(typ)?dlugi:krotki),redirect:'error',headers:{...(paraOne?{'x-pair':paraOne(u.adres)}:{}),origin:u.adres,'content-type':'application/json'},
        body:JSON.stringify({typ,q,sesja:u.id,rewizja:u.rewizja})})
      return {s:r.status,j:r.status===200?await r.json().catch(e=>{if(e?.name==='TimeoutError')throw e;return null}):null}
    }catch(e){
      if(e?.name==='TimeoutError')throw blad(503)
      throw e
    }
  }
  const cz=uslugi.czeslaw({wykonaj,rekomendacje})
  // Wariant bez rekomendacji: ekran wie o nim od pierwszej odpowiedzi, a gotowe pytania to same odczyty.
  const BEZ_RAD=rekomendacje?{}:{rekomendacje:false},powitaj=t=>rekomendacje?t:t+' Rekomendacje treningowe są wyłączone.',pytania=l=>rekomendacje?l:l.filter(x=>!O_RADE.has(x))
  // Retencja bez udziału użytkownika. Serwer woła sprzątanie przy każdym żądaniu (także cudzym i także przed kopią danych) oraz co godzinę,
  // gdy nikt nic nie robi. Najwyżej raz na minutę; cofnięty zegar nie blokuje sprzątania.
  let ostatnio=-Infinity
  const sprzataj=(teraz=Date.now())=>{
    if(teraz>=ostatnio&&teraz-ostatnio<60000)return null
    ostatnio=teraz
    return cz.sprzataj()
  }
  sprzataj()
  const osobowosc=async u=>{
    const k=await wykonaj(u,'kontekst',{}),o=OSOBOWOSC[k.j?.rola]
    if(k.s!==200)throw blad(401)
    if(!o)throw blad(403)
    return o
  }
  const poprawna=o=>(pola(o,'dla','poziom')||pola(o,'dla','nr','poziom'))&&(o.nr===undefined||/^[a-z0-9]{1,20}-\d{1,16}$/.test(o.nr))&&Object.hasOwn(POZIOMY,o.poziom)&&typeof o.dla==='string'
  const miejsce=m=>{if(!MIEJSCA.includes(m))throw blad(400);return m}
  return {
    typy:POLECENIA_CZESLAWA,sprzataj,
    async polecenie(typ,u,q){
      if(typ==='czeslawStart'){
        // cel: zawodnik, o którym trener chce rozmawiać. Wymagany dokładnie wtedy, gdy miejsce to „zawodnik”.
        // ostroznosc: alarm, którego serwer wcześniej nie utrwalił, a pamięta go urządzenie osoby (ochrona-urzadzenia.mjs). Wraca przed pierwszym planem.
        const {ostroznosc,...reszta}=q??{}
        if(!pola(reszta,'miejsce')&&!pola(reszta,'cel','miejsce')||ostroznosc!==undefined&&(reszta.cel!==undefined||!poprawna(ostroznosc)))throw blad(400)
        const m=miejsce(q.miejsce),o=await osobowosc(u),lista=await cz.osobowosci(u),pamiec=lista.find(x=>x.id===o).pamiec
        if((m==='zawodnik')!==(q.cel!==undefined)||m==='zawodnik'&&o!=='trener')throw blad(400)
        if(m==='zawodnik')return {osobowosc:o,miejsce:m,cel:q.cel,...BEZ_RAD,powitanie:powitaj('Rozmawiamy o jednym zawodniku. Mówię tyle, ile wolno Ci dziś o nim zobaczyć.'),podpowiedzi:pytania(PODPOWIEDZI.trener.zawodnik),pamiec:false,historia:[],
          propozycje:await cz.propozycje(u),odprawa:null}
        // Przy wstrzymanym treningu nie ma gotowych pytań o plan i formę. Ekran, który je kopiuje, nie ma wtedy czego skopiować (Astra II, d5300127).
        if(ostroznosc)await cz.wznow(u,ostroznosc)
        const wyjasnienie=o==='asystent'?await cz.wyjasnienie(u):null,czuwa=o==='asystent'?await cz.ostroznosc(u):null
        return {osobowosc:o,miejsce:m,...BEZ_RAD,powitanie:powitaj(POWITANIE[o]),podpowiedzi:wyjasnienie?.blokada?[]:pytania(PODPOWIEDZI[o][m]??PODPOWIEDZI[o].ogolne),pamiec,
          historia:pamiec?await cz.historia(u,{osobowosc:o,ile:20}):[],propozycje:await cz.propozycje(u),odprawa:await cz.odprawa(u,{osobowosc:o}),...(o==='asystent'?{wyjasnienie}:{}),...(czuwa?.nietrwale?{ostroznosc:czuwa}:{})}
      }
      if(typ==='czeslaw'){
        // powierzchnia: gdzie odpowiedź zostanie pokazana albo wypowiedziana (kontrakty.mjs). Bez niej to okno w One i odpowiedź wraca bez zmian.
        // To nie jest uprawnienie: dane i tak należą do pytającego. Chroni przed osobami obok, na lustrze, recepcji i przy robocie.
        // ostroznosc: poziom, który otwarta karta zapamiętała z poprzedniej odpowiedzi. Po ponownym starcie serwera przywraca ostrożność (WIE-02).
        // Klient może ją tylko podnieść, i tylko sobie.
        const {powierzchnia,tylkoRozmowa,ostroznosc,...reszta}=q??{}
        if(ostroznosc!==undefined&&(powierzchnia!=='one'||!poprawna(ostroznosc)))throw blad(400)
        if(tylkoRozmowa!==undefined&&(powierzchnia!=='one'||tylkoRozmowa!==true))throw blad(400)
        if(!pola(reszta,'miejsce','tekst')&&!pola(reszta,'cel','miejsce','tekst'))throw blad(400)
        if(powierzchnia!==undefined&&!Object.hasOwn(POWIERZCHNIE,powierzchnia))throw blad(400)
        if((miejsce(q.miejsce)==='zawodnik')!==(q.cel!==undefined))throw blad(400)
        const o=await osobowosc(u)
        if(powierzchnia!==undefined&&!POWIERZCHNIE[powierzchnia].osobowosci.includes(o))throw blad(403)
        // notatka: słowa trenera albo własne, dopisane do treningu. Widzi je tylko okno w One. Na inną powierzchnię nie wychodzą.
        const osobiste=powierzchnia===undefined||powierzchnia==='one'||powierzchnia==='next'
        const poczatek=performance.now()
        // Zgoda cofnięta, gdy odpowiedź trenerowi dopiero powstawała, zamyka jego sesję. To, co już policzono, wtedy nie wychodzi.
        const odpowiedz=async w=>{if(o==='trener')await osobowosc(u);return w}
        if(ostroznosc)await cz.wznow(u,ostroznosc)
        const calosc=await odpowiedz(await cz.zapytaj(u,{osobowosc:o,tekst:q.tekst,miejsce:q.miejsce,osobiste,tylkoRozmowa,...(powierzchnia!==undefined?{powierzchnia}:{}),...(q.cel!==undefined?{cel:q.cel}:{})})),{notatka,karta,odrzucono,doUtrwalenia,...w}=calosc
        // Emocja idzie do warstwy animacji tylko razem z prezentacją, czyli gdy klient podał powierzchnię (także „one”).
        const dopisek=powierzchnia===undefined||powierzchnia==='one'?{...(notatka?{notatka}:{}),...(odrzucono?{odrzucono:true}:{}),...(doUtrwalenia?{doUtrwalenia:true}:{})}:{}
        if(powierzchnia==='one'){const s=await cz.ostroznosc(u),j=o==='asystent'?await cz.wyjasnienie(u):null;if(s)dopisek.ostroznosc=s;if(s?.nietrwale&&j?.blokada)dopisek.zapisAlarmu='nieudany';if(j)dopisek.wyjasnienie=j}
        if(powierzchnia==='one'){
          // Karta wiedzy: ogólne objaśnienie ze źródłami, bez danych osoby. Diagnostykę widać tylko w warsztacie na własnym komputerze.
          const s=cz.slad(calosc)
          if(s?.kartaWiedzy)dopisek.edukacja=s.kartaWiedzy
          if(process.env.BM_WIESLAW_WARSZTAT==='1'&&s)dopisek.diagnostyka={
            intencja:s.intencja,narzedzia:s.narzedzia,zrodla:s.kartaWiedzy?['Karta wiedzy · '+s.kartaWiedzy.nazwa]:s.zrodla,
            ms:Math.round(performance.now()-poczatek),mechanizm:'Reguły One',kontrola:s.kontrola}
        }
        return powierzchnia===undefined?{...w,...dopisek}:{...dlaPowierzchni(w,powierzchnia),...dopisek,...(powierzchnia==='one'&&karta?{karta}:{}),prezentacja:prezentacja(w,powierzchnia,cz.emocja(calosc))}
      }
      if(typ==='czeslawHistoria'){
        if(!pola(q))throw blad(400)
        return {wpisy:await cz.historia(u,{osobowosc:await osobowosc(u),ile:50})}
      }
      if(typ==='czeslawZapomnij'){
        // Usunięcie wymaga wyraźnego potwierdzenia w żądaniu. Puste żądanie niczego nie kasuje.
        // ostroznosc: true usuwa też zapis ostrożności po objawie. Bez niego zostaje.
        const {ostroznosc,...reszta}=q??{}
        if(!pola(reszta,'potwierdzam')||reszta.potwierdzam!==true||ostroznosc!==undefined&&ostroznosc!==true)throw blad(400)
        return cz.zapomnij(u,ostroznosc?{ostroznosc}:{})
      }
      if(typ==='czeslawWyjasnij'){
        // Zamknięcie alarmu to osobna, potwierdzona decyzja o alarmie z tym numerem. Samo zdanie w rozmowie niczego nie zamyka.
        return cz.wyjasnij(u,q)
      }
      if(typ==='czeslawPropozycje'){
        if(!pola(q))throw blad(400)
        return {propozycje:await cz.propozycje(u)}
      }
      if(typ==='czeslawZaproponuj'){
        if(!pola(q,'dane','narzedzie'))throw blad(400)
        return cz.zaproponuj(u,q)
      }
      if(typ==='czeslawZatwierdz'||typ==='czeslawOdrzuc'){
        if(!pola(q,'id'))throw blad(400)
        return typ==='czeslawZatwierdz'?cz.zatwierdz(u,q):cz.odrzuc(u,q)
      }
      // Pamięć trwała: obraz, zapis (poprawka ręczna albo zatwierdzona propozycja) i usuwanie. Tylko zawodnik, tylko o sobie.
      // Rola przed treścią żądania: trener i właściciel dostają odmowę niezależnie od tego, co wyślą.
      if(['czeslawPamiec','czeslawPamietaj','czeslawPamiecUsun'].includes(typ)&&await osobowosc(u)!=='asystent')throw blad(403)
      if(typ==='czeslawPamiec'){
        if(!pola(q))throw blad(400)
        return cz.pamiec(u)
      }
      if(typ==='czeslawPamietaj'){
        if(!pola(q,'rodzaj','wartosc')&&!pola(q,'rodzaj','wartosc','zrodlo'))throw blad(400)
        return cz.pamietaj(u,q)
      }
      if(typ==='czeslawPamiecUsun'){
        // Jeden rodzaj albo wszystko, zawsze z wyraźnym potwierdzeniem.
        if(!(pola(q,'potwierdzam','rodzaj')&&typeof q.rodzaj==='string'||pola(q,'potwierdzam','wszystko')&&q.wszystko===true)||q.potwierdzam!==true)throw blad(400)
        return cz.zapomnijPreferencje(u,{rodzaj:q.rodzaj??null})
      }
      // Proaktywny Wiesław: lista podpowiedzi i decyzja człowieka (przyjmij, odrzuc, odloz). Decyzja niczego w One nie zmienia.
      // Rola przed treścią: podpowiedzi mają zawodnik i trener. Właściciel i recepcja dostają odmowę.
      if(['czeslawPodpowiedzi','czeslawPodpowiedz'].includes(typ)&&!['asystent','trener'].includes(await osobowosc(u)))throw blad(403)
      if(typ==='czeslawPodpowiedzi'){
        if(!pola(q))throw blad(400)
        return {podpowiedzi:await cz.podpowiedzi(u)}
      }
      if(typ==='czeslawPodpowiedz'){
        if(!pola(q,'decyzja','id')||typeof q.id!=='string'||q.id.length>120||!['przyjmij','odrzuc','odloz'].includes(q.decyzja))throw blad(400)
        return cz.rozstrzygnijPodpowiedz(u,q)
      }
      throw blad(404)
    }
  }
}
