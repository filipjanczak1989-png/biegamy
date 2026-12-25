import {MIGRACJA_DOZWOLONA} from '../migracja/decyzje.mjs'
import {SYSTEM} from './genesis.mjs'
import {wymagaj,kanon,skrot,idKonta,idOrg,ROLE,ZAKRESY_MIGRACJI as ZAKRESY,PLATFORMA} from './zdarzenia.mjs'

// Próbna migracja wyłącznie rekordów syntetycznych. Plan jest czystą funkcją źródła,
// wykonanie jest atomowe i powtarzalne. Rozbieżność z wcześniej przeniesionym rekordem
// zatrzymuje całość. Niczego nie nadpisujemy.
export const TEKST_ONE='one-zgoda-trener-v1'
// Flaga zgody w One otwiera trenerowi plan i raporty treningów. Tylko te dwa zakresy są udokumentowane.
export const ZAKRESY_ONE=Object.freeze(['plan','treningi'])
const prawdziwe=/@|\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|https?:|\+?\d{9,}/i
function syntetyczne(x,sciezka=''){
  if(typeof x==='string')wymagaj(!prawdziwe.test(x),422,'Źródło wygląda na dane rzeczywiste: '+sciezka)
  else if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))syntetyczne(v,sciezka+'/'+k)
}

// Adapter danych próbnych One (one/dane.mjs). Pomija plan, tempo i wyniki: nie należą do Genesis.
// Braki źródła uzupełnia wyłącznie jawna decyzja operatora migracji, nigdy domysł.
export function zOne(zrodlo,{wlasciciele={},role:dodatkowe=[]}={}){
  wymagaj(zrodlo&&Array.isArray(zrodlo.konta)&&Array.isArray(zrodlo.organizacje))
  const dane={organizacje:zrodlo.organizacje,konta:zrodlo.konta.map(k=>({id:k.id,role:[...k.role,
    ...Object.entries(wlasciciele).filter(([,konto])=>konto===k.id).map(([org])=>({org,rola:'wlasciciel'})),
    ...dodatkowe.filter(r=>r.konto===k.id).map(({org,rola})=>({org,rola}))]}))}
  wymagaj(Object.values(wlasciciele).every(id=>dane.konta.some(k=>k.id===id))&&
    dodatkowe.every(r=>dane.konta.some(k=>k.id===r.konto)),422,'Decyzja wskazuje nieznane konto')
  const rekordy=[],pominiete=[],decyzje=[]
  for(const [org,konto] of Object.entries(wlasciciele))decyzje.push({klucz:'org/'+org+'/wlasciciel',decyzja:'decyzja-operatora',powod:'właścicielem wskazano konto '+konto})
  for(const r of dodatkowe)decyzje.push({klucz:'rola/'+r.org+'/'+r.konto+'/'+r.rola+'/dodana',decyzja:'decyzja-operatora',powod:'rola dodana poza źródłem'})
  const nazwy=new Map(dane.organizacje.flatMap(o=>o.osoby.map(a=>[a.id,a.nazwa])))
  for(const k of dane.konta)rekordy.push({rodzaj:'konto',klucz:'konto/'+k.id,id:k.id,nazwa:nazwy.get(k.id)??'Konto '+k.id})
  for(const o of dane.organizacje){
    const wlasciciel=dane.konta.find(k=>k.role.some(r=>r.org===o.id&&r.rola==='wlasciciel'))?.id
    if(!wlasciciel){
      pominiete.push({klucz:'org/'+o.id,powod:'organizacja bez właściciela'})
      continue
    }
    rekordy.push({rodzaj:'organizacja',klucz:'org/'+o.id,id:o.id,nazwa:o.nazwa,wlasciciel})
  }
  const organizacje=new Set(rekordy.filter(r=>r.rodzaj==='organizacja').map(r=>r.id))
  const role=new Set()
  for(const k of dane.konta)for(const r of k.role){
    const klucz='rola/'+r.org+'/'+k.id+'/'+r.rola
    if(r.org!==PLATFORMA&&!organizacje.has(r.org)){
      pominiete.push({klucz,powod:'rola w organizacji bez właściciela'})
      continue
    }
    role.add(r.org+'/'+k.id+'/'+r.rola)
    const zalozyciel=rekordy.some(x=>x.rodzaj==='organizacja'&&x.id===r.org&&x.wlasciciel===k.id)
    if(r.rola==='wlasciciel'&&zalozyciel)continue
    rekordy.push({rodzaj:'rola',klucz,org:r.org,konto:k.id,rola:r.rola})
  }
  for(const o of dane.organizacje)for(const a of o.osoby){
    const klucz='relacja/'+o.id+'/'+a.id+'/'+a.trener
    if(!role.has(o.id+'/'+a.id+'/zawodnik')||!role.has(o.id+'/'+a.trener+'/trener')){
      pominiete.push({klucz,powod:'źródło wskazuje trenera lub zawodnika bez odpowiedniej roli'})
      continue
    }
    rekordy.push({rodzaj:'relacja',klucz,org:o.id,zawodnik:a.id,trener:a.trener})
    if(a.zgoda!==true)continue
    rekordy.push({rodzaj:'zgoda',klucz:'zgoda/'+o.id+'/'+a.id+'/'+a.trener,org:o.id,zawodnik:a.id,odbiorca:a.trener,
      zakresy:[...ZAKRESY_ONE],tekst:TEKST_ONE})
    for(const zakres of ZAKRESY.filter(z=>!ZAKRESY_ONE.includes(z)))decyzje.push({klucz:'zgoda/'+o.id+'/'+a.id+'/'+a.trener+'/'+zakres,
      decyzja:'wymaga-potwierdzenia',powod:'pierwotna zgoda One nie obejmuje tego zakresu'})
  }
  for(const p of pominiete)decyzje.push({klucz:p.klucz,decyzja:'pominieto',powod:p.powod})
  return {zrodlo:'one-dane',rekordy,pominiete,decyzje}
}
// Adapter laboratorium Heritage: konta w jednej organizacji próbnej, wszyscy jako zawodnicy.
export function zHeritage({org,nazwa,wlasciciel,konta}){
  wymagaj(idOrg(org)&&Array.isArray(konta)&&konta.includes(wlasciciel))
  const rekordy=konta.map(id=>({rodzaj:'konto',klucz:'konto/'+id,id,nazwa:'Zawodnik '+id}))
  rekordy.push({rodzaj:'organizacja',klucz:'org/'+org,id:org,nazwa,wlasciciel})
  for(const id of konta)rekordy.push({rodzaj:'rola',klucz:'rola/'+org+'/'+id+'/zawodnik',org,konto:id,rola:'zawodnik'})
  return {zrodlo:'heritage-lab',rekordy,pominiete:[],decyzje:[]}
}

const kontaRekordu=r=>[r.rodzaj==='organizacja'?undefined:r.id,r.wlasciciel,r.konto,r.zawodnik,r.trener,r.odbiorca].filter(x=>x!==undefined)
function sprawdzRekord(r){
  const pola={konto:['id','nazwa'],organizacja:['id','nazwa','wlasciciel'],rola:['org','konto','rola'],
    relacja:['org','zawodnik','trener'],zgoda:['org','zawodnik','odbiorca','zakresy','tekst']}[r.rodzaj]
  wymagaj(pola&&typeof r.klucz==='string'&&Object.keys(r).sort().join()===['rodzaj','klucz',...pola].sort().join())
  const konta=kontaRekordu(r)
  if(r.rodzaj==='organizacja')wymagaj(idOrg(r.id)&&idKonta(r.wlasciciel))
  else wymagaj(konta.every(idKonta)&&(r.org===undefined||idOrg(r.org)))
  if(r.rodzaj==='rola')wymagaj(ROLE.includes(r.rola))
}
const kolejnosc=['konto','organizacja','rola','relacja','zgoda']
// Prawdziwe źródło musi to o sobie powiedzieć i przechodzi dopiero po osobnym commicie dyrektora.
const dozwolone=paczka=>wymagaj(paczka?.syntetyczne===true||paczka?.syntetyczne===false&&MIGRACJA_DOZWOLONA,422,'Migracja przyjmuje tylko źródło oznaczone jako syntetyczne')

export function plan(g,paczka){
  dozwolone(paczka)
  wymagaj(typeof paczka.zrodlo==='string'&&Array.isArray(paczka.rekordy)&&Array.isArray(paczka.pominiete)&&Array.isArray(paczka.decyzje))
  syntetyczne(paczka)
  const klucze=new Set()
  const kroki=[]
  for(const r of paczka.rekordy){
    sprawdzRekord(r)
    wymagaj(!klucze.has(r.klucz),422,'Powtórzony klucz źródła '+r.klucz)
    klucze.add(r.klucz)
    const odcisk=skrot(kanon(r)),stary=g.migracja(paczka.zrodlo,r.klucz)
    // Usunięte konto nie wraca ze starego źródła, także przez nowe rekordy, które je wymieniają.
    const usuniete=stary==='usuniete'||kontaRekordu(r).some(g.usuniete)
    kroki.push({...r,odcisk,stan:usuniete?'usuniety':stary===null?'nowy':stary===odcisk?'przeniesiony':'konflikt'})
  }
  kroki.sort((a,b)=>kolejnosc.indexOf(a.rodzaj)-kolejnosc.indexOf(b.rodzaj))
  const ile=stan=>kroki.filter(k=>k.stan===stan).length
  return {zrodlo:paczka.zrodlo,kroki,pominiete:paczka.pominiete,decyzje:paczka.decyzje,
    podsumowanie:{nowe:ile('nowy'),przeniesione:ile('przeniesiony'),konflikty:ile('konflikt'),pominiete:paczka.pominiete.length,
      ...(ile('usuniety')?{usuniete:ile('usuniety')}:{})}}
}

// G6: wcześniejsza migracja przenosiła flagę One na sześć zakresów. Korekta cofa nową wersją
// każdą wciąż obowiązującą zgodę z tekstem migracyjnym poza zakresami udokumentowanymi,
// odnotowuje decyzję i dopasowuje odcisk rekordu. Nie usuwa historii i niczego nie udziela.
export function korektaNadmiaru(g,paczka){
  dozwolone(paczka)
  let cofniete=0,rekordy=0
  g.razem(SYSTEM,()=>{
    for(const r of paczka.rekordy){
      if(r.rodzaj!=='zgoda'||r.tekst!==TEKST_ONE)continue
      const stary=g.migracja(paczka.zrodlo,r.klucz),odcisk=skrot(kanon(r))
      const dawny=skrot(kanon({...r,zakresy:[...ZAKRESY]}))
      if(stary!==dawny)continue
      const stan=g.zgody(SYSTEM,{org:r.org,zawodnik:r.zawodnik})
      for(const zakres of ZAKRESY.filter(z=>!r.zakresy.includes(z))){
        const z=stan.filter(x=>x.odbiorca===r.odbiorca&&x.zakres===zakres).at(-1)
        const k='k:'+skrot(paczka.zrodlo+'\n'+r.klucz+'\n'+zakres).slice(0,40)
        if(z?.stan==='udzielona'&&z.tekst===TEKST_ONE){
          g.skorygujZgode(SYSTEM,{org:r.org,zawodnik:r.zawodnik,odbiorca:r.odbiorca,zakres,tekst:TEKST_ONE,
            powod:'korekta migracji: zakres bez udokumentowanej podstawy'},k)
          cofniete++
        }
      }
      g.poprawMigracje(SYSTEM,{zrodlo:paczka.zrodlo,klucz:r.klucz,skrot:odcisk,powod:'zakresy ograniczone do udokumentowanych'},
        'kr:'+skrot(paczka.zrodlo+'\n'+r.klucz).slice(0,40))
      g.odnotujDecyzje(SYSTEM,{zrodlo:paczka.zrodlo,klucz:r.klucz+'/korekta',decyzja:'korekta',
        powod:'cofnięto zakresy przeniesione bez podstawy przez wcześniejszą migrację'},'kd:'+skrot(paczka.zrodlo+'\n'+r.klucz).slice(0,40))
      rekordy++
    }
  })
  return {rekordy,cofniete}
}

export function wykonaj(g,paczka){
  const korekta=korektaNadmiaru(g,paczka)
  const p=plan(g,paczka)
  wymagaj(p.podsumowanie.konflikty===0,409,'Źródło zmieniło przeniesione rekordy: '+
    p.kroki.filter(k=>k.stan==='konflikt').map(k=>k.klucz).join(', '))
  const przed=g.stan().nr
  g.razem(SYSTEM,()=>{
    for(const k of p.kroki){
      if(k.stan!=='nowy')continue
      const klucz='m:'+skrot(p.zrodlo+'\n'+k.klucz).slice(0,40)
      // Rekord obecny z innego źródła nie jest tworzony ponownie, tylko odnotowany.
      if(k.rodzaj==='konto'){
        if(!istnieje(()=>g.kontekst(k.id)))g.utworzKonto(SYSTEM,{id:k.id,nazwa:k.nazwa},klucz)
      }else if(k.rodzaj==='organizacja'){
        if(!istnieje(()=>g.organizacja(k.id)))g.utworzOrganizacje(SYSTEM,{id:k.id,nazwa:k.nazwa,wlasciciel:k.wlasciciel},klucz)
      }else if(k.rodzaj==='rola'){
        if(!g.kontekst(k.konto).role.some(r=>r.org===k.org&&r.rola===k.rola))g.nadajRole(SYSTEM,{org:k.org,konto:k.konto,rola:k.rola},klucz)
      }else if(k.rodzaj==='relacja'){
        g.polaczZTrenerem(SYSTEM,{org:k.org,zawodnik:k.zawodnik,trener:k.trener},klucz)
      }else{
        // Historyczna zgoda ze źródła. Zapis w imieniu zawodnika dopuszczamy tylko tutaj,
        // z tekstem wskazującym pochodzenie, i wyłącznie dla danych syntetycznych.
        g.przeniesZgode(SYSTEM,{org:k.org,zawodnik:k.zawodnik,odbiorca:k.odbiorca,zakresy:k.zakresy,tekst:k.tekst},klucz)
      }
      g.odnotujMigracje(SYSTEM,{zrodlo:p.zrodlo,klucz:k.klucz,skrot:k.odcisk},klucz+':m')
    }
    // Historia decyzji: każda zapisana raz. Zmiana treści decyzji pod tym samym kluczem to konflikt.
    for(const d of p.decyzje)g.odnotujDecyzje(SYSTEM,{zrodlo:p.zrodlo,klucz:d.klucz,decyzja:d.decyzja,powod:d.powod},
      'd:'+skrot(p.zrodlo+'\n'+d.klucz).slice(0,40))
  })
  const lancuch=g.sprawdz()
  wymagaj(lancuch.ok,500,'Łańcuch zdarzeń uszkodzony')
  return {...p.podsumowanie,zdarzenia:g.stan().nr-przed,skrot:lancuch.skrot,...(korekta.rekordy?{korekta}:{})}
}
function istnieje(fn){
  try{fn();return true}catch(e){if(e.kod===404)return false;throw e}
}

// Porównanie decyzji Genesis z regułą One: trener widzi zawodnika wtedy i tylko wtedy,
// gdy jest jego trenerem i zawodnik udzielił zgody.
export function porownajZOne(g,dane){
  const roznice=[]
  for(const o of dane.organizacje)for(const a of o.osoby)for(const k of dane.konta){
    const trener=k.role.some(r=>r.org===o.id&&r.rola==='trener')
    const one=trener&&a.trener===k.id&&a.zgoda===true
    const gen=g.moze({konto:k.id,org:o.id,rola:'trener',akcja:'podopieczny.czytaj',cel:a.id,zakres:'treningi'}).ok
    if(one!==gen)roznice.push({org:o.id,trener:k.id,zawodnik:a.id,one,genesis:gen})
  }
  return roznice
}
