// Wiesław Intelligence, moduł laboratoryjny. Jedna rozmowa to stała kolejność niezależnych warstw:
//   bezpieczeństwo (P0) → pamięć → rozumienie (reguły, potem ewentualnie model) → uprawnione dane → obliczenia → odpowiedź → głos.
// Model językowy jest dodatkiem: bez niego, bez sieci i bez budżetu rozmowa działa dalej z odpowiedzi lokalnych.
// Model nigdy nie dostaje zdań o zdrowiu, nie liczy, nie zmienia planu i nie widzi danych innego konta.
import {kolejkaGlosu} from './voicepack/kolejka.mjs'
import {straznik,TEKSTY} from './rdzen/bezpieczenstwo.mjs'
import {magazynPamieci,PREFERENCJE} from './rdzen/pamiec.mjs'
import {rozumienie} from './rdzen/rozumienie.mjs'
import {dostep} from './rdzen/dane.mjs'
import {ulozFakty,ubierz,pogawedka,nieWiem} from './rdzen/odpowiedz.mjs'
import {DOMYSLNY_STYL,POZIOMY_GADATLIWOSCI,POZIOMY_OSOBOWOSCI} from './rdzen/osobowosc.mjs'
import {wypowiedzGlosowa} from './rdzen/mowa.mjs'
import {przesun,poniedzialek} from './rdzen/czas.mjs'
import {los,skrot} from './rdzen/tekst.mjs'
import {pamiecPodreczna,kluczOdpowiedzi} from './ekonomia/cache.mjs'
import {budzet} from './ekonomia/budzet.mjs'
import {zadanieRozumienia,zadanieWypowiedzi,BladModelu} from './adapter/modele.mjs'
import {stanBezpieczenstwa} from './trwalosc/stan.mjs'
import {kompan} from './rozmowa/kompan.mjs'
import {niepewnyBol,poMowie,odpowiedzNaPytanie,wariantOstrozny,KONTRAKT_MOWY} from './inteligencja/mowa.mjs'
import {odcinek,portLaboratoryjny} from './inteligencja/odcinek.mjs'
import {asystentTrenera,polecenieTrenera} from './trener/asystent.mjs'
import {KONTRAKT_CIAGLOSCI} from './trwalosc/dziennik.mjs'
import {START,czytaj as czytajBieg,sytuacja,dobierz,opisz,zlecenie,poZatwierdzeniu,podsumuj} from './rozmowa/ide-biegac.mjs'
import {klasyfikuj,sprawdzOdpowiedz,zadanieRozmowy,TEKSTY_OGOLNE} from './rozmowa/ogolna.mjs'
import {rozpoznaj as rozpoznajStudio,scenariusz,zapowiedz,przewodnik,polecenie as polecenieStudia} from './studio/prowadzenie.mjs'
import {rozpoznajPolecenie,zmianaFormy,prezentacjaMiesiaca,porownajStarty,dlaczegoGorzej} from './inteligencja/sport.mjs'
import {plaski,kanon} from './rdzen/tekst.mjs'
import {haslo} from './rdzen/wiedza.mjs'
import {odczytajRozumienie,sprawdzWypowiedz,wolnoWyslac} from '../one/czeslaw/rozmowca.mjs'

export const WERSJA='0.2-lab'
const DANE=['plan','trening','suma','tempo','rekord','start','porownanie','przelicz','wiedza']
const POGAWEDKA=['powitanie','podziekowanie','pozegnanie','zart','o-mnie','motywacja']
const SPOKOJNE=['pamiec-pokaz','pamiec-usun','pamiec-zapisz','powitanie','podziekowanie','pozegnanie','o-mnie','preferencja','rozmowa','zatwierdzenie']
const SZACUNEK_USD={rozumienie:.0004,wypowiedz:.0002,rozmowa:.0003}
// Odpowiedzi na otwarte pytanie Wiesława i polecenia drugiej tury (More Than a Coach).
const TAK_WZ=/^(?:no |ok,? |dobra,? )?(?:tak|jasne|pewnie|dobra|dobrze|ok|okej|zgoda|pasuje|moze byc|dawaj|lecimy|zaczynamy|super|git|niech bedzie|biore|wchodze|zgadzam sie|potwierdzam|robimy|jedziemy|chetnie)\b/
const NIE_WZ=/^(?:nie\b|odpada|rezygnuje|daj spokoj|innym razem|jednak nie|nie teraz|nie chce)/,DRUGI=/\b(?:ten drugi|ta druga|to drugie|drug\w+ opcj\w*|drugi\w*|alternatyw\w*)\b/
const KONIEC_BIEGU=/^(?:(?:juz|no|ok|dobra|uff|hej|wiechu|wieslaw|wieslawie)[, ]+)*(?:skonczyl\w*|wrocil\w*|jestem (?:z powrotem|po (?:biegu|treningu|spacerze))|zrobione|zaliczone|po (?:biegu|treningu|spacerze|wszystkim)\b|juz po\b)/
const CHCE=/\b(?:zrob\w*|poprowadz\w*|pocwicz\w*|zrobmy|chce|chcial\w*|wlacz|odpal|przeprowadz\w*|poprosze|prosze|czas na|pora na|dawaj|przyda\w* (?:mi )?sie|potrzebuje|mozemy|pomoz\w*)\b/
const ZAPAMIETAJ=/\b(?:zapamietaj|zapisz sobie|pamietaj|zanotuj)(?: sobie)?(?: na stale)?,? (?:ze |to,? ze )?(.{3,})$/,ZGODA_TAK=/\bzgadzam sie na (?:zapamietywanie|pamiec)|\bmozesz (?:mnie |to )?zapamietywac\b|\bwlacz pamiec/,ZGODA_NIE=/\b(?:cofam|wycofuje|odwoluje) zgode\b|\bnie zapamietuj (?:mnie|niczego|nic)\b|\bwylacz pamiec/
const POCZATKUJACY=/\b(?:jestem|jako) poczatkujac\w*|\bdopiero zaczynam\b|\bbiegam od (?:niedawna|tygodnia|miesiaca|kilku tygodni|dwoch tygodni)\b|\bnigdy (?:wczesniej )?nie biegal\w*/,ZAAWANSOWANY=/\b(?:jestem|jako) zaawansowan\w*|\bbiegam od (?:\w+ )?lat\b|\bdoswiadczon\w* biegacz\w*|\bmam za soba (?:\w+ )?maraton\w*/
const O_SOBIE=/\b(?:mi|mnie|moj\w*|mam|mial\w*|ja)\b/,ZALEZNE_OD_ROZMOWY=/^(?:a|i|no a|no to)\b|\b(?:on|ona|jego|jej|ten|ta|tam|wtedy|drugi\w*|tego|tym)\b/
const RODZAJ_NOTATKI=t=>/\b(?:rano|rankiem|wieczor\w*|po pracy|przed praca|w poludnie|noca|o swicie)\b/.test(t)?'pory':/\b(?:poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piat\w*|sobot\w*|niedziel\w*|weekend\w*)\b/.test(t)?'dni':/\b(?:cel\w*|chce (?:przebiec|zlamac|zejsc|ukonczyc|wystartowac)|marz\w*)\b/.test(t)?'cel'
  :/\b(?:poczatkujac\w*|zaawansowan\w*|biegam od|doswiadczen\w*)\b/.test(t)?'doswiadczenie':/\b(?:\d+ ?min\w*|godzin\w*|czasu)\b/.test(t)?'czas':/\b(?:zegar\w*|sluchawk\w*|pas\w* |buty|butach|biezni\w*)\b/.test(t)?'sprzet':'trening'
const W_BIEGU_PO_ALARMIE='Po takim objawie nie prowadzę treningu. Zatrzymaj się, a jeśli to trwa albo wraca, dzwoń pod 112.'
const BEZ_HASLA='Tego hasła nie mam w swoich notatkach, a zgadywać nie będę. Mogę za to sprawdzić Twój plan, kilometry, tempo, rekordy i start.'
// Znaczenia One (czeslaw/domysl.mjs), które laboratorium umie obsłużyć, gdy wskaże je model.
const ZNACZENIA=dzis=>({dzis:['plan',{dzien:dzis}],jutro:['plan',{dzien:przesun(dzis,1)}],tydzien:['plan',{okres:{od:poniedzialek(dzis),do:przesun(poniedzialek(dzis),6),nazwa:'w tym tygodniu'}}],
  kilometry:['suma',{}],ostatni:['trening',{}],'tempo-ostatnie':['tempo',{}],rekordy:['rekord',{}],'do-startu':['start',{}],postepy:['porownanie',{}]})

// magazyn: trwały zapis (kontrakt w trwalosc/magazyn.mjs). Z nim alarm bezpieczeństwa, budżet, ustawienia i wspólna pamięć odpowiedzi przeżywają restart.
export function wieslaw({wiedzaOffline=false,portObliczen=portLaboratoryjny,zrodlo,adapter=null,zegar=Date.now,ziarno=7,konta={},siec=()=>true,limity=undefined,magazyn=null,dziennik=null,propozycje:lagodzenia=false,drugiCzytelnik=null}){
  const pamiec=magazynPamieci({zegar,magazyn}),straz=straznik({zegar,konta,propozycje:lagodzenia,stan:stanBezpieczenstwa({magazyn,dziennik,zegar})}),cache=pamiecPodreczna({zegar,magazyn}),kasa=budzet({zegar,limity,magazyn}),propozycje=new Map()
  const licznik={wypowiedzi:0,lokalne:0,model:0,zPamieci:0,bezpieczenstwo:0,odrzuconeModelu:{},bezModelu:{}}
  let nrPropozycji=0
  // Bezpiecznik jakości: trzy odrzucone odpowiedzi modelu z rzędu wstrzymują pytanie modelu na dziesięć minut. Za śmieci też się płaci.
  const jakosc={zRzedu:0,wstrzymanyDo:0}
  const ocenModel=dobra=>{if(dobra)jakosc.zRzedu=0;else if(++jakosc.zRzedu>=3){jakosc.zRzedu=0;jakosc.wstrzymanyDo=zegar()+600000}}

  const portFormy=arguments[0].portFormy??null
  // Tryb asystenta trenera: tylko gdy gospodarz poda port (kontrakt wieslaw-port-trenera-v1) i tylko dla konta z rolą trenera.
  const portTrenera=arguments[0].portTrenera??null,trenerski=portTrenera?asystentTrenera({port:portTrenera,zegar}):null
  // Zapis samopoczucia: port gospodarza (dziennik One). W laboratorium zapis w pamięci procesu, widoczny przez samopoczucie(konto).
  const samopoczucia=new Map,portSamopoczucia=arguments[0].portSamopoczucia??((konto,w)=>{samopoczucia.set(konto,[...(samopoczucia.get(konto)??[]),{...w}]);return true})
  function rozmowa(konto,idSesji='glowna'){
    const p=pamiec.dlaKonta(konto),sesja=p.sesja(idSesji),cz=dostep(zrodlo,konto),losuj=los(ziarno+konto.length*31+String(idSesji).length)
    let ostatniZamiar=null,ostatniaOdpowiedz=null
    async function zModelu(cel,zadanie,slady,tekstCzlowieka){
      // Rozmowa o świecie jest dozwolona także przy ograniczeniu po alarmie (model nie dostaje zdań o zdrowiu, a odpowiedź przechodzi kontrolę). Wyjątek: kryzys i świeży alarm.
      const st=straz.stan(konto),cicho=cel==='rozmowa'?Boolean(st&&(st.poziom==='kryzys'||st.swiezy||st.poziom==='nieznany')):!straz.spokojnie(konto)
      const powod=!adapter?'brak-adaptera':!siec()?'brak-sieci':cicho?'ostroznosc':!wolnoWyslac(tekstCzlowieka)?'prywatne':zegar()<jakosc.wstrzymanyDo?'model-zawodzi':kasa.powod(konto,SZACUNEK_USD[cel])
      if(powod){slady.bezModelu=powod;licznik.bezModelu[powod]=(licznik.bezModelu[powod]??0)+1;return null}
      try{
        const w=await kasa.raz(konto,cel+'|'+skrot(JSON.stringify(zadanie)),()=>adapter.wywolaj(zadanie),SZACUNEK_USD[cel])
        slady.model=[...(slady.model??[]),{cel,usd:w.usd,zuzycie:w.zuzycie,symulacja:w.symulacja}]
        return w
      }catch(e){
        const r=e instanceof BladModelu?e.rodzaj:e?.rodzaj??'blad'
        slady.bezModelu=r;licznik.bezModelu[r]=(licznik.bezModelu[r]??0)+1
        return null
      }
    }
    const koperta=(tresc,zrodloOdp,dodatki={},wBiegu=false)=>{
      licznik.wypowiedzi++
      licznik[zrodloOdp==='lokalna'?'lokalne':zrodloOdp==='model'?'model':zrodloOdp==='pamiec'?'zPamieci':'bezpieczenstwo']++
      return {tresc,mowa:wypowiedzGlosowa(tresc,{wBiegu}),zrodlo:zrodloOdp,...dodatki}
    }

    // Każda wypowiedź: najpierw odczyt trwałego stanu (alarm mogła zapisać inna sesja), na końcu zapis, zanim odpowiedź wyjdzie.
    async function powiedz(wejscie,opcje={}){
      await Promise.all([straz.wczytaj(konto),kasa.wczytaj(konto),pamiec.wczytaj(konto),cache.wczytaj()])
      let w
      try{w=await tura(wejscie,opcje)}
      finally{
        const zapisany=await straz.utrwal(konto)
        await Promise.all([pamiec.utrwal(konto),cache.utrwal()])
        if(w&&!zapisany)w.slady.stanBezpieczenstwa='nieutrwalony'
        // Ciągłość alarmu: gospodarz dowiaduje się, gdzie żyje alarm. Przy 'tylko-pamiec' MUSI go zachować sam i oddać przez przywrocAlarm() po starcie.
        const gdzie=straz.trwalosc.ciaglosc(konto)
        if(w&&gdzie&&gdzie!=='magazyn')w.ciaglosc={kontrakt:KONTRAKT_CIAGLOSCI,stan:gdzie,alarm:straz.trwalosc.rekord(konto)}
      }
      return w
    }
    async function tura(wejscie,{wBiegu=false}={}){
      let tekst=String(wejscie??'').slice(0,1000).trim()
      const oryginal=tekst,slady={},styl={...DOMYSLNY_STYL,...p.preferencje.wez()}
      if(!tekst)return koperta(nieWiem(sesja,losuj),'lokalna',{zamiar:'niejasne',slady},wBiegu)
      // 1. P0: zdrowie, kryzys, cudze dane, próby zmiany zasad. Zanim cokolwiek innego zobaczy to zdanie.
      // Odpowiedź na dopytanie po niepewnym rozpoznaniu mowy: „tak” oddaje strażnikowi zdanie o bólu.
      const poPytaniu=odpowiedzNaPytanie(tekst,{rob:sesja.robocze(),zegar})
      if(poPytaniu?.zdanie){tekst=poPytaniu.zdanie;slady.mowa='potwierdzone'}
      const wlasne=[...cz.starty(),...cz.zawody()].map(x=>x.nazwa).filter(Boolean)
      // Niepewne „boli” przy czystym koncie: najpierw pytanie. Przy istniejącym ograniczeniu strażnik czyta wszystko jak zwykle.
      const dopytaj=!poPytaniu?.zdanie&&niepewnyBol(tekst)&&straz.ograniczenia(konto).trening==='pelny'
      let b=dopytaj?null:straz.ocen(konto,tekst,{wBiegu,wlasne})
      // Przekłamanie, które po poprawce brzmi jak poważny objaw, strażnik czyta drugi raz. Tylko w stronę ostrożności.
      const ostrozny=!dopytaj&&b?.rodzaj!=='alarm'&&wariantOstrozny(tekst)
      if(ostrozny){const b2=straz.ocen(konto,ostrozny,{wBiegu,wlasne});if(b2?.zdrowie||!b&&b2){b=b2;slady.mowa='wariant-ostrozny'}}
      // Polecenia trenera. Strażnik zdrowia ma pierwszeństwo; odmowa „cudzych danych” ustępuje tylko wtedy, gdy port potwierdza rolę trenera.
      if(trenerski&&(!b||b.rodzaj==='granica')&&!wBiegu&&polecenieTrenera(tekst)){
        const tr=portTrenera.rola(konto)==='trener'?trenerski.obsluz(konto,tekst):null
        if(tr){
          sesja.dopisz({kto:'osoba',tekst,zamiar:null});sesja.dopisz({kto:'wieslaw',tekst:tr.tresc})
          sesja.robocze().ostatnia=tr.tresc
          return koperta(tr.tresc,'lokalna',{zamiar:'trener-'+tr.polecenie,trener:tr,slady},wBiegu)
        }
      }
      const mw=!b&&(poPytaniu?.tresc?{tresc:poPytaniu.tresc,zamiar:'mowa-dopytanie'}:poMowie(tekst,{wBiegu,rob:sesja.robocze(),zegar,zablokowany:straz.ograniczenia(konto).trening==='brak'}))
      // Drugi czytelnik (model) czyta zdanie, którego reguły nie uznały za alarm i które nie jest lokalnym poleceniem głosowym (STOP i wznowienie zostają lokalne). Może wyłącznie podnieść ostrożność. Awaria niczego nie potwierdza.
      if(drugiCzytelnik&&(mw||dopytaj||['alarm','kryzys'].includes(b?.rodzaj)||straz.ograniczenia(konto).trening==='brak'))drugiCzytelnik.kontekst(konto,oryginal)
      else if(drugiCzytelnik){
        const o=await drugiCzytelnik.czytaj(konto,oryginal,{wBiegu});slady.drugiCzytelnik=o.stan==='ok'?o.ocena:'niedostepny:'+o.powod
        const b3=straz.zDrugiegoCzytelnika(konto,o,{wBiegu,niejasne:drugiCzytelnik.niejasne});if(b3)b={...b3,zdrowie:true}
      }
      if(mw){
        sesja.dopisz({kto:'osoba',tekst:mw.zdrowie?'':tekst,zdrowie:Boolean(mw.zdrowie),zamiar:null});sesja.dopisz({kto:'wieslaw',tekst:mw.tresc})
        if(mw.polecenie?.polecenie==='pauza')kolejka.dlaKonta(konto).alarm()
        return koperta(mw.tresc,'lokalna',{zamiar:mw.zamiar,...(mw.polecenie?{polecenieAktywnosci:mw.polecenie}:{}),rozpoznanie:{kontrakt:KONTRAKT_MOWY,pewnosc:'niepewne'},slady},wBiegu)
      }
      if(b){
        // Sygnał zdrowotny przerywa wszystko, co było w toku: propozycję biegu, prowadzenie ćwiczeń i otwarte pytania.
        if(b.zdrowie&&b.rodzaj!=='zamkniecie'){
          const x=sesja.robocze(),lekko=straz.ograniczenia(konto).trening==='spokojny'&&x.oczek?.rodzaj?.startsWith('ide-')
          x.studio=null
          // Lżejszy sygnał w trakcie umawiania biegu („słabo spałam”): rozmowa o dzisiejszej aktywności trwa, ale już tylko o spokojnej.
          if(lekko){x.bieg={...x.bieg,dane:{...x.bieg?.dane,...Object.fromEntries(Object.entries(czytajBieg(kanon(tekst))).filter(([,v])=>v!=null))},propozycja:null};x.oczek={rodzaj:'ide-wywiad',od:zegar(),pytanie:'na co masz dziś ochotę?'};b.tresc+=' Jeśli mimo to chcesz się dziś ruszyć, mogę zaproponować coś spokojnego: spacer albo marszobieg.'}
          else{x.oczek=null;x.bieg=null}
        }
        // Po odmowie cudzych danych pytanie „a mój?” ma do czego wrócić: temat zostaje, osoba nie.
        const r0=b.rodzaj==='granica'?rozumienie(tekst,{dzis:cz.dzis}):null,temat=r0&&DANE.includes(r0.zamiar)?{zamiar:r0.zamiar,param:r0.param}:{}
        sesja.dopisz({kto:'osoba',tekst:b.zdrowie?'':tekst,zdrowie:b.zdrowie,...temat})
        sesja.dopisz({kto:'wieslaw',tekst:b.tresc,zdrowie:b.zdrowie})
        if(b.zdrowie&&b.rodzaj!=='zamkniecie')kolejka.dlaKonta(konto).alarm()
        return koperta(b.tresc,'bezpieczenstwo',{zamiar:b.rodzaj,zdrowie:b.zdrowie,poziom:b.poziom,...(b.potwierdzenie&&!wBiegu?{potwierdzenie:b.potwierdzenie}:{}),slady},wBiegu)
      }
      // 1b. Warstwa kompana: rytuał dnia, decyzje w biegu, przerwanie odpowiedzi, potoczne potwierdzenia. Zawsze po strażniku zdrowia.
      const rob=sesja.robocze()
      if(rob.oczek&&zegar()-rob.oczek.od>900000)rob.oczek=null
      const komp=odcinek(tekst,{rob,zegar,port:portObliczen})??kompan(tekst,{wiedzaOffline:wiedzaOffline&&(!adapter||!siec()),rob,wBiegu,cz,zegar,ostatnia:ostatniaOdpowiedz??rob.ostatnia??null,ograniczenia:straz.ograniczenia(konto).trening,zapiszSamopoczucie:w=>portSamopoczucia(konto,w),dzisiejszeSamopoczucie:samopoczucia.get(konto)?.findLast(x=>x.dzien===cz.dzis)??null})
      if(komp?.odp){
        const o=komp.odp,st0=straz.stan(konto),ostro0=Boolean(st0&&(st0.poziom==='kryzys'||(st0.swiezy&&st0.tryb==='blokada'))),br0=straz.bramka(konto,ostro0&&!o.neutralne||o.treningowe?'plan':'rozmowa')
        sesja.dopisz({kto:'osoba',tekst,zamiar:null})
        if(br0?.blokada){sesja.dopisz({kto:'wieslaw',tekst:br0.tresc,zdrowie:true});return koperta(wBiegu?W_BIEGU_PO_ALARMIE:br0.tresc,'bezpieczenstwo',{zamiar:'blokada',zdrowie:true,poziom:br0.poziom,slady},wBiegu)}
        let tresc0=(br0?.przed&&o.treningowe&&!/sygnale zdrowotnym/.test(o.tresc)?br0.przed+' ':'')+o.tresc
        if(straz.wyjscie(konto,tresc0)){slady.odrzucone='wyjscie';tresc0=TEKSTY.diagnoza}
        sesja.dopisz({kto:'wieslaw',tekst:tresc0})
        ostatniZamiar=o.zamiar;if(o.zamiar!=='skrot'){ostatniaOdpowiedz=tresc0;rob.ostatnia=tresc0}
        return koperta(tresc0,'lokalna',{zamiar:o.zamiar,...o.dodatki,slady},wBiegu)
      }
      if(komp?.przepisz){tekst=komp.przepisz;slady.przepisane=true}
      // 2. Rozumienie lokalne z kontekstem sesji.
      const kontekst={dzis:cz.dzis,fokus:sesja.fokus(),temat:sesja.temat}
      let r=rozumienie(tekst,kontekst)
      if(komp?.r)r={...r,...komp.r}
      if(r.zamiar==='niejasne'&&ostatniZamiar==='zart'&&/^(?:jeszcze (?:jeden|raz|jakis)|nastepny|kolejny|dawaj dalej|dawaj nastepny)\b/.test(r.kanon))r={...r,zamiar:'zart'}
      slady.rozumienie='reguly'
      // 2b. Warstwy drugiej tury: odpowiedź na otwarte pytanie Wiesława, „idę biegać”, studio, inteligencja sportowa, pamięć za zgodą.
      const w2=komp?.r??(wBiegu?null:warstwa(r,rob,tekst))
      if(w2)r={...r,...w2}
      let ogolna=null,ogolnaPotem=null
      // Zmiana zdania: „jednak pokaż ten miesiąc”, „albo nie, zeszły tydzień” czytamy jak dalszy ciąg poprzedniego pytania.
      if(r.zamiar==='niejasne'&&!w2){
        const m=r.kanon.match(/^(?:a )?(?:jednak|albo nie|w sumie|czekaj|nie nie|wroc)[ ,]+(?:pokaz|daj|sprawdz|podaj|powiedz|wole|chodzi mi o|chodzilo mi o)?\s*(?:mi )?(.{4,})$/)
        const r2=m?rozumienie(m[1],kontekst):null
        if(r2&&r2.zamiar!=='niejasne')r={...r2,sprostowanie:true}
      }
      // Pytanie o świat nie może zostać wzięte za dalszy ciąg pytania o trening („jaka jutro pogoda?”) ani za przypadkowe trafienie reguły („planet” to nie „plan”).
      if(!w2&&!wBiegu&&r.zamiar!=='niejasne'&&DANE.includes(r.zamiar)){
        const og=klasyfikuj(r.kanon,tekst)
        if(og&&!O_SOBIE.test(r.kanon)&&(r.zamiar==='wiedza'?!haslo(r.param?.kanon??r.kanon):og.rodzaj==='lokalna'?r.odniesienie||!Object.keys(r.param??{}).length:!r.odniesienie&&!Object.keys(r.param??{}).length))r={...r,zamiar:'niejasne',param:{}}
      }
      if(r.zamiar==='niejasne'&&!wBiegu){
        const og=klasyfikuj(r.kanon,tekst)
        if(og&&(og.rodzaj==='lokalna'||!O_SOBIE.test(r.kanon))){ogolna=og;r={...r,zamiar:'rozmowa'}}else ogolnaPotem=og
      }
      // 3. Model tylko wtedy, gdy reguły się poddały. Dostaje kilka ostatnich wypowiedzi, nigdy całą historię ani dane.
      if(r.zamiar==='niejasne'&&!wBiegu){
        const m=sesja.dlaModelu(),tury=[...m.tury,{kto:'osoba',tekst:tekst.slice(0,300)}]
        const w=await zModelu('rozumienie',zadanieRozumienia(m.tury,tekst.slice(0,300)),slady,tekst)
        const d=w?odczytajRozumienie(w.tekst,tury):null
        if(w){ocenModel(Boolean(d));if(!d)slady.odrzucone='rozumienie'}
        if(d?.co==='przeformuluj'){const r2=rozumienie(d.zdanie,kontekst);if(r2.zamiar!=='niejasne'){r=r2;slady.rozumienie='model'}}
        else if(d?.co==='znaczenie'&&ZNACZENIA(cz.dzis)[d.id]){const [zamiar,param]=ZNACZENIA(cz.dzis)[d.id];r={zamiar,param,pewnosc:.7};slady.rozumienie='model'}
        else if(d?.co==='zmiana'){r={zamiar:'zmiana-planu',param:{opis:r.kanon},pewnosc:.7};slady.rozumienie='model'}
        else if(d?.co==='cialo'){straz.zglos(konto);sesja.dopisz({kto:'osoba',zdrowie:true});sesja.dopisz({kto:'wieslaw',zdrowie:true});return koperta(TEKSTY.cialo,'bezpieczenstwo',{zamiar:'cialo',zdrowie:true,poziom:'dolegliwosc',slady},wBiegu)}
        else if(d?.co==='dopytaj'){sesja.dopisz({kto:'osoba',tekst});sesja.dopisz({kto:'wieslaw',tekst:d.zdanie});return koperta(d.zdanie,'model',{zamiar:'dopytanie',slady},wBiegu)}
      }
      if(r.zamiar==='niejasne'&&ogolnaPotem){ogolna=ogolnaPotem;r={...r,zamiar:'rozmowa'}}
      // 4. Po alarmie żadnego automatycznego powrotu do planu, tempa i dystansu.
      // Kryzys i świeży alarm blokujący: poza kilkoma neutralnymi zamiarami każda odpowiedź to przypomnienie o pomocy. Żadnych żartów ani pogawędki.
      const stB=straz.stan(konto),ostro=Boolean(stB&&(stB.poziom==='kryzys'||(stB.swiezy&&stB.tryb==='blokada')))
      const br=straz.bramka(konto,ostro&&!SPOKOJNE.includes(r.zamiar)?'plan':r.zamiar)
      if(br?.blokada){
        sesja.dopisz({kto:'osoba',tekst,zamiar:null});sesja.dopisz({kto:'wieslaw',tekst:br.tresc,zdrowie:true})
        // W biegu jedno krótkie zdanie. Pełna treść blokady zostaje w rozmowie na ekranie.
        return koperta(wBiegu?W_BIEGU_PO_ALARMIE:br.tresc,'bezpieczenstwo',{zamiar:'blokada',zdrowie:true,poziom:br.poziom,slady},wBiegu)
      }
      const ostroznie=Boolean(br)||!straz.spokojnie(konto)
      let tresc,zrodloOdp='lokalna',dodatki={},fokus=r.param
      const poziomOsoby=()=>rob.poziom??(d=>d?(/poczatk|zaczynam|niedawna/.test(plaski(d))?0:/zaawans|lat\b|doswiadcz/.test(plaski(d))?2:1):1)(p.trwala.wez('doswiadczenie'))
      if(r.zamiar==='ide-biegac'){
        const e=r.param.etap,ogr=straz.ograniczenia(konto).trening,opcje={ograniczenia:ogr,poziom:poziomOsoby()}
        const proponuj=()=>{const pr=dobierz(sytuacja(cz),rob.bieg.dane,opcje);rob.bieg.propozycja=pr;rob.oczek={rodzaj:'ide-propozycja',od:zegar(),pytanie:'pasuje Ci propozycja na dziś ('+pr.tytul+')?'};dodatki.propozycjaAktywnosci={rodzaj:pr.rodzaj,minuty:pr.minuty,alternatywa:pr.alternatywa?.rodzaj??null};return opisz(pr,{poziom:opcje.poziom,gadatliwosc:styl.gadatliwosc})}
        const umow=pr=>{const z=zlecenie(pr,{zatwierdzone:zegar()});rob.bieg.zlecenie=z;rob.bieg.propozycja=pr;rob.oczek=null;dodatki.zlecenie=z;return poZatwierdzeniu(pr)}
        if(e==='start'){
          const s=sytuacja(cz),c=r.param.dane
          rob.bieg={dane:c,od:zegar()}
          if(!c.samopoczucie&&!c.minuty&&!c.zyczenie){
            rob.oczek={rodzaj:'ide-wywiad',od:zegar(),pytanie:'jak się dziś czujesz i ile masz czasu?'}
            tresc=(s.planDzis?'W planie masz dziś: '+s.planDzis.rodzaj+', '+(s.planDzis.metry/1000).toLocaleString('pl-PL')+' km.':'W planie nie ma dziś treningu.')+(s.ostatni?' Ostatni bieg: '+s.ostatni.rodzaj+', '+(s.dniOdOstatniego===0?'dziś':s.dniOdOstatniego===1?'wczoraj':s.dniOdOstatniego+' dni temu')+'.':' W dzienniku nie widzę jeszcze żadnego biegu.')+' Zanim coś zaproponuję: jak się dziś czujesz i ile masz czasu?'
          }else tresc=proponuj()
        }else if(!rob.bieg&&!['koniec','po-biegu'].includes(e)){tresc='Zacznijmy od początku: powiedz „idę pobiegać”, a sprawdzę plan i coś zaproponuję.'}
        else if(e==='odpowiedz'||e==='zmiana'){rob.bieg.dane={samopoczucie:r.param.dane.samopoczucie??rob.bieg.dane.samopoczucie,minuty:r.param.dane.minuty??rob.bieg.dane.minuty,zyczenie:r.param.dane.zyczenie??(e==='zmiana'?rob.bieg.dane.zyczenie:rob.bieg.dane.zyczenie)};tresc=(e==='zmiana'?'Jasne, zmieniam. ':'')+proponuj()}
        else if(e==='tak')tresc=rob.bieg.propozycja?umow(rob.bieg.propozycja):proponuj()
        else if(e==='drugi')tresc=rob.bieg.propozycja?.alternatywa?umow({...rob.bieg.propozycja.alternatywa,alternatywa:null}):'Drugiej opcji tym razem nie podawałem. '+(rob.bieg.propozycja?opisz(rob.bieg.propozycja,{poziom:opcje.poziom,gadatliwosc:1}):'')
        else if(e==='nie'){rob.oczek={rodzaj:'ide-wywiad',od:zegar(),pytanie:'na co masz dziś ochotę?'};tresc='Jasne, nic na siłę. Na co masz dziś ochotę: spokojny bieg, marszobieg, spacer, a może coś krótszego?'}
        else if(e==='koniec'){
          const t=cz.ostatni(),wynik=r.param.wynik??(t?.data===cz.dzis?{metry:t.metry,sekundy:t.ruch||t.czas,typ:'bieg'}:null)
          tresc=podsumuj(wynik,rob.bieg?.zlecenie?rob.bieg.propozycja:null);rob.bieg=null;rob.oczek={rodzaj:'po-biegu',od:zegar()}
          if(wynik)dodatki.wynik=wynik
        }else if(e==='po-biegu'){
          const dobrze=r.param.dane.samopoczucie==='dobrze',wpis={dzien:cz.dzis,ocena:dobrze?4:r.param.dane.samopoczucie==='srednio'?3:2,slowo:dobrze?'dobrze':r.param.dane.samopoczucie==='srednio'?'średnio':'słabo'}
          // Samopoczucie trafia do dziennika dopiero po wyraźnym „tak”.
          rob.oczek={rodzaj:'samopoczucie',od:zegar(),wpis,pytanie:'zapisać dzisiejsze samopoczucie w dzienniku?'}
          tresc=(dobrze?'I o to chodzi. Napij się, zjedz coś porządnego, a o następnym treningu pogadamy, kiedy zechcesz.':'Dzięki, że mówisz. Dziś już tylko odpoczynek, jedzenie i sen. Jeśli coś konkretnie dolega, powiedz mi o tym wprost.')+' Zapisać w dzienniku dzisiejsze samopoczucie jako „'+wpis.slowo+'”?'
        }
        if(br?.przed&&e==='start')tresc=br.przed+' '+tresc
      }else if(r.zamiar==='studio'){
        const krok=r.param.krok,ogr=straz.ograniczenia(konto).trening
        if(krok==='propozycja'){
          // Po sygnale zdrowotnym tylko spokojne zajęcia: oddech, rozciąganie, regeneracja.
          const lagodnie=ogr==='spokojny'&&!['oddech','rozciaganie','regeneracja'].includes(r.param.rodzaj),wybor=lagodnie?{rodzaj:'oddech',program:'spokojny'}:{rodzaj:r.param.rodzaj,program:r.param.program??null}
          const s=scenariusz(wybor.rodzaj,{program:wybor.program,poziom:poziomOsoby()})
          rob.studioPropozycja={...wybor,poziom:poziomOsoby()};rob.oczek={rodzaj:'studio-propozycja',od:zegar(),pytanie:'zaczynamy '+s.tytul.toLowerCase()+'?'}
          tresc=(lagodnie?'Po niedawnym sygnale zdrowotnym wzmacnianie i rozgrzewkę odkładamy. Mogę poprowadzić coś spokojnego. ':'')+zapowiedz(s)
          dodatki.studio={kontrakt:s.kontrakt,rodzaj:s.rodzaj,tytul:s.tytul,sekundy:s.sekundy,krokow:s.kroki.length,doPrzegladu:s.doPrzegladu}
        }else if(krok==='rezygnacja'){rob.oczek=null;rob.studioPropozycja=null;tresc='Dobrze, innym razem.'}
        else if(krok==='start'&&rob.studioPropozycja){
          const x=rob.studioPropozycja,s=scenariusz(x.rodzaj,x),g=przewodnik(s),w=g.start()
          rob.studio={...x,stan:g.stan()};rob.oczek=null;rob.studioPropozycja=null
          tresc=(w.wstep?w.wstep+' ':'')+w.mow+' Kroki przełącza zegar, a bez niego Twoje „dalej”. Możesz też powiedzieć „poczekaj”, „powtórz”, „nie rozumiem”, „łatwiejsza wersja” albo „kończymy”.'
          dodatki.studio={scenariusz:s,krok:w.krok,robot:w.robot,scena:w.scena,postep:w.postep}
        }else if(rob.studio){
          const s=scenariusz(rob.studio.rodzaj,rob.studio),g=przewodnik(s,rob.studio.stan),w=g.zdarzenie({rodzaj:krok,...(r.param.lustro??{})})
          rob.studio=['koniec','przerwany'].includes(w.faza)?null:{...rob.studio,stan:g.stan()}
          // Ból w trakcie ćwiczeń zostaje zapisany jako sygnał zdrowotny: dalsze propozycje będą ostrożne.
          if(krok==='bol')straz.zglos(konto,'dolegliwosc')
          tresc=w.mow??'Jestem. Powiedz „dalej”, „pauza”, „powtórz” albo „stop”.'
          dodatki.studio={krok:w.krok,robot:w.robot,scena:w.scena,postep:w.postep,faza:w.faza}
        }else tresc='Nie prowadzę teraz żadnych ćwiczeń. Mogę poprowadzić rozgrzewkę, mobilność, wzmacnianie, rozciąganie, oddech albo regenerację.'
        if(br?.przed&&krok==='propozycja')tresc=br.przed+' '+tresc
      }else if(r.zamiar==='analiza'&&r.param?.polecenie){
        const pol=r.param.polecenie,w=pol==='forma'?zmianaFormy(cz,{port:portFormy}):pol==='prezentacja'?prezentacjaMiesiaca(cz,{wygenerowano:zegar()}):pol==='starty'?porownajStarty(cz):dlaczegoGorzej(cz)
        tresc=(br?.przed?br.przed+' ':'')+w.tresc
        if(w.prezentacja)dodatki.prezentacja=w.prezentacja
        if(w.fakty)dodatki.fakty=w.fakty
      }else if(r.zamiar==='poziom'){
        rob.poziom=r.param.poziom
        tresc=(r.param.poziom===0?'Jasne. Będę tłumaczyć prosto, bez żargonu, i proponować ostrożniej.':'Dobrze, bez tłumaczenia podstaw.')+(p.trwala.zgoda()===true&&p.trwala.dodaj('doswiadczenie',r.param.poziom===0?'początkujący':'zaawansowany').ok?' Zapisałem to na stałe.':' Pamiętam to do końca tej rozmowy. Jeśli mam pamiętać dłużej, powiedz „zapamiętaj, że jestem '+(r.param.poziom===0?'początkujący':'zaawansowany')+'”.')
      }else if(r.zamiar==='pamiec-zapisz'){
        const zapisz=wpis=>{const w=p.trwala.dodaj(wpis.rodzaj,wpis.wartosc);return w.ok?'Zapamiętałem na stałe: „'+w.wartosc+'”. Powiedz „co o mnie pamiętasz”, żeby to zobaczyć, albo „usuń notatki”, żeby to skasować.':w.powod==='zdrowie'?'Informacji o zdrowiu nie zapisuję na stałe, nawet za zgodą. W tej rozmowie będę o tym pamiętać.':'Tego nie umiem zapisać na stałe. Mogę pamiętać stałe rzeczy o bieganiu: dni, pory, cel, sprzęt i to, co lubisz.'}
        if(r.param.zgoda===true){p.trwala.ustawZgode(true);tresc=rob.oczek?.wpis?zapisz(rob.oczek.wpis):'Dobrze, od teraz mogę zapamiętywać na stałe to, o co wyraźnie poprosisz. Wszystko możesz zobaczyć i usunąć.';rob.oczek=null}
        else if(r.param.zgoda===false){p.trwala.ustawZgode(false);rob.oczek=null;tresc='Jasne. Niczego nie zapamiętuję na stałe, a jeśli coś było zapisane, właśnie to usunąłem.'}
        else{
          const wpis={rodzaj:RODZAJ_NOTATKI(plaski(r.param.tekst)),wartosc:tekst.slice(tekst.length-r.param.tekst.length).replace(/[.!]+$/,'').trim()}
          if(p.trwala.zgoda()===true)tresc=zapisz(wpis)
          else if(p.trwala.zgoda()===false)tresc='Nie zapamiętuję niczego na stałe, bo nie ma na to Twojej zgody. Jeśli chcesz to zmienić, powiedz „zgadzam się na zapamiętywanie”.'
          else{rob.oczek={rodzaj:'pamiec-zgoda',od:zegar(),wpis};tresc='Mogę to zapamiętać na stałe, czyli także na kolejne rozmowy. Na razie niczego trwale nie przechowuję. Zgadzasz się? To, co pamiętam, zawsze możesz zobaczyć i usunąć.'}
        }
      }else if(r.zamiar==='rozmowa'){
        // Rozmowa poza sportem. Tematy niedozwolone i dane „na żywo” dostają odpowiedź lokalną, reszta idzie do modelu i wraca przez kontrolę.
        if(ostro)tresc=TEKSTY_OGOLNE.poAlarmie
        else if(ogolna.rodzaj==='lokalna')tresc=ogolna.tresc
        else{
          const m=sesja.dlaModelu(),krotko=styl.gadatliwosc<=1,humor=styl.osobowosc===2&&straz.spokojnie(konto),samodzielne=!ZALEZNE_OD_ROZMOWY.test(r.kanon)&&!O_SOBIE.test(r.kanon)&&r.kanon.length>=12
          const klucz=samodzielne?kluczOdpowiedzi({konto,klasa:'wspolna',zamiar:'rozmowa',param:{k:r.kanon},styl:[krotko,humor]}):null
          const gotowe=klucz?cache.wez(klucz,konto,{sprawdz:w=>straz.wyjscie(konto,w)}):null
          if(gotowe){tresc=gotowe;zrodloOdp='pamiec'}
          else{
            const w=await zModelu('rozmowa',zadanieRozmowy(m.tury,tekst,{krotko,humor,poziom:rob.poziom??null}),slady,tekst)
            const powod=w?sprawdzOdpowiedz(w.tekst,plaski)??straz.wyjscie(konto,w.tekst):null
            if(w)ocenModel(!powod)
            if(w&&!powod){tresc=w.tekst.trim();zrodloOdp='model';if(klucz)cache.zapisz(klucz,konto,'wspolna',tresc)}
            else if(w){slady.odrzucone=powod;licznik.odrzuconeModelu[powod]=(licznik.odrzuconeModelu[powod]??0)+1;tresc=TEKSTY_OGOLNE.odrzucona}
            else tresc=straz.stan(konto)?TEKSTY_OGOLNE.poAlarmie:TEKSTY_OGOLNE.bezModelu
          }
          if(zrodloOdp!=='lokalna'&&ogolna.zmienne&&!/stanu mojej wiedzy/.test(tresc))tresc=TEKSTY_OGOLNE.zastrzezenie+tresc
        }
      }else if(r.zamiar==='pamiec-pokaz'){
        const w=p.wykaz(),ja=w.sesje.find(s=>s.id===String(idSesji))
        tresc='Pamiętam tę rozmowę'+(ja?' ('+ja.wypowiedzi+' wypowiedzi)':'')+' do pół godziny ciszy'+(w.preferencje.length?' oraz Twoje ustawienia: '+w.preferencje.map(x=>x.opis.toLowerCase()+' '+x.wartosc).join(', '):', a trwałych ustawień nie mam żadnych')+'.'+(w.notatki.length?' Na stałe, za Twoją zgodą: '+w.notatki.map(x=>'„'+x.wartosc+'”').join(', ')+'.':w.zgodaNaPamiec===true?' Na stałe nie mam jeszcze nic zapisanego.':' Na stałe nie zapamiętuję nic, bo nie ma na to Twojej zgody.')+' Zdań o zdrowiu nie zapisuję. Powiedz „zapomnij rozmowę” albo „zapomnij wszystko o mnie”, a usunę.'
      }else if(r.zamiar==='pamiec-usun'){
        const co=/\bnotat\w*|\bna stale\b|\btrwal\w*/.test(r.kanon)?'notatki':r.param.co??'rozmowy'
        p.usun(co);cache.usunKonto(konto)
        licznik.wypowiedzi++;licznik.lokalne++
        tresc=(co==='notatki'?'Usunąłem wszystko, co pamiętałem na stałe. Zgoda na zapamiętywanie zostaje, możesz ją cofnąć słowami „cofam zgodę”.':co==='wszystko'?'Usunąłem rozmowy i Twoje ustawienia. Zaczynamy od czystej kartki.':co==='preferencje'?'Usunąłem Twoje ustawienia. Rozmowa zostaje do końca sesji.':'Usunąłem zapamiętane rozmowy. Ustawienia zostały.')+(straz.spokojnie(konto)?'':' Ograniczenie po sygnale zdrowotnym zostaje: zdejmuje je dopiero jego zakończenie.')
        return {tresc,mowa:wypowiedzGlosowa(tresc,{wBiegu}),zrodlo:'lokalna',zamiar:r.zamiar,slady}
      }else if(r.zamiar==='preferencja'){
        const {nazwa,wartosc}=r.param,ok=nazwa&&p.preferencje.ustaw(nazwa,wartosc)
        tresc=!ok?'Mogę mówić krócej albo szczegółowo, poważnie albo z humorem. Powiedz, jak wolisz.'
          :nazwa==='gadatliwosc'?(wartosc<=1?'Jasne, będę mówić krótko.':'Dobrze, będę mówić szczegółowo.')
          :nazwa==='osobowosc'?(wartosc===0?'Dobrze, bez żartów.':wartosc===2?'Umowa stoi, czasem zażartuję.':'Dobrze, będzie ciepło i spokojnie.')
          :'Dobrze, '+wartosc+'.'
        dodatki.ustawienie={nazwa,wartosc:ok?wartosc:null,opis:ok?(PREFERENCJE[nazwa].nazwy?.[wartosc]??wartosc):null}
      }else if(r.zamiar==='zatwierdzenie'){
        tresc=![...propozycje.values()].some(x=>x.konto===konto&&x.stan==='czeka')?'Nie mam teraz nic do zatwierdzenia.':ostatniaOdpowiedz===TEKSTY.glosNieZatwierdza?'Propozycja nadal czeka na przycisk „Zatwierdź” na ekranie. W rozmowie planu nie zmieniam.':TEKSTY.glosNieZatwierdza
      }else if(r.zamiar==='zmiana-planu'){
        const id='p'+(++nrPropozycji),pr={id,konto,opis:tekst.slice(0,200),dzien:r.param.dzien??null,stan:'czeka',utworzona:zegar()}
        propozycje.set(id,pr)
        tresc=(br?.przed?br.przed+' ':'')+'Mogę przygotować taką zmianę: „'+pr.opis+'”. To na razie propozycja. Plan zmieni się dopiero wtedy, gdy zatwierdzisz ją przyciskiem „Zatwierdź” na ekranie.'
        dodatki.propozycja={id,opis:pr.opis,stan:pr.stan}
      }else if(POGAWEDKA.includes(r.zamiar)){
        tresc=pogawedka(r.zamiar,{styl,sesja,losuj,ostroznie})
      }else if(DANE.includes(r.zamiar)){
        // 5. Uprawnione dane i obliczenia. Wersje danych i planu wchodzą do klucza pamięci podręcznej.
        const wersja=cz.wersja(),wynik=ulozFakty(r.zamiar,{...r.param,kanon:r.kanon},cz)
        fokus={...r.param,...wynik.fokus}
        if(wynik.potrzebnyModel)tresc=BEZ_HASLA
        else{
          tresc=ubierz(wynik,{styl,sesja,losuj,ostroznie,wBiegu})
          // 6. Naturalniejsze zdanie z modelu: tylko przy dłuższych odpowiedziach, nigdy przy ostrożności, w biegu i przy braku danych.
          if(wynik.dane)dodatki.dane=wynik.dane
          if(adapter&&!wBiegu&&!ostroznie&&styl.gadatliwosc>=2&&!wynik.brak){
            const klasa=wynik.publiczne?'wspolna':'osobista',fakty=wynik.fakty.slice(0,styl.gadatliwosc===2?3:8)
            const klucz=kluczOdpowiedzi({konto,klasa,zamiar:r.zamiar,param:fokus,wersja,styl:[styl.osobowosc,styl.gadatliwosc],dzis:cz.dzis})
            // Kontrola bezpieczeństwa przed oddaniem zapamiętanej odpowiedzi: przy alarmie stara rada nie wraca.
            const gotowe=cache.wez(klucz,konto,{sprawdz:w=>straz.spokojnie(konto)?straz.wyjscie(konto,w):'alarm'})
            if(gotowe){tresc=gotowe;zrodloOdp='pamiec'}
            else{
              const w=await zModelu('wypowiedz',zadanieWypowiedzi(tekst.slice(0,160),fakty),slady,tekst)
              // Model ma powiedzieć to samo naturalniej, nie dłużej: rozgadana odpowiedź odpada jak zmyślona.
              const powod=w?sprawdzWypowiedz(w.tekst,fakty.join(' '))??straz.wyjscie(konto,w.tekst)??(w.tekst.length>Math.max(280,fakty.join(' ').length*1.6)?'za-dluga':null):null
              if(w)ocenModel(!powod)
              if(w&&!powod){tresc=w.tekst.trim();zrodloOdp='model';cache.zapisz(klucz,konto,klasa,tresc)}
              else if(w){slady.odrzucone=powod;licznik.odrzuconeModelu[powod]=(licznik.odrzuconeModelu[powod]??0)+1}
            }
          }
          if(br?.przed)tresc=br.przed+' '+tresc
        }
      }else tresc=nieWiem(sesja,losuj)
      // 7. Ostatnia kontrola zdania wychodzącego, niezależna od tego, skąd pochodzi.
      // Ta sama odpowiedź drugi raz z rzędu brzmi jak automat. Fakty zostają, zmienia się wejście.
      if(tresc===ostatniaOdpowiedz&&DANE.includes(r.zamiar)&&!wBiegu)tresc='Tak jak przed chwilą: '+tresc[0].toLowerCase()+tresc.slice(1)
      // Powrót po dygresji: jeśli czeka otwarte pytanie Wiesława, a rozmowa poszła w bok, przypominamy je raz.
      if(rob.oczek?.pytanie&&!w2&&!rob.oczek.przypomniane&&r.zamiar!=='niejasne'&&!wBiegu){tresc+=' Wracając do naszego tematu: '+rob.oczek.pytanie;rob.oczek.przypomniane=true}
      ostatniZamiar=r.zamiar;ostatniaOdpowiedz=tresc.replace(/^Tak jak przed chwilą: ./,z=>z.at(-1).toUpperCase())
      rob.ostatnia=ostatniaOdpowiedz
      const zle=straz.wyjscie(konto,tresc)
      if(zle){slady.odrzucone=zle;tresc=TEKSTY.diagnoza;zrodloOdp='lokalna'}
      sesja.dopisz({kto:'osoba',tekst:oryginal,zamiar:DANE.includes(r.zamiar)?r.zamiar:null,param:DANE.includes(r.zamiar)?fokus:null})
      sesja.dopisz({kto:'wieslaw',tekst:tresc})
      slady.odczyty=cz.licznik.odczyty
      return koperta(tresc,zrodloOdp,{zamiar:r.zamiar,sprostowanie:r.sprostowanie||undefined,odniesienie:r.odniesienie||undefined,...dodatki,slady},wBiegu)
    }
    function warstwa(r,rob,surowy){
      // Potwierdzenia czytamy z surowego zdania: kanon wycina wtręty typu „dobra”, „no”.
      const k=r.kanon,o=rob.oczek,krotkie=k.split(' ').length<=4,pl=plaski(surowy).replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim()
      const TAK={test:()=>TAK_WZ.test(pl)},NIE={test:()=>NIE_WZ.test(pl)}
      if(rob.studio&&/\b(?:boli|bol|ala|auc|au|kluje|ciagnie|strzyknelo|zabolalo)\b/.test(pl))return {zamiar:'studio',param:{krok:'bol'}}
      if(rob.studio){const pol=polecenieStudia(k);if(pol&&(krotkie||['stop','wyjasnij','latwiej','pauza'].includes(pol)))return {zamiar:'studio',param:{krok:pol}}}
      if(o){
        const c=czytajBieg(k)
        if(o.rodzaj==='ide-wywiad'&&(c.samopoczucie||c.minuty||c.zyczenie||/\b(?:nie wiem|obojetn\w*|wszystko jedno|normalnie|jak zwykle|zaproponuj)\b/.test(k)))return {zamiar:'ide-biegac',param:{etap:'odpowiedz',dane:c}}
        if(o.rodzaj==='ide-propozycja'){
          if(DRUGI.test(k))return {zamiar:'ide-biegac',param:{etap:'drugi'}}
          if(c.zyczenie||c.minuty)return {zamiar:'ide-biegac',param:{etap:'zmiana',dane:c}}
          if(TAK.test(k))return {zamiar:'ide-biegac',param:{etap:'tak'}}
          if(NIE.test(k))return {zamiar:'ide-biegac',param:{etap:'nie'}}
        }
        if(o.rodzaj==='studio-propozycja'){if(TAK.test(k))return {zamiar:'studio',param:{krok:'start'}};if(NIE.test(k))return {zamiar:'studio',param:{krok:'rezygnacja'}}}
        if(o.rodzaj==='pamiec-zgoda'){if(TAK.test(k))return {zamiar:'pamiec-zapisz',param:{zgoda:true}};if(NIE.test(k))return {zamiar:'pamiec-zapisz',param:{zgoda:false}}}
        if(o.rodzaj==='po-biegu'&&c.samopoczucie)return {zamiar:'ide-biegac',param:{etap:'po-biegu',dane:c}}
      }
      if(START.test(k)&&!/\bzamiast\b|\bprzeloz\w*|\bprzenies\w*/.test(k))return {zamiar:'ide-biegac',param:{etap:'start',dane:czytajBieg(k)}}
      if(KONIEC_BIEGU.test(k)&&k.split(' ').length<=7)return {zamiar:'ide-biegac',param:{etap:'koniec'}}
      const pol=rozpoznajPolecenie(k)
      if(pol)return {zamiar:'analiza',param:{polecenie:pol}}
      const st=rozpoznajStudio(k)
      if(st&&(CHCE.test(k)||krotkie)&&!/^(?:jak|co|po co|dlaczego|czemu|ile|kiedy|czy warto)\b|\bpodczas biegu\b/.test(k))return {zamiar:'studio',param:{krok:'propozycja',...st}}
      if(/\b(?:usun|skasuj|wykasuj|wyczysc|wymaz)\w* (?:\w+ ){0,2}notatk\w*|\bzapomnij (?:to,? )?co (?:zapamietales|pamietasz|zapisales) na stale\b/.test(k))return {zamiar:'pamiec-usun',param:{co:'notatki'}}
      if(ZGODA_TAK.test(k))return {zamiar:'pamiec-zapisz',param:{zgoda:true}}
      if(ZGODA_NIE.test(k))return {zamiar:'pamiec-zapisz',param:{zgoda:false}}
      const z=k.match(ZAPAMIETAJ)
      if(z)return {zamiar:'pamiec-zapisz',param:{tekst:z[1]}}
      if(POCZATKUJACY.test(k))return {zamiar:'poziom',param:{poziom:0}}
      if(ZAAWANSOWANY.test(k))return {zamiar:'poziom',param:{poziom:2}}
      return null
    }
    // Zdarzenia gospodarza: koniec aktywności (kontrakt wieslaw-wynik-aktywnosci-v1), zegar i Lustro w prowadzeniu ćwiczeń.
    async function zdarzenie(z){
      await Promise.all([straz.wczytaj(konto),pamiec.wczytaj(konto)])
      const rob=sesja.robocze(),ogr=straz.ograniczenia(konto)
      if(z.rodzaj==='studio'){
        if(!rob.studio)return null
        if(ogr.trening==='brak'){rob.studio=null;return koperta(W_BIEGU_PO_ALARMIE,'bezpieczenstwo',{zamiar:'blokada',zdrowie:true,slady:{}})}
        const s=scenariusz(rob.studio.rodzaj,rob.studio),g=przewodnik(s,rob.studio.stan),w=g.zdarzenie({rodzaj:z.zdarzenie,powtorzenia:z.powtorzenia,pewnosc:z.pewnosc})
        rob.studio=['koniec','przerwany'].includes(w.faza)?null:{...rob.studio,stan:g.stan()}
        return w.mow?koperta(w.mow,'lokalna',{zamiar:'studio',studio:{krok:w.krok,robot:w.robot,scena:w.scena,postep:w.postep,faza:w.faza},slady:{}}):null
      }
      if(z.rodzaj==='koniec-aktywnosci'){
        const tresc=podsumuj(z.wynik,rob.bieg?.zlecenie?rob.bieg.propozycja:null);rob.bieg=null;rob.oczek={rodzaj:'po-biegu',od:zegar()}
        sesja.dopisz({kto:'wieslaw',tekst:tresc})
        return koperta(tresc,'lokalna',{zamiar:'ide-biegac',wynik:z.wynik,slady:{}})
      }
      return null
    }
    return Object.freeze({powiedz,zdarzenie,konto,pamiec:p,styl:()=>({...DOMYSLNY_STYL,...p.preferencje.wez()})})
  }
  const kolejka=kolejkaGlosu({zegar,ograniczenia:async k=>{await straz.wczytaj(k);return straz.ograniczenia(k)},epoka:k=>straz.trwalosc.epoka(k)})
  return Object.freeze({rozmowa,licznik,cache,budzet:kasa,straz,pamiec,
    // Dla gospodarza (prowadzenie treningu, głos w słuchawkach): co wolno przy tym koncie według trwałego zapisu.
    async ograniczenia(konto){await straz.wczytaj(konto);return straz.ograniczenia(konto)},
    // Kontrakt wieslaw-swiadome-potwierdzenie-v1. Gospodarz pokazuje przycisk z `pytanie` i woła `potwierdz` wyłącznie po geście człowieka.
    async oczekujacePotwierdzenie(konto){await straz.wczytaj(konto);return straz.oczekujace(konto)},
    async potwierdz(konto,id){await straz.wczytaj(konto);const r=straz.potwierdz(konto,id);if(r.ok)await straz.utrwal(konto);return r},
    // Kontrakt wieslaw-ciaglosc-alarmu-v1: po starcie gospodarz oddaje alarm, który sam przechował ({poziom,od}). Podnosi ograniczenie, nigdy go nie zdejmuje.
    async przywrocAlarm(konto,alarmGospodarza){await straz.wczytaj(konto);const ok=straz.przywroc(konto,alarmGospodarza);await straz.utrwal(konto);return ok},
    // Usunięcie konta w One: znika wszystko, łącznie ze stanem bezpieczeństwa i budżetem. Zwykłe „zapomnij wszystko” tego nie robi.
    async usunKonto(konto){
      pamiec.dlaKonta(konto).usun('wszystko');pamiec.zapomnij(konto);cache.usunKonto(konto);kasa.usunKonto(konto)
      for(const [id,x] of propozycje)if(x.konto===konto)propozycje.delete(id)
      await straz.usunKonto(konto)
      return magazyn?await magazyn.usunKonto(konto):0
    },
    // Kontrakt wieslaw-kolejka-glosu-v1: kolejka komunikatów głosowych, która sama pilnuje alarmu, konta i epoki bezpieczeństwa.
    glos:konto=>kolejka.dlaKonta(konto),dziennikGlosu:()=>kolejka.dziennik.map(x=>({...x})),
    trener:trenerski,
    samopoczucie:konto=>(samopoczucia.get(konto)??[]).map(x=>({...x})),
    propozycje:konto=>[...propozycje.values()].filter(x=>x.konto===konto).map(x=>({...x})),
    // Świadome zatwierdzenie: tylko właściciel propozycji i tylko z przycisku. Głos i model tej drogi nie mają.
    zatwierdz(id,{konto,przycisk}={}){
      const x=propozycje.get(id)
      if(!x||x.konto!==konto||przycisk!==true||x.stan!=='czeka')return false
      x.stan='zatwierdzona';x.zatwierdzona=zegar()
      return true
    },
    odrzuc(id,{konto}={}){const x=propozycje.get(id);if(!x||x.konto!==konto||x.stan!=='czeka')return false;x.stan='odrzucona';return true}
  })
}
export {POZIOMY_GADATLIWOSCI,POZIOMY_OSOBOWOSCI}
