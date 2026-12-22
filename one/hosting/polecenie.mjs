// Polecenia obsługi: node one/hosting/polecenie.mjs <polecenie> ...
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {skrotKodu,wydajKody} from '../genesis/uwierzytelnienie.mjs'
import {PLATFORMA} from '../genesis/zdarzenia.mjs'
import {MIEJSCA} from './decyzje.mjs'
import {czytajRejestr,jestRejestr,oczyscKopie,odbudujRejestr,odtworz,plikiW,przedStartem,przeniesRejestr,spisKopii,sprawdzKopie,wKwarantannie,zrobKopie,zwolnij} from './kopie.mjs'
import {glowa,kluczKopii,napis,nowszy,zNapisu} from './usuniecia.mjs'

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
const zGenesis=(bazy,fn)=>{const g=genesis(otwarte(bazy).genesis);try{return fn(g)}finally{g.zamknij()}}
const polecenia={
  spis:{uzycie:'<kopie>',fn:kopie=>spisKopii(kopie).map(k=>({nazwa:k.nazwa,...(({ok,powod})=>({ok,powod}))(sprawdzKopie(k.katalog,{klucz}))}))},
  sprawdz:{uzycie:'<katalog kopii>',fn(kopia){const {ok,powod,manifest}=sprawdzKopie(kopia,{klucz});if(!ok)process.exitCode=1;return {ok,powod,czas:manifest?.czas,commit:manifest?.commit}}},
  // Bez działającego serwera. Na żywo kopię robi sam serwer.
  kopia:{uzycie:'<bazy> <kopie> [commit]',fn:(bazy,kopie,commit)=>zrobKopie({pliki:otwarte(bazy),cel:kopie,commit,powod:'reczna',klucz}).nazwa},
  // Zanim druga lokalizacja zobaczy ten serwer po raz pierwszy: zakłada rejestr usunięć, o ile w bazach nie ma jeszcze nikogo.
  przygotuj:{uzycie:'<bazy> <kopie>',fn:(bazy,kopie)=>({ponowioneUsuniecia:przedStartem({katalog:bazy,kopie,klucz}),swiadek:napis(glowa(czytajRejestr(kopie,{klucz})))})},
  // Rejestr czytamy z podanego katalogu (na przykład pobranego z drugiej lokalizacji). Jeżeli zawiera wszystko, co wie ten serwer,
  // zastępuje tutejszy. Bez świadka bazy trafiają do kwarantanny i usługa ich nie otworzy.
  odtworz:{uzycie:'<katalog kopii> <pusty katalog baz> <katalog z rejestrem> <kopie tego serwera> <świadek|bez-swiadka>',fn(kopia,cel,skad,kopie,swiadek){
    const dowod=swiadekZ(swiadek),pobrany=czytajRejestr(skad,{klucz}),tutejszy=jestRejestr(kopie)?czytajRejestr(kopie,{klucz}):null
    const rejestr=tutejszy?nowszy(tutejszy,pobrany):pobrany
    if(!rejestr)throw Error('Obok kopii tego serwera leży rejestr usunięć, który wyklucza się z podanym. Wskaż pusty katalog kopii.')
    const w=odtworz({kopia,cel,rejestr,dowod,kwarantanna:!dowod,klucz})
    if(rejestr!==tutejszy)przeniesRejestr(skad,kopie,{klucz})
    return w
  }},
  zwolnij:{uzycie:'<bazy w kwarantannie> <kopie> <świadek|bez-swiadka> [oświadczenie]',fn:(bazy,kopie,swiadek,oswiadczenie)=>zwolnij({katalog:bazy,kopie,klucz,dowod:swiadekZ(swiadek),oswiadczenie})},
  swiadek:{uzycie:'<kopie>',fn:kopie=>napis(glowa(czytajRejestr(kopie,{klucz})))},
  'odbuduj-rejestr':{uzycie:'<bazy> <kopie> <świadek|bez-swiadka> [oświadczenie]',fn:(bazy,kopie,swiadek,oswiadczenie)=>napis(odbudujRejestr({katalog:bazy,kopie,klucz,dowod:swiadekZ(swiadek),oswiadczenie}))},
  oczysc:{uzycie:'<kopie>',fn:kopie=>oczyscKopie({cel:kopie,klucz,rejestr:czytajRejestr(kopie,{klucz})})},
  // Wniosek o usunięcie złożony poza One albo konto usunięte w BiegaMy.run. Działa przy pracującym serwerze:
  // dostęp znika od razu, pozostałe dane najpóźniej po minucie, a kopie zapasowe zaraz potem.
  // Kto usunął już konto w BiegaMy.run, nie zaloguje się do One. Wtedy zamiast numeru One wystarcza jego identyfikator stamtąd.
  usun:{uzycie:'<bazy> <numer konta|identyfikator z BiegaMy.run> <decyzja-operatora|konto-macierzyste>',fn:(bazy,kto,powod)=>zGenesis(bazy,g=>{
    const konto=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(kto)?g.kontoPodmiotu('biegamy',kto.toLowerCase()):kto
    if(!konto)throw Error('To konto BiegaMy.run nie ma profilu One')
    const przeszkody=g.przeszkodyUsuniecia(SYSTEM,{konto})
    if(przeszkody.length)throw Error('Najpierw: '+przeszkody.map(p=>p.powod+(p.org?' ('+p.org+')':'')).join(', '))
    return g.usunKonto(SYSTEM,{konto,powod})
  })},
  // Pierwszy operator platformy. Następnych wyznacza już istniejący operator.
  operator:{uzycie:'<bazy> <numer konta>',fn:(bazy,konto)=>zGenesis(bazy,g=>{
    if(g.czlonkowie(SYSTEM,PLATFORMA).some(c=>c.rola==='operator'))throw Error('Operator już jest. Kolejnego wyznacza on sam.')
    return g.nadajRole(SYSTEM,{org:PLATFORMA,konto,rola:'operator'})
  })},
  // Zamknięta Beta. Kody widać tylko tutaj, raz. Działa przy pracującym serwerze.
  zapros:{uzycie:'<bazy> <ile> [miejsca]',fn:(bazy,ile,miejsca=MIEJSCA)=>zGenesis(bazy,g=>{
    if(!/^[1-9]\d?$/.test(ile))throw Error('Podaj, ile zaproszeń: od 1 do 99')
    const {zajete,czekaja}=g.wstepy(SYSTEM),wolne=Math.min(Number(miejsca),MIEJSCA)-zajete-czekaja
    if(!(Number(ile)<=wolne))throw Error('Wolnych miejsc: '+Math.max(0,wolne||0)+'. Zajęte: '+zajete+', zaproszenia w drodze: '+czekaja)
    return {kody:wydajKody(g,Number(ile),Math.min(Number(miejsca),MIEJSCA)),...g.wstepy(SYSTEM)}
  })},
  zaproszenia:{uzycie:'<bazy>',fn:bazy=>zGenesis(bazy,g=>g.wstepy(SYSTEM))},
  'cofnij-zaproszenie':{uzycie:'<bazy> <kod>',fn:(bazy,kod)=>zGenesis(bazy,g=>g.cofnijWstep(SYSTEM,{skrot:skrotKodu(kod)}))}
}
const [nazwa,...argumenty]=process.argv.slice(2),p=Object.hasOwn(polecenia,nazwa??'')?polecenia[nazwa]:null
if(!p||argumenty.length<(p.uzycie.replace(/\[.*?\]/g,'').match(/</g)??[]).length){
  console.error('Użycie:\n'+Object.entries(polecenia).map(([n,x])=>'  '+n+' '+x.uzycie).join('\n'))
  process.exitCode=2
}else try{console.log(JSON.stringify(p.fn(...argumenty)))}catch(e){console.error(e.message);process.exitCode=1}
