import {createHash} from 'node:crypto'
import {SYSTEM} from '../genesis/genesis.mjs'
import {daneOne,zmianyOd,OPERACJE,ZAKRESY_TRENERSKIE,decyzjaTrenera} from '../genesis/most-one.mjs'
import {wymagaj,blad,ZAKRESY,ROLE,PLATFORMA,ZDROWIE,ZGODY_AI} from '../genesis/zdarzenia.mjs'
import {portImportu} from '../genesis/most-fit.mjs'
import {aplikacja} from './aplikacja.mjs'
import {RODZAJE} from './pakiety.mjs'
import {zgodyZdrowotne} from './zdrowie.mjs'
import {ROLE_WZMOCNIONE} from '../genesis/uwierzytelnienie.mjs'

// Wspólna tożsamość routera One. Genesis rozstrzyga role, relacje i zgody.
// Platforma One zachowuje sesje, plany, dziennik i studio. Heritage korzysta
// z tej samej sesji przez tę samą osłonę, bez osobnego logowania.
export const TEKST_ZGODY='one-zgoda-trener-v2'
const pola={ja:'',zgody:'',historia:'',podopieczni:'',czlonkowie:'',organizacja:'',powiadomienia:'',zaproszenia:'',pakiet:'',dopuszczenia:'',
  udziel:'odbiorca zakresy klucz',cofnij:'odbiorca zakresy klucz',opusc:'klucz',zaloz:'id nazwa rodzaj klucz',
  nazwa:'nazwa klucz',nazwaOrganizacji:'nazwa klucz',nadaj:'konto rola klucz',odbierz:'konto rola powod klucz',historiaKonta:'konto',
  zapros:'konto rola klucz',cofnijZaproszenie:'konto rola klucz',
  moderatorzy:'',wyznaczModeratora:'konto zakres klucz',odwolajModeratora:'konto powod klucz',zamknijOrganizacje:'klucz',
  polacz:'zawodnik trener klucz',rozlacz:'zawodnik trener klucz',zmienTrenera:'zawodnik z na klucz'}
// Polecenia bez sesji One: wejście, rejestracja, zaproszenia i wybór roli na sesji tożsamości.
const polaWejscia={dostawcy:'',zaloguj:'dostawca dowod',zarejestruj:'dostawca dowod id nazwa kod regulamin',przyjmij:'zeton regulamin',wyloguj:'zeton',odnow:'zeton dostawca dowod',ja:'zeton',
  odpowiedz:'zeton org rola tak klucz',zaloz:'zeton id nazwa rodzaj klucz',wejdz:'zeton org rola',polecenie:'zeton org rola q',
  zdrowie:'zeton',udzielZdrowie:'zeton kategoria wersja klucz',cofnijZdrowie:'zeton kategoria klucz',
  dom:'zeton',domPopros:'zeton kogo',domCofnij:'zeton',domOdpowiedz:'zeton od tak',domZakoncz:'zeton druga',
  mojeDane:'zeton',kopiaDanych:'zeton konto dostawca dowod',usunKonto:'zeton konto dostawca dowod potwierdzenie klucz'}
export const POTWIERDZENIE='USUŃ KONTO'
const zwykly=(q,wzor)=>q&&Object.getPrototypeOf(q)===Object.prototype&&typeof q.typ==='string'&&Object.hasOwn(wzor,q.typ)&&
  Object.keys(q).every(k=>k==='typ'||wzor[q.typ].split(' ').includes(k))
const ZARZADCY=['wlasciciel','administrator']
// Operacje trenera, które zwracają listę podopiecznych bez wskazania celu. One wybiera ich flagą
// "jakikolwiek zakres trenerski", więc wynik jest przycinany do zakresów zgody każdej osoby.
const LISTY=new Set(['pulpit','plan'])
// Jedno konto nie zajmie wszystkich miejsc w One. Najstarsza sesja ustępuje nowej, na przykład po wielu przeładowaniach strony.
const SESJI_ONE_NA_KONTO=10
const odcisk=zeton=>createHash('sha256').update(String(zeton)).digest('hex')

export function tozsamosc(g,wzorzec,{demo=false,numer=null,wygaszanie=null,pakiety=null,uwierzytelnienie=null,osobowe=null,beta=null,trybFit,dokumenty=null,offline=true,osobyProbne=null,dom=null}={}){
  // Konta żywego laboratorium (zywe/), którymi wchodzi się jednym kliknięciem. Podaje je wyłącznie serwer na zmyślonych danych.
  wymagaj(!osobyProbne||uwierzytelnienie?.laboratorium===true,503,'Konta próbne działają tylko w laboratorium')
  // Wersja regulaminu, którą trzeba przyjąć, zanim cokolwiek się otworzy. Bez dokumentów (laboratorium) nikt o nią nie pyta.
  const regulamin=dokumenty?.regulamin?.wersja,ekranTelefonu=aplikacja(beta,dokumenty,{offline})
  const przyjety=konto=>regulamin===undefined||g.przyjety(konto,'regulamin')===regulamin
  const zdrowie=zgodyZdrowotne(g,dokumenty?.zdrowie)
  const uchwyty=new Map()
  // Studia sprzed RC2 pracowały na przykładowym grafiku wzorca. Rozpoznaje je dziennik wizyt, który One podaje przy starcie.
  let zPrzykladow=new Set()
  // Studio OS podaje strukturę obiektu. Podłącza go serwer przed pierwszym odczytem danych.
  let obiekt=()=>null
  // Kto kogo prowadzi i w którym okresie. Dostaje to plan (terminy.mjs), żeby po powrocie trenera jego dawne treningi nie wróciły same (RC XXXV).
  let poRelacji=()=>{},relacje=[]
  // Jedna nazwa osoby. Kto w społeczności występuje pod nazwą konta, po jej zmianie ma tę samą także tam. Pseudonimu wybranego osobno nie ruszamy.
  let poNazwie=()=>null
  // Zachowanie wkładu osoby przed skasowaniem jej danych. Gdy serwer zapowie, że to zrobi, czyszczenie czeka na jego gotowość. Bez tego usunięcie
  // przerwane zatrzymaniem serwera kończyło się przy starcie, zanim ulica istniała, i jej kilometry przepadały (29.12.2026).
  let odejscie=()=>{},czekaNaSerwer=false
  // Relacja i zgody każdej osoby, policzone przy ostatniej zmianie. Zmiana w jednym klubie nie każe czytać zgód wszystkich pozostałych.
  const pamiec=new Map(),pakietyOne=new Map()
  function dane(wizyty,tylko=null,konta=[]){
    const wzorcowe=new Set(wzorzec.organizacje[0].zajecia.map(z=>z.id))
    if(wizyty)zPrzykladow=new Set(wizyty.filter(w=>wzorcowe.has(w.zajecia)||wzorcowe.has(w.q?.wzor)).map(w=>w.org))
    if(!tylko){pamiec.clear();odczytana=g.glowa()}
    const o=daneOne(g,wzorzec,{tylko,konta,pamiec,numer,przyklady:org=>zPrzykladow.has(org),obiekt:org=>obiekt(org),...(pakiety?{pakiet:pakiety.pakiet}:{})})
    for(const x of o.organizacje)pakietyOne.set(x.id,pakiety?.pakiet(x.id))
    relacje=o.organizacje.flatMap(x=>x.osoby.filter(a=>a.trener).map(a=>({org:x.id,konto:a.id,trener:a.trener,okres:a.wspolpraca})))
    // Numer okresu jest potrzebny tylko planowi. Platforma go nie zna i nie może go nikomu pokazać.
    for(const x of o.organizacje)for(const a of x.osoby)delete a.wspolpraca
    return {...o,probki:beta===null}
  }
  // Widok tożsamości w pamięci One jest pochodną dziennika Genesis. Gdy dziennik urósł,
  // One przyjmuje bieżący stan przed obsługą żądania. Nie ma drugiej bazy tożsamości.
  let surowa=null,glowa=-1,odczytana=-1,zalegle=false
  // Konto usunięte w Genesis znika też z pamięci One, razem z otwartymi sesjami.
  let zapomnij=()=>{}
  function odswiez(){
    if(!surowa)return
    const n=g.glowa()
    if(n!==glowa){
      const z=glowa<0?null:zmianyOd(g,glowa,{pamiec,organizacjeKonta:surowa.organizacjeKonta})
      for(const [org,pakiet] of z?pakietyOne:[])if(pakiety?.pakiet(org)!==pakiet)z.orgi.add(org)
      surowa.przyjmij(z?dane(undefined,z.orgi,z.konta):dane())
      poRelacji(relacje)
      glowa=n
      zalegle=!!osobowe?.zalegle()
    }
    // Konto usunięte przez operatora albo polecenie obsługi: dane znikają bez restartu. Nieudane czyszczenie jest ponawiane także
    // wtedy, gdy w dzienniku nic nowego się nie dzieje.
    if(zalegle)dokoncz()
  }
  function dokoncz(){
    if(czekaNaSerwer)return
    osobowe?.dokoncz(zapomnij,odejscie)
    glowa=g.glowa()
    zalegle=!!osobowe?.zalegle()
  }

  // Zakres o zdrowiu wymaga dwóch decyzji osoby: że One może te dane trzymać i że trener może je zobaczyć.
  const ma=(u,cel,zakres)=>g.moze({konto:u.konto,org:u.org,rola:'trener',akcja:zakres==='plan'?'podopieczny.plan':'podopieczny.czytaj',cel,zakres}).ok&&(!ZDROWIE.includes(zakres)||zdrowie.wazna(cel,zakres))&&zdrowie.zapowiedziane(zakres)
  // Lista dużego zespołu pyta o zakresy każdej osoby kilka razy. Wynik zależy wyłącznie od dziennika Genesis i stałego tekstu zgód,
  // więc obowiązuje dopóty, dopóki dziennik ma tę samą głowę. Każda zmiana zgody, relacji, roli albo konta to nowe zdarzenie i pusta pamięć.
  let zakresow=new Map(),przyGlowie=-1
  function zakresyTrenera(s,cel){
    const n=g.glowa(),klucz=JSON.stringify([s.org,s.konto,cel])
    if(n!==przyGlowie){zakresow=new Map();przyGlowie=n}
    let z=zakresow.get(klucz)
    if(!z)zakresow.set(klucz,z=Object.fromEntries(['plan','treningi','tetno','odczucia','zywienie','regeneracja','bol'].map(n=>[n,ma(s,cel,n)])))
    return {...z}
  }
  function oslona(p){
    surowa=p
    glowa=odczytana
    poRelacji(relacje)
    zapomnij=konto=>{
      for(const [id,u] of [...uchwyty])if(u.konto===konto)zamknij(id)
      p.zapomnij(konto)
    }
    odswiez()
    dokoncz()
    // wzmocniona: osoba weszła z drugim składnikiem albo laboratoryjnie. Sesja One pamięta to do końca.
    // logowanie: odcisk sesji tożsamości, z której otwarto sesję One. Razem się przedłużają i razem kończą.
    function zwiaz(id,konto,org,rola,wzmocniona,logowanie=null){
      uchwyty.set(id,{konto,org,rola,wzmocniona,logowanie,rewizja:g.kontekst(konto).rewizja})
    }
    const nazwaOsoby=k=>{try{return g.kontekst(k).nazwa}catch{return 'Dawna osoba'}}
    const zLogowania=logowanie=>[...uchwyty].filter(([,u])=>u.logowanie===logowanie).map(([id])=>id)
    function rola(konto,org,r){
      let k
      try{k=g.kontekst(konto)}catch{k=null}
      return !!k&&k.stan==='aktywne'&&k.role.some(x=>x.org===org&&x.rola===r)
    }
    function zamknij(id){
      uchwyty.delete(id)
      p.zamknij(id)
    }
    // Zmiana dostępu konta w Genesis zamyka sesję. Wyjątkiem jest sesja, która sama
    // wykonała zmianę i nadal ma swoją rolę: ta jest wiązana z nową rewizją.
    function sprawdz(id){
      odswiez()
      const u=uchwyty.get(id)
      wymagaj(u,401,'Sesja niedostępna')
      if(!rola(u.konto,u.org,u.rola)||g.kontekst(u.konto).rewizja!==u.rewizja){
        zamknij(id)
        throw blad(401,'Dostęp zmienił się. Zaloguj się ponownie.')
      }
      return u
    }
    // Ta sama osoba w pozostałych swoich rolach. Zawodnik pyta o inne organizacje, w których trenuje, a trener także o te, w których prowadzi.
    // Taka sesja żyje tylko w tym wywołaniu, nie wychodzi z serwera i nie liczy się do limitu otwartych, więc nikogo nie wylogowuje.
    // Korzysta z niej wyłącznie własny kalendarz osoby.
    function wInnychOrganizacjach(id,fn,role=['zawodnik']){
      const u=sprawdz(id)
      return g.kontekst(u.konto).role.filter(r=>role.includes(r.rola)&&(r.org!==u.org||r.rola!==u.rola)).map(({org,rola:r})=>{
        const s=p.otworz(u.konto,org,r)
        zwiaz(s,u.konto,org,r,u.wzmocniona,u.logowanie)
        try{return fn(s)}finally{zamknij(s)}
      })
    }
    // Host liczy wspólną sumę z dzienników osób, które zapisały na to zgodę (heritage/ulica-one.mjs). Sesje żyją tylko w tym wywołaniu, nie
    // wychodzą z serwera i nie liczą się do limitu otwartych. Kto nie ma już roli zawodnika, po prostu wypada z listy.
    function zUczestnikami(org,konta,fn){
      odswiez()
      const sesje=[]
      try{
        for(const konto of konta)if(rola(konto,org,'zawodnik')){
          const sesja=p.otworz(konto,org,'zawodnik')
          zwiaz(sesja,konto,org,'zawodnik',false,null)
          sesje.push({konto,sesja})
        }
        return fn(sesje)
      }finally{for(const {sesja} of sesje)zamknij(sesja)}
    }
    function odnow(id){
      const u=uchwyty.get(id)
      if(u&&rola(u.konto,u.org,u.rola))u.rewizja=g.kontekst(u.konto).rewizja
      else if(u)zamknij(id)
    }
    function otworz(konto,org,r,wzmocniona=true,logowanie=null){
      odswiez()
      wymagaj(rola(konto,org,r),403,'Rola niedostępna w Genesis')
      const moje=[...uchwyty].filter(([,u])=>u.konto===konto)
      if(moje.length>=SESJI_ONE_NA_KONTO)zamknij(moje[0][0])
      const id=p.otworz(konto,org,r)
      zwiaz(id,konto,org,r,wzmocniona,logowanie)
      return id
    }
    function przelacz(id,org,r){
      const u=sprawdz(id)
      wymagaj(rola(u.konto,org,r),403,'Rola niedostępna w Genesis')
      // Przełączenie roli wewnątrz One nie omija drugiego składnika.
      wymagaj(u.wzmocniona||!ROLE_WZMOCNIONE.includes(r),403,'Ta rola wymaga logowania z drugim składnikiem')
      const nastepna=p.przelacz(id,org,r)
      uchwyty.delete(id)
      zwiaz(nastepna,u.konto,org,r,u.wzmocniona,u.logowanie)
      return nastepna
    }
    const obowiazuje=(org,zawodnik,t,z)=>g.zgody(SYSTEM,{org,zawodnik}).filter(x=>x.odbiorca===t&&x.zakres===z).at(-1)?.stan==='udzielona'
    function zgoda(id,u,q){
      wymagaj(u.rola==='zawodnik'&&q&&typeof q.tak==='boolean',400)
      const trenerzy=g.trenerzy(SYSTEM,{org:u.org,zawodnik:u.konto})
      if(q.tak){
        wymagaj(trenerzy.length===1,409,'Zgoda wymaga jednego przypisanego trenera')
        const brak=ZAKRESY_TRENERSKIE.filter(z=>!obowiazuje(u.org,u.konto,trenerzy[0],z))
        if(brak.length)g.udzielZgody(u.konto,{org:u.org,odbiorca:trenerzy[0],zakresy:brak,tekst:TEKST_ZGODY})
      }else for(const t of trenerzy){
        // Odmowa w One odbiera trenerowi wszystko, także zakresy potwierdzone później.
        const dane=ZAKRESY.filter(z=>obowiazuje(u.org,u.konto,t,z))
        if(dane.length)g.cofnijZgody(u.konto,{org:u.org,odbiorca:t,zakresy:dane})
      }
      // Flagę zgody One (trener ma choć jeden zakres trenerski) wyrównuje przyjęcie tożsamości.
      odnow(id)
      odswiez()
      return true
    }
    function odwolaj(id,u,q){
      wymagaj(q&&typeof q.konto==='string',400)
      const wynik=p.wykonaj(id,'odwolaj',q)
      for(const r of g.kontekst(q.konto).role.filter(x=>x.org===u.org)){
        g.odbierzRole(u.konto,{org:u.org,konto:q.konto,rola:r.rola,powod:'odwołanie dostępu w One'})
      }
      odnow(id)
      odswiez()
      return wynik
    }
    function przytnij(u,a){
      // Numery okresów zgody zdradzałyby trenerowi, ile razy zawodnik zmieniał decyzję.
      const {okresy,poczatki,okresZgody,...reszta}=a
      const w={...reszta,zakresy:Object.fromEntries(ZAKRESY.map(z=>[z,ma(u,a.id,z)]))}
      if(!w.zakresy.plan)Object.assign(w,{plan:null,szkic:null,historia:[],zlecenia:null,cel:null})
      if(!w.zakresy.treningi)Object.assign(w,{tempo:null,metry:null})
      if(!w.zakresy.tetno)w.tetno=null
      return w
    }
    function lista(id,u,typ,q){
      // Wskazanie osoby wymaga choć jednego jej zakresu trenerskiego. Bez niego odmowa, a nie profil
      // kogoś innego. Wynik zawsze jest przycinany do zakresów, które osoba faktycznie udzieliła.
      if(q?.cel!=null)wymagaj(typeof q.cel==='string'&&ZAKRESY_TRENERSKIE.some(z=>ma(u,q.cel,z)),403,'brak zgody')
      const w=p.wykonaj(id,typ,q)
      sprawdz(id)
      if(typ==='plan')w.osoby=w.osoby.filter(a=>ma(u,a.id,'plan')).map(a=>przytnij(u,a))
      else if(w.profil){
        if(!ma(u,w.profil.id,'treningi'))w.raport=null
        w.profil=przytnij(u,w.profil)
        // Raport serii należy do treningów, ale numery zleceń opisują plan.
        if(w.raport&&!w.profil.zakresy.plan)w.raport={...w.raport,zlecenia:null}
      }
      return w
    }
    function wykonaj(id,typ,q={}){
      const u=sprawdz(id)
      if(typ==='zgoda')return zgoda(id,u,q)
      if(u.rola==='trener'&&LISTY.has(typ))return lista(id,u,typ,q)
      // Szkic może kopiować plan innego podopiecznego. Źródło też wymaga zgody na plan.
      if(u.rola==='trener'&&typ==='szkic'&&q?.z!==undefined)wymagaj(typeof q.z==='string'&&ma(u,q.z,'plan'),403,'brak zgody źródła planu')
      if(typ==='odwolaj')return odwolaj(id,u,q)
      // Przywracanie ról z wzorca omijałoby Genesis. Role nadaje się wyłącznie przez Genesis.
      wymagaj(typ!=='przywrocDemo',403,'Role przywraca wyłącznie Genesis')
      if(u.rola==='trener'&&(Object.hasOwn(OPERACJE,typ)||q?.cel!==undefined)){
        const d=decyzjaTrenera(g,u,typ,q?.cel)
        wymagaj(d.ok,403,d.powod)
      }
      const wynik=p.wykonaj(id,typ,q)
      // Bez zapisu pakiet zmieniony przez operatora wracałby do startowego po każdej zmianie w Genesis i po restarcie.
      if(typ==='pakiet')pakiety?.zapisz(q.org,q.pakiet)
      sprawdz(id)
      return wynik
    }
    function kontekst(id){
      sprawdz(id)
      return p.kontekst(id)
    }
    // Nieznane Genesis konto nie jest oferowane do logowania.
    const stanOrganizacji=org=>{try{return g.organizacja(org).stan}catch(e){if(e.kod===404)return null;throw e}}
    const dostepne=()=>{odswiez();return p.dostepne().filter(k=>rola(k.id,k.org,k.rola))}
    return {...p,otworz,przelacz,zamknij,wykonaj,kontekst,dostepne,wInnychOrganizacjach,zUczestnikami,mojaNazwa:id=>nazwaOsoby(sprawdz(id).konto),tetnoZaZgoda:zdrowie.wlaczone,
      potwierdzone:id=>{sprawdz(id);return p.potwierdzone(id)},
      // Port Studio OS. Po zmianie struktury obiektu One przyjmuje ją od razu, tą samą drogą co zmianę ról.
      // Zmiana lokalizacji, stanowiska albo marki dotyczy jednej organizacji, więc tylko ją One czyta od nowa.
      obiekt:id=>{const {org}=sprawdz(id);return {...p.obiekt(id),nazwaKonta:nazwaOsoby,przyjmij:()=>{odswiez();p.przyjmij(dane(undefined,new Set([org])))}}},
      // Maszyna mówi co sekundę, więc pytamy o jedną organizację, a nie o spis wszystkich kont.
      obiektUrzadzenia:(org,miejsca)=>{odswiez();wymagaj(org!=='platforma'&&stanOrganizacji(org)==='aktywna',403);return {...p.obiektUrzadzenia(org,miejsca),nazwaKonta:nazwaOsoby}},
      podopieczni:id=>{sprawdz(id);return p.podopieczni(id)},
      sladDziennika:(id,konto)=>{sprawdz(id);return p.sladDziennika(id,konto)},
      biegiDoPorownania:(id,konto)=>{sprawdz(id);return p.biegiDoPorownania(id,konto)},
      celeTygodni:id=>{sprawdz(id);return p.celeTygodni(id)},
      // Kolejkę zgłoszeń Heritage otwiera wyłącznie osoba wyznaczona do moderacji tej organizacji.
      moderator:id=>{
        const u=sprawdz(id),moze=akcja=>g.moze({konto:u.konto,org:u.org,rola:u.rola,akcja})
        const d=moze('moderacja.zdjecia')
        wymagaj(d.ok,403,d.powod)
        return {...u,tylkoFoto:!moze('moderacja.zgloszenia').ok}
      },
      rozmowa:(id,konto)=>{
        const u=sprawdz(id)
        // Rozmowa z trenerem wymaga zgody choć na jeden zakres trenerski.
        if(u.rola==='trener'&&!ZAKRESY_TRENERSKIE.some(z=>decyzjaTrenera(g,u,z==='plan'?'plan':'raportSerii',konto).ok))return null
        return p.rozmowa(id,konto)
      },
      wynikiPojedynku:p.wynikiPojedynku&&((s,...reszta)=>{sprawdz(s.id);return p.wynikiPojedynku(s,...reszta)}),
      // Praca serwera w imieniu zawodnika (import z zegarka). Sesja żyje tylko na czas jednego, synchronicznego zapisu,
      // przechodzi przez te same bramki co zwykła i nigdy nie trafia do przeglądarki.
      wTle:(konto,org,fn)=>{
        const id=otworz(konto,org,'zawodnik',false)
        try{return fn(id)}finally{zamknij(id)}
      },
      jestZawodnikiem:(konto,org)=>{odswiez();return rola(konto,org,'zawodnik')},
      logowanie:{
        przedluz(logowanie,doKiedy){for(const id of zLogowania(logowanie))try{sprawdz(id);p.przedluz(id,doKiedy)}catch{}},
        zakoncz(logowanie){zLogowania(logowanie).forEach(zamknij)}
      },
      genesis:{sprawdz:id=>({...sprawdz(id)}),odnow,surowa:p}}
  }

  // Polecenia tożsamości. Kontekst (konto, organizacja, aktywna rola) pochodzi z sesji One
  // albo z sesji tożsamości. Uprawnienia rozstrzyga Genesis w obrębie aktywnej roli.
  function wykonajPolecenie(u,q,po=w=>w){
    wymagaj(zwykly(q,pola),400)
    const {konto,org}=u
    const zarzadca=ZARZADCY.includes(u.rola)
    const nazwaKonta=k=>{try{return g.kontekst(k).nazwa}catch{return k}}
    const czlonek=k=>{try{return g.kontekst(k).role.some(r=>r.org===org)}catch{return false}}
    switch(q.typ){
      case 'ja':return {...g.kontekst(konto),org,rola:u.rola,demo,zdolnosci:g.zdolnosciRoli(u.rola),organizacja:g.organizacja(org).nazwa}
      case 'organizacja':return g.organizacja(org)
      case 'pakiet':return pakiety?.odczyt(org)??null
      case 'dopuszczenia':wymagaj(zarzadca,403);return g.dopuszczenia(konto,org).map(({bramka,stan,tryb,czas})=>({bramka,stan,tryb,czas}))
      case 'powiadomienia':return g.powiadomienia(konto,org)
      case 'historia':return g.historiaCzlonkostwa(konto,{org,konto})
      case 'historiaKonta':wymagaj(zarzadca,403);return g.historiaCzlonkostwa(konto,{org,konto:q.konto})
      case 'nazwa':{
        const przed=g.kontekst(konto).nazwa,w=po(g.zmienKonto(konto,{id:konto,nazwa:q.nazwa},q.klucz))
        return {...w,pseudonim:poNazwie(konto,przed,g.kontekst(konto).nazwa)}
      }
      case 'nazwaOrganizacji':wymagaj(u.rola==='wlasciciel',403);return po(g.zmienOrganizacje(konto,{org,nazwa:q.nazwa},q.klucz))
      case 'zaloz':return po(zaloz(konto,q))
      case 'opusc':return po(g.opuscOrganizacje(konto,{org},q.klucz))
      case 'czlonkowie':{
        wymagaj(zarzadca,403)
        const wiersze=g.czlonkowie(konto,org),osoby=[...new Set(wiersze.map(w=>w.konto))]
        return {osoby:osoby.map(k=>({konto:k,nazwa:nazwaKonta(k),role:wiersze.filter(w=>w.konto===k).map(w=>w.rola)})),
          relacje:osoby.filter(k=>wiersze.some(w=>w.konto===k&&w.rola==='zawodnik'))
            .flatMap(z=>g.trenerzy(konto,{org,zawodnik:z}).map(trener=>({zawodnik:z,trener}))),role:ROLE.filter(r=>r!=='operator')}
      }
      case 'zaproszenia':wymagaj(zarzadca,403);return g.zaproszeniaOrganizacji(konto,org)
      case 'zapros':wymagaj(zarzadca,403);return po(g.zapros(konto,{org,konto:q.konto,rola:q.rola},q.klucz))
      case 'moderatorzy':wymagaj(zarzadca,403);return g.moderatorzy(konto,org).map(m=>({...m,nazwa:nazwaKonta(m.konto)}))
      case 'wyznaczModeratora':wymagaj(u.rola==='wlasciciel',403);return po(g.wyznaczModeratora(konto,{org,konto:q.konto,zakres:q.zakres},q.klucz))
      case 'odwolajModeratora':wymagaj(u.rola==='wlasciciel'||q.konto===konto,403);return po(g.odwolajModeratora(konto,{org,konto:q.konto,powod:q.powod},q.klucz))
      case 'zamknijOrganizacje':wymagaj(u.rola==='wlasciciel',403);return po(g.zamknijOrganizacje(konto,{org},q.klucz))
      case 'cofnijZaproszenie':wymagaj(zarzadca,403);return po(g.cofnijZaproszenie(konto,{org,konto:q.konto,rola:q.rola},q.klucz))
      // Nadanie bez zaproszenia dotyczy wyłącznie osoby, która już jest w organizacji. Nowa osoba musi się zgodzić.
      case 'nadaj':wymagaj(zarzadca,403);wymagaj(czlonek(q.konto),409,'Nowa osoba dołącza przez zaproszenie');return po(g.nadajRole(konto,{org,konto:q.konto,rola:q.rola},q.klucz))
      case 'odbierz':wymagaj(zarzadca,403);return po(g.odbierzRole(konto,{org,konto:q.konto,rola:q.rola,powod:q.powod},q.klucz))
      case 'polacz':wymagaj(zarzadca,403);return po(g.polaczZTrenerem(konto,{org,zawodnik:q.zawodnik,trener:q.trener},q.klucz))
      case 'zmienTrenera':wymagaj(zarzadca,403);return po(g.zmienTrenera(konto,{org,zawodnik:q.zawodnik,z:q.z,na:q.na},q.klucz))
      case 'rozlacz':{
        wymagaj(zarzadca||u.rola==='zawodnik'&&q.zawodnik===konto||u.rola==='trener'&&q.trener===konto,403)
        return po(g.rozlaczZTrenerem(konto,{org,zawodnik:q.zawodnik,trener:q.trener,powod:'decyzja w Genesis Control Center'},q.klucz))
      }
      case 'podopieczni':{
        wymagaj(u.rola==='trener',403)
        const maja=new Map(ZAKRESY.map(x=>[x,new Set(g.podopieczni(konto,org,x).filter(z=>!ZDROWIE.includes(x)||zdrowie.wazna(z,x)))]))
        return [...new Set([...maja.values()].flatMap(z=>[...z]))].sort().map(z=>({zawodnik:z,nazwa:nazwaKonta(z),zakresy:ZAKRESY.filter(x=>maja.get(x).has(z))}))
      }
    }
    wymagaj(u.rola==='zawodnik',403)
    if(q.typ==='zgody'){
      const trenerzy=g.trenerzy(konto,{org,zawodnik:konto}),historia=g.zgody(konto,{org,zawodnik:konto})
      return {trenerzy:trenerzy.map(t=>({konto:t,nazwa:nazwaKonta(t),
        zakresy:Object.fromEntries(ZAKRESY.filter(z=>!ZDROWIE.includes(z)||zdrowie.dostepna(z)).map(z=>[z,historia.filter(x=>x.odbiorca===t&&x.zakres===z).at(-1)?.stan==='udzielona']))})),
        historia,doPotwierdzenia:g.doPotwierdzenia(konto,{org}),zakresy:ZAKRESY.filter(z=>!ZDROWIE.includes(z)||zdrowie.dostepna(z)),...(zdrowie.wlaczone?{zdrowie:zdrowie.stany(konto)}:{})}
    }
    if(q.typ==='udziel')wymagaj(!Array.isArray(q.zakresy)||q.zakresy.every(z=>!ZDROWIE.includes(z)||zdrowie.wazna(konto,z)),428,'Najpierw zgoda na przechowywanie tych danych')
    return po(q.typ==='udziel'?g.udzielZgody(konto,{org,odbiorca:q.odbiorca,zakresy:q.zakresy,tekst:TEKST_ZGODY},q.klucz):
      g.cofnijZgody(konto,{org,odbiorca:q.odbiorca,zakresy:q.zakresy},q.klucz))
  }
  // Założenie organizacji: tożsamość i członkostwo w Genesis, rodzaj i pakiet startowy w One.
  // Genesis jest pierwszy. Jeśli odmówi, po stronie One nie zostaje wpis bez organizacji.
  // Identyfikatory organizacji wzorcowych One są zastrzeżone dla operatora laboratorium. Mają gotową
  // strukturę i pakiet, a bramka FIT rozpoznaje po nich organizacje syntetyczne. Gdyby mógł je zająć
  // użytkownik, dostałby cudzy pakiet i otwartą bramkę.
  const zastrzezone=new Set(wzorzec.organizacje.map(o=>o.id))
  function zaloz(konto,q){
    wymagaj(!zastrzezone.has(q.id),409,'Identyfikator zastrzeżony')
    wymagaj(pakiety&&typeof q.rodzaj==='string'&&Object.hasOwn(RODZAJE,q.rodzaj),400)
    const nowa=!g.spis(SYSTEM).organizacje.includes(q.id)
    if(nowa)pakiety.przydziel(q.id,q.rodzaj)
    try{
      return {...g.zalozOrganizacje(konto,{id:q.id,nazwa:q.nazwa,trener:RODZAJE[q.rodzaj].trener},q.klucz),rodzaj:q.rodzaj,pakiet:pakiety.pakiet(q.id)}
    }catch(e){
      if(nowa&&!g.spis(SYSTEM).organizacje.includes(q.id))pakiety.usun(q.id)
      throw e
    }
  }
  function polecenie(p,id,q){
    const u=p.genesis.sprawdz(id)
    // O domu rozmawia się jako osoba, przez wejście, a nie jako rola.
    wymagaj(!/^dom/.test(q?.typ),403)
    return wykonajPolecenie(u,q,w=>{p.genesis.odnow(id);odswiez();return w})
  }
  // Wejście bez sesji One. Sesja tożsamości mówi, kto to jest. Rolę i organizację wybiera się osobno.
  function wejscie(p,q){
    wymagaj(uwierzytelnienie,404)
    // Polecenia domowników istnieją tylko w trybie prywatnym. Gdzie indziej odmawiamy, zanim ktokolwiek zajrzy w treść.
    wymagaj(dom||!/^dom/.test(q?.typ),403)
    wymagaj(zwykly(q,polaWejscia),400)
    const a=uwierzytelnienie
    if(q.typ==='dostawcy')return {laboratorium:a.laboratorium,zaproszenia:a.zaproszenia,planBezInternetu:ekranTelefonu.planBezInternetu,...(dom?{dom:true}:{}),...(regulamin?{regulamin}:{}),dostawcy:a.dostawcy(),roleWzmocnione:ROLE_WZMOCNIONE,...(osobyProbne?{osobyProbne:osobyProbne()}:{}),rodzaje:Object.entries(RODZAJE).map(([id,r])=>({id,nazwa:r.nazwa}))}
    const wynik=s=>({zeton:s.sesja,konto:s.konto,wygasa:s.wygasa,laboratoryjna:s.laboratoryjna})
    if(q.typ==='zaloguj')return wynik(a.zaloguj({dostawca:q.dostawca,dowod:q.dowod}))
    if(q.typ==='zarejestruj'){
      wymagaj(q.regulamin===regulamin,428,'Najpierw regulamin')
      const s=a.zarejestruj({dostawca:q.dostawca,dowod:q.dowod,id:q.id,nazwa:q.nazwa,kod:q.kod})
      if(regulamin)g.przyjmijDokument(s.konto,{dokument:'regulamin',wersja:regulamin})
      dom?.przyjmijKonto(s.konto)
      odswiez()
      return wynik(s)
    }
    const s=a.sprawdz(q.zeton),konto=s.konto
    const po=w=>{odswiez();return w}
    const aktywna=()=>{
      wymagaj(typeof q.org==='string'&&typeof q.rola==='string'&&g.kontekst(konto).role.some(r=>r.org===q.org&&r.rola===q.rola),403,'Rola niedostępna w Genesis')
      wymagaj(a.dopuszczaRole(q.zeton,q.rola),403,'Ta rola wymaga logowania z drugim składnikiem')
      return {konto,org:q.org,rola:q.rola}
    }
    // Kto nie przyjął bieżącego regulaminu, nadal może się wylogować, pobrać swoje dane, cofnąć zgodę na dane o zdrowiu i usunąć konto.
    wymagaj(przyjety(konto)||!['odpowiedz','zaloz','wejdz','polecenie','udzielZdrowie'].includes(q.typ),428,'Najpierw regulamin')
    switch(q.typ){
      case 'przyjmij':
        wymagaj(regulamin&&q.regulamin===regulamin,409,'Regulamin zmienił się w międzyczasie')
        return po(g.przyjmijDokument(konto,{dokument:'regulamin',wersja:regulamin}))
      case 'wyloguj':
        p.logowanie.zakoncz(odcisk(q.zeton))
        return a.wyloguj(q.zeton)
      // Przeglądarka przynosi świeży żeton bez hasła. Kto stracił sesję w BiegaMy.run, świeżego nie dostanie.
      case 'odnow':{
        const {wygasa}=a.odnow(q.zeton,{dostawca:q.dostawca,dowod:q.dowod})
        p.logowanie.przedluz(odcisk(q.zeton),wygasa)
        return {wygasa}
      }
      case 'ja':{
        const k=g.kontekst(konto)
        return {konto,nazwa:k.nazwa,...(regulamin?{regulamin:przyjety(konto)}:{}),...(zdrowie.wlaczone?{zdrowie:zdrowie.stany(konto)}:{}),laboratoryjna:s.laboratoryjna,wygasa:s.wygasa,wzmocnione:a.dopuszczaRole(q.zeton,ROLE_WZMOCNIONE[0]),
          role:k.role.map(r=>({...r,nazwa:r.org===PLATFORMA?'Platforma':g.organizacja(r.org).nazwa})),zaproszenia:g.zaproszeniaKonta(konto)}
      }
      case 'odpowiedz':return po(g.odpowiedzNaZaproszenie(konto,{org:q.org,rola:q.rola,tak:q.tak},q.klucz))
      case 'zaloz':return po(zaloz(konto,q))
      case 'wejdz':return {sesja:p.otworz(konto,aktywna().org,q.rola,a.dopuszczaRole(q.zeton,ROLE_WZMOCNIONE[0]),odcisk(q.zeton))}
      // Dane o zdrowiu. Osoba dostaje dokładnie ten tekst, którego skrót trafi do dziennika razem z jej zgodą.
      case 'zdrowie':{
        wymagaj(zdrowie.wlaczone,404)
        const {wspolne,kategorie}=dokumenty.zdrowie,stany=g.zdrowie(konto),widoczne=zdrowie.stany(konto)
        return {wspolne,kategorie:ZDROWIE.filter(zdrowie.dostepna).map(kategoria=>({kategoria,...kategorie[kategoria],stan:widoczne[kategoria],kiedy:stany[kategoria].czas,
          saDane:!!osobowe?.saDaneOZdrowiu(konto,kategoria)}))}
      }
      case 'udzielZdrowie':
        wymagaj(zdrowie.wlaczone&&ZDROWIE.includes(q.kategoria)&&zdrowie.dostepna(q.kategoria),404)
        wymagaj(q.wersja===dokumenty.zdrowie.kategorie[q.kategoria].wersja,409,'Tekst zgody zmienił się w międzyczasie')
        return po(g.udzielZdrowie(konto,{kategoria:q.kategoria,wersja:q.wersja},q.klucz))
      // Cofnąć jest tak samo łatwo jak udzielić: bez hasła i także wtedy, gdy tekst zgody albo regulamin zmieniły się w międzyczasie.
      case 'cofnijZdrowie':
        // Tędy cofa się wyłącznie zgody na dane o zdrowiu. Zgody na AI nie mają jeszcze ekranu ani polecenia.
        wymagaj(zdrowie.wlaczone&&osobowe&&!ZGODY_AI.includes(q.kategoria),404)
        g.cofnijZdrowie(konto,{kategoria:q.kategoria},q.klucz)
        odswiez()
        return {gotowe:osobowe.gotoweZdrowie(konto,q.kategoria)}
      // Osoby z tego samego komputera (prywatne/dom.mjs).
      case 'dom':case 'domPopros':case 'domCofnij':case 'domOdpowiedz':case 'domZakoncz':{
        if(q.typ==='domPopros'){wymagaj(typeof q.kogo==='string',400);dom.popros(konto,q.kogo)}
        if(q.typ==='domCofnij')dom.cofnijProsbe(konto)
        if(q.typ==='domOdpowiedz'){wymagaj(typeof q.od==='string'&&typeof q.tak==='boolean',400);dom.odpowiedz(konto,q.od,q.tak)}
        if(q.typ==='domZakoncz'){wymagaj(typeof q.druga==='string',400);dom.zakoncz(konto,q.druga)}
        return po(dom.stan(konto))
      }
      case 'mojeDane':
        wymagaj(osobowe,404)
        return {numer:konto,przeszkody:g.przeszkodyUsuniecia(konto,{konto}).map(x=>({organizacja:x.nazwa,powod:x.powod}))}
      // Kopia wszystkich danych i usunięcie konta wymagają ponownego podania hasła, a nie samej otwartej sesji.
      // Żądanie wskazuje konto wprost. Jeśli na stronie widać inną osobę niż w sesji, nic się nie dzieje.
      case 'kopiaDanych':
        wymagaj(osobowe,404)
        wymagaj(q.konto===konto,403,'To nie jest konto z tej sesji')
        return osobowe.kopia(a.potwierdzPonownie(q.zeton,{dostawca:q.dostawca,dowod:q.dowod}))
      case 'usunKonto':{
        wymagaj(osobowe,404)
        wymagaj(q.konto===konto,403,'To nie jest konto z tej sesji')
        wymagaj(q.potwierdzenie===POTWIERDZENIE,400,'Brak potwierdzenia')
        a.potwierdzPonownie(q.zeton,{dostawca:q.dostawca,dowod:q.dowod})
        g.usunKonto(konto,{konto,powod:'decyzja-uzytkownika'},q.klucz)
        a.wylogujKonto(konto)
        dom?.usunSlady(konto)
        odswiez()
        return {usuniete:true,gotowe:osobowe.gotowe(konto)}
      }
      case 'polecenie':return wykonajPolecenie(aktywna(),q.q,po)
    }
  }
  // Bramka routera dla operacji obsługiwanych przez usługi One poza platforma.wykonaj
  // (kalendarz biegów, pomiary, historia). Ta sama decyzja co w osłonie.
  function brama(p,id,typ,q){
    if(typ==='genesis')return
    if(zdrowie.wlaczone){
      let u=null
      try{u=p.genesis.sprawdz(id)}catch{}
      if(u?.rola==='zawodnik')return zdrowie.przepusc(u.konto,typ,q)
    }
    if(LISTY.has(typ)||!Object.hasOwn(OPERACJE,typ)&&q?.cel===undefined)return
    let u
    try{u=p.genesis.sprawdz(id)}catch{return}
    if(u.rola!=='trener')return
    const d=decyzjaTrenera(g,u,typ,q?.cel)
    wymagaj(d.ok,403,d.powod)
  }
  // Na tych ekranach One pyta o tętno, samopoczucie, ból albo posiłki. Decyzje jadą razem z danymi, żeby formularz wiedział, o co wolno zapytać.
  // Rozstrzyga i tak bramka powyżej.
  const Z_PYTANIEM=new Set(['kontekst','pomiary','historiaSerii','dzien','treningi'])
  function dolacz(p,id,typ,w){
    if(!Z_PYTANIEM.has(typ))return w
    const k=p.kontekst(id)
    if(k.rola!=='zawodnik')return w
    // Ekran pyta o to samo, co sprawdza serwer: czy obecny trener ma dziś zakres na dane o zdrowiu. Bez trenera nie ma o czym mówić.
    const z=p.zakresyRaportu(id,k.konto),jest=Object.keys(z).length>0
    return {...w,...(zdrowie.wlaczone?{zdrowie:zdrowie.zgody(k.konto)}:{}),...(jest?{wgladTrenera:Object.fromEntries(ZDROWIE.filter(zdrowie.dostepna).map(n=>[n,z[n]===true]))}:{})}
  }
  // Port importu FIT z drugim zamkiem po stronie Genesis. trybFit: na jakich danych musi być wydane dopuszczenie organizacji.
  const importFit=(p,port)=>portImportu(g,{sesja:id=>p.genesis.sprawdz(id),port,tryb:trybFit})
  // beta: nazwa środowiska z prawdziwym logowaniem. Tam nie ma próbnych biegów, a ekrany nie mówią o danych testowych.
  return {dom:!!dom,nazwaKonta:k=>g.kontekst(k).nazwa,dokumenty,polityka:dokumenty?.strona('/prywatnosc')??null,podlaczObiekt:f=>{obiekt=f},podlaczRelacje:f=>{poRelacji=f},podlaczNazwe:f=>{poNazwie=f},wstrzymajCzyszczenie(){czekaNaSerwer=true},podlaczOdejscie(f){odejscie=f;czekaNaSerwer=false;if(surowa)dokoncz()},zakresyTrenera,dane,oslona,polecenie,wejscie,brama,dolacz,importFit,demo,wygaszanie,beta,aplikacja:ekranTelefonu,
    // Pytanie do wydawcy, jeśli tak sprawdza się dowód. Sieć tylko tutaj, reszta wejścia jest synchroniczna.
    przedWejsciem:async q=>{if(typeof q?.dowod==='string'&&zwykly(q,polaWejscia))await uwierzytelnienie?.przygotuj(q)},
    // Strona logowania łączy się wprost z dostawcą. Tylko te adresy dopuszcza jej polityka bezpieczeństwa.
    wydawcy:()=>(uwierzytelnienie?.dostawcy()??[]).map(d=>d.publiczne?.wydawca).filter(Boolean).map(a=>new URL(a).origin),
    stronaKonta:()=>(uwierzytelnienie?.dostawcy()??[]).some(d=>d.publiczne),
    odswiez,laboratorium:uwierzytelnienie?uwierzytelnienie.laboratorium:true,wejscieKontem:osobyProbne||uwierzytelnienie?.dostawcy().some(d=>d.publiczne?.parowanie||d.publiczne?.komputer)?'osoby':uwierzytelnienie?.laboratorium===false&&'konto',
    powiadomienia:(konto,org)=>g.powiadomienia(konto,org)}
}
