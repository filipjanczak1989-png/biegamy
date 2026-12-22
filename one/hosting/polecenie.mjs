// Polecenia obsługi: node one/hosting/polecenie.mjs <polecenie> ...
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {PLATFORMA} from '../genesis/zdarzenia.mjs'
import {czytajRejestr,oczyscKopie,odtworz,plikiW,spisKopii,sprawdzKopie,zrobKopie} from './kopie.mjs'

const polecenia={
  spis:{uzycie:'<kopie>',fn:kopie=>spisKopii(kopie).map(k=>({nazwa:k.nazwa,...(({ok,powod})=>({ok,powod}))(sprawdzKopie(k.katalog))}))},
  sprawdz:{uzycie:'<katalog kopii>',fn(kopia){const {ok,powod,manifest}=sprawdzKopie(kopia);if(!ok)process.exitCode=1;return {ok,powod,czas:manifest?.czas,commit:manifest?.commit}}},
  // Bez działającego serwera. Na żywo kopię robi sam serwer.
  kopia:{uzycie:'<bazy> <kopie> [commit]',fn:(bazy,kopie,commit)=>zrobKopie({pliki:plikiW(bazy),cel:kopie,commit,powod:'reczna'}).nazwa},
  odtworz:{uzycie:'<katalog kopii> <pusty katalog baz> <kopie z rejestrem>',fn:(kopia,cel,kopie)=>odtworz({kopia,cel,rejestr:czytajRejestr(kopie)})},
  oczysc:{uzycie:'<kopie>',fn:kopie=>oczyscKopie({cel:kopie,konta:czytajRejestr(kopie).map(u=>u.konto)})},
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
