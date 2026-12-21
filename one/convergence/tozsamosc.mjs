import {SYSTEM} from '../genesis/genesis.mjs'
import {daneOne,OPERACJE,ZAKRESY_TRENERSKIE,decyzjaTrenera} from '../genesis/most-one.mjs'
import {wymagaj,blad,ZAKRESY,ROLE} from '../genesis/zdarzenia.mjs'

// Wspólna tożsamość routera One. Genesis rozstrzyga role, relacje i zgody.
// Platforma One zachowuje sesje, plany, dziennik i studio. Heritage korzysta
// z tej samej sesji przez tę samą osłonę, bez osobnego logowania.
export const TEKST_ZGODY='one-zgoda-trener-v2'
const pola={ja:'',zgody:'',historia:'',podopieczni:'',czlonkowie:'',organizacja:'',
  udziel:'odbiorca zakresy klucz',cofnij:'odbiorca zakresy klucz',opusc:'klucz',zaloz:'id nazwa trener klucz',
  nazwa:'nazwa klucz',nadaj:'konto rola klucz',odbierz:'konto rola powod klucz',historiaKonta:'konto',
  polacz:'zawodnik trener klucz',rozlacz:'zawodnik trener klucz',zmienTrenera:'zawodnik z na klucz'}
const ZARZADCY=['wlasciciel','administrator']

export function tozsamosc(g,wzorzec,{demo=false,numer=null,wygaszanie=null}={}){
  const uchwyty=new Map()
  const dane=()=>daneOne(g,wzorzec,{numer})
  let nieodswiezone=false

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
    const obowiazuje=(org,zawodnik,t,z)=>g.zgody(SYSTEM,{org,zawodnik}).filter(x=>x.odbiorca===t&&x.zakres===z).at(-1)?.stan==='udzielona'
    // Flaga zgody One: trener ma choć jeden zakres trenerski. Szczegół rozstrzyga Genesis.
    const flaga=(org,zawodnik)=>g.trenerzy(SYSTEM,{org,zawodnik}).some(t=>ZAKRESY_TRENERSKIE.some(z=>obowiazuje(org,zawodnik,t,z)))
    function wyrownajFlage(id,u){
      const tak=flaga(u.org,u.konto)
      if(p.wykonaj(id,'wlasne').zgoda!==tak)p.wykonaj(id,'zgoda',{tak})
    }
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
      odnow(id)
      wyrownajFlage(id,u)
      return true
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
      if(u.rola==='trener'&&(Object.hasOwn(OPERACJE,typ)||q?.cel!==undefined)){
        const d=decyzjaTrenera(g,u,typ,q?.cel)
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
      rozmowa:(id,konto)=>{
        const u=sprawdz(id)
        // Rozmowa z trenerem wymaga zgody choć na jeden zakres trenerski.
        if(u.rola==='trener'&&!ZAKRESY_TRENERSKIE.some(z=>decyzjaTrenera(g,u,z==='plan'?'plan':'raportSerii',konto).ok))return null
        return p.rozmowa(id,konto)
      },
      wynikiPojedynku:p.wynikiPojedynku&&((s,...reszta)=>{sprawdz(s.id);return p.wynikiPojedynku(s,...reszta)}),
      genesis:{sprawdz:id=>({...sprawdz(id)}),odnow,wyrownajFlage,surowa:p}}
  }

  // Polecenia tożsamości dostępne z sesji One. Konto i organizacja pochodzą z sesji.
  function polecenie(p,id,q){
    wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype&&typeof q.typ==='string'&&Object.hasOwn(pola,q.typ),400)
    const dozwolone=new Set(['typ',...pola[q.typ].split(' ').filter(Boolean)])
    wymagaj(Object.keys(q).every(k=>dozwolone.has(k)),400)
    const u=p.genesis.sprawdz(id)
    const {konto,org}=u
    const zarzadca=ZARZADCY.includes(u.rola)
    const po=w=>{p.genesis.odnow(id);return w}
    const nazwaKonta=k=>{try{return g.kontekst(k).nazwa}catch{return k}}
    // Zmiany ról i relacji są natychmiast wiążące dla sesji i decyzji. Struktura studia
    // w pamięci One (lista osób, przypisany trener) odświeża się przy ponownym starcie.
    const strukturalna=w=>{nieodswiezone=true;return {...po(w),odswiezenieOne:true}}
    switch(q.typ){
      case 'ja':return {...g.kontekst(konto),org,rola:u.rola,demo,zdolnosci:g.zdolnosciRoli(u.rola),
        organizacja:g.organizacja(org).nazwa,odswiezenieOne:nieodswiezone}
      case 'organizacja':return g.organizacja(org)
      case 'historia':return g.historiaCzlonkostwa(konto,{org,konto})
      case 'historiaKonta':wymagaj(zarzadca,403);return g.historiaCzlonkostwa(konto,{org,konto:q.konto})
      case 'nazwa':return po(g.zmienKonto(konto,{id:konto,nazwa:q.nazwa},q.klucz))
      case 'zaloz':return strukturalna(g.zalozOrganizacje(konto,{id:q.id,nazwa:q.nazwa,trener:q.trener===true},q.klucz))
      case 'opusc':nieodswiezone=true;return po(g.opuscOrganizacje(konto,{org},q.klucz))
      case 'czlonkowie':{
        wymagaj(zarzadca,403)
        const wiersze=g.czlonkowie(konto,org),osoby=[...new Set(wiersze.map(w=>w.konto))]
        return {osoby:osoby.map(k=>({konto:k,nazwa:nazwaKonta(k),role:wiersze.filter(w=>w.konto===k).map(w=>w.rola)})),
          relacje:osoby.filter(k=>wiersze.some(w=>w.konto===k&&w.rola==='zawodnik'))
            .flatMap(z=>g.trenerzy(konto,{org,zawodnik:z}).map(trener=>({zawodnik:z,trener}))),role:ROLE.filter(r=>r!=='operator')}
      }
      case 'nadaj':wymagaj(zarzadca,403);return strukturalna(g.nadajRole(konto,{org,konto:q.konto,rola:q.rola},q.klucz))
      case 'odbierz':wymagaj(zarzadca,403);return strukturalna(g.odbierzRole(konto,{org,konto:q.konto,rola:q.rola,powod:q.powod},q.klucz))
      case 'polacz':wymagaj(zarzadca,403);return strukturalna(g.polaczZTrenerem(konto,{org,zawodnik:q.zawodnik,trener:q.trener},q.klucz))
      case 'zmienTrenera':wymagaj(zarzadca,403);return strukturalna(g.zmienTrenera(konto,{org,zawodnik:q.zawodnik,z:q.z,na:q.na},q.klucz))
      case 'rozlacz':{
        wymagaj(zarzadca||u.rola==='zawodnik'&&q.zawodnik===konto||u.rola==='trener'&&q.trener===konto,403)
        return strukturalna(g.rozlaczZTrenerem(konto,{org,zawodnik:q.zawodnik,trener:q.trener,powod:'decyzja w Genesis Control Center'},q.klucz))
      }
      case 'podopieczni':{
        wymagaj(u.rola==='trener',403)
        const lista=new Set(ZAKRESY.flatMap(z=>g.podopieczni(konto,org,z)))
        return [...lista].sort().map(z=>({zawodnik:z,nazwa:nazwaKonta(z),zakresy:ZAKRESY.filter(x=>g.podopieczni(konto,org,x).includes(z))}))
      }
    }
    wymagaj(u.rola==='zawodnik',403)
    if(q.typ==='zgody'){
      const trenerzy=g.trenerzy(konto,{org,zawodnik:konto}),historia=g.zgody(konto,{org,zawodnik:konto})
      return {trenerzy:trenerzy.map(t=>({konto:t,nazwa:nazwaKonta(t),
        zakresy:Object.fromEntries(ZAKRESY.map(z=>[z,historia.filter(x=>x.odbiorca===t&&x.zakres===z).at(-1)?.stan==='udzielona']))})),
        historia,doPotwierdzenia:g.doPotwierdzenia(konto,{org}),zakresy:ZAKRESY}
    }
    const w=q.typ==='udziel'?g.udzielZgody(konto,{org,odbiorca:q.odbiorca,zakresy:q.zakresy,tekst:TEKST_ZGODY},q.klucz):
      g.cofnijZgody(konto,{org,odbiorca:q.odbiorca,zakresy:q.zakresy},q.klucz)
    p.genesis.odnow(id)
    p.genesis.wyrownajFlage(id,u)
    return w
  }
  // Bramka routera dla operacji obsługiwanych przez usługi One poza platforma.wykonaj
  // (kalendarz biegów, pomiary, historia). Ta sama decyzja co w osłonie.
  function brama(p,id,typ,q){
    if(typ==='genesis'||!Object.hasOwn(OPERACJE,typ)&&q?.cel===undefined)return
    let u
    try{u=p.genesis.sprawdz(id)}catch{return}
    if(u.rola!=='trener')return
    const d=decyzjaTrenera(g,u,typ,q?.cel)
    wymagaj(d.ok,403,d.powod)
  }
  return {dane:()=>{nieodswiezone=false;return dane()},oslona,polecenie,brama,demo,wygaszanie,powiadomienia:(konto,org)=>g.powiadomienia(konto,org)}
}
