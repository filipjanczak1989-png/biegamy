// Polecenia obsługi: node one/hosting/polecenie.mjs <polecenie> ...
import {copyFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {PLATFORMA} from '../genesis/zdarzenia.mjs'
import {czytajRejestr,jestRejestr,oczyscKopie,odbudujRejestr,odtworz,plikiW,spisKopii,sprawdzKopie,wKwarantannie,zapiszRejestr,zrobKopie,zwolnij} from './kopie.mjs'
import {glowa,kluczKopii,napis,zNapisu} from './usuniecia.mjs'

// Klucz podpisu kopii przychodzi ze środowiska. Bez niego: laboratorium.
const klucz=process.env.BIEGAMY_ONE_KLUCZ_KOPII?kluczKopii(process.env.BIEGAMY_ONE_KLUCZ_KOPII):null
// Świadek to napis "17:skrót" z trzeciego miejsca. Każda inna wartość jest decyzją człowieka.
function swiadekZ(tekst){
  const dowod=zNapisu(tekst)
  if(!dowod&&tekst!=='bez-swiadka')throw Error('Podaj świadka w postaci liczba:skrót albo słowo bez-swiadka')
  return dowod
}
// Baz w kwarantannie nie otwiera żadne polecenie oprócz zwolnienia.
function otwarte(bazy){
  const k=wKwarantannie(bazy)
  if(k)throw Error('Bazy są w kwarantannie: '+k.powod)
  return plikiW(bazy)
}
const polecenia={
  spis:{uzycie:'<kopie>',fn:kopie=>spisKopii(kopie).map(k=>({nazwa:k.nazwa,...(({ok,powod})=>({ok,powod}))(sprawdzKopie(k.katalog,{klucz}))}))},
  sprawdz:{uzycie:'<katalog kopii>',fn(kopia){const {ok,powod,manifest}=sprawdzKopie(kopia,{klucz});if(!ok)process.exitCode=1;return {ok,powod,czas:manifest?.czas,commit:manifest?.commit}}},
  // Bez działającego serwera. Na żywo kopię robi sam serwer.
  kopia:{uzycie:'<bazy> <kopie> [commit]',fn:(bazy,kopie,commit)=>zrobKopie({pliki:otwarte(bazy),cel:kopie,commit,powod:'reczna',klucz}).nazwa},
  // Rejestr czytamy z podanego katalogu (na przykład pobranego z drugiej lokalizacji) i przenosimy obok kopii tego serwera.
  // Bez świadka bazy trafiają do kwarantanny i usługa ich nie otworzy.
  odtworz:{uzycie:'<katalog kopii> <pusty katalog baz> <katalog z rejestrem> <kopie tego serwera> <świadek|bez-swiadka>',fn(kopia,cel,skad,kopie,swiadek){
    const dowod=swiadekZ(swiadek)
    if(jestRejestr(kopie)&&napis(glowa(czytajRejestr(kopie,{klucz})))!==napis(glowa(czytajRejestr(skad,{klucz}))))throw Error('Obok kopii tego serwera leży już inny rejestr usunięć. Wskaż pusty katalog kopii.')
    const w=odtworz({kopia,cel,rejestr:czytajRejestr(skad,{klucz}),dowod,kwarantanna:!dowod,klucz})
    if(!jestRejestr(kopie)){mkdirSync(kopie,{recursive:true,mode:0o700});copyFileSync(join(skad,'usuniecia.json'),join(kopie,'usuniecia.json'))}
    return w
  }},
  zwolnij:{uzycie:'<bazy w kwarantannie> <kopie> <świadek|bez-swiadka> [oświadczenie]',fn:(bazy,kopie,swiadek,oswiadczenie)=>zwolnij({katalog:bazy,kopie,klucz,dowod:swiadekZ(swiadek),oswiadczenie})},
  swiadek:{uzycie:'<kopie>',fn:kopie=>napis(glowa(czytajRejestr(kopie,{klucz})))},
  'odbuduj-rejestr':{uzycie:'<bazy> <kopie> <świadek|bez-swiadka> [oświadczenie]',fn:(bazy,kopie,swiadek,oswiadczenie)=>napis(odbudujRejestr({katalog:bazy,kopie,klucz,dowod:swiadekZ(swiadek),oswiadczenie}))},
  oczysc:{uzycie:'<kopie>',fn:kopie=>oczyscKopie({cel:kopie,klucz,rejestr:czytajRejestr(kopie,{klucz})})},
  // Wniosek o usunięcie złożony poza One albo konto usunięte w BiegaMy.run. Działa przy pracującym serwerze:
  // dostęp znika od razu, pozostałe dane najpóźniej po minucie, a kopie zapasowe zaraz potem.
  usun:{uzycie:'<bazy> <numer konta> <decyzja-operatora|konto-macierzyste>',fn(bazy,konto,powod){
    const g=genesis(otwarte(bazy).genesis)
    try{
      const przeszkody=g.przeszkodyUsuniecia(SYSTEM,{konto})
      if(przeszkody.length)throw Error('Najpierw: '+przeszkody.map(p=>p.powod+(p.org?' ('+p.org+')':'')).join(', '))
      return g.usunKonto(SYSTEM,{konto,powod})
    }finally{g.zamknij()}
  }},
  // Pierwszy operator platformy. Następnych wyznacza już istniejący operator.
  operator:{uzycie:'<bazy> <numer konta>',fn(bazy,konto){
    const g=genesis(otwarte(bazy).genesis)
    try{
      if(g.czlonkowie(SYSTEM,PLATFORMA).some(c=>c.rola==='operator'))throw Error('Operator już jest. Kolejnego wyznacza on sam.')
      return g.nadajRole(SYSTEM,{org:PLATFORMA,konto,rola:'operator'})
    }finally{g.zamknij()}
  }}
}
const [nazwa,...argumenty]=process.argv.slice(2),p=Object.hasOwn(polecenia,nazwa??'')?polecenia[nazwa]:null
if(!p||argumenty.length<(p.uzycie.replace(/\[.*?\]/g,'').match(/</g)??[]).length){
  console.error('Użycie:\n'+Object.entries(polecenia).map(([n,x])=>'  '+n+' '+x.uzycie).join('\n'))
  process.exitCode=2
}else try{console.log(JSON.stringify(p.fn(...argumenty)))}catch(e){console.error(e.message);process.exitCode=1}
