import {SYSTEM} from '../genesis/genesis.mjs'
import {daneOne,OPERACJE} from '../genesis/most-one.mjs'
import {ZAKRESY_ONE} from '../genesis/migracja.mjs'
import {wymagaj,blad,ZAKRESY} from '../genesis/zdarzenia.mjs'

// Wspólna tożsamość routera One. Genesis rozstrzyga role, relacje i zgody.
// Platforma One zachowuje sesje, plany, dziennik i studio. Heritage korzysta
// z tej samej sesji przez tę samą osłonę, bez osobnego logowania.
export const TEKST_ZGODY='one-zgoda-trener-v2'
const pola={ja:'',zgody:'',historia:'',udziel:'odbiorca zakresy klucz',cofnij:'odbiorca zakresy klucz',opusc:'klucz',
  zaloz:'id nazwa trener klucz'}

export function tozsamosc(g,wzorzec,{demo=false}={}){
  const uchwyty=new Map()
  const dane=()=>daneOne(g,wzorzec)

  function oslona(p){
    function zwiaz(id,konto,org,rola){
      uchwyty.set(id,{konto,org,rola,rewizja:g.kontekst(konto).rewizja})
    }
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
      const u=uchwyty.get(id)
      wymagaj(u,401,'Sesja niedostępna')
      if(!rola(u.konto,u.org,u.rola)||g.kontekst(u.konto).rewizja!==u.rewizja){
        zamknij(id)
        throw blad(401,'Dostęp zmienił się. Zaloguj się ponownie.')
      }
      return u
    }
    function odnow(id){
      const u=uchwyty.get(id)
      if(u&&rola(u.konto,u.org,u.rola))u.rewizja=g.kontekst(u.konto).rewizja
      else if(u)zamknij(id)
    }
    function otworz(konto,org,r){
      wymagaj(rola(konto,org,r),403,'Rola niedostępna w Genesis')
      const id=p.otworz(konto,org,r)
      zwiaz(id,konto,org,r)
      return id
    }
    function przelacz(id,org,r){
      const u=sprawdz(id)
      wymagaj(rola(u.konto,org,r),403,'Rola niedostępna w Genesis')
      const nastepna=p.przelacz(id,org,r)
      uchwyty.delete(id)
      zwiaz(nastepna,u.konto,org,r)
      return nastepna
    }
    function zgoda(id,u,q){
      wymagaj(u.rola==='zawodnik'&&q&&typeof q.tak==='boolean',400)
      const trenerzy=g.trenerzy(SYSTEM,{org:u.org,zawodnik:u.konto})
      const stan=g.zgody(SYSTEM,{org:u.org,zawodnik:u.konto})
      const obowiazuje=(t,z)=>stan.filter(x=>x.odbiorca===t&&x.zakres===z).at(-1)?.stan==='udzielona'
      if(q.tak){
        wymagaj(trenerzy.length===1,409,'Zgoda wymaga jednego przypisanego trenera')
        const brak=ZAKRESY_ONE.filter(z=>!obowiazuje(trenerzy[0],z))
        if(brak.length)g.udzielZgody(u.konto,{org:u.org,odbiorca:trenerzy[0],zakresy:brak,tekst:TEKST_ZGODY})
      }else for(const t of trenerzy){
        // Odmowa w One odbiera trenerowi wszystko, także zakresy potwierdzone później.
        const dane=ZAKRESY.filter(z=>obowiazuje(t,z))
        if(dane.length)g.cofnijZgody(u.konto,{org:u.org,odbiorca:t,zakresy:dane})
      }
      odnow(id)
      return p.wykonaj(id,'zgoda',q)
    }
    function odwolaj(id,u,q){
      wymagaj(q&&typeof q.konto==='string',400)
      const wynik=p.wykonaj(id,'odwolaj',q)
      for(const r of g.kontekst(q.konto).role.filter(x=>x.org===u.org)){
        g.odbierzRole(u.konto,{org:u.org,konto:q.konto,rola:r.rola,powod:'odwołanie dostępu w One'})
      }
      odnow(id)
      return wynik
    }
    function wykonaj(id,typ,q={}){
      const u=sprawdz(id)
      if(typ==='zgoda')return zgoda(id,u,q)
      if(typ==='odwolaj')return odwolaj(id,u,q)
      // Przywracanie ról z wzorca omijałoby Genesis. Role nadaje się wyłącznie przez Genesis.
      wymagaj(typ!=='przywrocDemo',403,'Role przywraca wyłącznie Genesis')
      const zakres=OPERACJE[Object.hasOwn(OPERACJE,typ)?typ:'']
      if(zakres&&u.rola==='trener'){
        const d=g.moze({konto:u.konto,org:u.org,akcja:zakres==='plan'?'podopieczny.plan':'podopieczny.czytaj',cel:q?.cel,zakres})
        wymagaj(d.ok,403,d.powod)
      }
      const wynik=p.wykonaj(id,typ,q)
      sprawdz(id)
      return wynik
    }
    function kontekst(id){
      sprawdz(id)
      return p.kontekst(id)
    }
    // Nieznane Genesis konto nie jest oferowane do logowania.
    const dostepne=()=>p.dostepne().filter(k=>rola(k.id,k.org,k.rola))
    return {...p,otworz,przelacz,zamknij,wykonaj,kontekst,dostepne,
      potwierdzone:id=>{sprawdz(id);return p.potwierdzone(id)},
      wynikiPojedynku:p.wynikiPojedynku&&((s,...reszta)=>{sprawdz(s.id);return p.wynikiPojedynku(s,...reszta)}),
      genesis:{sprawdz:id=>({...sprawdz(id)}),odnow,surowa:p}}
  }

  // Polecenia tożsamości dostępne z sesji One. Konto i organizacja pochodzą z sesji.
  function polecenie(p,id,q){
    wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype&&typeof q.typ==='string'&&Object.hasOwn(pola,q.typ),400)
    const dozwolone=new Set(['typ',...pola[q.typ].split(' ').filter(Boolean)])
    wymagaj(Object.keys(q).every(k=>dozwolone.has(k)),400)
    const u=p.genesis.sprawdz(id)
    const {konto,org}=u
    if(q.typ==='ja')return {...g.kontekst(konto),org,rola:u.rola,demo}
    if(q.typ==='historia')return g.historiaCzlonkostwa(konto,{org,konto})
    if(q.typ==='zaloz'){
      const w=g.zalozOrganizacje(konto,{id:q.id,nazwa:q.nazwa,trener:q.trener===true},q.klucz)
      p.genesis.odnow(id)
      return {...w,uwaga:'Organizacja istnieje w Genesis. One udostępni ją po przygotowaniu struktury studia.'}
    }
    if(q.typ==='opusc'){
      const w=g.opuscOrganizacje(konto,{org},q.klucz)
      p.genesis.odnow(id)
      return w
    }
    wymagaj(u.rola==='zawodnik',403)
    if(q.typ==='zgody'){
      return {trenerzy:g.trenerzy(konto,{org,zawodnik:konto}),historia:g.zgody(konto,{org,zawodnik:konto}),
        doPotwierdzenia:g.doPotwierdzenia(konto,{org})}
    }
    const przed=g.moze({konto:q.odbiorca,org,akcja:'podopieczny.czytaj',cel:konto,zakres:'treningi'}).ok
    const w=q.typ==='udziel'?g.udzielZgody(konto,{org,odbiorca:q.odbiorca,zakresy:q.zakresy,tekst:TEKST_ZGODY},q.klucz):
      g.cofnijZgody(konto,{org,odbiorca:q.odbiorca,zakresy:q.zakresy},q.klucz)
    p.genesis.odnow(id)
    // Flaga zgody w One odpowiada zakresowi treningi. Synchronizujemy ją w tej samej operacji.
    const po=g.moze({konto:q.odbiorca,org,akcja:'podopieczny.czytaj',cel:konto,zakres:'treningi'}).ok
    if(przed!==po)p.genesis.surowa.wykonaj(id,'zgoda',{tak:po})
    return w
  }
  return {dane,oslona,polecenie,demo}
}
