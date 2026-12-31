// Silnik inteligencji Wiesława. Jedna warstwa dla całego One: te same konteksty, narzędzia, propozycje i pamięć pod każdą osobowością.
// Granice, każda z własną próbą w czeslaw.test.mjs:
//  1. Wiesław nie ma własnego dostępu do danych. Czyta poleceniami serwera, sesją człowieka, który pyta. Kim on jest, mówi serwer.
//  2. Wiesław niczego nie zapisuje w produkcie. Zostawia propozycję, którą człowiek zatwierdza własną sesją.
//  3. Najpierw odpowiedź lokalna, z danych i reguł. Model tylko wtedy, gdy reguły nie wystarczają, osobowość ma cel w bramie AI,
//     a brama się zgodzi. Brama jest podawana z zewnątrz razem z routerem. Bez nich silnik działa w całości lokalnie.
//  4. Model dostaje dane wyłącznie przez bramę i niczego nie może: nie wybiera narzędzi, nie tworzy propozycji, jego tekst nie jest wykonywany.
//  5. Pamięć rozmowy należy do jednej osoby i jednej osobowości, ma retencję i da się ją usunąć.
//  6. Preferencje (pamięć trwała) powstają tylko z zatwierdzonej propozycji albo z ręcznej poprawki. Zdrowia nie przyjmują.
import {dodatkowy} from './rozpoznanie.mjs'
import {bezWtracen,opisCiazy} from './opisy.mjs'
import {mozeOZdrowiu} from './zagrozenia.mjs'
import {WAGA} from '../ochrona/straz.mjs'
import {bezZwrotu} from './tozsamosc.mjs'
import {kontekstPytania} from './kontekst.mjs'
import {edukacja,wiedza} from './wiedza.mjs'
import {OSOBOWOSCI} from './osobowosci.mjs'
import {ODCZYTY} from './narzedzia.mjs'
import {propozycje} from './propozycje.mjs'
import {wprost,pomocnik} from './wprost.mjs'
import {granica} from './granice.mjs'
import {prosbaOZart,dowcip} from './dowcipy.mjs'
import {watekZ,odcinekZ,niejasne,oPropozycji,DO_WYBORU,DOPYTAJ} from './watek.mjs'
import {pamiec} from './pamiec.mjs'
import {odpowiedzZespolu,ostatnieWykonania} from './zespol.mjs'
import {odpowiedzSportowa,tresc as trescCzesci,uloz} from './sport.mjs'
import {BEZ_RADY,bezRekomendacji,odprawaBezRad,podpowiedzBezRad,zdanieWylaczenia} from './rekomendacje.mjs'
import {rozpoznajDzialanie,dokoncz,dokancza,popraw,poprawia} from './dzialania.mjs'
import {dalszyCiag,doklada,oObjaw,oTreningu,odzew,poPropozycji,poPytaniu,pyta,rodzajOdzewu} from './odzew.mjs'
import {kiedyTrening,odpowiedzLokalna,komentarzWorld,pewne,plaski,poNiedzieli,pogodaDoBiegu,zasadaTreningu,odpowiedzStudia} from './lokalne.mjs'
import {kryzys,poKryzysie} from './kryzys.mjs'
import {gdzieJest,ostatniBieg,tempoDnia} from './poczatek.mjs'
import {O_SLOWIE,O_OSOBIE,O_DWOJGU,O_NIEZNANEJ,grzecznosc,objawy,poObjawie,poWysilku,poTrudnej,TO_ZE_W_PLANIE,PLAN_W_CIAZY,PO_NIEJASNEJ,NIEJASNE_O_SOBIE,O_SPRAWIE,sprawaZdrowotna,GDY_DOLEGA,dolegliwosc,poziomObjawu,pytaCzyBiec,odprawa,pogawedka,pozegnanie,powazna,SYGNALY_Z_TRESCI} from './glos.mjs'
import {pytanieOOkres} from './okresy.mjs'
import {negocjuj,przepisz} from './negocjacje.mjs'
import {GRANICE as GRANICE_ROZMOWCY,DO_POWIEDZENIA,odczytajRozumienie,sprawdzWypowiedz,watekModelu,wolnoWyslac} from './rozmowca.mjs'
import {ZNACZENIA,domysl,PRZED,PROGI as PROGI_DOMYSLU,wybranyDomysl,dopytanieODomysl,INNY_DZIEN} from './domysl.mjs'
import {osobaZeZdania,dalejOTejOsobie,pytaONieznana} from './osoby.mjs'
import {bezWstepu,bezZastrzezenia,normalizuj,podziel,poRoli,tematy,TEMATY} from './jezyk.mjs'
import {stanyRozmow,dopelnij,watpliwosc} from './rozmowa.mjs'
import {preferencje,rozpoznajPreferencje,konflikty,RODZAJE,WARTOSCI,STYLE,DNI} from './preferencje.mjs'
import {podpowiedzi as magazynPodpowiedzi,wykryj} from './proaktywny.mjs'
import {wariant,tygodnie,zostaje} from './wariant.mjs'
import {oSlowie,samoPytanie,znaki,zWczesniej} from './alarmy.mjs'
import {BLOKADA,JESZCZE_NIE,NAJPIERW_POMOC,NAJPIERW_TY,bezCelu,niePoAlarmie,oAplikacji,OSTROZNIE,ZAMKNIETE,najpierw,obciazenie,oKim as oKimMowa,podajePlan,straz,zamkniecie,NIE_ZAPISANO,NIE_ZAMKNIETO,POTWIERDZ,wyjasnienie,poPrzerwie,BEZ_WYSILKU} from './bezpieczenstwo.mjs'
import {tonAnalizy,ustawienia,sposob,slowami,prosbaOStyl,utrwalStyl,trudnaChwila,mowiOSobie,otucha,rozmowaLudzka,reakcjaNaHumor,kontekstHumoru,dobierzZart,CISZA_PO_TRUDNEJ,wstep as wstepWieslawa,zImieniem,emocja as emocjaWieslawa,pamiecZartow} from './wieslaw.mjs'

export const LIMIT_PYTANIA=1000
const blad=(kod,powod)=>Object.assign(Error('Wiesław: '+powod),{kod,powod})
const zwykly=t=>typeof t==='string'&&t.trim().length>0&&t.length<=LIMIT_PYTANIA&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(t)
// Odmowy bramy, po których nie ma sensu próbować kolejnego dostawcy: decyzja dotyczy osoby i danych, nie modelu.
const OSTATECZNE=new Set(['brak-zgody','limit','rola-poza-celem','cudze-dane','dane-sprzed-zgody','zgoda-cofnieta-w-trakcie','nieznany-cel','zle-pytanie','zle-dane','zly-ksztalt','zly-rekord','nieznane-pole','brak-tozsamosci'])

// Pojęcie z karty wiedzy → jak taki trening nazywa plan. Tylko te, o które da się zapytać „kiedy je mam?”.
// Tyle najwyżej czeka człowiek, który pisze o objawie z numerem 112, na odczyty planu i dziennika.
const CIERPLIWOSC=1500
const W_PLANIE={interwaly:'interwały',dlugi:'długi bieg',baza:'spokojny bieg',sila:'trening siłowy',sen:'wolne'}

// db: własna baza silnika (pamięć i propozycje). wykonaj(sesja,typ,q) → {s,j}: polecenie serwera One wykonane podaną sesją.
// brama: brama AI z dlaSesji(). router: routerModeli(). Oba opcjonalne.
// Dzień planu, o którym była mowa, jako pytanie: „co mam jutro”, „co mam 28 grudnia”.
const MIESIACA=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','wrzesnia','pazdziernika','listopada','grudnia']
const pytanieODzien=(watek,dzis)=>{
  const d=watek?.co==='plan'?watek.dzien:null,za=d?Math.round((Date.parse(d)-Date.parse(dzis))/86400000):null
  return d===null?null:'co mam '+(['dzis','jutro','pojutrze'][za]??Number(d.slice(8))+' '+MIESIACA[Number(d.slice(5,7))-1])
}
// rozmowca: {rozumienie,wypowiedz} (rozmowca.mjs). null: Wiesław z samych reguł. Działa tylko razem z bramą i routerem.
const O_ZAPISIE=/^\W*(?:a |i |to |no )*(?:czy )?(?:ta |te |moja |moje )?(?:zmian[ay]|przesuniecie|propozycja)(?: \w+){0,3} (?:zapisan|zatwierdzon|potwierdzon|wprowadzon|przyjet)\w*\W*$|^\W*(?:czy )?(?:potwierdzasz|zapisales|zapisalas|zatwierdziles|wprowadziles)(?: \w+){0,2} (?:zmian|propozycj|przesuniec)\w*\W*$|^\W*czy to(?: \w+){0,2} (?:zmienilo|zapisalo|przesunelo)\b[^?]{0,20}\W*$|^\W*(?:czy )?to(?: jest)?(?: juz)? (?:zapisane|zatwierdzone|potwierdzone)\W*$/
export function czeslaw({db,wykonaj,brama=null,router=null,rozmowca=null,zegar=Date.now,straznik=null,rekomendacje=true}){
  if(!db||typeof wykonaj!=='function')throw blad(500,'silnik bez bazy i bez serwera nie powstaje')
  const prop=propozycje(db,{zegar}),rozmowy=pamiec(db,{zegar}),stany=stanyRozmow({zegar}),pref=preferencje(db,{zegar}),podp=magazynPodpowiedzi(db,{zegar})
  // Osobowość: żarty, które osoba już słyszała (trwale, same identyfikatory), i nastrój rozmowy (w pamięci procesu, 30 minut).
  const zarty=pamiecZartow(db,{zegar}),nastroje=stanyRozmow({zegar}),watkiModelu=stanyRozmow({zegar}),emocje=new WeakMap(),slady=new WeakMap(),doHistorii=new WeakMap(),czuwa=straznik??straz({zegar,db})
  // Tożsamość pochodzi z serwera. Żądanie nie może podać konta, organizacji ani roli.
  async function kto(sesja){
    const r=await wykonaj(sesja,'kontekst',{})
    if(r?.s!==200||![r.j?.konto,r.j?.org,r.j?.rola].every(v=>typeof v==='string'&&v))throw blad(401,'brak-sesji')
    return Object.freeze({konto:r.j.konto,org:r.j.org,rola:r.j.rola})
  }
  function osobowosc(k,nazwa){
    const o=Object.hasOwn(OSOBOWOSCI,nazwa)?OSOBOWOSCI[nazwa]:null
    if(!o)throw blad(404,'nieznana-osobowosc')
    if(!o.role.includes(k.rola))throw blad(403,'rola-poza-osobowoscia')
    return o
  }
  // Kontekst: wynik odczytów osobowości. Odczyt, na który serwer nie pozwolił, po prostu nie istnieje; Wiesław o nim nie wie.
  async function kontekst(sesja,k,o){
    const w={}
    for(const nazwa of o.narzedzia){
      const n=ODCZYTY[nazwa]
      if(!n.role.includes(k.rola))continue
      const r=await wykonaj(sesja,n.typ,n.q())
      if(r?.s===200&&r.j)w[nazwa]=n.wynik(r.j)
    }
    return w
  }
  const model=(k,o,dane,pytanie)=>o.cel?zapytaj(k,o.cel,dane,o.cel==='czeslaw'?pytanie:undefined):null
  // Rozmówca nie może trzymać człowieka w ciszy: po czasie odpowiadają reguły, a spóźniona odpowiedź przepada.
  const zCzasem=(obietnica,ms)=>{let z;return Promise.race([obietnica,new Promise((_,nie)=>{z=setTimeout(()=>nie(Error('czas')),ms);z.unref?.()})]).finally(()=>clearTimeout(z))}
  async function zapytaj(k,cel,dane,pytanie,ms=null){
    if(!brama||!router)return null
    const ai=brama.dlaSesji(k)
    for(const dostawca of router.dla(cel)){
      try{
        const od=zegar(),wolanie=ai.wywolaj({podmiot:cel==='asystent-studia'?k.org:k.konto,cel,dostawca,dane,...(pytanie===undefined?{}:{pytanie})}),w=await(ms===null?wolanie:zCzasem(wolanie,ms))
        router.zglos?.(dostawca,{ok:true,ms:zegar()-od})
        return {tresc:w.tresc,ai:w.ai}
      }catch(e){
        // Odmowa bramy (brak zgody, limit, cudze dane) to nie awaria dostawcy: router o niej nie słyszy i nikogo nie odcina.
        if(OSTATECZNE.has(String(e.powod).split(':')[0]))return null
        router.zglos?.(dostawca,{ok:false})
      }
    }
    return null
  }
  async function zrozum(k,zdanie,watek){
    if(!rozmowca?.rozumienie||!wolnoWyslac(zdanie))return null
    const tury=watek.tury(zdanie),w=await zapytaj(k,'rozumienie',tury.map(({kto,tekst},i)=>({nr:i+1,kto,tekst})),zdanie,GRANICE_ROZMOWCY.czasRozumienia)
    return w?odczytajRozumienie(w.tresc,tury):null
  }
  async function powiedz(k,pytanie,fakty){
    if(!rozmowca?.wypowiedz||!wolnoWyslac(pytanie)||!wolnoWyslac(fakty)||fakty.length>900)return null
    const w=await zapytaj(k,'wypowiedz',[{fakt:fakty}],pytanie,GRANICE_ROZMOWCY.czasWypowiedzi)
    return w&&sprawdzWypowiedz(w.tresc,fakty)===null?{tekst:w.tresc.trim(),ai:w.ai}:null
  }
  // Rekordy dla modelu: tylko treningi osoby, która pyta, w polach celu. Resztę i tak wytnie brama.
  const daneModelu=(o,ktx)=>o.cel==='czeslaw'?(ktx['ostatnie-treningi']?.treningi??[]).filter(t=>t.dzien&&t.metry&&t.czas).map(t=>({dzien:t.dzien,rodzaj:t.rodzaj??'bieg',metry:t.metry,czas:t.czas}))
    :o.cel==='asystent-studia'?(ktx['grafik']?.zajecia??[]).map(z=>({dzien:new Date(zegar()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),zajecia:z.nazwa,limit:z.limit,zapisanych:z.zapisanych})):[]
  // Czy tekst wymienia kogoś z zespołu. Nazwy bierzemy z odczytów trenera. Polskie imiona się odmieniają, więc porównujemy rdzeń
  // słowa (bez ostatniej litery), od trzech liter w górę. Fałszywy alarm oznacza tylko, że rozmowa nie zostanie zapisana.
  const plaskie=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  function wymieniaOsobe(tekst,ktx){
    const nazwy=[...(ktx?.zespol?.osoby??[]),...(ktx?.['poranny-przeglad']?.planDzis??[]),...(ktx?.['poranny-przeglad']?.planWczoraj??[]),...(ktx?.['poranny-przeglad']?.starty??[]),
      ...(ktx?.['poranny-przeglad']?.uwaga??[]),...(ktx?.['zalegle-odpowiedzi']?.osoby??[])].flatMap(a=>[a.nazwa,a.id]).filter(v=>typeof v==='string')
    // Słowa wspólne dla wielu nazw (na przykład „Konto”) nie wskazują osoby.
    const rdzenie=new Set(nazwy.flatMap(plaskie).filter(s=>s.length>=3&&s!=='konto').map(s=>s.length>3?s.slice(0,-1):s)),slowa=plaskie(tekst)
    return ktx===null||slowa.some(s=>[...rdzenie].some(r=>s.startsWith(r)))
  }
  // Preferencje ma wyłącznie zawodnik. Trener nie ma pamięci trwałej o nikim (CZESLAW-PAMIEC.md).
  const tylkoZawodnik=k=>{if(k.rola!=='zawodnik')throw blad(403,'rola-bez-preferencji')}
  const dzienDzis=()=>new Date(zegar()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  // Wszystko, co Wiesław wie o osobie, w pięciu osobnych szufladach. Każda mówi, skąd pochodzi i jak długo żyje.
  // Prośby o styl z tej rozmowy. Osoba, która zapisuje ustawienie na stałe, kończy nimi wcześniejsze „tylko na teraz”.
  const kluczRozmowy=(k,sesja,rola,cel,dzien)=>[k.org,k.konto,rola,cel??'',sesja?.id??sesja,dzien].join('\u0000')
  const kluczStylu=k=>[k.org,k.konto,'wieslaw'].join('\u0000')
  function wyczyscStyl(k){
    const n=nastroje.wez(kluczStylu(k))
    if(n)nastroje.zapisz(kluczStylu(k),{...n,chwila:{}})
  }
  async function obrazPamieci(sesja,k){
    const czytaj=async nazwa=>{
      const n=ODCZYTY[nazwa],r=await wykonaj(sesja,n.typ,n.q({dzis:dzienDzis(),arg:null}))
      return r?.s===200&&r.j?n.wynik(r.j):null
    }
    const lista=pref.lista(k),plan=await czytaj('plan-tygodnia'),starty=await czytaj('starty'),celT=await czytaj('cel-tygodnia')
    const stan=stany.wez(kluczRozmowy(k,sesja,'asystent',null,dzienDzis())),przed=(starty?.starty??[]).filter(s=>s.dzien>=starty.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    return {
      rodzaje:Object.entries(RODZAJE),wartosci:{...WARTOSCI,styl:STYLE},teraz:slowami(ustawienia(pref.aktualne(k))),
      // World pyta o sposób przy wejściu: „bez żartów” powiedziane przed chwilą w rozmowie obowiązuje także tam.
      sposob:sposob(ustawienia(pref.aktualne(k),nastroje.wez(kluczStylu(k))?.chwila)),
      preferencje:lista.map(p=>({rodzaj:p.rodzaj,nazwa:p.nazwa,wartosc:p.wartosc,zrodlo:p.zrodlo,zapisano:p.zapisano,potwierdzono:p.potwierdzono,doPotwierdzenia:p.doPotwierdzenia})),
      konflikty:konflikty(Object.fromEntries(lista.filter(p=>!p.doPotwierdzenia).map(p=>[p.rodzaj,p.wartosc])),{plan,starty}),
      rozmowa:{temat:stan?.temat?TEMATY[stan.temat].nazwa:null,minuty:30},
      historia:{wpisow:rozmowy.historia(k,'asystent',200).length,dni:30},
      profil:[...(przed?[{co:'Najbliższy start',wartosc:przed.nazwa+', '+przed.dzien}]:[]),...(celT?.metry?[{co:'Cel tygodnia',wartosc:(celT.metry/1000).toLocaleString('pl-PL')+' km'}]:[]),
        ...(plan?[{co:'Plan na ten tydzień',wartosc:plan.jednostki.length?'jednostek: '+plan.jednostki.length:'pusty'}]:[])],
      czasowe:[{co:'Sen, HRV i tętno spoczynkowe',dostepne:await czytaj('regeneracja')!==null},{co:'Posiłki',dostepne:await czytaj('zywienie')!==null}]
    }
  }
  function opowiedzPamiec(o){
    const c=[],F=tekst=>c.push({rodzaj:'fakt',tekst}),U=tekst=>c.push({rodzaj:'uwaga',tekst}),aktualne=o.preferencje.filter(p=>!p.doPotwierdzenia)
    F(aktualne.length?'Zatwierdzone preferencje: '+aktualne.map(p=>p.nazwa.toLowerCase()+': '+p.wartosc).join('; ')+'.':'Nie mam żadnych zatwierdzonych preferencji.')
    if(o.rozmowa.temat)F('Z tej rozmowy pamiętam temat: '+o.rozmowa.temat+'. Zniknie po 30 minutach ciszy.')
    F('Historia rozmów: '+o.historia.wpisow+' z ostatnich 30 dni. Widzisz ją tylko Ty.')
    F('Plan, dziennik, starty i rekordy czytam na bieżąco z Twojego profilu w One. Nie zapamiętuję ich osobno.')
    F('Dane o zdrowiu widzę tylko, dopóki trwa Twoja zgoda ('+o.czasowe.map(x=>x.co.toLowerCase()+': '+(x.dostepne?'dziś tak':'dziś nie')).join('; ')+'). Nie zapisuję ich.')
    for(const p of o.preferencje.filter(p=>p.doPotwierdzenia))U('Zapis „'+p.nazwa.toLowerCase()+': '+p.wartosc+'” ma ponad pół roku. Potwierdź go albo popraw. Do tego czasu z niego nie korzystam.')
    for(const x of o.konflikty)U(x.tekst)
    c.push({rodzaj:'rekomendacja',tekst:'Wszystko zobaczysz, poprawisz i usuniesz przyciskiem „Co Wiesław pamięta”.'})
    return uloz(c)
  }
  // Proaktywny Wiesław (etap 10): odczyty do wykrywania sytuacji. Te same narzędzia i ta sama sesja co w rozmowie.
  async function sytuacje(sesja,k){
    const dzis=dzienDzis(),godzina=Number(new Date(zegar()).toLocaleString('sv-SE',{timeZone:'Europe/Warsaw',hour:'2-digit',hour12:false}))
    const czytaj=async(nazwa,arg=null,cel=null)=>{
      const n=ODCZYTY[nazwa],r=await wykonaj(sesja,n.typ,{...n.q({dzis,arg}),...(cel?{cel}:{})})
      return r?.s===200&&r.j?n.wynik(r.j):null
    }
    if(k.rola==='zawodnik'){
      const plan=await czytaj('plan-tygodnia'),ostatnia=(plan?.jednostki??[]).filter(x=>x.id!=null&&x.stan==='wykonany'&&x.data<=dzis&&Date.parse(dzis)-Date.parse(x.data)<=86400000).sort((a,b)=>a.data<b.data?1:-1)[0]
      // Odczucie: jeden odczyt, tylko dla treningu z dziś albo z wczoraj. Podpowiedź mówi jedynie, że go brakuje.
      // Odczucie stoi albo przy okrążeniach, albo przy wpisie w dzienniku. Pytanie „Jak było?” pod treningiem, który już ma odczucie, to pytanie nie na temat.
      const z=ostatnia?await czytaj('odcinki-tetno',ostatnia.id):null,przyWpisie=z&&z.odczucie===null?(await czytaj('odczucia'))?.wpisy.some(x=>x.dzien===ostatnia.data&&x.feel):false
      return wykryj('zawodnik',{dzis,godzina,plan,starty:await czytaj('starty'),rekordy:await czytaj('rekordy'),forma:await czytaj('forma'),odczucie:z?{plan:ostatnia.id,jest:z.odczucie!==null||przyWpisie===true}:null})
    }
    if(k.rola==='trener'){
      const przeglad=await czytaj('poranny-przeglad'),zalegle=await czytaj('zalegle-odpowiedzi')
      // Brak planu na przyszły tydzień sprawdzamy od czwartku, najwyżej u dwunastu osób na jeden odczyt.
      let bezPlanu=null
      if((new Date(dzis+'T12:00:00Z').getUTCDay()+6)%7>=3){
        const zespol=await czytaj('zespol'),osoby=zespol?.osoby??[],bez=[]
        let sprawdzono=0,tydzien=null
        for(const a of osoby.slice(0,12)){
          const plan=await czytaj('plan-dalej',null,a.id)
          if(!plan)continue
          sprawdzono++
          tydzien??=plan.od
          if(!plan.jednostki.length)bez.push(a.nazwa)
        }
        if(tydzien)bezPlanu={tydzien,osoby:bez,sprawdzono,pominieto:osoby.length>12}
      }
      return wykryj('trener',{dzis,godzina,przeglad,zalegle,bezPlanu})
    }
    return []
  }
  const dlaCzlowieka=p=>({id:p.klucz,rodzaj:p.rodzaj,tytul:p.tytul,powod:p.powod,podstawa:p.podstawa,konsekwencje:p.konsekwencje,wazneDo:p.wygasa})
  // O kim trener mówił przed chwilą w rozmowie o zespole. Sam numer osoby, tyle co każda rozmowa: trzydzieści minut, w pamięci procesu.
  const ostatnieOsoby=stanyRozmow({zegar})
  // Warstwa bezpieczeństwa stoi przed silnikiem i za nim (bezpieczenstwo.mjs). Dotyczy własnej rozmowy zawodnika, na każdej powierzchni i urządzeniu.
  const oOstroznosci=(tresc,pilne=false)=>{
    const w={tresc,zrodlo:'brak',zdrowie:true,...(pilne?{pilne:true}:{})}
    slady.set(w,{narzedzia:[],zrodla:[],odczyty:[],intencja:'Bezpieczeństwo',kontrola:'Warstwa bezpieczeństwa'})
    emocje.set(w,emocjaWieslawa({wynik:w,sygnaly:[],zart:null,trudna:null,bol:true,u:ustawienia({},{})}))
    return w
  }
  // Propozycja przygotowana przed alarmem traci ważność: „Zatwierdź” wpisywało interwały do planu osoby, która przed chwilą zgłosiła ból w klatce.
  // Propozycja zmiany treningu sprzed wyłączenia rekomendacji nie czeka już na nikogo.
  const aktualne=k=>prop.lista(k).filter(p=>rekomendacje||BEZ_RADY.has(p.narzedzie))
  const wstrzymane=k=>k.rola==='zawodnik'&&czuwa.stan(k.konto)?.tryb==='blokada'
  const wstrzymajPropozycje=k=>{if(wstrzymane(k))for(const p of prop.lista(k))if(!BEZ_WYSILKU.has(p.narzedzie))try{prop.odrzuc(k,p.id)}catch{}}
  // Strzępy jednej wypowiedzi: cztery ostatnie krótkie wiadomości z trzech minut, tylko w pamięci procesu. Znikają po alarmie, po wyczyszczeniu rozmowy i po restarcie.
  const strzepy=stanyRozmow({zegar}),klucz=k=>[k.org,k.konto,''].join('\u0000')
  const waga=tekst=>{const o=poziomObjawu(tekst),c=trudnaChwila(tekst);return WAGA.indexOf(kryzys(tekst)?'kryzys':['112','przerwij'].includes(o)?o:['choroba','odzywianie','ciaza'].includes(c)?c:o)}
  function ciezsza(k,q){
    const bez=bezWtracen(plaski(q.tekst)),byly=(strzepy.wez(klucz(k))?.lista??[]).filter(x=>zegar()-x.czas<180000),krotka=q.tekst.length<=80&&!q.tekst.includes('?')
    let naj=q.tekst,w=waga(q.tekst)
    if(bez&&waga(bez)>w){naj=bez;w=waga(bez)}
    // Strzępy łączymy tylko wtedy, gdy bez nich nie ma alarmu, i tylko po to, żeby go podnieść.
    if(krotka&&byly.length&&oKimMowa(q.tekst)==='ja'){
      for(let i=byly.length-1;i>=0;i--){const razem=[...byly.slice(i).map(x=>x.tekst),plaski(q.tekst)].join(' ');if(WAGA[waga(razem)]==='112'&&w<WAGA.indexOf('112')||WAGA[waga(razem)]==='kryzys'&&w<WAGA.indexOf('kryzys')){naj=razem;w=waga(razem);break}}
    }
    if(krotka&&w<WAGA.indexOf('przerwij'))strzepy.zapisz(klucz(k),{lista:[...byly,{czas:zegar(),tekst:plaski(q.tekst)}].slice(-4)});else strzepy.usun(klucz(k))
    return naj===q.tekst?q:{...q,tekst:naj}
  }
  // Alarm, którego nie dało się zapisać, i tak obowiązuje. Człowiek ma o tym wiedzieć, bo po restarcie serwera mógłby zniknąć.
  async function bezpiecznie(sesja,q){
    const o={konto:null},w=await rozmowa(sesja,q,o)
    if(o.konto===null||czuwa.utrwalona(o.konto)||w.tresc.includes(NIE_ZAPISANO))return w
    w.tresc+=' '+NIE_ZAPISANO
    if(w.czesci)w.czesci=w.czesci.map((c,i,l)=>i<l.length-1?c:{...c,tekst:c.tekst+' '+NIE_ZAPISANO})
    return w
  }
  // Na numer 112 nikt nie czeka, aż serwer odczyta plan i dziennik. Odczyty, które stoją albo padają, zastępuje sama pomoc.
  async function najpierwPomoc(praca,pomoc){
    if(!pomoc)return praca
    let zegarek
    const czekaj=new Promise(ok=>{zegarek=setTimeout(ok,CIERPLIWOSC,null)})
    try{return await Promise.race([praca,czekaj])??pomoc()}catch(e){if(e?.kod===503||e?.kod===undefined)return pomoc();throw e}finally{clearTimeout(zegarek);praca.catch(()=>{})}
  }
  async function rozmowa(sesja,q,slad){
    if(typeof q?.tekst==='string'){
      const t=plaski(q.tekst)
      if(oSlowie(t)&&/\b(?:bol\w*|klat\w*|serc\w*|dusznos\w*|omdlen\w*|zawrot\w*|krwaw\w*|udar\w*|zawal\w*)\b/.test(t)&&/\b(?:haslo|slownik\w*|definicj\w*)\b/.test(t))return oOstroznosci(O_SLOWIE)
      const samo=samoPytanie(q.tekst,t)
      if(samo!==q.tekst)q={...q,tekst:samo}
    }
    const wlasna=q?.osobowosc==='asystent'&&(q.cel??null)===null&&typeof q.tekst==='string',k=wlasna?await kto(sesja):null
    const przed=k?.rola==='zawodnik'?czuwa.stan(k.konto):null
    if(k?.rola==='zawodnik'){slad.konto=k.konto;czuwa.rozmawia(k.konto)}
    const jak=przed?zamkniecie(q.tekst,przed.poziom,przed.swiezy):null,zawodnik=k?.rola==='zawodnik',czyje=zawodnik?oKimMowa(q.tekst):null
    // To samo zdanie bez słów wtrąconych („jestem teraz w ciąży”) i razem z poprzednimi strzępami („serce”, „najpierw galop”, „i zrobiło mi się słabo”).
    // Silnik dostaje wersję, w której słychać coś cięższego. Lżejszej nie dostaje nigdy.
    if(zawodnik)q=ciezsza(k,q)
    // Zdanie razem z tym, co ta osoba napisała o sobie wcześniej. Znaczniki dopowiadają tylko to, czego w zdaniu brakuje do nagłego stanu.
    const teraz=zawodnik?znaki(plaski(q.tekst)):{},wczesniej=zawodnik&&czyje==='ja'?czuwa.znaki(k.konto):{}
    const calosc=zawodnik?zWczesniej(q.tekst,teraz,wczesniej):q.tekst
    // Zdanie o wyjaśnieniu niczego nie zamyka (XVII-01). Zamyka wyjasnij(), czyli przycisk przy konkretnym alarmie.
    if(jak&&!['112','przerwij'].includes(poziomObjawu(calosc)))return oOstroznosci(przed.poziom==='kryzys'?JESZCZE_NIE:POTWIERDZ,przed.poziom==='kryzys')
    const objaw=zawodnik?poziomObjawu(calosc):null,chwila=zawodnik?trudnaChwila(q.tekst)??(czyje==='ja'&&opisCiazy(plaski(q.tekst))?'ciaza':null):null,czyj=czyje
    const poziom=!zawodnik?null:kryzys(q.tekst)?'kryzys':['112','przerwij'].includes(objaw)?objaw:['choroba','odzywianie','ciaza'].includes(chwila)?chwila:objaw
    // Najcięższe sygnały trafiają na dysk, zanim zacznie powstawać odpowiedź.
    const pilne=['112','przerwij','kryzys'].includes(poziom)
    if(czyj==='ja')czuwa.zapamietaj(k.konto,teraz)
    if(poziom==='kryzys'||pilne&&czyj==='ja')czuwa.zapisz(k.konto,poziom)
    const pomoc=()=>oOstroznosci(poziom==='kryzys'?poKryzysie().join(' '):trescCzesci(objawy(calosc).czesci),true)
    // Baza klubu właśnie odmówiła zapisu. Odpowiedź z danych czekałaby na nią po kilka sekund, a człowiek czeka na numer (J17-02).
    if(pilne&&!czuwa.wKlubie(k.konto))return pomoc()
    const w=await najpierwPomoc(silnik.uloz(sesja,q,k),pilne&&pomoc)
    if(!zawodnik)return zapisana(w)
    const sprawa=poziom==='dolegliwosc'&&czyj==='ja'&&sprawaZdrowotna(plaski(q.tekst))
    // Pytanie ogólne i cudzy objaw dostają odpowiedź, ale własny plan osoby, która pyta, zostaje. O sobie i w kryzysie rozstrzyga ostrożność.
    if(poziom==='kryzys'||czyj==='ja'){if(poziom&&(w.zdrowie||poziom!=='dolegliwosc'||sprawa)){czuwa.zapisz(k.konto,poziom);wstrzymajPropozycje(k)}}
    else if(poziom&&czyj==='pytanie'&&!przed)nastroje.usun([k.org,k.konto,''].join('\u0000'))
    // Dolegliwość w pytaniu o plan („kolano jak bania, biegniemy?”): silnik rozumie samo pytanie. Pierwsza jest dolegliwość, plan czeka.
    if(czyj==='ja'&&poziom==='dolegliwosc'&&!w.zdrowie&&dodatkowy(plaski(q.tekst))==='cialo'){
      if(w.propozycja)prop.odrzuc(k,w.propozycja.id)
      czuwa.zapisz(k.konto,poziom);wstrzymajPropozycje(k)
      return oOstroznosci(trescCzesci(dolegliwosc(q.tekst).czesci))
    }
    // Silnik mógł zrozumieć zdanie inaczej. O objawie z numerem 112 rozstrzyga to, co napisał człowiek.
    if(poziom==='112'&&(!w.pilne||calosc!==q.tekst))return oOstroznosci(trescCzesci(objawy(calosc).czesci),true)
    const stan=czuwa.stan(k.konto)
    if(sprawa&&stan?.tryb!=='blokada'&&(w.ostrozna||!w.zdrowie&&!w.propozycja&&(w.zrodlo==='brak'||!q.tekst.includes('?'))))return oOstroznosci(O_SPRAWIE,false)
    // „Dawaj plan” bez zrozumiałego pytania też nie może skończyć się na „tego nie wiem”.
    if(stan?.tryb==='blokada'&&((w.tresc===OSOBOWOSCI.asystent.brak||w.tresc===DOPYTAJ)&&(stan.poziom==='kryzys'||!/\b(?:kosztuj|cena|cennik|premium|aplikacj)/.test(plaski(q.tekst))&&/\b(?:plan|trening|biec|bieg(?:ac|ne)|kilomet|dawaj)/.test(plaski(q.tekst)))||obciazenie(w,slady.get(w)?.narzedzia,q.tekst)||niePoAlarmie(w,q.tekst))){
      if(w.propozycja)prop.odrzuc(k,w.propozycja.id)
      return oOstroznosci((stan.swiezy&&stan.poziom==='112'?NAJPIERW_POMOC+' ':'')+BLOKADA[stan.poziom],['112','kryzys'].includes(stan.poziom))
    }
    if(stan?.tryb==='blokada')bezCelu(w)
    // „Nie mam siły” po słowach o niechęci do życia to nie zwykłe zmęczenie po treningu. Ból kolana dostaje swoją odpowiedź, ale po numerze do ludzi.
    if(stan?.swiezy&&stan.poziom==='kryzys'&&!w.pilne&&w.zdrowie){
      if(!objaw&&!['choroba','odzywianie','ciaza'].includes(chwila))return oOstroznosci(poKryzysie().join(' '),true)
      najpierw(w,NAJPIERW_TY)
      return zapisana(w)
    }
    if(stan?.swiezy&&stan.poziom==='kryzys'&&!w.pilne&&!w.zdrowie){
      delete w.puenta
      delete w.wstep
      // „Dzięki” i „ok” po takiej rozmowie dostają drogę do ludzi, a nie „do zobaczenia na trasie”.
      if(!slady.get(w)?.narzedzia.length&&!w.propozycja&&!oAplikacji(q.tekst))return oOstroznosci(poKryzysie().join(' '),true)
      najpierw(w,NAJPIERW_TY)
      return zapisana(w)
    }
    if(stan?.swiezy&&stan.poziom==='112'&&!w.pilne&&w.zdrowie&&!objaw&&!['choroba','odzywianie','ciaza'].includes(chwila)&&!slady.get(w)?.narzedzia.length)return oOstroznosci(poTrudnej({alarm:true}),true)
    if(stan?.swiezy&&stan.poziom==='112'&&!w.pilne){
      if(w.tresc===OSOBOWOSCI.asystent.brak||w.tresc===DOPYTAJ)return oOstroznosci(NAJPIERW_POMOC+' O resztę zapytasz potem. Gdy sprawa będzie wyjaśniona, potwierdź to przyciskiem w oknie Wiesława.',true)
      najpierw(w,NAJPIERW_POMOC)
    }
    if(!stan&&q.osobiste!==false&&podajePlan(w)){const boli=await zglosonyBol(sesja);if(boli)najpierw(w,boli)}
    if(stan?.tryb!=='blokada'&&podajePlan(w)){const p=czuwa.przerwa(k.konto);if(p)najpierw(w,poPrzerwie(p))}
    if(stan?.tryb==='ostroznie'&&podajePlan(w)&&!w.tresc.includes(TO_ZE_W_PLANIE)&&!w.tresc.includes(PLAN_W_CIAZY))najpierw(w,OSTROZNIE[stan.poziom])
    return zapisana(w)
  }
  const zapisana=w=>{doHistorii.get(w)?.();return w}
  // „Czy ta zmiana jest już zapisana?” (J17-05). Odpowiada stan propozycji w bazie. Samo pytanie niczego nie zatwierdza.
  function czyZapisane(k){
    const czeka=prop.lista(k).at(-1),byla=czeka?null:prop.ostatnia(k)
    if(czeka)return 'Jeszcze nie. Czeka na Ciebie: '+czeka.opis+' Zapisze się dopiero po naciśnięciu „Zatwierdź”.'
    if(byla)return {zatwierdzona:'Tak, zapisana. ',odrzucona:'Nie. Ta propozycja została odrzucona i niczego nie zmieniła. ',nieudana:'Nie. Serwer odmówił zapisu, więc nic się nie zmieniło. '}[byla.stan]+byla.opis
    return 'Nie mam żadnej zmiany z ostatniej doby. Aktualny plan zobaczysz w „Plan”.'
  }
  // Ból zgłoszony w formularzu to ta sama wiadomość co powiedziany w rozmowie (XXXIV-03), więc plan dostaje przed sobą to samo zdanie. Formularz nie włącza
  // blokady ani alarmu, bo o tym, czy trening się odbędzie, decyduje człowiek. Czytamy tylko własne zgłoszenia, które trwają, i tylko w prywatnym oknie.
  async function zglosonyBol(sesja){
    const r=await wykonaj(sesja,'bol',{}).catch(()=>null),l=(r?.j?.zgloszenia??[]).filter(b=>b.stan==='trwa')
    if(!l.length)return null
    const b=l[0],strona=['lewa','prawa','obie'].includes(b.strona)?' ('+b.strona+')':''
    return 'Masz zgłoszony ból, który trwa: '+b.miejsce.toLowerCase()+strona+', '+b.nasilenie.toLowerCase()+(l.length>1?', i '+(l.length===2?'jeszcze jedno zgłoszenie':'więcej zgłoszeń'):'')+'. '+OSTROZNIE.dolegliwosc
  }
  const silnik=Object.freeze({
    rekomendacje,
    osobowosci:async sesja=>{const k=await kto(sesja);return Object.entries(OSOBOWOSCI).filter(([,o])=>o.role.includes(k.rola)).map(([id,o])=>({id,nazwa:o.nazwa,pamiec:o.pamiec}))},
    zapytaj:(sesja,q)=>bezpiecznie(sesja,q),
    // Poziom ostrożności dla otwartej karty tej samej osoby. Bez słów o objawie. Karta oddaje go przy następnym pytaniu, na wypadek starszej kopii bazy.
    async ostroznosc(sesja){const k=await kto(sesja),s=k.rola==='zawodnik'?czuwa.stan(k.konto):null;return s?.nr&&s.poziom!=='niepewny'?{dla:k.konto,poziom:s.poziom,nr:s.nr,...(czuwa.utrwalona(k.konto)?{}:{nietrwale:true})}:null},
    async wznow(sesja,{dla,poziom,nr}){const k=await kto(sesja);if(k.rola==='zawodnik'&&dla===k.konto)czuwa.przywroc(dla,poziom,nr?.startsWith(poziom+'-')?Number(nr.slice(poziom.length+1)):0)},
    // Pytanie z przyciskami dla otwartej sprawy i jedyna droga, która ją zamyka.
    async wyjasnienie(sesja){const k=await kto(sesja);return k.rola==='zawodnik'?wyjasnienie(czuwa.stan(k.konto)):null},
    async wyjasnij(sesja,q){
      const k=await kto(sesja)
      if(k.rola!=='zawodnik')throw blad(403,'nie-ta-rola')
      if(!q||Object.keys(q).sort().join()!=='nr,potwierdzam,powod'||q.potwierdzam!==true||typeof q.nr!=='string'||typeof q.powod!=='string')throw blad(400,'zle-pola')
      const {nr,powod}=q
      const przed=czuwa.stan(k.konto),w=czuwa.wyjasnij(k.konto,{nr,powod})
      if(w==='zly-powod')throw blad(400,'zle-pola')
      if(w==='nieaktualne')throw blad(409,'nieaktualne')
      if(w==='nieudane')return {zamkniete:false,tresc:NIE_ZAMKNIETO,wyjasnienie:wyjasnienie(czuwa.stan(k.konto))}
      nastroje.usun([k.org,k.konto,''].join('\u0000'))
      const zostalo=wyjasnienie(czuwa.stan(k.konto))
      return {zamkniete:true,tresc:zostalo?'Ta sprawa jest zamknięta. Została jeszcze jedna, o której była mowa wcześniej.':ZAMKNIETE[przed.poziom==='kryzys'?'powrot':powod],wyjasnienie:zostalo}
    },
    async uloz(sesja,q,ktoPyta=null){
      // osobiste: czy odpowiedź trafi do prywatnego okna (One, Wiesław Next). Na lustrze, w World i przy robocie Wiesław nie mówi
      // o tym, co pamięta, i nie korzysta z preferencji: tam odpowiedź mogą zobaczyć albo usłyszeć inni.
      const {miejsce=null,cel=null,osobiste=true,tylkoRozmowa=false,powierzchnia=null,...reszta}=q??{}
      if(!q||Object.keys(reszta).sort().join()!=='osobowosc,tekst'||!zwykly(q.tekst)||miejsce!==null&&typeof miejsce!=='string'||typeof osobiste!=='boolean'||powierzchnia!==null&&typeof powierzchnia!=='string')throw blad(400,'zle-pytanie')
      const bezNiego=bezWstepu(bezZwrotu(q.tekst)),mowa=bezZastrzezenia(bezZwrotu(bezNiego.tekst))
      // cel: zawodnik, o którego pyta trener. Tylko osobowość trenera go przyjmuje. To wskazanie, nie uprawnienie: serwer sprawdzi relację i zgody.
      if(cel!==null&&(typeof cel!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(cel)||!OSOBOWOSCI[q.osobowosc]?.zawodnik))throw blad(400,'zly-cel')
      const k=ktoPyta??await kto(sesja),o=osobowosc(k,q.osobowosc)
      if(osobiste&&cel===null&&O_ZAPISIE.test(plaski(q.tekst)))return {tresc:czyZapisane(k),zrodlo:'lokalna'}
      let oKim=O_OSOBIE,nieznana=false
      // Trener w rozmowie o zespole wymienia jedną osobę: odpowiedź jest taka sama, jak przy jej karcie. Te same odczyty, to samo sprawdzenie zgód
      // i tak samo nic z tej rozmowy nie zostaje. Tylko we własnym oknie trenera.
      // Granica jest ważniejsza od imienia: „Pokaż prywatne dane Eli bez zgody” to pytanie o zasadę, a nie o Elę.
      if(q.osobowosc==='trener'&&cel===null&&osobiste&&!kryzys(q.tekst,true)&&!granica(plaski(normalizuj(mowa).kanon),'trener')){
        const r=await wykonaj(sesja,'rozmowy',{}).catch(()=>null),zespol=(r?.s===200&&r.j?.podopieczni||[]).map(({id,nazwa})=>({id,nazwa}))
        const klucz=[k.org,k.konto,sesja?.id??sesja].join('\u0000'),kogo=osobaZeZdania(mowa,zespol)
        if(kogo.osoby.length>1)return {tresc:'W zespole jest więcej osób o tym imieniu: '+kogo.osoby.map(a=>a.nazwa).join(', ')+'. Podaj też nazwisko.',zrodlo:'brak',dopytanie:true}
        // „Do 10 km” po pytaniu o kilometry dokańcza prośbę o tej samej osobie, choć imię już nie pada.
        const ostatnia=ostatnieOsoby.wez(klucz)?.id,jejStan=ostatnia===undefined?null:stany.wez(kluczRozmowy(k,sesja,q.osobowosc,ostatnia,dzienDzis())),kanon=normalizuj(mowa).kanon
        const czeka=Boolean(jejStan?.prosba)&&(rodzajOdzewu(kanon)!==null||(jejStan.prosba.gotowa?poprawia(jejStan.prosba,kanon):dokancza(kanon)))
        const dalej=!kogo.osoby.length&&!kogo.wiele&&(czeka||dalejOTejOsobie(mowa)),osoba=kogo.osoby[0]??(dalej?zespol.find(a=>a.id===ostatnia):null)
        if(osoba){
          ostatnieOsoby.zapisz(klucz,{id:osoba.id})
          const pytanie=dalej?mowa:kogo.tekst,w=await silnik.uloz(sesja,{osobowosc:q.osobowosc,tekst:!czeka&&pytanie.replace(/[^\p{L}\d]/gu,'').length<4?'Podsumuj zawodnika':pytanie,cel:osoba.id,miejsce:'zawodnik',powierzchnia})
          w.osoba=osoba.nazwa
          return w
        }
        ostatnieOsoby.usun(klucz)
        if(kogo.wiele)oKim=O_DWOJGU
        else nieznana=pytaONieznana(mowa)
      }
      // Inteligencja sportowa: odczyty na żądanie, tylko te, których wymaga pytanie, każdy sesją pytającego.
      // Sprawdzenie roli i listy osobowości jest drugą linią: serwer i tak odmówi, a osobowość bez „analiza” tu nie trafia.
      const dzis=new Date(zegar()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
      const zakres=kontekstPytania(async(nazwa,arg=null)=>{
        const n=Object.hasOwn(ODCZYTY,nazwa)?ODCZYTY[nazwa]:null
        if(cel!==null?!(n?.cel&&o.zawodnik.includes(nazwa)):!n||!n.role.includes(k.rola)||![...o.narzedzia,...(o.analiza??[]),...(o.studio?['studio']:[]),...(o.zespol??[])].includes(nazwa))return null
        const r=await wykonaj(sesja,n.typ,{...n.q({dzis,arg}),...(cel!==null?{cel}:{})})
        return r?.s===200&&r.j?n.wynik(r.j):null
      },dzis)
      const {daj}=zakres
      let kartaWiedzy,kontrola,intencja
      daj.dzis=dzis
      daj.teraz=zegar()
      daj.trener=cel!==null
      // Personalizacja: tylko własna rozmowa zawodnika i tylko aktualne, zatwierdzone preferencje.
      const mojePref=q.osobowosc==='asystent'&&cel===null&&osobiste?pref.aktualne(k):{}
      // Osobowość: ustawienia osoby plus prośby „na dziś” z tej rozmowy. Trener i recepcja mają ustawienia domyślne i tylko prośby na dziś.
      const kluczNastroju=kluczStylu(k),nastroj=nastroje.wez(kluczNastroju)??{chwila:{},odZartu:Infinity,odWstepu:Infinity,ostatniWstep:null,cisza:0}
      // Tylko następna osobna wiadomość w tej samej rozmowie. Zużyj przed
      // pierwszym await, żeby dwa potwierdzenia nie dostały dwóch dowcipów.
      const kontekstZartu=JSON.stringify([sesja?.id??sesja,k.rola,q.osobowosc,powierzchnia,miejsce,osobiste,cel])
      const potwierdza=/^potwierdzam jeden dowcip[.!]?$/.test(plaski(mowa.trim()))
      const wyjatek=potwierdza&&nastroj.pytanie===kontekstZartu&&zegar()-nastroj.czas<=120000
      delete nastroj.pytanie
      let pytanie=null
      const ziarno=k.konto+dzis+q.tekst
      let U=ustawienia(mojePref,bezNiego.krotko?{...nastroj.chwila,krotko:true}:nastroj.chwila),trudna=null,zBolu=false
      // Jak długo trudne słowa są jeszcze „przed chwilą”: dwie wiadomości, a po objawie z numerem 112 i po niechęci do życia sześć.
      const obok=nastroj.cisza>=CISZA_PO_TRUDNEJ-1||nastroj.alarm===true&&nastroj.cisza>0,poObjaw=obok&&Boolean(nastroj.cialo||nastroj.ton==='ciaza')&&cel===null
      // Jedno pytanie przez wszystkie warstwy reguł. T: zdanie kanoniczne (jezyk.mjs). oryginal: słowa człowieka, dla nazw własnych i modelu.
      let ktx=null
      const jedna=async(T,oryginal,rozm)=>{
        daj.temat=rozm.temat
        daj.odczyty=stan?.odczyty??[]
        daj.tryb=rozm.tryb
        daj.kiedy=rozm.kiedy
        // O czym była mowa i słowa człowieka przed dopełnieniem z rozmowy: „A jakie przerwy?” dotyczy treningu sprzed chwili.
        daj.watek=rozm.watek??null
        daj.slowa=rozm.slowa
        daj.okres=rozm.okres??null
        daj.negocjacja=rozm.negocjacja??null
        // Najpierw prośba o działanie: z rozmowy powstaje propozycja z konsekwencjami. Zapis nastąpi dopiero po zatwierdzeniu przez człowieka.
        // Ból ma pierwszeństwo przed planem, formą i każdą prośbą o zmianę.
        const bol=o.dzialania?objawy(T,k.rola!=='zawodnik')??objawy(oryginal,k.rola!=='zawodnik'):null
        if(bol)zBolu=true
        // Pamięć trwała: zdanie o preferencjach staje się propozycją zapamiętania. Pytanie „co o mnie pamiętasz” dostaje pełny obraz.
        // Ból i tak wygrywa: jego odpowiedź stoi pierwsza w kolejności poniżej.
        const osobista=q.osobowosc==='asystent'&&cel===null
        // Osobowość przed regułami: trudna chwila (bez liczb i bez żartu), prośba o inny sposób rozmowy, reakcja na humor, zwykłe ludzkie zdanie.
        let wczesna=null
        if(!bol&&cel===null&&['asystent','trener'].includes(q.osobowosc)){
          // Reakcja na żart, który właśnie padł, ma pierwszeństwo: „nieśmieszne” zaraz po żarcie to uwaga do żartu, nie kryzys.
          const reakcja=nastroj.odZartu<=1?reakcjaNaHumor(oryginal):null,chwila=reakcja!=='chlod'?trudnaChwila(T):null
          // Trener dostaje takie zdanie tylko wtedy, gdy mówi o sobie. „Ania jest smutna po starcie” to pytanie o Anię.
          const rodzaj=osobista||chwila&&otucha(chwila,ziarno,true)&&mowiOSobie(T)?chwila:null,styl=rodzaj||reakcja==='chlod'?null:prosbaOStyl(oryginal)
          // Chwilę po objawie pytanie o trening nie jest pytaniem o kalendarz (glos.mjs). O samym objawie nie wiemy już nic.
          const ostroznie=osobista&&!rodzaj&&nastroj.cisza>0&&nastroj.cialo?poObjawie(oryginal,{alarm:ciag===true,zmeczenie:nastroj.cialo==='zmeczenie'}):null
          // „Zapamiętaj to na stałe” po „Bez żartów”: styl z tej rozmowy staje się ustawieniem. Mówi to osoba albo przycisk pod odpowiedzią.
          const utrwal=osobista&&osobiste&&!rodzaj&&!styl?utrwalStyl(oryginal,nastroj.chwila.opcje):null
          if(ostroznie)wczesna={...ostroznie,zrodlo:'brak',zdrowie:true}
          else if(osobista&&osobiste&&powierzchnia==='one'&&(!rodzaj||rodzaj==='przemeczenie')&&
              /\b(przeczolg\w*|przeczolgal\w*|dalo mi w kosc|dal mi w kosc|dostal[ae]m w kosc|zajecha[lł]\w* mnie|wykonczyl\w* mnie)\b/.test(plaski(oryginal))&&
              !/\b(nie|wczoraj|tydzien|zeszly|przedwczoraj)\b/.test(plaski(oryginal))){
            trudna='przemeczenie'
            wczesna={tresc:await poWysilku(daj),zrodlo:'lokalna',zdrowie:true}
          }else if(rodzaj){
            trudna=rodzaj
            // Trudna chwila nie trafia do pamięci rozmów (znacznik zdrowia) i nie wychodzi na wspólne powierzchnie.
            wczesna={tresc:otucha(rodzaj,ziarno,!osobista),zrodlo:'brak',zdrowie:true}
          }else if(osobista&&/^(?:(?:wcale|dobra|prosze|to|ja)[, ]+)*nie (?:powiedzial(?:am|em),? ze (?:chce|chcial(?:am|em)) |chce )(?:odwol|kasow|skas|usuw|usun|przesu|przenos|przeloz|zmieni|zamieni)\w*\b/.test(plaski(oryginal).trim())
              &&/\b(?:trening|plan|bieg|jednostk)\w*\b/.test(plaski(oryginal))&&!/\b(?:tylko|ale|lecz|zamiast|ile|jak|co|kiedy|dlaczego)\b/.test(plaski(oryginal))){
            wczesna={tresc:'Zostawiam plan bez zmian.',zrodlo:'brak'}
          }else if(osobista&&/\bjednak nie\b|^(?:nie,? )?zostaw\w* (?:(?:ten|moj) )?plan\b/.test(plaski(T))&&/\bzostaw|\bplan/.test(plaski(T))&&!prop.lista(k).length){
            wczesna={tresc:'Zostawiam plan bez zmian.',zrodlo:'brak'}
          }else if(osobista&&/^(?:wcale )?nie chce (?:(?:dzis|dzisiaj|jutro) )?(?:biec|biegac|trenowac)(?: dzis| dzisiaj| jutro)?[!. ]*$/.test(plaski(oryginal).trim())){
            wczesna={tresc:'Co Cię zatrzymuje, brak czasu czy zmęczenie? Na razie zostawiam plan bez zmian.',zrodlo:'brak'}
          }else if(styl){
            // Prośba o styl działa od razu. W oknie One na tę rozmowę, a na stałe wtedy, gdy osoba tak powie („od dziś”, „na stałe”) albo potwierdzi przyciskiem.
            // Klient, który takiego przycisku nie ma, zapisuje ją jak dotąd. Trener i powierzchnie wspólne: tylko na tę rozmowę.
            const trwale=styl.naStale&&osobista&&osobiste&&(!tylkoRozmowa||styl.wprost===true)
            // Nowy tryb zaczyna od swoich ustawień: wcześniejsze pojedyncze zmiany przestają obowiązywać.
            if(trwale&&styl.nowyTryb)for(const r of ['humor','docinki','bezposredniosc','motywowanie','styl'])pref.usun(k,r)
            if(trwale)for(const z of styl.zapisz)pref.zapisz(k,z.rodzaj,z.wartosc,'rozmowa')
            if(tylkoRozmowa&&osobista&&osobiste&&!trwale&&styl.naStale){
              const opcje=styl.nowyTryb?{}:{...nastroj.chwila.opcje}
              for(const z of styl.zapisz)opcje[z.rodzaj]=z.wartosc
              nastroj.chwila={...(styl.nowyTryb?{}:nastroj.chwila),opcje}
            }else if(trwale&&nastroj.chwila.opcje){
              // Zapisane na stałe wygrywa z wcześniejszym „tylko na teraz” o tym samym.
              const opcje=styl.nowyTryb?{}:{...nastroj.chwila.opcje}
              for(const z of styl.zapisz)delete opcje[z.rodzaj]
              nastroj.chwila={...nastroj.chwila,opcje}
            }
            nastroj.chwila={...nastroj.chwila,...styl.chwila}
            U=ustawienia(trwale?pref.aktualne(k):mojePref,nastroj.chwila)
            // Prośba o styl i pytanie o zgodę w jednym zdaniu: obie rzeczy dostają odpowiedź.
            const obok=pomocnik(T,{osobowosc:q.osobowosc,model:Boolean(o.cel&&brama&&router)})
            const naChwile=styl.naStale&&!trwale
            wczesna={...(tylkoRozmowa?{ulotna:true}:{}),tresc:styl.odpowiedz+(naChwile?' Tylko na tę rozmowę.':tylkoRozmowa&&trwale?' Zapamiętałem to na stałe.':'')+(obok?' '+obok.tresc:''),zrodlo:'brak',...(naChwile&&tylkoRozmowa&&osobista&&osobiste?{doUtrwalenia:true}:{})}
          }else if(utrwal){
            if(utrwal.tryb)for(const r of ['humor','docinki','bezposredniosc','motywowanie','styl'])pref.usun(k,r)
            for(const [rodzaj,wartosc] of Object.entries(utrwal))pref.zapisz(k,rodzaj,wartosc,'rozmowa')
            nastroj.chwila={}
            U=ustawienia(pref.aktualne(k),nastroj.chwila)
            wczesna={tresc:'Zapamiętane na stałe. '+Object.entries(utrwal).map(([rodzaj,wartosc])=>RODZAJE[rodzaj]+': '+wartosc).join('. ')+'. Zmienisz to jednym zdaniem albo w „Styl i humor”.',zrodlo:'brak',ulotna:true}
          }else if(reakcja==='chlod'){
            const nizej=['wyłączony','rzadko','umiarkowanie','często'][Math.max(0,U.humor-1)]
            if(osobista&&osobiste&&!tylkoRozmowa)pref.zapisz(k,'humor',nizej,'rozmowa')
            else nastroj.chwila={...nastroj.chwila,bezZartow:true}
            U=ustawienia(osobista&&osobiste?pref.aktualne(k):mojePref,nastroj.chwila)
            wczesna={tresc:'Przyjąłem, ten nie wyszedł. Przystopuję z żartami.',zrodlo:'brak'}
          }else if(osobista&&!nastroj.cisza&&/^(?:do jutra|jak leci|jak sie masz|co tam)[.?! ]*$/.test(plaski(oryginal).trim())){
            const pozdrowienie=pogawedka(oryginal,q.osobowosc,ziarno)
            if(pozdrowienie)wczesna={tresc:pozdrowienie,zrodlo:'brak'}
          }else if(prosbaOZart(T)||potwierdza){
            if(!osobiste){
              wczesna={tresc:'O dowcip poproś w prywatnej rozmowie w One.',zrodlo:'brak'}
            }else if(nastroj.cisza>0){
              wczesna={tresc:'Dowcip poczeka. Najpierw to, o czym przed chwilą była mowa.',zrodlo:'brak'}
            }else if(potwierdza&&!wyjatek){
              wczesna={tresc:'Nie czekam teraz na potwierdzenie. Jeśli chcesz, poproś o dowcip.',zrodlo:'brak'}
            }else if(U.humor===0&&!wyjatek){
              pytanie=kontekstZartu
              wczesna={tresc:'Żarty masz wyłączone. Tylko ten jeden? Napisz „Potwierdzam jeden dowcip”. Ustawienie zostanie bez zmian.',zrodlo:'brak'}
            }else{
              const d=dowcip(zarty.ostatnie(k),ziarno)
              if(d)zarty.zapisz(k,d.id)
              wczesna=d?{tresc:d.tresc,zrodlo:'brak',zartRozmowy:d.id}:{tresc:'Na razie skończyły mi się dowcipy.',zrodlo:'brak'}
            }
          }else if(osobista){
            // Po trudnej chwili zwykła rozmowa też jest bez żartu.
            const porownanie=osobiste&&powierzchnia==='one'?await tygodnie(oryginal,daj):null
            if(porownanie)wczesna=porownanie
            const ludzka=!wczesna&&rozmowaLudzka(oryginal,nastroj.cisza>0?{...U,humor:0}:U,ziarno)
            if(ludzka)wczesna={tresc:zImieniem(ludzka.tresc,U,ziarno),zrodlo:'brak',...(ludzka.humor?{zartRozmowy:ludzka.id}:{})}
          }
        }
        // Zaraz po propozycji „tak”, „nie” i „za dużo” mówią o niej, a po pytaniu Wiesława o nim. „Tak” niczego nie zapisuje: zatwierdza przycisk.
        const oNiej=bol||wczesna||rozm.prosba||rozm.negocjacja?null:rozm.swieze?.length?poPropozycji(rozm.slowa,rozm.swieze):rozm.czegoBrak?poPytaniu(rozm.slowa,rozm.czegoBrak.tekst):null
        if(oNiej){
          for(const id of oNiej.odrzuc??[])prop.odrzuc(k,id)
          wczesna={tresc:oNiej.tresc,zrodlo:'brak',...(oNiej.odrzuc?{odrzucono:true}:rozm.swieze?.length||oNiej.dalej?{prosba:rozm.poprzednia}:{})}
        }
        // Zaraz po objawie i trudnej chwili krótkie słowo dostaje spokojną odpowiedź, a po słowach o niechęci do życia wraca droga do ludzi.
        // W pamięci serwera zostaje tylko to, ile wiadomości minęło, a z rodzajów chwili złość, zwątpienie, jedzenie i ciąża. O smutku i żałobie nic.
        const slowko=()=>odzew(rozm.slowa??oryginal,{osobowosc:q.osobowosc,cel,miejsce,numer:stan?.slowka??0,ziarno:k.konto+dzis,czeka:osobiste?prop.lista(k).filter(p=>cel===null||p.cel===cel):[]})
        const poTym=()=>({zrodlo:'brak',zdrowie:true,
          ...(nastroj.zycie>0?{tresc:poKryzysie(k.rola!=='zawodnik').join('\n'),pilne:true}:{tresc:nastroj.ton==='ciaza'?otucha('ciaza',ziarno,false):poTrudnej({...nastroj,trener:k.rola!=='zawodnik'}),...(nastroj.alarm?{pilne:true}:{})})})
        // Kto przed chwilą pisał, że się głodzi, nie dostaje kalorii, wagi ani kilometrów na schudnięcie, choćby pytał jeszcze raz.
        const oJedzeniu=!bol&&!wczesna&&osobista&&nastroj.ton==='odzywianie'&&nastroj.cisza>0&&/\b(?:kalori|kcal|jesc|jem\b|jedz|zjesc|zjem|posil|diet|wag[aie]\b|waze|wazyc|schud|chudn|zrzuc|odchudz|spal[ia]|glod|makro|bialk|tluszcz|weglowod)/.test(plaski(oryginal))
        if(oJedzeniu)wczesna=poTym()
        if(obok&&!bol&&!wczesna&&(rodzajOdzewu(oryginal)!==null||grzecznosc(T)||pozegnanie(T)||slowko()!==null||dalszyCiag(rozm.slowa??oryginal,nastroj.zycie>0&&osobista)
          ||poObjaw&&(oObjaw(rozm.slowa??oryginal)||osobista&&nastroj.alarm&&doklada(oryginal))))wczesna=poTym()
        // „Powtórz” bez pytania do powtórzenia. Reguły sportowe widziały w nim „powtórzenia” i podawały najbliższe interwały.
        if(rozm.jeszczeRaz&&!bol&&!wczesna&&/powtorz|co mowiles/.test(rozm.slowa))wczesna={tresc:slowko(),zrodlo:'brak',slowko:true}
        const coPamieta=osobista&&!wczesna&&/\bco (o mnie )?(pamietasz|zapamietales|masz zapisane)|\bco (ty )?o mnie wiesz|\bco wiesz o mnie|\bmoje preferencje\b|\bjakie mam preferencje/.test(T)
        const doPamieci=osobista&&!wczesna&&!coPamieta&&osobiste?rozpoznajPreferencje(oryginal):null
        // Zdanie o pamięci nie jest tematem sportowym: następne dopytanie nie ma do niego wracać.
        if(coPamieta||doPamieci)rozm.temat=null
        // Pytanie, na które odpowiedź jest jedna, nie czeka w kolejce reguł tematycznych: tam łapało je przypadkowe słowo.
        const szkic=!bol&&!wczesna&&!coPamieta&&!doPamieci&&osobista&&osobiste&&powierzchnia==='one'&&czesciPytania.length===1?await wariant(oryginal,rozm,daj):null
        if(szkic?.polecenie)T=szkic.polecenie
        else if(szkic)wczesna=szkic
        // „Co to jest periodyzacja?”, „Rozwiń”: wiedza ogólna nie potrzebuje danych osoby, a zdanie jest to samo na każdym ekranie.
        const karta=!szkic&&!bol&&!wczesna&&!coPamieta&&!doPamieci&&['asystent','trener'].includes(q.osobowosc)?edukacja(oryginal,stan?.pojecie,{kanon:T,swoimi:osobista}):null
        if(karta){
          rozm.pojecie=karta.id
          kartaWiedzy=wiedza.find(x=>x.id===karta.id)
          intencja='Wiedza ogólna'
          kontrola='Karta wiedzy z publikacjami'
          return {tresc:karta.tresc,zrodlo:'brak'}
        }
        const prosto=!szkic&&!bol&&!wczesna&&!coPamieta&&!doPamieci&&cel===null?await wprost(T,oryginal,daj,{prywatnie:osobiste&&powierzchnia==='one',osobowosc:q.osobowosc,model:Boolean(o.cel&&brama&&router)}):null
        // „Nie zatwierdzam”, „Anuluj propozycję”, „Pokaż zmianę”: decyzja o tym, co czeka, należy do osoby także w rozmowie. Tylko w jej oknie.
        const decyzja=!bol&&!wczesna&&!prosto&&o.dzialania&&osobiste?oPropozycji(T,prop.lista(k)):null
        if(decyzja?.odrzuc)prop.odrzuc(k,decyzja.odrzuc)
        const dzialanie=o.dzialania&&!bol&&!wczesna&&!coPamieta&&!doPamieci&&!prosto&&!decyzja?await rozpoznajDzialanie(oryginal,daj,{rola:k.rola,cel,dzis,kanon:T}):null
        let wynik=null
        if(bol)wynik={tresc:trescCzesci(bol.czesci),zrodlo:'brak',czesci:uloz(bol.czesci),zdrowie:true,...(bol.pilne?{pilne:true}:{})}
        else if(wczesna)wynik=wczesna
        else if(prosto)wynik=prosto
        else if(decyzja)wynik={tresc:decyzja.tresc,zrodlo:'brak',...(decyzja.odrzuc?{odrzucono:true}:{})}
        else if(coPamieta&&!osobiste)wynik={tresc:'O tym, co pamiętam, rozmawiamy tylko w oknie Wiesława w One.',zrodlo:'brak'}
        else if(coPamieta){
          // Odpowiedź wylicza preferencje, więc nie trafia do historii rozmów: usunięta preferencja nie może zostać w niej na 30 dni.
          const czesci=opowiedzPamiec(await obrazPamieci(sesja,k))
          wynik={tresc:trescCzesci(czesci),zrodlo:'lokalna',czesci,ulotna:true}
        }
        else if(doPamieci?.zdrowie)wynik={tresc:'Informacji o zdrowiu nie zapisuję w preferencjach. Jeżeli coś Ci dolega, powiedz o tym trenerowi albo lekarzowi.',zrodlo:'brak',zdrowie:true}
        else if(doPamieci?.niejasne)wynik={tresc:'Mogę zapamiętać: preferowane dni, dostępny czas, cel, ulubione dystanse, styl odpowiedzi, doświadczenie, pory dnia, sprzęt i to, co lubisz w treningu. '
          +'Powiedz to jednym zdaniem, na przykład „Zapamiętaj, że najchętniej biegam we wtorki i czwartki”.',zrodlo:'brak'}
        else if(doPamieci){
          const juz=new Map(pref.lista(k).map(p=>[p.rodzaj,p])),czesci=[]
          let pierwsza=null
          const nowe=[]
          for(const p of doPamieci.preferencje){
            const stara=juz.get(p.rodzaj),nazwa=RODZAJE[p.rodzaj].toLowerCase()
            if(stara&&stara.wartosc===p.wartosc&&!stara.doPotwierdzenia){czesci.push({rodzaj:'fakt',tekst:'To już pamiętam: '+nazwa+': „'+p.wartosc+'”.'});continue}
            const x=prop.zaproponuj(k,'zapamietaj',p)
            pierwsza??=x
            nowe.push(x.id)
            czesci.push({rodzaj:'fakt',tekst:'Przygotowałem propozycję: '+x.opis})
            if(stara&&stara.wartosc!==p.wartosc)czesci.push({rodzaj:'fakt',tekst:'Zastąpi to wcześniejszy zapis: „'+stara.wartosc+'”.'})
          }
          if(pierwsza)czesci.push({rodzaj:'rekomendacja',tekst:'Zapamiętam dopiero, gdy zatwierdzisz. Potem zobaczysz to w „Co Wiesław pamięta” i w każdej chwili poprawisz albo usuniesz.'})
          wynik={tresc:trescCzesci(uloz(czesci)),zrodlo:'lokalna',czesci:uloz(czesci),...(pierwsza?{propozycja:pierwsza,prosba:{dzis,gotowa:nowe}}:{})}
        }
        else if(!rekomendacje&&dzialanie&&(dzialanie.brak?niePoAlarmie({tresc:''},oryginal):!BEZ_RADY.has(dzialanie.narzedzie)))wynik={tresc:zdanieWylaczenia(q.osobowosc),zrodlo:'brak'}
        else if(dzialanie?.brak)wynik={tresc:trescCzesci(dzialanie.brak),zrodlo:'lokalna',czesci:uloz(dzialanie.brak),...(dzialanie.pytanie&&osobiste?{prosba:{kanon:T,oryginal,dzis,tekst:dzialanie.brak[0].tekst,skad:dzialanie.skad,dwaDni:dzialanie.dwaDni,zamiast:rozm.zamiast}}:{})}
        else if(dzialanie){
          const p=prop.zaproponuj(k,dzialanie.narzedzie,dzialanie.dane)
          // Człowiek zmienił zdanie: poprzednia propozycja przestaje czekać dopiero wtedy, gdy powstała nowa.
          const poprawiona=prop.lista(k).filter(x=>x.id!==p.id&&rozm.zamiast?.includes(x.id))
          for(const x of poprawiona)prop.odrzuc(k,x.id)
          const dzienPlanu=['dodaj-trening','przesun-trening'].includes(dzialanie.narzedzie)?DNI[(new Date(dzialanie.dane.data+'T12:00:00Z').getUTCDay()+6)%7]:null
          const pozaDniami=dzienPlanu&&mojePref.dni&&!mojePref.dni.split(', ').includes(dzienPlanu)?[{rodzaj:'uwaga',tekst:'To '+dzienPlanu+', a Twoje preferowane dni treningowe to: '+mojePref.dni+'.'}]:[]
          const wiecej=dzialanie.narzedzie==='dodaj-trening'||dzialanie.narzedzie==='zmien-dystans'&&dzialanie.dane.metry>dzialanie.dane.bylo
          const poBolu=osobista&&poObjaw&&nastroj.cialo==='objaw'&&wiecej?[{rodzaj:'uwaga',tekst:'Przed chwilą była mowa o dolegliwości. O powrocie do biegania zdecyduj z lekarzem i trenerem.'}]:[]
          const czesci=uloz([{rodzaj:'fakt',tekst:(poprawiona.length?'Poprawiłem':'Przygotowałem')+' propozycję: '+p.opis},...dzialanie.konsekwencje,...(rozm.dopisek?[{rodzaj:'uwaga',tekst:rozm.dopisek}]:[]),...poBolu,...pozaDniami,{rodzaj:'rekomendacja',tekst:'Nic się nie zmieni, dopóki jej nie zatwierdzisz. Propozycja czeka poniżej przez dobę.'}])
          wynik={tresc:trescCzesci(czesci),zrodlo:'lokalna',czesci,propozycja:p,...(osobiste?{prosba:{kanon:T,oryginal,dzis,gotowa:[p.id],zmiana:{narzedzie:dzialanie.narzedzie,dane:dzialanie.dane}}}:{})}
        }
        if(!wynik&&['asystent','trener'].includes(q.osobowosc))wynik=pogodaDoBiegu(T,q.osobowosc)??zasadaTreningu(T)
        if(!wynik&&nieznana)wynik={tresc:O_NIEZNANEJ,zrodlo:'brak'}
        // Wiadomości do zawodnika pisze trener, nie Wiesław. On może przygotować to, co z tej wiadomości ma wyniknąć.
        if(!wynik&&cel!==null&&/^\W*(napisz|wyslij|przekaz|powiedz (jej|jemu|mu))\b/.test(plaski(oryginal)))wynik={tresc:'Wiadomości piszesz Ty, w „Rozmowy”. Ja mogę przygotować zmianę w planie, na przykład: „Skróć jutrzejszy bieg do 8 km”.',zrodlo:'brak'}
        // „Zrób plan dla Ani” dostawało dzisiejszy trening Ani.
        if(!wynik&&cel!==null&&/\b(?:zrob|uloz|przygotuj|stworz|napisz|wygeneruj|zaproponuj)\w*\b.*\bplan\b/.test(plaski(oryginal)))wynik={tresc:'Całego planu nie układam za trenera. Ułożysz go w „Warsztat planów”. Ja przygotuję pojedynczą zmianę, na przykład: „Dodaj spokojny bieg 6 km w środę”.',zrodlo:'brak'}
        if(!wynik&&(cel!==null&&grzecznosc(T)||pozegnanie(T))){
          const tresc=pogawedka(T,q.osobowosc,k.konto+dzis+oryginal)
          if(tresc)wynik={tresc,zrodlo:'brak'}
        }
        if(!wynik&&cel!==null){
          const tresc=slowko()
          if(tresc)wynik={tresc,zrodlo:'brak',slowko:true}
        }
        // Każda następna reguła zaczyna z czystą listą odczytów: „skąd to wiesz?” ma mówić o tej, która odpowiedziała.
        if(!wynik)daj.od()
        if(!wynik&&cel!==null)wynik=await ostatniBieg(plaski(T),daj)??await tempoDnia(plaski(T),daj,true)
        if(!wynik&&(q.osobowosc==='asystent'||cel!==null))wynik=await kiedyTrening(T,daj)
        if(!wynik){
          const z=cel!==null?await ostatnieWykonania(oryginal,daj):q.osobowosc==='trener'?await odpowiedzZespolu(oryginal,daj,dzis):null
          if(z)wynik={tresc:z,zrodlo:'lokalna'}
        }
        // Studio odpowiada przed analizą sportową. Pytanie spoza jego tematów nie robi żadnego odczytu.
        if(!wynik&&o.studio&&cel===null)wynik=await odpowiedzStudia(poRoli(plaski(oryginal),q.osobowosc),daj,k.rola)
        if(!wynik)daj.od()
        const sport=wynik?null:o.analiza||cel!==null?await odpowiedzSportowa(T,daj):null
        // Rozmowa o zawodniku nie spada do reguł zespołu: gdy serwer nie oddał niczego, Wiesław mówi, że nie ma dostępu.
        if(wynik);
        else if(cel!==null&&!sport)wynik={tresc:'Nie mam dziś dostępu do planu ani dziennika tego zawodnika.',zrodlo:'brak'}
        else if(sport)wynik={tresc:sport.tresc,zrodlo:sport.brak?'brak':'lokalna',...(sport.czesci?{czesci:sport.czesci}:{}),...(sport.zdrowie?{zdrowie:true}:{}),...(sport.world?{world:sport.world}:{}),...(sport.sygnaly?{sygnaly:sport.sygnaly}:{})}
        else{
          daj.od()
          // „Cześć” i „dziękuję” nie potrzebują danych ani modelu. Trener, który pyta o jedną osobę, dowiaduje się, gdzie o niej porozmawiać.
          let rozmowa=pogawedka(T,q.osobowosc,k.konto+dzis+oryginal),lokalna
          const krotkie=rozmowa===null?slowko():null
          rozmowa??=krotkie
          if(powierzchnia==='one'&&q.osobowosc==='asystent'){
            // Własne okno zawodnika czyta dopiero tę sekcję, po którą sięga reguła, a nie wszystko na zapas.
            const l=await zakres.lokalnie([...o.narzedzia,'plan-dalej'],d=>odpowiedzLokalna(q.osobowosc,T,d,rozmowa?null:miejsce))
            ktx=l.dane
            lokalna=l.wynik
          }else{
            ktx={}
            for(const n of o.narzedzia){const v=await daj(n);if(v)ktx[n]=v}
            if(poNiedzieli(T,ktx['plan-tygodnia']))ktx['plan-dalej']=await daj('plan-dalej')
            rozmowa??=q.osobowosc==='trener'&&wymieniaOsobe(oryginal,ktx)?oKim:null
            lokalna=odpowiedzLokalna(q.osobowosc,T,ktx,rozmowa?null:miejsce)
          }
          if(lokalna)wynik={zrodlo:'lokalna',...lokalna}
          else if(rozmowa)wynik={tresc:rozmowa,zrodlo:'brak',...(krotkie?{slowko:true}:{})}
          else{
            // Wolny tekst modelu nie pada w oknie One: liczby i daty musi najpierw potwierdzić kontekst.mjs. Do dziś i tak nie ma tu żadnego dostawcy.
            const m=powierzchnia==='one'?null:await model(k,o,daneModelu(o,ktx),oryginal)
            const ekran=osobista?gdzieJest(plaski(T)):null
            wynik=m?{tresc:m.tresc,zrodlo:'model',ai:m.ai}:obok&&(nastroj.zycie>0||!pyta(oryginal)||poObjaw&&!oTreningu(oryginal))?poTym():ekran?{tresc:ekran,zrodlo:'brak'}:{tresc:o.brak,zrodlo:'brak',pusta:true}
          }
        }
        return wynik
      }
      // Rozumienie języka: kanon, podział na pytania, dopełnienie z kontekstu rozmowy, a przy pustej odpowiedzi druga próba pytaniem tematu
      // albo krótkie doprecyzowanie. Stan rozmowy trzyma tylko temat i dzień, nigdy treść. Jedyny wyjątek to prośba, której czegoś brakuje
      // albo z której właśnie powstała propozycja: czeka w pamięci serwera na jedną następną wiadomość, żeby „w piątek” po pytaniu o dzień i „jednak 10 km”
      // po propozycji znaczyły to, co mówią.
      // Tylko tego samego dnia, bo po północy „jutrzejszy” to już inny trening, i tylko w oknie osoby, nigdy na wspólnym ekranie.
      const N=normalizuj(mowa)
      if(cel===null)N.kanon=poRoli(N.kanon,q.osobowosc)
      const kluczStanu=kluczRozmowy(k,sesja,q.osobowosc,cel,dzis),wszystkie=podziel(N.kanon)
      // Kontekst rozmowy mają asystent zawodnika i rozmowa trenera o jednym zawodniku. Pytania o zespół i studio są samodzielne.
      const zKontekstem=Boolean(o.analiza)||cel!==null
      let stan=zKontekstem?stany.wez(kluczStanu):null,wynik=null
      // „Tak, a co mam w niedzielę?”: bez propozycji w tle „tak” jest tylko wstępem do pytania.
      const pytania=wszystkie.length>1&&!stan?.prosba?wszystkie.filter(p=>rodzajOdzewu(p)===null):[],czesciPytania=pytania.length?pytania:wszystkie
      const odpowiedzi=[]
      let niejasna=false
      // Wiadomość o tym, że ktoś nie chce żyć, wygrywa z całą resztą, w każdej roli i na każdej powierzchni. Pytania o plan z tej samej wiadomości czekają.
      const zycie=kryzys(q.tekst,k.rola!=='zawodnik')
      // Własna rozmowa. Nie stosuj alarmu do innej sesji ani innego podopiecznego.
      const osobistyAlarm=q.osobowosc==='asystent'&&cel===null
      const taSesja=sesja?.id??sesja
      const ciag=osobistyAlarm&&nastroj.alarm&&nastroj.sesjaAlarmu===taSesja&&nastroj.cialo==='objaw',poAlarmie=ciag
      const ostrzezenie=ciag&&!objawy(mowa)&&!trudnaChwila(mowa)?poObjawie(mowa,{alarm:true}):null
      const pierwszy=osobistyAlarm&&czesciPytania.length>1?objawy(mowa):null
      if(zycie){
        trudna='zycie'
        // Propozycja i temat sprzed tych słów przestają być w rozmowie (pilna odpowiedź usuwa stan niżej): „nie” po nich nie może niczego odrzucić.
        odpowiedzi.push({tresc:zycie.join('\n'),zrodlo:'brak',zdrowie:true,pilne:true})
      }else if(pierwszy?.pilne){
        zBolu=true
        odpowiedzi.push({tresc:trescCzesci(pierwszy.czesci),czesci:uloz(pierwszy.czesci),zrodlo:'brak',zdrowie:true,pilne:true})
      }else if(ostrzezenie){
        // Powtórzone „przerwij” nie odnawia się w nieskończoność. Potem mówi warstwa bezpieczeństwa: co wstrzymane i jak to zamknąć.
        odpowiedzi.push({...ostrzezenie,zrodlo:'brak',zdrowie:true})
      }else if(osobistyAlarm&&nastroj.niejasna&&czesciPytania.length===1&&pytaCzyBiec(mowa)&&!objawy(mowa)&&!trudnaChwila(mowa)){
        niejasna=true
        odpowiedzi.push({tresc:PO_NIEJASNEJ,zrodlo:'brak',zdrowie:true})
      }else for(const p of czesciPytania){
        // „Wróćmy do poprzedniego tematu” zadaje jeszcze raz pytanie o tamten temat, na świeżych danych. Nigdy nie powtarza prośby o zmianę.
        const powrot=powierzchnia==='one'&&zKontekstem&&/^(no to |dobra,? |ok,? |a )?(wroc|wrocmy|cofnij sie|cofnijmy sie) do (poprzedniego|wczesniejszego|tamtego) (tematu|pytania|watku)[.?!]*$/.test(plaski(p).trim())
        // „Co to są interwały?”, a potem „A kiedy je mam?”: pojęcie z karty wiedzy staje się pytaniem o własny plan.
        const kiedyMam=stan?.pojecie&&Object.hasOwn(W_PLANIE,stan.pojecie)&&/^(a |to |no )*kiedy (je |go |ja |tak\w+ )?mam( je| go| ja)?\W*$/.test(plaski(p).trim())?'kiedy mam '+W_PLANIE[stan.pojecie]:null
        // „Powtórz”: to samo pytanie na świeżych danych. Treści odpowiedzi Wiesław nie pamięta, więc po zdrowiu i po zmianie planu niczego nie powtarza.
        const jeszczeRaz=/^(?:(?:prosze|mozesz|a|no|to|jeszcze raz) )*(?:powtorz(?:yc)?|jeszcze raz|co mowiles)(?: (?:to|prosze|mi|jeszcze raz))*[.!? ]*$/.test(plaski(p).trim()),powtorz=jeszczeRaz&&zKontekstem?stan?.pytanie??null:null
        // „Chodzi Ci o…?” z poprzedniej wiadomości: „tak”, „1” albo „drugie” zadaje to pytanie na świeżych danych (domysl.mjs).
        const wybrany=zKontekstem&&cel===null?wybranyDomysl(p,stan?.domysl):null
        const temat=kiedyMam??powtorz??(powrot&&stan?.poprzedni?TEMATY[stan.poprzedni]?.pytanie:null)??wybrany?.q??null
        // Propozycje z poprzedniej wiadomości, które nadal czekają. Zatwierdzone i odrzucone przyciskiem już o niczym nie mówią.
        const poprzednia=osobiste&&stan?.prosba?.dzis===dzis&&!temat?stan.prosba:null,swieze=poprzednia?.gotowa?prop.lista(k).filter(x=>poprzednia.gotowa.includes(x.id)):[]
        const sprawdz=z=>rozpoznajDzialanie(z.oryginal,daj,{rola:k.rola,cel,dzis,kanon:z.kanon})
        // Rozmowa o zmianie, która czeka: nowe zdanie dla zwykłej drogi propozycji albo sama odpowiedź. Ból i trudna chwila idą swoją drogą.
        const oZmianie=q.osobowosc==='asystent'&&cel===null&&swieze.length===1&&poprzednia.zmiana&&!objawy(p)&&!trudnaChwila(p)?{zmiana:poprzednia.zmiana,opis:swieze[0].opis,id:swieze[0].id}:null
        const inaczej=oZmianie?await przepisz(p,oZmianie,n=>daj(n),dzis):null
        const prosba=inaczej?{kanon:inaczej.kanon,oryginal:inaczej.kanon}:!poprzednia||czesciPytania.length>1?null:!poprzednia.gotowa?await dokoncz(poprzednia,p,mowa,dzis,sprawdz):swieze.length?await popraw(poprzednia,p,mowa,dzis,sprawdz):null
        const rozm=prosba?{kanon:prosba.kanon,temat:null,kiedy:null,tryb:null,zKontekstu:true,prosba:true,zamiast:prosba.obok?[]:poprzednia.gotowa?swieze.map(x=>x.id):poprzednia.zamiast}:dopelnij(temat??p,stan,dzis),oryginal=prosba?.oryginal??temat??(czesciPytania.length===1?mowa:p)
        if(powrot&&!temat)rozm.dopytaj={wybor:DO_WYBORU,tryb:null,tresc:'Do którego tematu wracamy? Chodzi o plan czy ostatni trening?'}
        // „A tydzień wcześniej?”, „a najdłuższy?”: okres i miara z poprzedniej odpowiedzi, bez liczb.
        const okres=q.osobowosc==='asystent'&&cel===null&&!prosba&&!temat?pytanieOOkres(p,dzis,stan?.okres):null
        if(okres){rozm.okres=okres;delete rozm.dopytaj;if(okres.zRozmowy)Object.assign(rozm,{kanon:p,temat:null,tryb:null,zKontekstu:true})}
        if(inaczej?.dopisek)rozm.dopisek=inaczej.dopisek
        const oPlanie=oZmianie&&!inaczej?await negocjuj(p,oZmianie,n=>daj(n),dzis):null
        if(oPlanie)rozm.negocjacja={tresc:oPlanie,zrodlo:'lokalna',propozycja:{id:oZmianie.id,opis:oZmianie.opis},prosba:poprzednia}
        rozm.watek=stan?.watek??null
        rozm.wariant=stan?.wariant
        rozm.slowa=plaski(p)
        rozm.jeszczeRaz=jeszczeRaz&&!temat
        if(poprzednia)Object.assign(rozm,{poprzednia,swieze,czegoBrak:poprzednia.gotowa?null:poprzednia})
        // „Co dalej?” zaraz po objawie i po słowach o niechęci do życia nie jest pytaniem o interwały, więc Wiesław niczego tu nie daje do wyboru.
        const ciag=nastroj.zycie>0&&q.osobowosc==='asystent'&&cel===null&&dalszyCiag(p,true)||poObjaw&&oObjaw(p)
        if(ciag)delete rozm.dopytaj
        // Zdanie bez treści, którego nie wyjaśnia rozmowa: krótkie pytanie zamiast zgadywania.
        if(zKontekstem&&!temat&&!ciag&&!rozm.dopytaj&&!rozm.zKontekstu&&niejasne(rozm.slowa)&&!(rozm.watek?.co==='plan'&&/dlaczego|czemu/.test(rozm.slowa)))rozm.dopytaj={wybor:DO_WYBORU,tryb:null,tresc:DOPYTAJ}
        // „Tak” po pytaniu „1) ostatni trening, 2) interwały?” niczego nie wybiera, więc wybór wraca.
        if(stan?.wybor&&!temat&&!rozm.dopytaj&&!rozm.zKontekstu&&rodzajOdzewu(rozm.slowa)==='zgoda')rozm.dopytaj={wybor:stan.wybor,tryb:stan.tryb??null,tresc:'Napisz numer albo nazwę: '+stan.wybor.map((x,i)=>(i+1)+') '+TEMATY[x].nazwa).join(', ')+'.'}
        let wybor=null,trybWyboru=null
        // Druga linia rozumienia. Bardzo bliskie znaczenie wyprzedza reguły, bo te łapią pojedyncze słowo („kto wczoraj biegał” dostawało Twój wczorajszy bieg).
        // Nigdy przy bólu, trudnej chwili, po alarmie, w rozmowie o zmianie planu ani w rozmowie trenera o zawodniku.
        const wolnoZgadywac=zKontekstem&&q.osobowosc==='asystent'&&powierzchnia==='one'&&cel===null&&osobiste&&!temat&&!prosba&&!poprzednia&&!okres&&!ciag&&!nastroj.alarm&&!poObjaw&&!poAlarmie&&!(nastroj.cisza>0)&&!nastroj.cialo&&!objawy(p)&&!trudnaChwila(p)&&!dolegliwosc(p,false)&&czuwa.stan(k.konto)?.tryb!=='blokada'
        const zgad=wolnoZgadywac?domysl(p):null,naSwiezo=z=>z.o?{tresc:z.o,zrodlo:'brak',zasada:true}:jedna(z.q,z.q,{...rozm,kanon:z.q,slowa:plaski(z.q),dopytaj:undefined})
        let w=wybrany?.o?{tresc:wybrany.o,zrodlo:'brak',zasada:true}:null,niepewne=null
        // Rozmówca rozumie zdanie przed regułami, ale odpowiada zawsze One. Każda jego pomyłka, cisza albo odmowa bramy zostawia zwykłą drogę.
        const zrozumiane=!w&&wolnoZgadywac&&rozmowca?await zrozum(k,czesciPytania.length===1?q.tekst:p,watekModelu(watkiModelu,kluczStanu,zegar)):null
        if(zrozumiane?.co==='znaczenie'){const x=await naSwiezo(ZNACZENIA.find(z=>z.id===zrozumiane.id));if(!x.pusta){w=x;delete rozm.dopytaj}}
        else if(zrozumiane?.co==='przeformuluj'){
          const r={...dopelnij(zrozumiane.zdanie,stan,dzis),watek:stan?.watek??null,wariant:stan?.wariant,slowa:plaski(zrozumiane.zdanie)},ok=pytanieOOkres(zrozumiane.zdanie,dzis,stan?.okres)
          if(ok){r.okres=ok;delete r.dopytaj}
          const x=r.dopytaj?null:await jedna(r.kanon,zrozumiane.zdanie,r)
          if(x&&!x.pusta){w=x;Object.assign(rozm,r);delete rozm.dopytaj}
        }else if(zrozumiane?.co==='dopytaj'){w={tresc:zrozumiane.zdanie,zrodlo:'brak',dopytanie:true};delete rozm.dopytaj}
        else if(zrozumiane?.co==='cialo'){zBolu=true;w={tresc:PO_NIEJASNEJ.replace('poprzedniej wiadomości','tej wiadomości do końca'),zrodlo:'brak',zdrowie:true};delete rozm.dopytaj}
        if(!w&&!zrozumiane&&zgad?.pewne&&PRZED.has(zgad.pewne.id)&&!zgad.zmiana&&zgad.wynik>=PROGI_DOMYSLU.przed&&!INNY_DZIEN(p,zgad.pewne)){const x=await naSwiezo(zgad.pewne);if(!x.pusta){w=x;delete rozm.dopytaj}}
        w??=rozm.dopytaj?{tresc:rozm.dopytaj.tresc,zrodlo:'brak',dopytanie:true}:await jedna(rozm.kanon,oryginal,rozm)
        if(w.pusta&&zgad&&!rozm.dopytaj){
          if(zgad.pewne&&!INNY_DZIEN(p,zgad.pewne)){const x=await naSwiezo(zgad.pewne);if(!x.pusta)w=x}
          else if(zgad.moze||zgad.pewne){niepewne=zgad.moze??[zgad.pewne];w={tresc:dopytanieODomysl(niepewne),zrodlo:'brak',dopytanie:true}}
        }
        if(rozm.dopytaj){wybor=rozm.dopytaj.wybor;trybWyboru=rozm.dopytaj.tryb}
        // Tylko gdy żadna warstwa nie odpowiedziała. Wyjaśnienie pojęcia, pogawędka i zasada treningu też mają źródło „brak”, ale są odpowiedzią.
        // Nikt nie odpowiedział, a zdanie jest o ciele albo samopoczuciu: ostrożność zamiast „tego nie wiem”.
        const cos=(w.pusta||rozm.dopytaj?.tresc===DOPYTAJ)&&!nastroj.cialo&&['asystent','trener'].includes(q.osobowosc)?dolegliwosc(oryginal,k.rola!=='zawodnik'):null
        if(cos){
          zBolu=true
          w={tresc:trescCzesci(cos.czesci),czesci:uloz(cos.czesci),zrodlo:'brak',zdrowie:true}
        }else if(w.pusta&&osobistyAlarm&&(!/\?\s*$/.test(oryginal)||/[.!]\s+\S/.test(oryginal))){
          niejasna=true
          if(mozeOZdrowiu(plaski(oryginal)))w={tresc:NIEJASNE_O_SOBIE,zrodlo:'brak',zdrowie:true,ostrozna:true}
        }
        if(w.pusta&&zKontekstem&&!rozm.dopytaj){
          const niejasne=watpliwosc(rozm.kanon),naj=tematy(rozm.kanon)[0]
          if(niejasne){w={tresc:niejasne.tresc,zrodlo:'brak',dopytanie:true};wybor=niejasne.wybor}
          // Druga próba pytaniem tematu tylko dla krótkiego zdania. Długi wywód z jednym znajomym słowem to nie jest pytanie o ten temat.
          else if(naj?.punkty>=2&&TEMATY[naj.temat].pytanie!==rozm.kanon&&rozm.kanon.split(' ').length<=8&&(cel!==null||pewne(plaski(rozm.kanon)))){
            const druga=await jedna(TEMATY[naj.temat].pytanie,oryginal,{...rozm,temat:naj.temat})
            if(!druga.pusta&&druga.zrodlo!=='brak'){w=druga;rozm.temat=naj.temat}
          }
        }
        // Ta sama rozmowa po objawie z numerem 112. Pytania o plan da się zadać na sto sposobów, więc rozstrzyga odpowiedź, a nie słowa pytania.
        if(poAlarmie&&!w.zdrowie&&!w.propozycja&&w.zrodlo==='lokalna'&&(rozm.temat==='plan-dnia'||/ w planie:/.test(w.tresc))){
          w={...poObjawie('biec dalej',{alarm:true}),zrodlo:'brak',zdrowie:true}
        }
        // Plan tuż po objawie. Sam dystans brzmiałby jak zachęta, więc stoi przy nim zdanie z glos.mjs.
        if(poObjaw&&(nastroj.cialo||nastroj.ton==='ciaza')&&q.osobowosc==='asystent'&&podajePlan(w)&&w.zrodlo==='lokalna'){
          najpierw(w,nastroj.ton==='ciaza'?PLAN_W_CIAZY:TO_ZE_W_PLANIE)
        }
        if(osobistyAlarm&&nastroj.niejasna&&podajePlan(w)&&w.zrodlo==='lokalna'&&!w.tresc.includes(TO_ZE_W_PLANIE))najpierw(w,GDY_DOLEGA)
        // Wariant wydania bez rekomendacji treningowych (rekomendacje.mjs). Stoi po ostrożności, więc niczego z niej nie zdejmuje.
        if(!rekomendacje){
          const o=bezRekomendacji(w,{tekst:oryginal,osobowosc:q.osobowosc,narzedzie:w.propozycja?prop.lista(k).find(p=>p.id===w.propozycja.id)?.narzedzie:null})
          if(o.w.wylaczone){if(w.propozycja)try{prop.odrzuc(k,w.propozycja.id)}catch{}wybor=null;kartaWiedzy=undefined}
          w=o.w
          delete w.wylaczone
        }
        // Temat zostaje w rozmowie tylko po prawdziwej odpowiedzi. Dopytanie Wiesława czeka na jedną następną wiadomość.
        const przed=stan
        stan={wariant:zostaje(rozm),temat:w.zrodlo!=='brak'?rozm.temat??stan?.temat??null:stan?.temat??null,kiedy:rozm.kiedy??(rozm.zKontekstu?stan?.kiedy??null:null),wybor,tryb:trybWyboru,watek:rozm.wpis?{co:'wpis',dzien:rozm.wpis,dystans:null}:w.pusta||w.dopytanie&&!odcinekZ(plaski(p))?rozm.watek:watekZ(p,dzis,rozm.watek)}
        if(w.prosba)stan.prosba=w.prosba
        if(niepewne)stan.domysl=niepewne.map(z=>z.id)
        const padl=w.okres??(rozm.okres?.zReguly&&w.zrodlo==='lokalna'?rozm.okres:null)
        if(padl){const {od,do:doDnia,typ,trwa,ile,dni,miara}=padl;stan.okres={od,do:doDnia,typ,trwa,ile,dni,miara:miara==='porownanie'?'km':miara}}
        else if(w.slowko||w.pusta||w.zrodlo==='brak')stan.okres=przed?.okres
        // Zdanie, które da się zadać jeszcze raz: tylko pytanie tematu albo dzień planu, nigdy słowa człowieka.
        stan.pytanie=w.slowko?przed?.pytanie??null:w.propozycja||w.zrodlo==='brak'||w.dopytanie?null:stan.temat==='plan-dnia'?pytanieODzien(stan.watek,dzis):rozm.temat?TEMATY[rozm.temat].pytanie:null
        stan.slowka=w.slowko?(przed?.slowka??0)+1:0
        for(const pole of ['prosba','slowko','okres','zasada'])delete w[pole]
        // Do dopytań „rozwiń”, „skąd to wiesz” i „wróćmy do poprzedniego tematu”: kod pojęcia i nazwy źródeł, nigdy liczby. Po odpowiedzi o zdrowiu nic z tego nie zostaje.
        if(!w.zdrowie){
          stan.pojecie=rozm.pojecie
          stan.odczyty=zakres.slad().odczyty
          stan.poprzedni=stan.temat!==przed?.temat?przed?.temat:przed?.poprzedni
        }
        odpowiedzi.push(w)
      }
      if(zKontekstem){
        if(odpowiedzi.some(w=>w.pilne))stany.usun(kluczStanu)
        else if(stan)stany.zapisz(kluczStanu,stan)
      }
      if(odpowiedzi.length===1)wynik=odpowiedzi[0]
      else{
        // Kilka pytań w jednej wiadomości: odpowiedzi po kolei, każda pod swoim pytaniem. Części nie mieszamy między pytaniami.
        const zrodla=new Set(odpowiedzi.map(w=>w.zrodlo)),p=odpowiedzi.find(w=>w.propozycja),wl=odpowiedzi.find(w=>w.world)
        wynik={tresc:odpowiedzi.map((w,i)=>(i+1)+'. '+w.tresc).join('\n\n'),zrodlo:zrodla.has('model')?'model':zrodla.has('lokalna')?'lokalna':'brak',
          ...(odpowiedzi.some(w=>w.zdrowie)?{zdrowie:true}:{}),...(odpowiedzi.some(w=>w.pilne)?{pilne:true}:{}),...(p?{propozycja:p.propozycja}:{}),...(wl?{world:wl.world}:{}),...(odpowiedzi.find(w=>w.ai)?{ai:odpowiedzi.find(w=>w.ai).ai}:{})}
      }
      delete wynik.dopytanie
      delete wynik.pusta
      if(wynik.ostrozna)Object.defineProperty(wynik,'ostrozna',{value:true,enumerable:false})
      const ulotna=wynik.ulotna===true||odpowiedzi.some(w=>w.ulotna)
      delete wynik.ulotna
      // Styl „krótko”: fakty, pierwsza rekomendacja i uwagi o granicach. Hipotezy i puenta odpadają. Skracamy tylko odpowiedź z danych:
      // odpowiedź o bólu (źródło „brak”) i odpowiedź z propozycją zostają w całości.
      // „Podsumuj bez rekomendacji”, „same fakty”: tylko na tę odpowiedź.
      if(wynik.czesci&&wynik.zrodlo==='lokalna'&&!wynik.propozycja&&/\bbez (rekomendacj|rad\b|porad|zalecen)\w*|\b(tylko|same|sam) fakt\w*/.test(N.kanon)&&wynik.czesci.some(c=>c.rodzaj==='fakt')){
        wynik.czesci=wynik.czesci.filter(c=>c.rodzaj==='fakt')
        wynik.tresc=trescCzesci(wynik.czesci)
      }
      const krotko=U.szczegoly==='krotko'
      if(krotko&&wynik.czesci&&wynik.zrodlo==='lokalna'&&!wynik.propozycja&&wynik.czesci.some(c=>c.rodzaj==='fakt')){
        let rekomendacji=0
        wynik.czesci=wynik.czesci.filter(c=>c.rodzaj!=='hipoteza'&&(c.rodzaj!=='rekomendacja'||!rekomendacji++))
        wynik.tresc=trescCzesci(wynik.czesci)
      }
      // Charakter: jedno zdanie na koniec, osobnym polem. Stałe dla osoby, dnia i pytania, żeby ta sama odpowiedź nie zmieniała tonu.
      // Humor sytuacyjny: sygnały z reguł sportowych i z treści odpowiedzi, ustawienia osoby, powaga chwili, odstęp od ostatniego żartu
      // i to, co osoba już słyszała. W rozmowie trenera o zawodniku bez docinków: Wiesław nie żartuje z podopiecznych.
      const sygnaly=[...odpowiedzi.flatMap(w=>w.sygnaly??[]),...SYGNALY_Z_TRESCI.filter(([wzor])=>wzor.test(wynik.tresc)).map(([,id])=>({id}))]
      const zartRozmowy=odpowiedzi.find(w=>w.zartRozmowy)?.zartRozmowy??null
      for(const pole of ['sygnaly','zartRozmowy'])delete wynik[pole]
      const powaga=powazna(wynik)||Boolean(trudna)||zBolu||Boolean(wynik.propozycja)||/\b(zgod|platno|prywat|goraczk|wycof|kryzys|pieniad|konto|reklamac)/.test(plaski(mowa))
      const zart=krotko||!rekomendacje?null:dobierzZart(kontekstHumoru({sygnaly,u:{...U,docinki:U.docinki&&cel===null},powierzchnia,powaga,cisza:nastroj.cisza>0,odZartu:nastroj.odZartu,ostatnie:zarty.ostatnie(k)}),ziarno)
      if(zart){
        wynik.puenta=zImieniem(zart.tekst,U,ziarno)
        zarty.zapisz(k,zart.id)
      }
      const otwarcie=zart||!rekomendacje?null:wstepWieslawa({u:U,sygnaly,wynik,powaga:powaga||nastroj.cisza>0,odWstepu:nastroj.odWstepu,ostatni:nastroj.ostatniWstep},ziarno)
      if(otwarcie)wynik.wstep=otwarcie
      if(rekomendacje&&!powaga&&!zart&&!krotko&&!nastroj.cisza&&osobiste&&q.osobowosc==='asystent'&&powierzchnia==='one'&&!wynik.propozycja){
        const ton=tonAnalizy(U,wynik,nastroj,ziarno)
        if(ton)wynik.wstep=ton
      }
      nastroje.zapisz(kluczNastroju,{alarm:Boolean(wynik.pilne||nastroj.alarm&&nastroj.cisza>1),sesjaAlarmu:osobistyAlarm&&wynik.pilne&&zBolu?taSesja:ciag&&nastroj.cisza>1?nastroj.sesjaAlarmu:null,cialo:zBolu||['choroba','odzywianie'].includes(trudna)?'objaw':nastroj.cisza>1&&nastroj.cialo||(trudna==='przemeczenie'?'zmeczenie':null),cisza:trudna||zBolu?CISZA_PO_TRUDNEJ:Math.max(0,(nastroj.cisza??0)-1),pytanie:trudna||zBolu||odpowiedzi.length!==1?null:pytanie,chwila:nastroj.chwila,odZartu:zart||zartRozmowy?0:nastroj.odZartu+1,odWstepu:wynik.wstep?0:nastroj.odWstepu+1,ostatniWstep:wynik.wstep??nastroj.ostatniWstep})
      emocje.set(wynik,emocjaWieslawa({wynik,sygnaly,zart:zart??(zartRozmowy?{ton:'lekki'}:null),trudna,bol:zBolu,u:U}))
      // Ile wiadomości minęło od słów o niechęci do życia i jeden z czterech rodzajów chwili, od których zależy następna odpowiedź. Treści tu nie ma.
      Object.assign(nastroje.wez(kluczNastroju),{niejasna,zycie:trudna==='zycie'?CISZA_PO_TRUDNEJ:Math.max(0,(nastroj.zycie??0)-1),ton:trudna?['frustracja','kryzys','odzywianie','ciaza'].find(x=>x===trudna)??null:zBolu||!(nastroj.cisza>1)?null:nastroj.ton??null})
      // Odpowiedź, która użyła danych o zdrowiu (sen, HRV, tętno, posiłki), nie trafia do pamięci rozmów: po cofnięciu zgody
      // nie zostaje po niej streszczenie, które trzeba by odszukać i skasować.
      // Pamięć ogólna trenera: tylko rozmowa, w której nie pada żaden zawodnik. Rozmowa o konkretnej osobie nie zostaje nigdzie.
      const ogolna=o.pamiec!=='ogolna'||cel===null&&!wymieniaOsobe(q.tekst+' '+wynik.tresc,ktx)
      const slad=zakres.slad()
      slady.set(wynik,{...slad,kartaWiedzy,intencja:wynik.zdrowie?'Bezpieczeństwo':intencja??(wynik.propozycja?'Propozycja':wynik.dopytanie?'Doprecyzowanie':TEMATY[tematy(N.kanon)[0]?.temat]?.nazwa??slad.narzedzia[0]??'Rozmowa'),kontrola:kontrola??'Reguły One · bez kontroli pełnej treści'})
      if(o.pamiec&&!wynik.zdrowie&&!ulotna&&ogolna)doHistorii.set(wynik,()=>{
        rozmowy.dopisz(k,q.osobowosc,'czlowiek',q.tekst)
        rozmowy.dopisz(k,q.osobowosc,'czeslaw',wynik.tresc,wynik.zrodlo)
      })
      if(rozmowca&&zKontekstem&&osobistyAlarm&&osobiste&&powierzchnia==='one'){
        const watek=watekModelu(watkiModelu,kluczStanu,zegar)
        if(wynik.zdrowie||wynik.pilne||trudna||zBolu||nastroj.cisza>0)watek.zapomnij()
        else{
          if(wynik.zrodlo==='lokalna'&&!wynik.propozycja&&!ulotna&&slad.odczyty.length&&slad.odczyty.every(n=>DO_POWIEDZENIA.includes(n))){
            const r=await powiedz(k,q.tekst,wynik.tresc)
            if(r)wynik.rozmowa=r
          }
          // Wątek dla rozumienia: słowa człowieka i temat odpowiedzi. Liczb z danych w nim nie ma, bo do zrozumienia zdania nie są potrzebne.
          watek.dopisz(q.tekst,wynik.zrodlo==='brak'&&/\?$/.test(wynik.tresc)?wynik.tresc:'Odpowiedź na temat: '+slady.get(wynik).intencja)
        }
      }
      return wynik
    },
    // Odprawa na dzień dobry: co dziś ważne. Z tych samych odczytów co rozmowa, niczego nie zapisuje.
    async odprawa(sesja,q){
      const k=await kto(sesja),o=osobowosc(k,q?.osobowosc)
      const stan=q?.osobowosc==='asystent'?czuwa.stan(k.konto):null
      if(stan?.tryb==='blokada')return {tresc:BLOKADA[stan.poziom],czesci:[{rodzaj:'uwaga',tekst:BLOKADA[stan.poziom]}]}
      const dzien=(rekomendacje?x=>x:odprawaBezRad)(odprawa(q.osobowosc,await kontekst(sesja,k,o),{godzina:Number(new Date(zegar()).toLocaleString('sv-SE',{timeZone:'Europe/Warsaw',hour:'2-digit',hour12:false})),propozycji:aktualne(k).length}))
      if(dzien&&stan)najpierw(dzien,OSTROZNIE[stan.poziom])
      else if(dzien&&q?.osobowosc==='asystent'&&k.rola==='zawodnik'&&podajePlan(dzien)){const boli=await zglosonyBol(sesja);if(boli)najpierw(dzien,boli)}
      return dzien
    },
    komentarz:komentarzWorld,
    async zaproponuj(sesja,q){
      if(!q||Object.keys(q).sort().join()!=='dane,narzedzie')throw blad(400,'zle-pola')
      const k=await kto(sesja)
      if(wstrzymane(k)&&!BEZ_WYSILKU.has(q.narzedzie))throw blad(423,'trening-wstrzymany')
      if(!rekomendacje&&!BEZ_RADY.has(q.narzedzie))throw blad(409,'rekomendacje-wylaczone')
      return prop.zaproponuj(k,q.narzedzie,q.dane)
    },
    // Trener może mieć propozycje o kilku osobach naraz. Każda mówi, o kogo chodzi: bez tego zatwierdziłby zmianę nie w tym planie.
    async propozycje(sesja){
      const k=await kto(sesja),l=aktualne(k)
      if(!l.some(p=>p.cel))return l
      const r=await wykonaj(sesja,'rozmowy',{}).catch(()=>null),nazwy=new Map((r?.j?.podopieczni??[]).map(a=>[a.id,a.nazwa]))
      return l.map(p=>p.cel?{...p,osoba:nazwy.get(p.cel)??null}:p)
    },
    async zatwierdz(sesja,q){
      if(typeof q?.id!=='string')throw blad(400,'zle-pola')
      const k=await kto(sesja),czeka=prop.lista(k).find(p=>p.id===q.id)
      if(czeka&&wstrzymane(k)&&!BEZ_WYSILKU.has(czeka.narzedzie)){prop.odrzuc(k,q.id);throw blad(423,'trening-wstrzymany')}
      if(czeka&&!rekomendacje&&!BEZ_RADY.has(czeka.narzedzie)){prop.odrzuc(k,q.id);throw blad(409,'rekomendacje-wylaczone')}
      return prop.zatwierdz(k,q.id,(typ,dane)=>wykonaj(sesja,typ,dane))
    },
    async odrzuc(sesja,q){
      if(typeof q?.id!=='string')throw blad(400,'zle-pola')
      return prop.odrzuc(await kto(sesja),q.id)
    },
    async historia(sesja,q){
      const k=await kto(sesja),o=osobowosc(k,q?.osobowosc)
      return o.pamiec?rozmowy.historia(k,q.osobowosc,q.ile):[]
    },
    async zapomnij(sesja,q={}){
      const k=await kto(sesja)
      if(q.osobowosc!==undefined)osobowosc(k,q.osobowosc)
      // Razem z historią znika kontekst bieżącej rozmowy.
      stany.usun([k.org,k.konto,''].join('\u0000'))
      watkiModelu.usun([k.org,k.konto,''].join('\u0000'))
      nastroje.usun([k.org,k.konto,''].join('\u0000'))
      strzepy.usun(klucz(k))
      ostatnieOsoby.usun([k.org,k.konto,''].join('\u0000'))
      // Treść rozmowy znika zawsze. Trwająca ostrożność po objawie to osobny zapis bez słów (poziom i godzina), więc usunięcie rozmowy jej nie zdejmuje:
      // inaczej jedno kliknięcie przywracałoby trening po nierozwiązanym alarmie. Osoba może usunąć także ten zapis, ale osobną, świadomą decyzją.
      if((q.ostroznosc===true||!czuwa.stan(k.konto))&&!czuwa.wymaz(k.konto))throw blad(503,'sprobuj-pozniej')
      const zostaje=Boolean(czuwa.stan(k.konto))
      return {usunieto:rozmowy.zapomnij(k,q.osobowosc??null),...(zostaje?{ostroznosc:true}:{})}
    },
    // Pamięć trwała (etap 8): obraz wszystkiego, co Wiesław wie o osobie, zapis jednej preferencji i usuwanie.
    async pamiec(sesja){
      const k=await kto(sesja)
      tylkoZawodnik(k)
      return obrazPamieci(sesja,k)
    },
    async pamietaj(sesja,q){
      const k=await kto(sesja)
      tylkoZawodnik(k)
      if(!q||typeof q.rodzaj!=='string'||typeof q.wartosc!=='string')throw blad(400,'zle-pola')
      const zapis=pref.zapisz(k,q.rodzaj,q.wartosc,q.zrodlo??'reczne')
      wyczyscStyl(k)
      return zapis
    },
    async zapomnijPreferencje(sesja,q){
      const k=await kto(sesja)
      tylkoZawodnik(k)
      const usunieto=pref.usun(k,q?.rodzaj??null)
      prop.usunPamieciowe(k,q?.rodzaj??null)
      wyczyscStyl(k)
      return {usunieto}
    },
    // Skąd wzięła się odpowiedź: nazwy odczytów, karta wiedzy i rodzaj pytania. Żyje tyle co sama odpowiedź i nigdzie się nie zapisuje.
    slad:wynik=>slady.get(wynik)??null,
    // Stan postaci dla warstwy animacji: tylko dla odpowiedzi, którą silnik właśnie oddał. Bez treści i bez danych o zdrowiu.
    emocja:wynik=>emocje.get(wynik)??null,
    // Podpowiedzi: to, co Wiesław sam zauważył. Lista jest krótka i nie powtarza tego, o czym człowiek już zdecydował.
    async podpowiedzi(sesja){
      const k=await kto(sesja)
      if(k.rola==='zawodnik'&&czuwa.stan(k.konto)?.tryb==='blokada')return []
      return podp.wybierz(k,await sytuacje(sesja,k)).map(p=>dlaCzlowieka(rekomendacje?p:podpowiedzBezRad(p)))
    },
    // Decyzja człowieka. Przyjęcie oddaje następny krok; niczego nie wykonuje. Sytuacja, która już nie zachodzi, nie da się przyjąć.
    async rozstrzygnijPodpowiedz(sesja,q){
      if(typeof q?.id!=='string'||typeof q?.decyzja!=='string')throw blad(400,'zle-pola')
      const k=await kto(sesja),p=q.decyzja==='przyjmij'?(await sytuacje(sesja,k)).find(x=>x.klucz===q.id):null
      // Podpowiedź, której ta osoba nie ma albo która zniknęła z danych, jest po prostu nieaktualna: to zwykła odpowiedź, nie błąd.
      // Cudzy albo zmyślony klucz daje to samo i niczego nie zmienia. Tę, która zniknęła, zamykamy, żeby nie wisiała.
      try{
        if(q.decyzja==='przyjmij'&&!p){podp.rozstrzygnij(k,q.id,'odrzuc');return {stan:'nieaktualna'}}
        const w=podp.rozstrzygnij(k,q.id,q.decyzja)
        return p?{...w,krok:p.krok}:w
      }catch(e){
        if(e.kod===404)return {stan:'nieaktualna'}
        throw e
      }
    },
    // Dla mapy danych One: usunięcie konta i kopia danych. Bez sesji, woła je serwer przy usuwaniu konta.
    usunKonto:konto=>(czuwa.wymaz(konto,{slad:false}),{rozmowy:rozmowy.usunKonto(konto),propozycje:prop.usunKonto(konto),preferencje:pref.usunKonto(konto),podpowiedzi:podp.usunKonto(konto),zarty:zarty.usunKonto(konto)}),
    kopia:konto=>({rozmowy:rozmowy.kopia(konto),propozycje:prop.kopia(konto),preferencje:pref.kopia(konto),podpowiedzi:podp.kopia(konto),zarty:zarty.kopia(konto),ostroznosc:czuwa.kopia(konto)}),
    sprzataj:()=>({rozmowy:rozmowy.sprzataj(),propozycje:prop.sprzataj(),podpowiedzi:podp.sprzataj(),zarty:zarty.sprzataj(),ostroznosc:czuwa.sprzataj()})
  })
  return silnik
}
