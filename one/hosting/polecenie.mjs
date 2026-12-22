// Polecenia obsługi: node one/hosting/polecenie.mjs <polecenie> ...
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {PLATFORMA} from '../genesis/zdarzenia.mjs'
import {czytajRejestr,jestRejestr,oczyscKopie,odbudujRejestr,odtworz,plikiW,spisKopii,sprawdzKopie,zapiszRejestr,zrobKopie,zwolnij} from './kopie.mjs'
import {glowa,kluczKopii,napis,zNapisu} from './usuniecia.mjs'

// Klucz podpisu kopii przychodzi ze środowiska (na serwerze ustawia je polecenie biegamy-one). Bez niego: laboratorium.
const klucz=process.env.BIEGAMY_ONE_KLUCZ_KOPII?kluczKopii(process.env.BIEGAMY_ONE_KLUCZ_KOPII):null
// Świadek to napis "17:skrót". Każda inna wartość jest decyzją człowieka i musi mieć uzasadnienie.
function podstawa(swiadek,tresc,pole){
  const dowod=zNapisu(swiadek)
  if(!dowod&&swiadek!=='bez-swiadka')throw Error('Podaj świadka w postaci liczba:skrót albo słowo bez-swiadka i uzasadnienie')
  return dowod?{dowod}:{[pole]:tresc??''}
}
const polecenia={
  spis:{uzycie:'<kopie>',fn:kopie=>spisKopii(kopie).map(k=>({nazwa:k.nazwa,...(({ok,powod})=>({ok,powod}))(sprawdzKopie(k.katalog,{klucz}))}))},
  sprawdz:{uzycie:'<katalog kopii>',fn(kopia){const {ok,powod,manifest}=sprawdzKopie(kopia,{klucz});if(!ok)process.exitCode=1;return {ok,powod,czas:manifest?.czas,commit:manifest?.commit}}},
  // Bez działającego serwera. Na żywo kopię robi sam serwer.
  kopia:{uzycie:'<bazy> <kopie> [commit]',fn:(bazy,kopie,commit)=>zrobKopie({pliki:plikiW(bazy),cel:kopie,commit,powod:'reczna',klucz}).nazwa},
  // Rejestr czytamy z podanego katalogu (na przykład pobranego z drugiej lokalizacji) i zapisujemy obok kopii tego serwera.
  // Bez świadka bazy trafiają do kwarantanny i usługa ich nie otworzy.
  odtworz:{uzycie:'<katalog kopii> <pusty katalog baz> <katalog z rejestrem> <kopie tego serwera> <świadek|bez-swiadka> [powód]',fn(kopia,cel,skad,kopie,swiadek,powod){
    const p=podstawa(swiadek,powod,'bezDowodu'),rejestr=jestRejestr(skad)||p.dowod?czytajRejestr(skad,{klucz}):[]
    const w=odtworz({kopia,cel,rejestr,klucz,...p})
    zapiszRejestr(kopie,rejestr,{klucz})
    return w
  }},
  zwolnij:{uzycie:'<bazy w kwarantannie> <kopie> <świadek|bez-swiadka> [oświadczenie]',fn:(bazy,kopie,swiadek,tresc)=>zwolnij({katalog:bazy,kopie,klucz,...podstawa(swiadek,tresc,'oswiadczenie')})},
  swiadek:{uzycie:'<kopie>',fn:kopie=>napis(glowa(czytajRejestr(kopie,{klucz})))},
  'odbuduj-rejestr':{uzycie:'<bazy> <kopie> <świadek|bez-swiadka> [oświadczenie]',fn:(bazy,kopie,swiadek,tresc)=>napis(odbudujRejestr({katalog:bazy,kopie,klucz,...podstawa(swiadek,tresc,'oswiadczenie')}))},
  oczysc:{uzycie:'<kopie>',fn:kopie=>oczyscKopie({cel:kopie,klucz,konta:czytajRejestr(kopie,{klucz}).map(u=>u.konto)})},
  // Wniosek o usunięcie złożony poza One albo konto usunięte w BiegaMy.run. Działa przy pracującym serwerze:
  // dostęp znika od razu, pozostałe dane najpóźniej po minucie, a kopie zapasowe zaraz potem.
  usun:{uzycie:'<bazy> <numer konta> <decyzja-operatora|konto-macierzyste>',fn(bazy,konto,powod){
    const g=genesis(plikiW(bazy).genesis)
    try{
      const przeszkody=g.przeszkodyUsuniecia(SYSTEM,{konto})
      if(przeszkody.length)throw Error('Najpierw: '+przeszkody.map(p=>p.powod+(p.org?' ('+p.org+')':'')).join(', '))
      return g.usunKonto(SYSTEM,{konto,powod})
    }finally{g.zamknij()}
  }},
  // Pierwszy operator platformy. Następnych wyznacza już istniejący operator.
  operator:{uzycie:'<bazy> <numer konta>',fn(bazy,konto){
    const g=genesis(plikiW(bazy).genesis)
    try{
      if(g.czlonkowie(SYSTEM,PLATFORMA).some(c=>c.rola==='operator'))throw Error('Operator już jest. Kolejnego wyznacza on sam.')
      return g.nadajRole(SYSTEM,{org:PLATFORMA,konto,rola:'operator'})
    }finally{g.zamknij()}
  }}
}
const [nazwa,...argumenty]=process.argv.slice(2),p=Object.hasOwn(polecenia,nazwa??'')?polecenia[nazwa]:null
if(!p||argumenty.length<(p.uzycie.match(/</g)??[]).length){
  console.error('Użycie:\n'+Object.entries(polecenia).map(([n,x])=>'  '+n+' '+x.uzycie).join('\n'))
  process.exitCode=2
}else try{console.log(JSON.stringify(p.fn(...argumenty)))}catch(e){console.error(e.message);process.exitCode=1}
