// Dom: jedna wspólna organizacja dla osób, które korzystają z tego samego komputera. Każda dostaje w niej rolę zawodnika i własny dziennik.
// Trenerem zostaje się tylko tak: jedna osoba prosi, druga się zgadza. Relacja niczego jeszcze nie odsłania. Zgody daje zawodnik, osobno i kiedy chce.
// Wszystkie decyzje zapisuje Genesis. W pliku obok baz leżą wyłącznie nieodebrane prośby.
import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {SYSTEM} from '../genesis/genesis.mjs'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {BRAMKA_FIT} from '../genesis/most-fit.mjs'
export const DOM='dom',KOMPUTER='ten-komputer',WAZNOSC_PROSBY=14*86400000

export function dom(g,{katalog,zegar=Date.now,nazwa='BiegaMy w domu',fit='syntetyczny',pakiet=()=>{}}){
  const plik=join(katalog,'prosby.json')
  const czytaj=()=>{try{const l=JSON.parse(readFileSync(plik,'utf8'));return Array.isArray(l)?l.filter(p=>typeof p?.od==='string'&&typeof p.do==='string'&&p.czas+WAZNOSC_PROSBY>zegar()):[]}catch{return []}}
  const zapisz=l=>{writeFileSync(plik+'.nowy',JSON.stringify(l),{mode:0o600});renameSync(plik+'.nowy',plik)}
  // Pierwszy start. Ponowny niczego nie zmienia.
  // Właścicielem jest konto techniczne bez logowania. Żaden z domowników nie zarządza drugim ani nie blokuje mu usunięcia konta.
  let jest=true
  try{g.organizacja(DOM)}catch{jest=false}
  if(!g.spis(SYSTEM).konta.includes(KOMPUTER))g.utworzKonto(SYSTEM,{id:KOMPUTER,nazwa})
  if(!jest)g.utworzOrganizacje(SYSTEM,{id:DOM,nazwa,wlasciciel:KOMPUTER})
  if(!g.dopuszczenia(SYSTEM,DOM).some(d=>d.bramka===BRAMKA_FIT&&d.stan==='aktywne'))g.dopusc(SYSTEM,{org:DOM,bramka:BRAMKA_FIT,tryb:fit,powod:'zapis biegów z pliku w trybie prywatnym'})
  pakiet(DOM)
  const ludzie=()=>[...new Set(g.czlonkowie(SYSTEM,DOM).filter(c=>c.rola==='zawodnik').map(c=>c.konto))].map(konto=>({konto,nazwa:g.kontekst(konto).nazwa}))
  const maRole=(konto,rola)=>g.kontekst(konto).role.some(r=>r.org===DOM&&r.rola===rola)
  const trener=konto=>g.trenerzy(SYSTEM,{org:DOM,zawodnik:konto})[0]??null
  const osoba=konto=>ludzie().find(o=>o.konto===konto)
  return {
    org:DOM,
    przyjmijKonto(konto){if(!maRole(konto,'zawodnik'))g.nadajRole(SYSTEM,{org:DOM,konto,rola:'zawodnik'})},
    stan(konto){
      const t=trener(konto),l=czytaj()
      return {osoby:ludzie().filter(o=>o.konto!==konto),trener:t&&{konto:t,nazwa:g.kontekst(t).nazwa},
        prosisz:l.filter(p=>p.od===konto).map(p=>p.do),prosza:l.filter(p=>p.do===konto).map(p=>osoba(p.od)).filter(Boolean),
        prowadzisz:ludzie().filter(o=>trener(o.konto)===konto)}
    },
    popros(konto,kogo){
      wymagaj(kogo!==konto&&osoba(konto)&&osoba(kogo),404,'Nie ma takiej osoby')
      wymagaj(!trener(konto),409,'Masz już trenera')
      const l=czytaj().filter(p=>p.od!==konto)
      zapisz([...l,{od:konto,do:kogo,czas:zegar()}])
    },
    cofnijProsbe(konto){zapisz(czytaj().filter(p=>p.od!==konto))},
    odpowiedz(konto,od,tak){
      const l=czytaj()
      wymagaj(l.some(p=>p.od===od&&p.do===konto),404,'Tej prośby już nie ma')
      if(tak){
        wymagaj(!trener(od),409,'Ta osoba ma już trenera')
        if(!maRole(konto,'trener'))g.nadajRole(SYSTEM,{org:DOM,konto,rola:'trener'})
        g.polaczZTrenerem(SYSTEM,{org:DOM,zawodnik:od,trener:konto})
      }
      zapisz(l.filter(p=>p.od!==od))
    },
    // Rozstać się może każda strona. Zgody gasną od razu (Genesis).
    zakoncz(konto,druga){
      const zawodnik=trener(konto)===druga?konto:trener(druga)===konto?druga:null
      wymagaj(zawodnik,404,'Ta współpraca już się skończyła')
      g.rozlaczZTrenerem(konto,{org:DOM,zawodnik,trener:zawodnik===konto?druga:konto,powod:'decyzja w domu'})
    },
    usunSlady(konto){if(existsSync(plik))zapisz(czytaj().filter(p=>p.od!==konto&&p.do!==konto))}
  }
}
