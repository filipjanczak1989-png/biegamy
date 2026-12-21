import {SYSTEM} from './genesis.mjs'
import {wymagaj,blad,PLATFORMA} from './zdarzenia.mjs'

// Most do platformy One bez zmian w jej plikach. Genesis jest źródłem tożsamości,
// ról, relacji i zgód. One zachowuje plan, serie, wizyty i sesje.
export const ZAKRES_ONE='treningi'
// Operacje trenera w One i zakres zgody, którego wymagają w Genesis.
export const OPERACJE=Object.freeze({raportSerii:'treningi',raportBiegu:'treningi',historiaSerii:'treningi',
  decyzjePlanu:'plan',szkic:'plan',zatwierdz:'plan',odrzuc:'plan'})

// Dane dla platforma(): struktura organizacji ze wzorca One, tożsamość z Genesis.
// One zna jednego trenera i jedną flagę zgody na zawodnika.
export function daneOne(g,wzorzec){
  wymagaj(wzorzec&&Array.isArray(wzorzec.organizacje)&&Array.isArray(wzorzec.konta)&&wzorzec.katalog)
  const {konta}=g.spis(SYSTEM)
  const miejsca=new Map(wzorzec.konta.flatMap(k=>k.role.map(r=>[k.id+'/'+r.org+'/'+r.rola,r.miejsca])))
  const znane=new Set(wzorzec.organizacje.map(o=>o.id).filter(id=>g.spis(SYSTEM).organizacje.includes(id)))
  const wynik={katalog:structuredClone(wzorzec.katalog),konta:[],organizacje:[]}
  for(const id of konta){
    const role=g.kontekst(id).role.filter(r=>r.org===PLATFORMA||znane.has(r.org))
      .map(r=>({org:r.org,rola:r.rola,miejsca:miejsca.get(id+'/'+r.org+'/'+r.rola)??['a']}))
    wynik.konta.push({id,role})
  }
  const {organizacje}=g.spis(SYSTEM)
  for(const w of wzorzec.organizacje){
    // Organizacja i profil istnieją w One tylko wtedy, gdy istnieją w Genesis.
    if(!organizacje.includes(w.id))continue
    const o=structuredClone(w)
    o.nazwa=g.organizacja(o.id).nazwa
    o.osoby=o.osoby.filter(a=>konta.includes(a.id)&&g.kontekst(a.id).role.some(r=>r.org===o.id&&r.rola==='zawodnik'))
    o.klienci=o.klienci.filter(k=>o.osoby.some(a=>a.id===k.id))
    for(const a of o.osoby){
      const k=g.kontekst(a.id)
      const trenerzy=g.trenerzy(SYSTEM,{org:o.id,zawodnik:a.id})
      wymagaj(trenerzy.length<=1,409,'One obsługuje jednego trenera na zawodnika: '+o.id+'/'+a.id)
      a.nazwa=k.nazwa
      a.trener=trenerzy[0]??''
      a.zgoda=trenerzy.length===1&&g.moze({konto:a.trener,org:o.id,rola:'trener',akcja:'podopieczny.czytaj',cel:a.id,zakres:ZAKRES_ONE}).ok
    }
    for(const k of o.klienci){
      const osoba=o.osoby.find(a=>a.id===k.id)
      if(osoba)k.nazwa=osoba.nazwa
    }
    wynik.organizacje.push(o)
  }
  return wynik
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
    const zakres=OPERACJE[Object.hasOwn(OPERACJE,typ)?typ:'']
    if(zakres){
      const d=g.moze({konto:u.konto,org:u.org,rola:u.rola,akcja:zakres==='plan'?'podopieczny.plan':'podopieczny.czytaj',cel:q?.cel,zakres})
      wymagaj(d.ok,403,d.powod)
    }
    const wynik=p.wykonaj(id,typ,q)
    sprawdz(id)
    return wynik
  }
  return {otworz,zamknij,wykonaj,sprawdz:id=>({...sprawdz(id)})}
}
