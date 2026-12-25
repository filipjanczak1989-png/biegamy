// Silnik inteligencji Czesława. Jedna warstwa dla całego One: te same konteksty, narzędzia, propozycje i pamięć pod każdą osobowością.
// Granice, każda z własną próbą w czeslaw.test.mjs:
//  1. Czesław nie ma własnego dostępu do danych. Czyta poleceniami serwera, sesją człowieka, który pyta. Kim on jest, mówi serwer.
//  2. Czesław niczego nie zapisuje w produkcie. Zostawia propozycję, którą człowiek zatwierdza własną sesją.
//  3. Najpierw odpowiedź lokalna, z danych i reguł. Model tylko wtedy, gdy reguły nie wystarczają, osobowość ma cel w bramie AI,
//     a brama się zgodzi. Brama jest podawana z zewnątrz razem z routerem. Bez nich silnik działa w całości lokalnie.
//  4. Model dostaje dane wyłącznie przez bramę i niczego nie może: nie wybiera narzędzi, nie tworzy propozycji, jego tekst nie jest wykonywany.
//  5. Pamięć rozmowy należy do jednej osoby i jednej osobowości, ma retencję i da się ją usunąć.
import {OSOBOWOSCI} from './osobowosci.mjs'
import {ODCZYTY} from './narzedzia.mjs'
import {propozycje} from './propozycje.mjs'
import {pamiec} from './pamiec.mjs'
import {odpowiedzSportowa,tresc as trescCzesci,uloz} from './sport.mjs'
import {rozpoznajDzialanie} from './dzialania.mjs'
import {kiedyTrening,odpowiedzLokalna,komentarzWorld,poNiedzieli,zasadaTreningu} from './lokalne.mjs'
import {O_OSOBIE,grzecznosc,oBolu,odprawa,pogawedka,puenta} from './glos.mjs'
import {normalizuj,podziel,tematy,TEMATY} from './jezyk.mjs'
import {stanyRozmow,dopelnij,watpliwosc} from './rozmowa.mjs'

export const LIMIT_PYTANIA=1000
const blad=(kod,powod)=>Object.assign(Error('Czesław: '+powod),{kod,powod})
const zwykly=t=>typeof t==='string'&&t.trim().length>0&&t.length<=LIMIT_PYTANIA&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(t)
// Odmowy bramy, po których nie ma sensu próbować kolejnego dostawcy: decyzja dotyczy osoby i danych, nie modelu.
const OSTATECZNE=new Set(['brak-zgody','limit','rola-poza-celem','cudze-dane','dane-sprzed-zgody','zgoda-cofnieta-w-trakcie','nieznany-cel','zle-pytanie','zle-dane','zly-ksztalt','zly-rekord','nieznane-pole','brak-tozsamosci'])

// db: własna baza silnika (pamięć i propozycje). wykonaj(sesja,typ,q) → {s,j}: polecenie serwera One wykonane podaną sesją.
// brama: brama AI z dlaSesji(). router: routerModeli(). Oba opcjonalne.
export function czeslaw({db,wykonaj,brama=null,router=null,zegar=Date.now}){
  if(!db||typeof wykonaj!=='function')throw blad(500,'silnik bez bazy i bez serwera nie powstaje')
  const prop=propozycje(db,{zegar}),rozmowy=pamiec(db,{zegar}),stany=stanyRozmow({zegar})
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
  // Kontekst: wynik odczytów osobowości. Odczyt, na który serwer nie pozwolił, po prostu nie istnieje; Czesław o nim nie wie.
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
  async function model(k,o,dane,pytanie){
    if(!o.cel||!brama||!router)return null
    const ai=brama.dlaSesji(k)
    for(const dostawca of router.dla(o.cel)){
      try{
        const od=zegar(),w=await ai.wywolaj({podmiot:o.cel==='asystent-studia'?k.org:k.konto,cel:o.cel,dostawca,dane,...(o.cel==='czeslaw'?{pytanie}:{})})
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
  return Object.freeze({
    osobowosci:async sesja=>{const k=await kto(sesja);return Object.entries(OSOBOWOSCI).filter(([,o])=>o.role.includes(k.rola)).map(([id,o])=>({id,nazwa:o.nazwa,pamiec:o.pamiec}))},
    async zapytaj(sesja,q){
      const {miejsce=null,cel=null,...reszta}=q??{}
      if(!q||Object.keys(reszta).sort().join()!=='osobowosc,tekst'||!zwykly(q.tekst)||miejsce!==null&&typeof miejsce!=='string')throw blad(400,'zle-pytanie')
      // cel: zawodnik, o którego pyta trener. Tylko osobowość trenera go przyjmuje. To wskazanie, nie uprawnienie: serwer sprawdzi relację i zgody.
      if(cel!==null&&(typeof cel!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(cel)||!OSOBOWOSCI[q.osobowosc]?.zawodnik))throw blad(400,'zly-cel')
      const k=await kto(sesja),o=osobowosc(k,q.osobowosc)
      // Inteligencja sportowa: odczyty na żądanie, tylko te, których wymaga pytanie, każdy sesją pytającego.
      // Sprawdzenie roli i listy osobowości jest drugą linią: serwer i tak odmówi, a osobowość bez „analiza” tu nie trafia.
      const dzis=new Date(zegar()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
      const daj=async(nazwa,arg=null)=>{
        const n=Object.hasOwn(ODCZYTY,nazwa)?ODCZYTY[nazwa]:null
        if(cel!==null?!(n?.cel&&o.zawodnik.includes(nazwa)):!n||!n.role.includes(k.rola)||![...o.narzedzia,...(o.analiza??[])].includes(nazwa))return null
        const r=await wykonaj(sesja,n.typ,{...n.q({dzis,arg}),...(cel!==null?{cel}:{})})
        return r?.s===200&&r.j?n.wynik(r.j):null
      }
      daj.dzis=dzis
      daj.trener=cel!==null
      // Jedno pytanie przez wszystkie warstwy reguł. T: zdanie kanoniczne (jezyk.mjs). oryginal: słowa człowieka, dla nazw własnych i modelu.
      let ktx=null
      const jedna=async(T,oryginal,rozm)=>{
        daj.temat=rozm.temat
        daj.tryb=rozm.tryb
        daj.kiedy=rozm.kiedy
        // Najpierw prośba o działanie: z rozmowy powstaje propozycja z konsekwencjami. Zapis nastąpi dopiero po zatwierdzeniu przez człowieka.
        // Ból ma pierwszeństwo przed planem, formą i każdą prośbą o zmianę.
        const bol=o.dzialania?oBolu(T,k.rola!=='zawodnik'):null
        const dzialanie=o.dzialania&&!bol?await rozpoznajDzialanie(oryginal,daj,{rola:k.rola,cel,dzis,kanon:T}):null
        let wynik=null
        if(bol)wynik={tresc:trescCzesci(bol),zrodlo:'brak',czesci:uloz(bol),zdrowie:true}
        else if(dzialanie?.brak)wynik={tresc:trescCzesci(dzialanie.brak),zrodlo:'lokalna',czesci:uloz(dzialanie.brak)}
        else if(dzialanie){
          const p=prop.zaproponuj(k,dzialanie.narzedzie,dzialanie.dane)
          const czesci=uloz([{rodzaj:'fakt',tekst:'Przygotowałem propozycję: '+p.opis},...dzialanie.konsekwencje,{rodzaj:'rekomendacja',tekst:'Nic się nie zmieni, dopóki jej nie zatwierdzisz. Propozycja czeka poniżej przez dobę.'}])
          wynik={tresc:trescCzesci(czesci),zrodlo:'lokalna',czesci,propozycja:p}
        }
        if(!wynik&&['asystent','trener'].includes(q.osobowosc))wynik=zasadaTreningu(T)
        if(!wynik&&cel!==null&&grzecznosc(T))wynik={tresc:pogawedka(T,q.osobowosc,k.konto+dzis+oryginal),zrodlo:'brak'}
        if(!wynik&&(q.osobowosc==='asystent'||cel!==null))wynik=await kiedyTrening(T,daj)
        const sport=wynik?null:o.analiza||cel!==null?await odpowiedzSportowa(T,daj):null
        // Rozmowa o zawodniku nie spada do reguł zespołu: gdy serwer nie oddał niczego, Czesław mówi, że nie ma dostępu.
        if(wynik);
        else if(cel!==null&&!sport)wynik={tresc:'Nie mam dziś dostępu do planu ani dziennika tego zawodnika.',zrodlo:'brak'}
        else if(sport)wynik={tresc:sport.tresc,zrodlo:'lokalna',...(sport.czesci?{czesci:sport.czesci}:{}),...(sport.zdrowie?{zdrowie:true}:{}),...(sport.world?{world:sport.world}:{})}
        else{
          ktx=await kontekst(sesja,k,o)
          if(poNiedzieli(T,ktx['plan-tygodnia']))ktx['plan-dalej']=await daj('plan-dalej')
          // „Cześć” i „dziękuję” nie potrzebują danych ani modelu. Trener, który pyta o jedną osobę, dowiaduje się, gdzie o niej porozmawiać.
          const rozmowa=pogawedka(T,q.osobowosc,k.konto+dzis+oryginal)??(q.osobowosc==='trener'&&wymieniaOsobe(oryginal,ktx)?O_OSOBIE:null)
          const lokalna=odpowiedzLokalna(q.osobowosc,T,ktx,rozmowa?null:miejsce)
          if(lokalna)wynik={zrodlo:'lokalna',...lokalna}
          else if(rozmowa)wynik={tresc:rozmowa,zrodlo:'brak'}
          else{
            const m=await model(k,o,daneModelu(o,ktx),oryginal)
            wynik=m?{tresc:m.tresc,zrodlo:'model',ai:m.ai}:{tresc:o.brak,zrodlo:'brak',pusta:true}
          }
        }
        return wynik
      }
      // Rozumienie języka: kanon, podział na pytania, dopełnienie z kontekstu rozmowy, a przy pustej odpowiedzi druga próba pytaniem tematu
      // albo krótkie doprecyzowanie. Stan rozmowy trzyma tylko temat i dzień, nigdy treść.
      const N=normalizuj(q.tekst),kluczStanu=[k.org,k.konto,q.osobowosc,cel??''].join('\u0000'),czesciPytania=podziel(N.kanon)
      // Kontekst rozmowy mają asystent zawodnika i rozmowa trenera o jednym zawodniku. Pytania o zespół i studio są samodzielne.
      const zKontekstem=Boolean(o.analiza)||cel!==null
      let stan=zKontekstem?stany.wez(kluczStanu):null,wynik=null
      const odpowiedzi=[]
      for(const p of czesciPytania){
        const rozm=dopelnij(p,stan,dzis),oryginal=czesciPytania.length===1?q.tekst:p
        let wybor=null,trybWyboru=null
        let w=rozm.dopytaj?{tresc:rozm.dopytaj.tresc,zrodlo:'brak',dopytanie:true}:await jedna(rozm.kanon,oryginal,rozm)
        if(rozm.dopytaj){wybor=rozm.dopytaj.wybor;trybWyboru=rozm.dopytaj.tryb}
        // Tylko gdy żadna warstwa nie odpowiedziała. Wyjaśnienie pojęcia, pogawędka i zasada treningu też mają źródło „brak”, ale są odpowiedzią.
        if(w.pusta&&zKontekstem&&!rozm.dopytaj){
          const niejasne=watpliwosc(rozm.kanon),naj=tematy(rozm.kanon)[0]
          if(niejasne){w={tresc:niejasne.tresc,zrodlo:'brak',dopytanie:true};wybor=niejasne.wybor}
          // Druga próba pytaniem tematu tylko dla krótkiego zdania. Długi wywód z jednym znajomym słowem to nie jest pytanie o ten temat.
          else if(naj?.punkty>=2&&TEMATY[naj.temat].pytanie!==rozm.kanon&&rozm.kanon.split(' ').length<=8){
            const druga=await jedna(TEMATY[naj.temat].pytanie,oryginal,{...rozm,temat:naj.temat})
            if(!druga.pusta&&druga.zrodlo!=='brak'){w=druga;rozm.temat=naj.temat}
          }
        }
        // Temat zostaje w rozmowie tylko po prawdziwej odpowiedzi. Dopytanie Czesława czeka na jedną następną wiadomość.
        stan={temat:w.zrodlo!=='brak'?rozm.temat??stan?.temat??null:stan?.temat??null,kiedy:rozm.kiedy??(rozm.zKontekstu?stan?.kiedy??null:null),wybor,tryb:trybWyboru}
        odpowiedzi.push(w)
      }
      if(zKontekstem)stany.zapisz(kluczStanu,stan)
      if(odpowiedzi.length===1)wynik=odpowiedzi[0]
      else{
        // Kilka pytań w jednej wiadomości: odpowiedzi po kolei, każda pod swoim pytaniem. Części nie mieszamy między pytaniami.
        const zrodla=new Set(odpowiedzi.map(w=>w.zrodlo)),p=odpowiedzi.find(w=>w.propozycja),wl=odpowiedzi.find(w=>w.world)
        wynik={tresc:odpowiedzi.map((w,i)=>(i+1)+'. '+w.tresc).join('\n\n'),zrodlo:zrodla.has('model')?'model':zrodla.has('lokalna')?'lokalna':'brak',
          ...(odpowiedzi.some(w=>w.zdrowie)?{zdrowie:true}:{}),...(p?{propozycja:p.propozycja}:{}),...(wl?{world:wl.world}:{}),...(odpowiedzi.find(w=>w.ai)?{ai:odpowiedzi.find(w=>w.ai).ai}:{})}
      }
      delete wynik.dopytanie
      delete wynik.pusta
      // Charakter: jedno zdanie na koniec, osobnym polem. Stałe dla osoby, dnia i pytania, żeby ta sama odpowiedź nie zmieniała tonu.
      const zart=puenta(wynik,k.konto+dzis+q.tekst)
      if(zart)wynik.puenta=zart
      // Odpowiedź, która użyła danych o zdrowiu (sen, HRV, tętno, posiłki), nie trafia do pamięci rozmów: po cofnięciu zgody
      // nie zostaje po niej streszczenie, które trzeba by odszukać i skasować.
      // Pamięć ogólna trenera: tylko rozmowa, w której nie pada żaden zawodnik. Rozmowa o konkretnej osobie nie zostaje nigdzie.
      const ogolna=o.pamiec!=='ogolna'||cel===null&&!wymieniaOsobe(q.tekst+' '+wynik.tresc,ktx)
      if(o.pamiec&&!wynik.zdrowie&&ogolna){
        rozmowy.dopisz(k,q.osobowosc,'czlowiek',q.tekst)
        rozmowy.dopisz(k,q.osobowosc,'czeslaw',wynik.tresc,wynik.zrodlo)
      }
      return wynik
    },
    // Odprawa na dzień dobry: co dziś ważne. Z tych samych odczytów co rozmowa, niczego nie zapisuje.
    async odprawa(sesja,q){
      const k=await kto(sesja),o=osobowosc(k,q?.osobowosc)
      return odprawa(q.osobowosc,await kontekst(sesja,k,o),{godzina:Number(new Date(zegar()).toLocaleString('sv-SE',{timeZone:'Europe/Warsaw',hour:'2-digit',hour12:false})),propozycji:prop.lista(k).length})
    },
    komentarz:komentarzWorld,
    async zaproponuj(sesja,q){
      if(!q||Object.keys(q).sort().join()!=='dane,narzedzie')throw blad(400,'zle-pola')
      return prop.zaproponuj(await kto(sesja),q.narzedzie,q.dane)
    },
    propozycje:async sesja=>prop.lista(await kto(sesja)),
    async zatwierdz(sesja,q){
      if(typeof q?.id!=='string')throw blad(400,'zle-pola')
      return prop.zatwierdz(await kto(sesja),q.id,(typ,dane)=>wykonaj(sesja,typ,dane))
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
      return {usunieto:rozmowy.zapomnij(k,q.osobowosc??null)}
    },
    // Dla mapy danych One: usunięcie konta i kopia danych. Bez sesji, woła je serwer przy usuwaniu konta.
    usunKonto:konto=>({rozmowy:rozmowy.usunKonto(konto),propozycje:prop.usunKonto(konto)}),
    kopia:konto=>({rozmowy:rozmowy.kopia(konto),propozycje:prop.kopia(konto)}),
    sprzataj:()=>({rozmowy:rozmowy.sprzataj(),propozycje:prop.sprzataj()})
  })
}
