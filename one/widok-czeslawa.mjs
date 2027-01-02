import {wykres} from './signature.mjs'
import {share} from './design3/share.mjs'
import {wejscieDoWorld} from './laboratorium.mjs'
import {zapamietaj,zapomnij} from './ochrona-urzadzenia.mjs'
import {postac,portretAlive,ustawWybor,wybor,wybory} from './widok-postaci.mjs'
import {stanRozmowy} from './czeslaw/stany.mjs'
import {poLudzku,doPrzeczytania,bezSkrotow,HIPOTEZA,NAZWA_CZESCI} from './odpowiedz.mjs'
// Okno rozmowy z Wiesławem. Jedno dla wszystkich ról; osobowość i podpowiedzi wybiera serwer na podstawie roli z sesji i miejsca,
// z którego człowiek otworzył rozmowę (kalendarz, trening, profil, panel trenera). Odpowiedź jest zawsze zwykłym tekstem.
// Zmiany w One powstają wyłącznie z propozycji, którą człowiek zatwierdza tutaj przyciskiem.
// Serwer liczy na datach RRRR-MM-DD. Człowiek czyta „26 grudnia”, a rok tylko wtedy, gdy jest inny niż bieżący.
const slownie=t=>String(t).replace(/\b(20\d\d)-(\d\d)-(\d\d)\b/g,(calosc,r)=>{
  const d=new Date(calosc+'T12:00:00Z')
  return Number.isNaN(+d)?calosc:d.toLocaleDateString('pl-PL',{day:'numeric',month:'long',...(+r===new Date().getFullYear()?{}:{year:'numeric'}),timeZone:'UTC'})
})
const ZRODLO={lokalna:'z Twoich danych',model:'wygenerowane przez model',brak:''}
// Te same numery co w czeslaw/kryzys.mjs. Pilnuje tego czeslaw-kryzys.test.mjs.
const TELEFONY={'112':'112','800 70 2222':'800702222','116 111':'116111'}
// Publikacje pod kartą wiedzy: numer do wpisania w PubMed, bez odnośnika. One nie zna żadnych obcych adresów i nikomu nie zdradza, o co ktoś pyta.
const publikacja=z=>z.replace(/^pubmed:/,'PubMed ').replace(/^pmc:/,'').replace(/^doi:/,'DOI ')
const DNI_TYGODNIA=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'],W_DNIU=['w niedzielę','w poniedziałek','we wtorek','w środę','w czwartek','w piątek','w sobotę']
const DZIEN_W_LINII=/^(poniedziałek|wtorek|środa|czwartek|piątek|sobota|niedziela): /
// Bez odpowiedzi serwera okno nie wie, o czym było pytanie. Kto pisał o objawie, ma zobaczyć numer, a nie sam błąd.
const GDY_ZLE='Jeśli dzieje się coś złego ze zdrowiem, nie czekaj na mnie: zadzwoń pod 112. Gdy jest Ci bardzo ciężko: 800 70 2222, całą dobę.'
const BLEDY={'423':'Trening jest teraz wstrzymany, więc nic nie zapisuję. Gdy sprawa będzie wyjaśniona, poproś o zmianę jeszcze raz.','400':'Tego pytania nie da się wysłać. Skróć je albo usuń nietypowe znaki.','403':'Ta rola nie ma dostępu do Wiesława.','409':'Dane zmieniły się w międzyczasie. Odśwież widok.',
  '410':'Ta propozycja wygasła.','503':'Dane jeszcze się liczą. Zapytaj za chwilę jeszcze raz.','429':'Za dużo propozycji czeka na decyzję.','404':'Tej propozycji już nie ma.'}
// Tylko w pamięci otwartej karty: po restarcie serwera Wiesław nie wraca do zaleceń, o których wstrzymaniu już wiadomo (WIE-02).
let czuwanie=null,konto=null
const naSerwer=o=>o?{dla:o.dla,poziom:o.poziom,nr:o.nr}:null
export async function widokCzeslawa(miejsce,{root,el,przycisk,api,doWorld,doDnia,pytanie=null,idz=null},cel=null){
  // cel: zawodnik, o którym rozmawia trener. Idzie w każdym pytaniu; o dostępie rozstrzyga serwer.
  const m=miejsce??'ogolne',osoba=cel?{cel}:{},start=await api('czeslawStart',{miejsce:m,...osoba})
  root.dataset.czeslaw=start.osobowosc
  const okno=el(root,'div','','cz-okno'),kto=el(okno,'section','','cz-kto'),czat=el(okno,'section','','cz-czat')
  kto.setAttribute('aria-label','Kim jest Wiesław i co dziś ważne')
  czat.setAttribute('aria-label','Rozmowa')
  let figura
  if(!root.pf)figura=postac(kto,{kadr:globalThis.matchMedia?.('(max-width:700px)').matches?'portret':'popiersie',rozmiar:220})
  else if(document.documentElement.dataset.postac&&wybor()!=='text'){
    // Wyłącznie zatwierdzone wydanie. Podgląd BM_POSTAC nie jest zgodą na publikację.
    try{
      const {paczka,portret}=await import('./widok-paczki.mjs')
      const dane=await paczka()
      if(!dane.proba&&dane.wydanie===document.documentElement.dataset.postac){
        const ramka=el(kto,'div','','cz-portret')
        ramka.setAttribute('aria-hidden','true')
        figura=portret(ramka,dane,'portret')
      }
    }catch{/* Rozmowa tekstowa pozostaje dostępna bez zastępczej twarzy. */}
  }
  if(root.pf&&document.documentElement.hasAttribute('data-director')&&!document.documentElement.dataset.postac){
    figura=portretAlive(kto)
  }
  const tytul=root.querySelector(':scope>h1')
  if(tytul)kto.append(tytul)
  const status=el(kto,'output','','s4-stan')
  // faza: co się dzieje w oknie. Minę wybiera z niej stany.mjs, a przy odpowiedzi patrzy na jej kształt, nigdy na treść.
  const stan=(faza,opis,odpowiedz=null)=>{
    status.textContent=opis
    kto.dataset.stan=stanRozmowy(faza,odpowiedz)
    figura?.stan(kto.dataset.stan,{znakow:odpowiedz?.tresc?.length??0,trwale:faza==='pisze'||faza==='czeka'})
  }
  stan(start.historia.length?'cisza':'otwarcie',({trening:'Trening',kalendarz:'Plan tygodnia',panel:'Zespół',profil:'Profil',zawodnik:'Rozmowa o zawodniku'})[m]??'Rozmowa')
  el(kto,'p',start.powitanie,'sub')
  // Odprawa: co dziś ważne, zanim padnie pierwsze pytanie. Nie jest częścią rozmowy i nie jest zapisywana.
  if(start.odprawa){
    const o=el(kto,'details','','cz-odprawa')
    o.open=!root.pf&&globalThis.matchMedia?.('(min-width:900px)')?.matches===true
    el(o,'summary','Dzisiejsza odprawa')
    o.dataset.odprawa=start.osobowosc
    el(o,'b',start.odprawa.powitanie)
    for(const c of start.odprawa.czesci)el(o,'p',slownie(c.tekst))
  }
  const rozmowa=el(czat,'div','','czeslaw')
  rozmowa.setAttribute('role','log')
  rozmowa.setAttribute('aria-live','polite')
  rozmowa.setAttribute('aria-label','Rozmowa z Wiesławem')
  // Widać ją tylko nad pustą rozmową (signature.css).
  const zacheta=el(czat,'div','','cz-zacheta')
  el(zacheta,'b',cel?'O co chcesz zapytać?':start.osobowosc==='asystent'?'Porozmawiajmy o bieganiu':start.osobowosc==='trener'?'Porozmawiajmy o zespole':'Porozmawiajmy o studiu')
  const przyklad=cel?'zmianę w planie: „Skróć jutrzejszy bieg do 8 km” albo „Zamień wtorek z czwartkiem”. Zapisze':start.osobowosc==='asystent'?'zmianę: „Przesuń jutrzejszy trening na sobotę”. Zapisze':start.osobowosc==='trener'?'zmianę dla kogoś z zespołu, wystarczy imię: „Skróć Ani jutrzejszy bieg do 8 km”. Zapisze':'zmianę. Zapisze'
  el(zacheta,'span','Wybierz pytanie albo napisz własne. Mogę też przygotować '+przyklad+' się dopiero po Twoim „Zatwierdź”.')
  // Karta: tydzień po przymiarce albo dwa okresy obok siebie. Te same liczby są w odpowiedzi słowami.
  const pokazKarte=(d,karta)=>{
    const box=el(d,'section','','wi-wariant')
    const dystans=m=>(m/1000).toLocaleString('pl-PL')+' km'
    if(karta.plan){
      const inny=karta.plan.some(j=>j.po!==j.data),nr=d=>new Date(d+'T12:00:00Z').getUTCDay(),data=d=>Number(d.slice(8))+'.'+d.slice(5,7)
      el(box,'small',inny?'Podgląd · bez zapisu':'Plan tygodnia')
      const l=el(box,'ul')
      for(const j of karta.plan){
        const r=el(l,'li','','wi-jednostka')
        el(r,'b',DNI_TYGODNIA[nr(j.po)]+' '+data(j.po))
        el(r,'span',j.typ)
        el(r,'strong',j.metry?dystans(j.metry):j.minuty?j.minuty+' min':'')
        if(j.po!==j.data)el(r,'em','teraz '+W_DNIU[nr(j.data)])
      }
      if(doDnia)przycisk(box,'Zobacz w planie',()=>doDnia(karta.plan[0].data))
    }else if(karta.okresy){
      el(box,'small','Dystans · porównanie')
      const max=Math.max(...karta.okresy.map(x=>x.metry))
      for(const x of karta.okresy){
        const r=el(box,'div','','wi-pomiar')
        el(r,'span',x.nazwa)
        el(r,'strong',dystans(x.metry))
        const pasek=el(r,'meter')
        pasek.max=max
        pasek.value=x.metry
        pasek.setAttribute('aria-label',x.nazwa)
        pasek.setAttribute('aria-valuetext',dystans(x.metry))
      }
    }
    return true
  }
  // Odpowiedź analityczna przychodzi w częściach. Fakt, hipoteza, rekomendacja i uwaga mają własne podpisy, żeby nikt nie wziął
  // przypuszczenia za pewnik. Odpowiedź z danymi o zdrowiu nie jest zapisywana i okno mówi to od razu.
  const dymek=(kto,tekst,zrodlo=null,{czesci=null,zdrowie=false,pilne=false,puenta=null,wstep=null,notatka=null,karta=null,utrwal=false,edukacja=null,diagnostyka=null,world=null,propozycja=null,osoba:oKim=null,rozmowa:slowaModelu=null}={})=>{
    const d=el(rozmowa,'div','','cz-dymek')
    d.dataset.kto=kto
    el(d,'b',kto==='czlowiek'?'Ty':'Wiesław'+(oKim?' · '+oKim:'')+(zrodlo&&ZRODLO[zrodlo]?' · '+((cel||oKim)&&zrodlo==='lokalna'?'z danych zawodnika, które dziś widzisz':ZRODLO[zrodlo]):'')+(zdrowie?' · o zdrowiu, nie zapisuję':''))
    // Wstęp: jedno zdanie Wiesława na otwarcie. Osobno od danych, tak jak puenta.
    if(wstep)el(d,'p',wstep,'sub').dataset.wstep=''
    const zKarta=karta&&!pilne&&!zdrowie&&start.osobowosc==='asystent'?karta:null
    let pokazana=!zKarta
    const mow=t=>slownie(cel||oKim?t:bezSkrotow(t))
    const uklad=kto==='czlowiek'?null:poLudzku({czesci,zdrowie,pilne,propozycja})
    // Zdanie ułożone przez model stoi pierwsze i jest podpisane. Odpowiedź One, z której powstało, jest pod spodem w całości.
    let gdzie0=d
    if(slowaModelu){
      el(d,'p',slowaModelu.tekst)
      el(d,'small','Zdanie ułożył model językowy z danych One.')
      gdzie0=el(d,'details','','wi-skad')
      el(gdzie0,'summary','Dane One')
    }
    if(uklad){
      const pokaz=(gdzie,l)=>{
        let blok=null
        for(const c of l){
          if(blok?.dataset.czesc!==c.rodzaj){
            blok=el(gdzie,'div')
            blok.dataset.czesc=c.rodzaj
            if(c.rodzaj==='hipoteza')el(blok,'small',HIPOTEZA)
          }
          el(blok,'p',mow(c.tekst))
        }
      }
      pokaz(gdzie0,uklad.glowne)
      if(uklad.szczegoly.length){
        const wiecej=el(d,'details','','wi-skad')
        el(wiecej,'summary','Skąd to wiem')
        pokaz(wiecej,uklad.szczegoly)
      }
    }
    // Dni tygodnia pokazuje karta, w tym samym miejscu zdania. W historii rozmowy, już bez karty, zostają słowami.
    else for(const linia of String(tekst).split('\n')){
      if(zKarta?.plan&&DZIEN_W_LINII.test(linia)){if(!pokazana)pokazana=pokazKarte(d,zKarta)}
      // Historia i dawne rozmowy trzymają samą treść, razem z nazwami części na początku wiersza.
      else el(gdzie0,'p',kto==='czlowiek'?linia:mow(linia.replace(NAZWA_CZESCI,'')))
    }
    if(!pokazana)pokazKarte(d,zKarta)
    // Gdy trzeba dzwonić, numer jest przyciskiem. W odpowiedzi są tylko numery z listy (kryzys.mjs).
    if(pilne){
      const dzwon=el(d,'div','','cz-telefony')
      for(const [n,nr] of Object.entries(TELEFONY))if(String(tekst).includes(n))el(dzwon,'a','Zadzwoń · '+n,'sig-przycisk').href='tel:'+nr
    }
    // Słowa dopisane do treningu przez człowieka stoją osobno, z podpisem, kto je napisał.
    if(notatka){
      const n=el(d,'blockquote',notatka.tekst)
      el(n,'cite',notatka.od==='trener'?'Od trenera':'Twoja notatka')
    }
    if(puenta){
      el(d,'p',puenta,'sub').dataset.puenta=''
      if(!cel&&!zdrowie&&zrodlo==='lokalna'&&start.osobowosc==='asystent')share(d,'Wiesław',[['Po treningu',puenta]],'bieg')
    }
    if(!cel&&!zdrowie&&start.osobowosc==='asystent'&&czesci?.length){
      const dodatek=el(d,'div')
      przycisk(dodatek,'Zestaw z moimi tygodniami',async()=>{
        const x=await api('analiza',{})
        if(!dodatek.isConnected)return
        const l=x.tygodnie.slice(-8)
        dodatek.replaceChildren()
        if(!l.some(w=>w.treningi&&w.metry))return el(dodatek,'p','Nie ma jeszcze biegów z dystansem do porównania.')
        wykres(dodatek,{tytul:'Biegi · km',opis:'Twój dziennik, tylko biegi z dystansem. Strzałki zmieniają tydzień.',
          x:l.map(w=>w.od),krotko:d=>d.slice(8)+'.'+d.slice(5,7),etykieta:d=>'Od '+slownie(d),wartosc:v=>(v/1000).toLocaleString('pl-PL')+' km',
          osY:v=>String(v/1000),niepelny:l.flatMap((w,i)=>w.trwa?[i]:[]),
          serie:[{nazwa:'Dystans',rodzaj:'slupek',kolor:'#e8561e',wartosci:l.map(w=>w.treningi&&w.metry?w.metry:null)}]})
      })
    }
    // Styl z rozmowy działa od razu, ale tylko teraz. Jednym naciśnięciem staje się ustawieniem.
    if(utrwal){
      const zapamietaj=przycisk(d,'Zapamiętaj na stałe',async()=>{zapamietaj.remove();return pytaj('Zapamiętaj to na stałe')})
    }
    // Wiedza ogólna: krótka odpowiedź stoi w dymku, a szerszy opis, granice i publikacje rozwija osoba, która chce więcej.
    if(edukacja){
      const w=el(d,'details','','wi-zrodlo')
      el(w,'summary',edukacja.nazwa+' · więcej i źródła')
      for(const z of [edukacja.prosto,edukacja.glebiej])if(!String(tekst).includes(z))el(w,'p',z)
      el(w,'p','Przydaje się, '+edukacja.kiedy+(String(tekst).includes(edukacja.ograniczenia)?'':' '+edukacja.ograniczenia))
      el(w,'p','Co się mierzy: '+edukacja.metryki+'. Pewność dowodów: '+edukacja.pewnosc+'.')
      el(w,'p','Publikacje: '+edukacja.zrodla.map(publikacja).join(', ')+'.')
    }
    // Tylko w warsztacie na własnym komputerze (BM_WIESLAW_WARSZTAT): co zostało przeczytane i ile to trwało.
    if(diagnostyka){
      const w=el(d,'details','','wi-zrodlo'),x=diagnostyka
      el(w,'summary','Diagnostyka · '+x.ms+' ms')
      for(const [k,v] of [['Rodzaj pytania',x.intencja],['Źródła',x.zrodla.join(', ')||'bez odczytu'],['Narzędzia',x.narzedzia.join(', ')||'brak'],['Silnik',x.mechanizm],['Kontrola',x.kontrola]])el(w,'p',k+' · '+v)
    }
    const jezioro=world&&start.osobowosc==='asystent'?wejscieDoWorld(doWorld):null
    if(jezioro)przycisk(d,jezioro.nazwa+' · '+jezioro.oznaczenie,jezioro.otworz,'glowny')
    // Długą odpowiedź czyta się od początku. Krótka może zostać tam, gdzie się zmieściła.
    if(!root.pf)d.scrollIntoView?.({block:d.offsetHeight>innerHeight*.5?'start':'nearest'})
    return d
  }
  for(const w of start.historia)dymek(w.kto,w.tekst,w.zrodlo)
  // Otwarta sprawa zdrowotna. Zdanie w rozmowie jej nie zamyka: człowiek wybiera pełne zdanie i potwierdza je drugim dotknięciem.
  // Numer sprawy pochodzi z serwera. Gdy na innym urządzeniu doszło coś nowego, stare potwierdzenie niczego nie zamknie.
  // Pomoc pozostaje poza wymienianą treścią obu etapów wyjaśnienia.
  const pomoc=rodzic=>{
    const a=el(rodzic,'a','Zadzwoń · 112','cz-ratunek')
    a.href='tel:112'
    a.setAttribute('aria-label','Zadzwoń · 112 — numer alarmowy')
    return a
  }
  const ratunek=pomoc(okno)
  kto.after(ratunek)
  const ogloszenie=el(czat,'div','','cz-alarm-status')
  ogloszenie.setAttribute('role','alert')
  const sprawa=el(czat,'section','','cz-sprawa')
  sprawa.setAttribute('aria-label','Sprawa zdrowotna')
  rozmowa.after(sprawa)
  let wstrzymany=false
  const pokazSprawe=(w,pokaz=false)=>{
    if(!osoba.cel&&!!w?.blokada!==wstrzymany){wstrzymany=!wstrzymany;dispatchEvent(new Event('one:wstrzymanie'))}
    ratunek.hidden=!w?.blokada
    if(!w?.blokada)ogloszenie.textContent=''
    sprawa.replaceChildren()
    sprawa.hidden=!w
    // Dopóki trening jest wstrzymany, obok rozmowy nie ma zachęt do planu. Także po odświeżeniu strony.
    okno.toggleAttribute('data-wstrzymany',!!w?.blokada)
    if(!w)return
    // Po odświeżeniu strony rozmowa bywa pusta. Słowa ochrony i telefon muszą stać na ekranie bez zadawania pytania.
    const uwaga=w.blokada&&!pokaz&&!rozmowa.childElementCount?start.odprawa?.czesci?.[0]?.tekst:null
    if(uwaga){
      el(sprawa,'p',uwaga)
      const dzwon=el(sprawa,'div','','cz-telefony')
      for(const [n,nr] of Object.entries(TELEFONY))if(n!=='112'&&uwaga.includes(n))el(dzwon,'a','Zadzwoń · '+n,'sig-przycisk').href='tel:'+nr
    }
    if(!pokaz){przycisk(sprawa,w.przycisk,()=>{pokazSprawe(w,true)});return}
    const pytanie=el(sprawa,'p',w.pytanie)
    pytanie.tabIndex=-1
    pytanie.focus()
    const zamknij=o=>async()=>{
      let r
      try{r=await api('czeslawWyjasnij',{nr:w.nr,powod:o.powod,potwierdzam:true})}catch(e){
        if(e.message!=='409')throw e
        pokazSprawe((await api('czeslawStart',{miejsce:m})).wyjasnienie??null)
        return 'Od tamtej pory coś się zmieniło. Sprawdź jeszcze raz.'
      }
      if(r.zamkniete){czuwanie=null;if(konto)zapomnij(konto)}
      dymek('czeslaw',r.tresc,'brak',{zdrowie:true})
      pokazSprawe(r.wyjasnienie)
      return r.zamkniete?'Potwierdzone.':'Nie zapisałem.'
    }
    for(const o of w.opcje)przycisk(sprawa,o.tekst,()=>{
      sprawa.replaceChildren()
      const opis=el(sprawa,'p','Potwierdzasz: „'+o.tekst+'”')
      opis.tabIndex=-1
      opis.focus()
      przycisk(sprawa,'Tak, potwierdzam',zamknij(o),'glowny')
      przycisk(sprawa,'Wróć do pytania',()=>{pokazSprawe(w,true)})
    })
    przycisk(sprawa,'Jeszcze nie',()=>{pokazSprawe(w);sprawa.querySelector('button')?.focus();return 'Trening dalej czeka.'})
  }
  pokazSprawe(start.wyjasnienie??null)
  // Po zgubionej odpowiedzi nie wiadomo, czy powstała propozycja: następna udana odpowiedź odświeża listę.
  let zgubiona=false,lektorOne
  const pytaj=async tekst=>{
    const t=tekst.trim()
    if(!t)return root.pf?undefined:'Wpisz pytanie.'
    const zakonczGlos=lektorOne?.pytanie?.()
    const moje=dymek('czlowiek',t)
    stan('czeka','Analizuję…')
    try{
      const w=await api('czeslaw',{tekst:t,miejsce:m,powierzchnia:'one',tylkoRozmowa:true,...osoba,...(czuwanie&&!osoba.cel?{ostroznosc:czuwanie}:{})})
      if(!osoba.cel){czuwanie=naSerwer(w.ostroznosc);if(w.ostroznosc?.dla)konto=w.ostroznosc.dla;if(konto)zapamietaj(konto,w.ostroznosc);pokazSprawe(w.wyjasnienie??null);if(w.wyjasnienie?.blokada)pokazPropozycje((await api('czeslawPropozycje',{})).propozycje)}
      if(!osoba.cel&&w.wyjasnienie?.blokada&&w.zapisAlarmu==='nieudany'){
        ogloszenie.textContent='Rozpoznałem alarm, ale serwer nie potwierdził zapisu. Pamięta go to urządzenie. Na innym powiedz mi o tym jeszcze raz. Nie zaczynaj treningu. W razie zagrożenia dzwoń pod 112.'
      }else ogloszenie.textContent=''
      stan('odpowiedz','Odpowiedź gotowa',w)
      // Przy objawie i przy najtrudniejszych słowach nie ma obok zachęt do rozmowy o planie.
      okno.toggleAttribute('data-pilne',w.pilne===true)
      const odpowiedz=dymek('czeslaw',w.tresc,w.zrodlo,{rozmowa:w.rozmowa,czesci:w.czesci,zdrowie:w.zdrowie===true,pilne:w.pilne===true,puenta:w.puenta,wstep:w.wstep,notatka:w.notatka,karta:w.karta,utrwal:w.doUtrwalenia===true,edukacja:w.edukacja,diagnostyka:w.diagnostyka,world:w.world,propozycja:w.propozycja,osoba:w.osoba})
      zakonczGlos?.({...w,tresc:doPrzeczytania(w,{trener:!!(cel||w.osoba)})})
      if(idz&&!w.zdrowie&&!w.pilne&&!w.propozycja&&w.zrodlo==='lokalna'){
        const temat=t.toLocaleLowerCase('pl')
        if(/plan|dzis|dziś|jutr|tygod|weekend|biegam/.test(temat))przycisk(odpowiedz,'Otwórz plan i wykonanie',()=>idz('Plan i wykonanie'))
        else if(/wczoraj|ostatni|podsumuj bieg|jak mi posz/.test(temat))przycisk(odpowiedz,'Przejdź do dziennika',()=>idz('Dziennik treningów'))
        else if(root.pf&&/nie rozumiem|nie wiem, (o co|co masz)|doprecyzuj|nie potrafię odpowiedzieć/i.test(w.tresc)){
          przycisk(odpowiedz,'Sprawdź plan',()=>idz('Plan i wykonanie'))
          przycisk(odpowiedz,'Zobacz treningi',()=>idz('Dziennik treningów'))
        }
      }
      // Odpowiedź przygotowała propozycję: lista pod rozmową pokazuje ją od razu, z przyciskami decyzji.
      if(w.propozycja||w.odrzucono||zgubiona)pokazPropozycje((await api('czeslawPropozycje',{})).propozycje)
      zgubiona=false
      // Decyzja ma być na ekranie razem z odpowiedzią, a nie pod przyklejonym polem do pisania.
      if(w.propozycja&&!root.pf){
        czekajace.style.scrollMarginBottom=pisz.offsetHeight+(parseFloat(getComputedStyle(pisz).bottom)||0)+14+'px'
        czekajace.scrollIntoView?.({block:'end'})
      }
    }catch(e){
      zakonczGlos?.(null)
      stan('blad','Nie udało się odpowiedzieć')
      // Bez sieci pytanie wraca do pola, żeby nie pisać go drugi raz. Wygasłą sesją i błędem serwera zajmuje się panel.
      if(['TypeError','TimeoutError'].includes(e.name)){
        zgubiona=true
        moje.remove()
        pole.value=t
        return 'Nie ma połączenia, więc odpowiedź nie doszła. Pytanie czeka w polu. '+GDY_ZLE
      }
      if(['500','502','503','504'].includes(e.message)){
        zgubiona=true
        moje.remove()
        pole.value=t
        return 'Nie zdążyłem odpowiedzieć. Pytanie czeka w polu, spróbuj za chwilę. '+GDY_ZLE
      }
      if(!Object.hasOwn(BLEDY,e.message))throw e
      return BLEDY[e.message]
    }
  }
  // Propozycje: to jedyne miejsce, w którym Wiesław może cokolwiek zmienić, i zawsze rękami człowieka.
  const czekajace=el(czat,'section','','cz-propozycje')
  const pisz=el(czat,'div','','cz-pisz'),skroty=el(pisz,'div','','cz-skroty')
  for(const p of start.podpowiedzi.slice(0,root.pf?3:undefined))przycisk(skroty,p,()=>pytaj(p))
  const opis=el(pisz,'label'),pole=el(opis,'input')
  el(opis,'span','Pytanie do Wiesława')
  opis.prepend(opis.lastChild)
  pole.oninput=()=>pole.value.trim()?stan('pisze','Piszesz…'):stan('cisza','Rozmowa')
  pole.maxLength=1000
  pole.autocomplete='off'
  pole.enterKeyHint='send'
  pole.placeholder={asystent:'Zapytaj o trening, formę albo start',trener:cel?'Zapytaj o tego zawodnika':'Zapytaj o zespół',recepcjonista:'Zapytaj o zajęcia i stanowiska'}[start.osobowosc]??''
  // Na komputerze kursor zostaje w polu, żeby pisać dalej. Na telefonie nie, bo klawiatura zasłoniłaby odpowiedź.
  const wroc=()=>{if(globalThis.matchMedia?.('(pointer:fine)').matches)setTimeout(()=>pole.isConnected&&pole.focus({preventScroll:true}))}
  const wyslij=przycisk(pisz,'Zapytaj',async()=>{
    if(root.pf&&(!pole.value.trim()||pole.readOnly)){if(!pole.readOnly)wroc();return}
    const w=await pytaj(pole.value)
    if(!w)pole.value=''
    wroc()
    return w
  },'glowny')
  pole.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();wyslij.click()}}
  const pokazPropozycje=wszystkie=>{
    // W rozmowie o jednej osobie stoją propozycje o niej. O pozostałych okno mówi, że czekają, i gdzie.
    const lista=cel?wszystkie.filter(p=>!p.cel||p.cel===cel):wszystkie,obok=wszystkie.length-lista.length
    czekajace.replaceChildren()
    if(!lista.length&&!obok)return
    el(czekajace,'h2',root.pf?'Do decyzji':'Propozycje Wiesława')
    el(czekajace,'p',root.pf?'Zmiana wymaga zatwierdzenia w ciągu doby.':'Nic się nie zmieni, dopóki nie zatwierdzisz. Propozycja wygasa po dobie.','sub')
    for(const p of lista){
      const blok=el(czekajace,'div','','uwaga')
      blok.dataset.propozycja=p.narzedzie
      if(p.cel)el(blok,'small',p.osoba??'Osoba spoza Twojego zespołu')
      el(blok,'b',slownie(p.opis))
      if(!root.pf)el(blok,'p','Teraz jeszcze nic się nie zmieniło.','sub')
      const decyzja=typ=>async()=>{
        try{await api(typ,{id:p.id})}catch(e){
          if(e.message==='403'){pokazPropozycje((await api('czeslawPropozycje',{})).propozycje);return 'Serwer odmówił: nie masz dziś uprawnień do tej zmiany.'}
          if(!Object.hasOwn(BLEDY,e.message))throw e
          pokazPropozycje((await api('czeslawPropozycje',{})).propozycje)
          return e.message==='409'?'Dane zmieniły się, odkąd ją przygotowałem, więc nic nie zapisuję. Poproś jeszcze raz, policzę od nowa.':BLEDY[e.message]
        }
        pokazPropozycje((await api('czeslawPropozycje',{})).propozycje)
        stan(typ==='czeslawZatwierdz'?'zatwierdzono':'odrzucono',typ==='czeslawZatwierdz'?'Zapisane':'Rozmowa')
        return typ==='czeslawZatwierdz'?'Zatwierdzono. Zmiana jest zapisana.':'Odrzucono.'
      }
      const wiersz=el(blok,'div','','wiersz')
      przycisk(wiersz,'Zatwierdź',decyzja('czeslawZatwierdz'),'glowny')
      przycisk(wiersz,root.pf?'Zostaw bez zmian':'Odrzuć',decyzja('czeslawOdrzuc'))
    }
    if(obok)el(czekajace,'p','Na decyzję czekają też propozycje o innych zawodnikach · '+obok+'. Zobaczysz je w rozmowie o zespole.','sub')
  }
  pokazPropozycje(start.propozycje)
  // Powrót do karty, po potwierdzeniu dostępu przez panel: sprawa mogła powstać albo zostać wyjaśniona na innym urządzeniu. Otwartego właśnie potwierdzenia nie zamykamy.
  if(!cel){
    const sprawdz=async()=>{
      if(!okno.isConnected)return document.removeEventListener('one:powrot',sprawdz)
      if(sprawa.querySelector('p'))return
      try{
        const w=await api('czeslawStart',{miejsce:m})
        if(!okno.isConnected||sprawa.querySelector('p'))return
        pokazSprawe(w.wyjasnienie??null);pokazPropozycje(w.propozycje)
      }catch{}
    }
    document.addEventListener('one:powrot',sprawdz)
  }
  // Podpowiedzi: to, co Wiesław sam zauważył. Każda mówi, skąd się wzięła, co się stanie po przyjęciu i co po pominięciu.
  // Przyjęcie niczego nie zapisuje w One: zadaje pytanie albo wskazuje miejsce, w którym człowiek zrobi to sam.
  if(!cel&&['asystent','trener'].includes(start.osobowosc)){
    const sekcja=el(czat,'section','','cz-podpowiedzi')
    czat.insertBefore(sekcja,czekajace)
    const EKRANY={dziennik:'Uzupełnisz to w dzienniku treningów.',trening:'Odczucie wpiszesz przy tym treningu w dzienniku.',zespol:'Plan ułożysz w Zespole, w planie wybranej osoby.'}
    const pokazPodpowiedzi=async()=>{
      const lista=(await api('czeslawPodpowiedzi',{})).podpowiedzi
      sekcja.replaceChildren()
      if(!lista.length)return
      el(sekcja,'h2','Wiesław podpowiada')
      el(sekcja,'p','To podpowiedzi, nie decyzje. Niczego nie zmieniam i nie wysyłam bez Ciebie.','sub')
      for(const p of lista){
        const blok=el(sekcja,'div','','uwaga')
        blok.dataset.podpowiedz=p.rodzaj
        el(blok,'b',slownie(p.tytul))
        el(blok,'p',slownie(p.powod))
        for(const linia of p.podstawa)el(blok,'p',slownie(linia),'sub')
        el(blok,'p','Jeśli przyjmiesz: '+p.konsekwencje.przyjecie,'sub')
        el(blok,'p','Jeśli pominiesz: '+p.konsekwencje.pominiecie,'sub')
        el(blok,'p',slownie('Ważne do '+p.wazneDo+'.'),'sub')
        const decyzja=d=>async()=>{
          let w
          try{w=await api('czeslawPodpowiedz',{id:p.id,decyzja:d})}catch(e){
            if(e.message!=='409')throw e
            await pokazPodpowiedzi()
            return 'Ta podpowiedź jest już nieaktualna.'
          }
          await pokazPodpowiedzi()
          if(w.stan==='nieaktualna')return 'Ta podpowiedź jest już nieaktualna.'
          if(d!=='przyjmij')return d==='odloz'?'Odłożone. Wróci jutro, jeśli nadal będzie aktualne.':'Odrzucone. Do tej sprawy nie wrócę.'
          if(w.krok?.pytanie)return pytaj(w.krok.pytanie)
          return EKRANY[w.krok?.ekran]??'Przyjęte.'
        }
        const wiersz=el(blok,'div','','wiersz')
        przycisk(wiersz,'Przyjmij',decyzja('przyjmij'),'glowny')
        przycisk(wiersz,'Odłóż',decyzja('odloz'))
        przycisk(wiersz,'Odrzuć',decyzja('odrzuc'))
      }
    }
    await pokazPodpowiedzi()
  }
  const stopka=el(czat,'div','','cz-stopka')
  if(start.pamiec){
    el(stopka,'p',start.pamiec==='ogolna'?'Pamiętam przez 30 dni tylko rozmowy, w których nie pada żaden zawodnik. Rozmów o konkretnych osobach nie zapisuję.':'Rozmowę pamiętam przez 30 dni. Widzisz ją tylko Ty i jest w kopii Twoich danych.','sub')
    const reszta=el(stopka,'div','','cz-reszta')
    reszta.hidden=true
    przycisk(stopka,'Usuń tę rozmowę',async()=>{
      const w=await api('czeslawZapomnij',{potwierdzam:true})
      rozmowa.replaceChildren()
      reszta.replaceChildren()
      reszta.hidden=!w.ostroznosc
      if(!w.ostroznosc){czuwanie=null;return 'Rozmowa usunięta.'}
      el(reszta,'p','Rozmowy już nie ma. Zostaje krótki zapis bez jej treści: data i to, że trening ma poczekać. Zniknie sam po 30 dniach albo wcześniej, gdy dotkniesz „To już wyjaśnione”.','sub')
      przycisk(reszta,'Usuń także ten zapis',()=>{
        reszta.replaceChildren()
        el(reszta,'p','Zapomnę, że coś Ci dolegało, i znowu będę podawać treningi. Jeśli to nadal trwa, nie biegnij. Przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112. Gdy jest Ci ciężko: 800 70 2222, całą dobę.','sub')
        przycisk(reszta,'Usuń zapis',async()=>{await api('czeslawZapomnij',{potwierdzam:true,ostroznosc:true});czuwanie=null;if(konto)zapomnij(konto);pokazSprawe(null);reszta.replaceChildren();reszta.hidden=true;return 'Zapis usunięty.'})
        przycisk(reszta,'Zostaw',()=>{reszta.replaceChildren();reszta.hidden=true;return 'Zapis zostaje.'})
      })
      return 'Rozmowa usunięta. Trening nadal poczeka.'
    })
  }else el(stopka,'p','Tej rozmowy nie zapisuję.','sub')
  // Postać kosztuje komputer trochę pracy, więc o tym, czy się rusza, decyduje osoba, osobno na każdym urządzeniu.
  const wyglad=el(stopka,'label','','cz-wyglad')
  el(wyglad,'span','Postać na tym urządzeniu')
  const jaka=el(wyglad,'select')
  for(const [k,n] of wybory())el(jaka,'option',k==='lite'?'Lite · oszczędna mimika':k==='static'?'Bez animacji':n).value=k
  jaka.value=wybor()
  jaka.onchange=()=>{ustawWybor(jaka.value);figura?.tryb?.()}
  // Pamięć trwała: wszystko, co Wiesław wie o osobie, w pięciu osobnych częściach. Każdy zapis da się tu poprawić i usunąć.
  if(start.osobowosc==='asystent'&&!cel){
    const pamiec=el(czat,'section','','cz-pamiec')
    pamiec.hidden=true
    pamiec.setAttribute('aria-label','Co Wiesław pamięta')
    const BLEDY_PAMIECI={'422':'Informacji o zdrowiu nie zapisuję w preferencjach.','400':'Tej wartości nie da się zapisać. Sprawdź podpowiedź w polu.'}
    const WZOR={dni:'wtorek, czwartek',czas:'45 minut na trening',cel:'półmaraton poniżej 2 godzin',dystanse:'10 km',styl:'krótko albo szczegółowo',doswiadczenie:'biegam od 3 lat',pory:'rano',sprzet:'zegarek z GPS',trening:'lubię las, nie lubię bieżni'}
    const pokazPamiec=async()=>{
      const p=await api('czeslawPamiec',{}),mam=new Map(p.preferencje.map(x=>[x.rodzaj,x]))
      pamiec.replaceChildren()
      el(pamiec,'h2','Co Wiesław pamięta')
      // Na pierwszy rzut oka: jak Wiesław teraz mówi. Wartości liczy serwer, także te, których osoba nigdy nie wybrała.
      const profil=el(pamiec,'div','','wi-profil'),imie=mam.get('imie')
      for(const [nazwa,wartosc] of [['Imię',imie&&!imie.doPotwierdzenia?imie.wartosc:'bez imienia'],['Styl',p.teraz.tryb],['Humor',p.teraz.humor],['Odpowiedzi',p.teraz.styl]]){
        const blok=el(profil,'div')
        el(blok,'small',nazwa)
        el(blok,'strong',wartosc)
      }
      el(pamiec,'p','Poniżej zmienisz to na stałe. Prośba w rozmowie, na przykład „bez żartów”, działa tylko w niej, dopóki nie naciśniesz „Zapamiętaj na stałe”. Cel i treningi zmieniasz na ekranach One.','sub')
      el(pamiec,'h3','Zatwierdzone preferencje')
      el(pamiec,'p','Zapisuję je tylko za Twoją zgodą. Bez informacji o zdrowiu. Widzisz je tylko Ty.','sub')
      const zapis=async f=>{
        try{await f()}catch(e){
          if(!Object.hasOwn(BLEDY_PAMIECI,e.message))throw e
          return BLEDY_PAMIECI[e.message]
        }
        await pokazPamiec()
      }
      for(const [rodzaj,nazwa] of [...p.rodzaje].sort(([a],[b])=>Number(!!p.wartosci?.[b])-Number(!!p.wartosci?.[a]))){
        const opcje=p.wartosci?.[rodzaj]
        const blok=el(pamiec,'div','','wiersz'),opisPola=el(blok,'label'),wartosc=el(opisPola,opcje?'select':'input'),jest=mam.get(rodzaj)
        if(opcje){
          el(wartosc,'option',jest?'Wybierz…':'Teraz: '+(p.teraz?.[rodzaj]??'bez wyboru')).value=''
          for(const o of opcje)el(wartosc,'option',o).value=o
        }
        blok.dataset.preferencja=rodzaj
        el(opisPola,'span',nazwa)
        opisPola.prepend(opisPola.lastChild)
        wartosc.maxLength=160
        wartosc.autocomplete='off'
        wartosc.placeholder=WZOR[rodzaj]??''
        wartosc.value=jest?.wartosc??''
        przycisk(blok,jest?.doPotwierdzenia?'Potwierdź':'Zapisz',()=>wartosc.value.trim()?zapis(()=>api('czeslawPamietaj',{rodzaj,wartosc:wartosc.value})):'Wpisz wartość albo użyj „Usuń”.')
        if(jest)przycisk(blok,'Usuń',()=>zapis(()=>api('czeslawPamiecUsun',{rodzaj,potwierdzam:true})))
        if(jest?.doPotwierdzenia)el(pamiec,'p','Ten zapis ma ponad pół roku. Dopóki go nie potwierdzisz albo nie poprawisz, nie korzystam z niego.','sub')
      }
      for(const k of p.konflikty)el(pamiec,'p',slownie(k.tekst),'uwaga').dataset.konflikt=k.rodzaj
      if(p.preferencje.length)przycisk(pamiec,'Usuń wszystkie preferencje',()=>zapis(()=>api('czeslawPamiecUsun',{wszystko:true,potwierdzam:true})))
      el(pamiec,'h3','Ta rozmowa')
      el(pamiec,'p',p.rozmowa.temat?'Pamiętam temat: '+p.rozmowa.temat+'. Zniknie po '+p.rozmowa.minuty+' minutach ciszy.':'Nie pamiętam teraz żadnego tematu.','sub')
      el(pamiec,'h3','Historia rozmów')
      el(pamiec,'p','Wpisów z ostatnich '+p.historia.dni+' dni: '+p.historia.wpisow+'. Usuwasz je przyciskiem „Usuń tę rozmowę”.','sub')
      el(pamiec,'h3','Z Twojego profilu sportowego')
      el(pamiec,'p','Czytam na bieżąco z One, nie zapamiętuję osobno.'+p.profil.map(x=>' '+x.co+': '+slownie(x.wartosc)+'.').join(''),'sub')
      el(pamiec,'h3','Dane dostępne czasowo, na podstawie Twojej zgody')
      el(pamiec,'p','Widzę je tylko, dopóki trwa zgoda. Nie zapisuję ich.'+p.czasowe.map(x=>' '+x.co+': '+(x.dostepne?'dziś dostępne':'dziś niedostępne')+'.').join(''),'sub')
    }
    const otworzPamiec=async()=>{
      if(!pamiec.hidden){pamiec.hidden=true;return}
      await pokazPamiec()
      pamiec.hidden=false
      pamiec.scrollIntoView?.({block:'start'})
    }
    if(!root.pf)przycisk(stopka,'Co Wiesław pamięta',otworzPamiec)
    przycisk(kto,root.pf?'Styl, humor i pamięć':'Styl i humor',otworzPamiec,'wi-styl')
    el(kto,'p','Zmienisz je też jednym zdaniem, na przykład „mów krócej”.','wi-pamiec')
  }
  // Osoba przyszła tu z podpowiedzi na innym ekranie: pytanie, które z niej wynika, pada od razu.
  if(root.pf){
    const signal=root.zycie??root.pf.signal
    okno.classList.add('rozmowa-one')
    pole.placeholder='Napisz do Wiesława…'
    const powrot=root.querySelector(':scope>.wiersz')
    const nazwa=el(kto,'div','','cz-imie')
    if(tytul)nazwa.append(tytul)
    const kontekst=status.textContent==='Rozmowa'?'Twój trening':status.textContent
    el(nazwa,'small',kontekst)
    const ikona=(b,n,sciezka)=>{
      b.title=n
      b.setAttribute('aria-label',n)
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
      svg.setAttribute('viewBox','0 0 24 24')
      svg.setAttribute('aria-hidden','true')
      const path=document.createElementNS(svg.namespaceURI,'path')
      path.setAttribute('d',sciezka)
      svg.append(path)
      b.replaceChildren(svg)
      b.classList.add('cz-ikona')
      return b
    }
    if(powrot?.firstElementChild){
      const b=powrot.firstElementChild
      if(b.textContent.startsWith('Wróć · '))nazwa.querySelector('small').textContent=b.textContent.slice(7)
      kto.prepend(ikona(b,b.textContent,'M20 12H4m7-7-7 7 7 7'))
      powrot.remove()
    }
    const pasek=el(czat,'div','','cz-kontekst')
    const panel=(n,d)=>{
      const ok=el(okno,'dialog','','cz-panel')
      ok.setAttribute('aria-label',n)
      const gora=el(ok,'div','','cz-gora')
      el(gora,'h2',n)
      ikona(el(gora,'button'),'Zamknij','M6 6l12 12M6 18 18 6').onclick=()=>ok.close()
      pomoc(gora)
      const b=d?ikona(el(kto,'button'),n,d):el(pasek,'button',n)
      b.onclick=()=>ok.showModal()
      return {ok,b}
    }
    const historia=panel('Historia rozmowy','M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2')
    historia.b.onclick=async()=>{
      historia.ok.querySelector('.cz-archiwum')?.remove()
      const lista=el(historia.ok,'div','','cz-archiwum')
      historia.ok.showModal()
      if(!start.pamiec||cel){el(lista,'p','Ta rozmowa nie jest zapisywana.');return}
      lista.textContent='Pobieram historię…'
      await przycisk.wykonaj(async()=>{
        const {wpisy}=await api('czeslawHistoria',{})
        if(signal.aborted||!lista.isConnected)return
        lista.replaceChildren()
        if(!wpisy.length)el(lista,'p','Nie masz jeszcze zapisanych wiadomości.')
        for(const w of wpisy){
          el(lista,'b',w.kto==='czlowiek'?'Ty':'Wiesław')
          el(lista,'p',w.tekst)
        }
        lista.scrollTop=lista.scrollHeight
      })
    }
    historia.ok.onclose=()=>historia.ok.querySelector('.cz-archiwum')?.remove()
    const {ok:opcje}=panel('Ustawienia rozmowy','M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0')
    opcje.append(stopka)
    if(root.pf?.przelaczWieslawa)root.pf.przelaczWieslawa(opcje)
    for(const x of okno.querySelectorAll('.wi-styl,.wi-pamiec,.cz-pamiec'))opcje.append(x)
    const strumien=el(czat,'div','','cz-strumien')
    strumien.tabIndex=0
    strumien.setAttribute('aria-label','Wiadomości i decyzje')
    strumien.append(ogloszenie,rozmowa,sprawa,czekajace)
    czat.prepend(strumien)
    const powitanie=kto.querySelector(':scope>p')
    zacheta.replaceChildren(powitanie)
    rozmowa.after(zacheta)
    pisz.before(pasek)
    const narzedzia=panel('Plan i pytania')
    narzedzia.b.classList.add('cz-planpytania')
    const szybkie=narzedzia.ok
    const przejscia=root.querySelector(':scope>.pf-links')
    if(przejscia)szybkie.append(przejscia)
    if(idz)przycisk(szybkie,'Przejdź do analizy',()=>idz('Forma i analiza'))
    const odprawa=kto.querySelector('.cz-odprawa')
    if(odprawa)szybkie.append(odprawa)
    if(!start.historia.length&&start.odprawa?.czesci?.length&&idz&&!cel){
      const karta=el(zacheta,'button','','cz-dzis')
      el(karta,'b','Dzisiejsza odprawa →')
      el(karta,'span',slownie(start.odprawa.czesci[0].tekst))
      karta.onclick=()=>{odprawa.open=true;narzedzia.b.click()}
    }
    const pomysly=el(szybkie,'details')
    el(pomysly,'summary','Przykładowe pytania')
    pomysly.append(skroty)
    const rady=czat.querySelector('.cz-podpowiedzi')
    if(rady)pomysly.append(rady)
    skroty.addEventListener('click',e=>{if(e.target.closest('button'))szybkie.close()})
    if(idz&&!cel&&start.osobowosc==='asystent'){
      const tydzien=el(szybkie,'div','','cz-plan')
      szybkie.querySelector('.cz-gora').after(tydzien)
      narzedzia.b.onclick=()=>{
        szybkie.showModal()
        tydzien.textContent='Pobieram plan…'
        return przycisk.wykonaj(async()=>{
          const {dodaj,dzienPl,opis}=await import('./widok-planu.mjs')
          const t=await api('tydzienPlanu',{})
          const jutro=dodaj(t.dzis,1)
          const nastepny=jutro>t.do?await api('tydzienPlanu',{od:jutro}):t
          if(signal.aborted||!szybkie.open)return
          tydzien.replaceChildren()
          const dzien=(data,etykieta)=>{
            const plan=(data>t.do?nastepny:t).jednostki.filter(j=>j.data===data)
            const b=przycisk(tydzien,'',()=>idz('Plan i wykonanie',null,{od:data}))
            el(b,'b',etykieta)
            el(b,'span',plan.map(j=>opis(j)).join(' • ')||'Bez planu')
          }
          dzien(t.dzis,'Dzisiaj')
          dzien(jutro,'Jutro')
          const reszta=el(tydzien,'details')
          el(reszta,'summary','Wybierz dzień tygodnia')
          for(let i=0;i<7;i++){
            const data=dodaj(t.od,i)
            dzien(data,dzienPl(data))
            reszta.append(tydzien.lastElementChild)
          }
        })
      }
    }
    pasek.append(status)
    status.textContent=''
    ikona(wyslij,'Wyślij pytanie','M12 20V4m-7 7 7-7 7 7')
    const miejsceGlosu=el(pisz,'div','','cz-glos')
    wyslij.before(miejsceGlosu)
    const mikrofon=ikona(el(miejsceGlosu,'button'),'Mikrofon','M9 5a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6')
    const komunikat=el(pasek,'output','','u-glos')
    komunikat.id='stan-mikrofonu'
    komunikat.setAttribute('aria-atomic','true')
    mikrofon.setAttribute('aria-describedby',komunikat.id)
    const ustawStan=s=>{
      komunikat.textContent=({slucham:'Słucham…',przetwarzam:'Przetwarzam…',odpowiadam:'Czytam…',przerwano:'Przerwano','brak-glosu':'Brak lokalnego głosu PL','brak-uprawnienia':'Brak zgody na mikrofon'})[s]??s
      komunikat.dataset.aktywny=mikrofon.dataset.stop
      status.hidden=!!komunikat.textContent
    }
    const stop=el(kto,'button','STOP','pf-stop')
    stop.type='button'
    stop.setAttribute('aria-label','STOP · zatrzymaj głos Wiesława i mikrofon')
    stop.hidden=true
    stop.onclick=()=>{
      if(lektorOne?.przerwij)lektorOne.przerwij()
      else if(mikrofon.dataset.stop==='true')mikrofon.click()
      figura?.mow?.(false)
    }
    okno.addEventListener('one-glos',e=>{
      const faza=e.detail?.faza
      figura?.mow?.(faza==='synteza')
      if(e.detail?.mikrofon)figura?.stan('sluchanie')
      if(faza==='stop'||faza==='blad')figura?.stan('spoczynek')
    })
    okno.addEventListener('wieslaw-stan',e=>{
      if(!e.detail?.stan?.startsWith('Odpowiadam'))figura?.mow?.(false)
    })
    mikrofon.disabled=true
    const brak=()=>{mikrofon.title='Dyktowanie niedostępne';ustawStan('Brak lokalnego dyktowania PL');el(opcje,'p','W tym widoku mikrofon i odczyt są niedostępne. Możesz pisać.')}
    let glos=globalThis.BM_GLOS_LOKALNY
    if(!glos&&document.documentElement.hasAttribute('data-director')&&location.hostname==='127.0.0.1'&&self===top){
      try{glos=await import('./mowa.mjs')}catch{brak()}
    }
    if(glos?.zamontuj&&!signal.aborted){
      try{lektorOne=await glos.zamontuj({bezposrednio:true,miejsce:miejsceGlosu,mikrofon,opcje,pole,rozmowa,signal,ustawStan,wyslij})}
      catch{brak()}
    }else brak()
    stop.hidden=!lektorOne
    // Przewija się tylko lista. Zmiana wysokości klawiatury nie odbiera miejsca polu.
    const vv=window.visualViewport
    const dopasuj=()=>{
      if(!okno.isConnected||signal.aborted||!okno.offsetWidth)return
      const dol=document.querySelector('.pf-nav')
      const zapas=dol&&getComputedStyle(dol).position==='fixed'&&dol.getBoundingClientRect().width>innerWidth/2?dol.offsetHeight:0
      const h=(vv?.height??innerHeight)-okno.getBoundingClientRect().top+(vv?.offsetTop??0)-zapas
      okno.style.height=Math.max(155,Math.floor(h)-6)+'px'
    }
    const rozmiar=new ResizeObserver(dopasuj)
    rozmiar.observe(root)
    const komunikaty=document.querySelector('body>aside[role=status]')
    if(komunikaty)rozmiar.observe(komunikaty)
    vv?.addEventListener('resize',dopasuj,{signal})
    vv?.addEventListener('scroll',dopasuj,{signal})
    window.addEventListener('resize',dopasuj,{signal})
    let koniec=true
    czat.onscroll=()=>{
      if(okno.hasAttribute('data-wstrzymany'))koniec=czat.scrollHeight-czat.scrollTop-czat.clientHeight<60
    }
    strumien.onscroll=()=>{koniec=strumien.scrollHeight-strumien.scrollTop-strumien.clientHeight<30}
    const przewin=()=>requestAnimationFrame(()=>{
      if(!signal.aborted&&strumien.isConnected){
        if(sprawa.contains(document.activeElement))return
        if(okno.hasAttribute('data-wstrzymany')){
          const cel=ogloszenie.textContent?ogloszenie:rozmowa.lastElementChild
          if(cel)czat.scrollTop+=cel.getBoundingClientRect().top-czat.getBoundingClientRect().top
          return
        }
        const d=czekajace.firstChild?czekajace:rozmowa.lastElementChild
        if(d)strumien.scrollTop=Math.min(strumien.scrollHeight-strumien.clientHeight,d.getBoundingClientRect().top-strumien.getBoundingClientRect().top+strumien.scrollTop)
      }
    })
    const wpisy=new MutationObserver(()=>{
      if(rozmowa.lastElementChild?.dataset.kto==='czlowiek')koniec=true
      if(koniec)przewin()
    })
    for(const x of [rozmowa,czekajace])wpisy.observe(x,{childList:true})
    const startWidoku=new ResizeObserver(()=>{if(strumien.clientHeight&&koniec)przewin()})
    startWidoku.observe(strumien)
    signal.addEventListener('abort',()=>{figura?.zwolnij();rozmiar.disconnect();startWidoku.disconnect();wpisy.disconnect()},{once:true})
  }
  if(pytanie)await pytaj(pytanie)
}
