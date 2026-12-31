import {SYSTEM} from './genesis.mjs'
import {wymagaj,blad,PLATFORMA,ZDROWIE} from './zdarzenia.mjs'

// Most do platformy One bez zmian w jej plikach. Genesis jest źródłem tożsamości,
// ról, relacji i zgód. One zachowuje plan, serie, wizyty i sesje.
// Flaga zgody w One oznacza wyłącznie "trener ma jakikolwiek zakres trenerski".
// O tym, co wolno w konkretnej operacji, rozstrzyga zakres w Genesis.
export const ZAKRESY_TRENERSKIE=Object.freeze(['plan','treningi'])
// Operacje trenera w One i zakres zgody, którego wymagają w Genesis.
export const OPERACJE=Object.freeze({
  decyzjePlanu:'plan',szkic:'plan',zatwierdz:'plan',odrzuc:'plan',plan:'plan',zlecBieg:'plan',kopiujBiegi:'plan',cofnijKopie:'plan',
  historiaBiegow:'plan',decyzjaBiegu:'plan',
  raportSerii:'treningi',raportBiegu:'treningi',historiaSerii:'treningi',pomiary:'treningi',pomiar:'treningi',ocenaBiegu:'treningi',
  uwagaBiegu:'treningi',ocenaSerii:'treningi',sezon:'treningi',komentuj:'treningi',rejestrFit:'treningi',
  treningi:'treningi',odpowiedzTreningu:'treningi',zywienie:'zywienie',bol:'bol',odczytBolu:'bol'})
// Decyzja dla operacji trenera wskazującej zawodnika. Operacja spoza mapy wymaga obu zakresów.
export function decyzjaTrenera(g,{konto,org,rola},typ,cel){
  const zakresy=Object.hasOwn(OPERACJE,typ)?[OPERACJE[typ]]:ZAKRESY_TRENERSKIE
  for(const zakres of zakresy){
    const d=g.moze({konto,org,rola,akcja:zakres==='plan'?'podopieczny.plan':'podopieczny.czytaj',cel,zakres})
    if(!d.ok)return d
  }
  return {ok:true,powod:'relacja i zgoda'}
}
const ktorykolwiek=(g,org,trener,cel)=>ZAKRESY_TRENERSKIE.some(zakres=>
  g.moze({konto:trener,org,rola:'trener',akcja:'podopieczny.czytaj',cel,zakres}).ok)

// Nowa osoba nie ma jeszcze planu, celu ani tempa. Wartości z profilu wzorcowego byłyby cudze, a One pokazałby je jak własne.
// Cel tygodnia i tempo należą do One. Wartości startowe może podać jego wzorzec (nowaOsoba), dziś ich nie podaje.
const nowyProfil=({cel=null,tempo=null}={})=>({plan:Array(7).fill('Odpoczynek'),cel,tempo,metry:[],tetno:null})
// Dane dla platforma(): tożsamość z Genesis, struktura studia ze wzorca One.
// Organizacja spoza wzorca powstaje z pustego szablonu, nowy zawodnik z profilu wzorcowego.
// numer(org,konto) przydziela trwały numer profilu po stronie One. Bez niego obsługiwane są
// tylko profile próbne o stałych numerach.
// przyklady(org): czy organizacja spoza wzorca pracowała na jego grafiku. Dziennik takich wizyt odtworzy się tylko z tymi samymi zajęciami.
// obiekt(org): lokalizacje, stanowiska, marka i przydziały ze Studio OS albo null, gdy organizacja ich nie prowadzi.
// Początek bieżącego okresu każdego zakresu zdrowotnego, liczony z historii decyzji zawodnika w Genesis.
// One pokazuje trenerowi tylko dane zdrowotne zapisane od tej chwili. Jedna reguła dla wszystkich zakresów:
//   pierwsze nadanie zakresu obejmuje dane nowe, nie wcześniejszą historię;
//   ponowne nadanie po cofnięciu nie odsłania niczego sprzed cofnięcia;
//   kolejny trener nie dziedziczy danych z czasu poprzedniego.
// Wcześniejszą rzecz zawodnik pokazuje świadomie, zapisując ją ponownie w bieżącym okresie.
// Połówka milisekundy rozróżnia dwa przypadki tej samej chwili: przy pierwszym nadaniu dane zapisane w milisekundzie zgody są już
// „nowe”, przy ponownym nadaniu jeszcze „dawne”, bo mogły powstać przed cofnięciem. Liczba całkowita znaczy więc: granica ostra.
// wszystkie: g.zgody(SYSTEM,{org,zawodnik}). Z tej samej funkcji korzysta brama AI, żeby model nie dostał więcej niż trener.
export function poczatkiZakresow(wszystkie,trener){
  // Decyzje liczą się tylko wobec bieżącego trenera, więc kolejny trener zaczyna od własnego nadania i niczego nie dziedziczy.
  const decyzje=wszystkie.filter(z=>z.odbiorca===trener)
  return Object.fromEntries(ZDROWIE.map(z=>{
    const o=decyzje.filter(x=>x.zakres===z).at(-1)
    return [z,o?.stan!=='udzielona'?0:o.wersja>1?o.czas:o.czas-.5]
  }))
}
// Chwila obecnej zgody na treningi albo zero. Służy tylko do powiedzenia zawodnikowi, że trener widzi trening sprzed niej, bo zapisano go po niej (RC15-04).
// Tak samo przy pierwszej zgodzie, ponownej i dla nowego trenera (XXIV-01).
// Osobno od zakresów zdrowotnych, bo tam taka liczba rozstrzyga o dostępie, a tutaj nie.
export function zgodaTreningow(wszystkie,trener){
  const t=wszystkie.filter(z=>z.odbiorca===trener&&z.zakres==='treningi').at(-1)
  return t?.stan==='udzielona'?t.czas:0
}
export function daneOne(g,wzorzec,{numer=null,pakiet='plus',przyklady=()=>false,obiekt:zrodlo=()=>null,tylko=null,konta:wskazane=[],pamiec=null}={}){
  wymagaj(wzorzec&&Array.isArray(wzorzec.organizacje)&&Array.isArray(wzorzec.konta)&&wzorzec.katalog)
  // Pakiet należy do One: stała nazwa albo funkcja org -> pakiet dostarczona przez One.
  wymagaj(typeof pakiet==='function'||wzorzec.katalog.some(p=>p.id===pakiet),400)
  const pakietOrg=typeof pakiet==='function'?pakiet:()=>pakiet
  // Strukturę obiektu czytamy raz na organizację, a nie przy każdej osobie.
  const obiekty=new Map(),obiekt=org=>{if(!obiekty.has(org))obiekty.set(org,zrodlo(org));return obiekty.get(org)}
  // tylko: zbiór organizacji, których dotyczy zmiana. Wynik zawiera wtedy je, ich ludzi i wskazane konta, a nie cały serwer.
  // pamiec: relacja i zgody policzone wcześniej, osobno dla każdej osoby. Kto ją podaje, sam usuwa z niej to, co zmieniło się w Genesis.
  const calosc=g.spis(SYSTEM),organizacje=tylko?calosc.organizacje.filter(id=>tylko.has(id)):calosc.organizacje
  const konta=!tylko?calosc.konta:(ludzie=>calosc.konta.filter(id=>ludzie.has(id)))(new Set([...wskazane,...organizacje.flatMap(id=>g.czlonkowie(SYSTEM,id).map(c=>c.konto))]))
  const miejsca=new Map(wzorzec.konta.flatMap(k=>k.role.map(r=>[k.id+'/'+r.org+'/'+r.rola,r.miejsca])))
  const wynik={katalog:structuredClone(wzorzec.katalog),konta:[],organizacje:[],tozsamosc:true,zakresy:[],...(tylko?{czesc:true}:{})}
  const konteksty=new Map(konta.map(id=>[id,g.kontekst(id)])),zawodnicyOrg=new Map()
  for(const id of konta)for(const r of konteksty.get(id).role)if(r.rola==='zawodnik'){
    if(!zawodnicyOrg.has(r.org))zawodnicyOrg.set(r.org,[])
    zawodnicyOrg.get(r.org).push(id)
  }
  const wzorOrg=wzorzec.organizacje[0],wzorOsoby=wzorOrg.osoby[0]
  for(const id of konta){
    wynik.konta.push({id,role:konteksty.get(id).role.map(r=>({org:r.org,rola:r.rola,miejsca:obiekt(r.org)?.dostep(id,r.rola)??miejsca.get(id+'/'+r.org+'/'+r.rola)??['a'],...(obiekt(r.org)?.bezObslugi?.(id,r.rola)?{bezObslugi:true}:{})}))})
  }
  // Konto usunięte w Genesis nie ma już żadnej roli.
  if(tylko)for(const id of wskazane)if(!konteksty.has(id))wynik.konta.push({id,role:[]})
  // Kolejność wzorca zostaje, nowe organizacje i profile dochodzą na końcu.
  const kolejnosc=[...wzorzec.organizacje.map(o=>o.id).filter(id=>organizacje.includes(id)),
    ...organizacje.filter(id=>!wzorzec.organizacje.some(o=>o.id===id))]
  for(const id of kolejnosc){
    const w=wzorzec.organizacje.find(o=>o.id===id)
    // Nowe studio zaczyna od pustego grafiku, bez stanowisk i bez wejść na karnetach. Zajęcia i wejścia dodaje jego obsługa w One.
    const probne=!!w||przyklady(id)
    const o=w?structuredClone(w):{...structuredClone(wzorOrg),...(probne?{}:{zajecia:[],stanowiska:[]}),id,pakiet:pakietOrg(id),osoby:[],klienci:[],sprzet:[],wydarzenia:[],wykorzystane:0,
      miejsca:[structuredClone(wzorOrg.miejsca[0])],marka:{...structuredClone(wzorOrg.marka),znak:id.slice(0,3).toUpperCase()}}
    wymagaj(wzorzec.katalog.some(p=>p.id===o.pakiet),503,'Nieznany pakiet organizacji '+id)
    o.nazwa=g.organizacja(id).nazwa
    const zawodnicy=zawodnicyOrg.get(id)??[]
    const znani=o.osoby.map(a=>a.id).filter(k=>zawodnicy.includes(k)),wzorcowe=new Map(o.osoby.map(a=>[a.id,a])),wzorKlienta=new Map(o.klienci.map(k=>[k.id,k]))
    o.osoby=[...znani,...zawodnicy.filter(k=>!znani.includes(k))].map(k=>wzorcowe.get(k)??{...structuredClone(wzorOsoby),id:k,trener:'',zgoda:false,szkic:null,historia:[],wersja:1,...nowyProfil(wzorzec.nowaOsoba)})
    o.klienci=o.osoby.map(a=>wzorKlienta.get(a.id)??{id:a.id,nazwa:a.nazwa,miejsce:o.miejsca[0].id,wejscia:probne?4:0})
    const studio=obiekt(id)
    if(studio){
      Object.assign(o,{obiekt:true,miejsca:studio.miejsca,stanowiska:studio.stanowiska,marka:{...o.marka,...studio.marka}})
      for(const k of o.klienci)Object.assign(k,{miejsce:studio.domowe(k.id),miejsca:studio.miejsca.map(m=>m.id)})
    }
    const klienci=new Map(o.klienci.map(k=>[k.id,k]))
    for(const a of o.osoby){
      const w=pamiec?.get(id)?.get(a.id)
      if(w)Object.assign(a,structuredClone(w))
      else{
      const trenerzy=g.trenerzy(SYSTEM,{org:id,zawodnik:a.id})
      // Dwie relacje może mieć tylko baza sprzed 1.4.6. Nie zgadujemy, kto jest trenerem: nikt nie widzi danych tej osoby, dopóki właściciel nie rozłączy
      // jednej relacji w Centrum. Wcześniej jedna taka osoba zatrzymywała cały serwer.
      a.trener=trenerzy.length===1?trenerzy[0]:''
      a.zgoda=trenerzy.length===1&&ktorykolwiek(g,id,a.trener,a.id)
      // Okres zgody per zakres: numer ostatniej decyzji zawodnika wobec bieżącego trenera.
      // Każde udzielenie i cofnięcie daje nowy numer, więc ponowna zgoda nie odsłania starych danych.
      const wszystkieDecyzje=g.zgody(SYSTEM,{org:id,zawodnik:a.id}),decyzje=wszystkieDecyzje.filter(z=>z.odbiorca===a.trener)
      a.okresy=Object.fromEntries(ZAKRESY_TRENERSKIE.map(z=>[z,decyzje.filter(x=>x.zakres===z).at(-1)?.wersja??0]))
      a.poczatki=poczatkiZakresow(wszystkieDecyzje,a.trener)
      a.zgodaOd=zgodaTreningow(wszystkieDecyzje,a.trener)
      a.wspolpraca=a.trener?g.okresWspolpracy(SYSTEM,{org:id,zawodnik:a.id,trener:a.trener}):0
      if(pamiec){
        if(!pamiec.has(id))pamiec.set(id,new Map())
        pamiec.get(id).set(a.id,structuredClone({trener:a.trener,zgoda:a.zgoda,okresy:a.okresy,poczatki:a.poczatki,zgodaOd:a.zgodaOd,wspolpraca:a.wspolpraca}))
      }
      }
      a.nazwa=konteksty.get(a.id).nazwa
      klienci.get(a.id).nazwa=a.nazwa
      if(numer)wynik.zakresy.push([id+'/'+a.id,numer(id,a.id)])
    }
    wynik.organizacje.push(o)
  }
  return wynik
}

// Kogo dotyczą wpisy dziennika od podanego numeru: organizacje i konta do ponownego odczytania. Z pamięci znika to, co przestało być aktualne.
// null: zmian jest za dużo albo to migracja, więc trzeba przeczytać całość. organizacjeKonta(id): gdzie One zna to konto do tej pory.
const NARAZ=200
export function zmianyOd(g,od,{pamiec,organizacjeKonta}){
  const wpisy=g.zdarzenia({od,limit:NARAZ+1}),orgi=new Set(),konta=new Set()
  if(!wpisy.length||wpisy.length>NARAZ||wpisy.some(z=>z.typ.startsWith('migracja.')))return null
  for(const z of wpisy){
    if(z.org)orgi.add(z.org)
    if(z.podmiot===z.org){pamiec.delete(z.org);continue}
    if(z.podmiot==='system')continue
    konta.add(z.podmiot)
    let role=[]
    try{role=g.kontekst(z.podmiot).role}catch{}
    for(const org of z.org?[z.org]:new Set([...organizacjeKonta(z.podmiot),...role.map(r=>r.org)])){
      orgi.add(org)
      const znane=pamiec.get(org)??new Map()
      for(const [osoba,w] of znane)if(osoba===z.podmiot||w.trener===z.podmiot)znane.delete(osoba)
    }
  }
  return {orgi,konta:[...konta]}
}

// Uchwyt sesji wiąże sesję One z rewizją konta w Genesis. Każda zmiana dostępu
// po stronie Genesis zamyka sesję przy następnym żądaniu.
export function straz(g,p){
  const uchwyty=new Map()
  function otworz(konto,org,rola){
    const k=g.kontekst(konto)
    wymagaj(k.stan==='aktywne'&&k.role.some(r=>r.org===org&&r.rola===rola),403,'Rola niedostępna w Genesis')
    const id=p.otworz(konto,org,rola)
    uchwyty.set(id,{konto,org,rola,rewizja:k.rewizja})
    return id
  }
  function sprawdz(id){
    const u=uchwyty.get(id)
    wymagaj(u,401,'Sesja niedostępna')
    let k
    try{k=g.kontekst(u.konto)}catch{k=null}
    if(!k||k.rewizja!==u.rewizja||k.stan!=='aktywne'){
      zamknij(id)
      throw blad(401,'Dostęp zmienił się. Zaloguj się ponownie.')
    }
    return u
  }
  function zamknij(id){
    uchwyty.delete(id)
    p.zamknij(id)
  }
  function wykonaj(id,typ,q={}){
    const u=sprawdz(id)
    if(u.rola==='trener'&&(Object.hasOwn(OPERACJE,typ)||q?.cel!==undefined)){
      const d=decyzjaTrenera(g,u,typ,q?.cel)
      wymagaj(d.ok,403,d.powod)
    }
    const wynik=p.wykonaj(id,typ,q)
    sprawdz(id)
    return wynik
  }
  return {otworz,zamknij,wykonaj,sprawdz:id=>({...sprawdz(id)})}
}
