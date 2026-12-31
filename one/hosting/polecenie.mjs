// Polecenia obsługi: node one/hosting/polecenie.mjs <polecenie> ...
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {skrotKodu,wydajKody} from '../genesis/uwierzytelnienie.mjs'
import {BRAMKA_FIT} from '../genesis/most-fit.mjs'
import {PLATFORMA,TRYBY,ZDROWIE} from '../genesis/zdarzenia.mjs'
import {MIEJSCA,trybFit} from './decyzje.mjs'
import {czytajRejestr,jestRejestr,oczyscKopie,odbudujRejestr,odtworz,plikiW,przedStartem,przeniesRejestr,spisKopii,sprawdzKopie,swiadekPrzyKopiach,uzgodnij,wKwarantannie,zrobKopie,zwolnij} from './kopie.mjs'
import {glowa,kluczKopii,napis,nowszy,zNapisu} from './usuniecia.mjs'
import {diagnostyka} from '../diagnostyka.mjs'
import {realpathSync} from 'node:fs'
import {basename} from 'node:path'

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
const naEkran=(teksty,fn)=>{try{return fn()}catch(e){throw Error(teksty[e.kod]??e.message)}}
// Numer konta One albo identyfikator osoby w BiegaMy.run.
function kontoOsoby(g,kto){
  const konto=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(kto)?g.kontoPodmiotu('biegamy',kto.toLowerCase()):kto
  if(!konto)throw Error('To konto BiegaMy.run nie ma profilu One')
  return konto
}
// Ze stanu usługi do paczki wchodzą wyłącznie te pola: słowa stanu, godziny i liczby.
async function stanUslugi(port){
  try{
    const s=await (await fetch('http://127.0.0.1:'+Number(port)+'/szczegoly',{signal:AbortSignal.timeout(5000)})).json()
    return {stan:s.stan,uwagi:s.uwagi,od:s.od,opoznienie:s.opoznienie,wolne:s.wolne,monitoring:s.monitoring,kopia:s.kopia,bledy:s.bledy}
  }catch{return {stan:'nie odpowiada'}}
}
const polecenia={
  // Paczka dla kogoś, kto naprawia. Działa także wtedy, gdy usługa nie odpowiada, bo czyta pliki dziennika błędów.
  diagnostyka:{uzycie:'<katalog dziennika błędów> <katalog na paczkę> [port nadzoru]',async fn(katalog,cel,port){
    const wydanie=basename(realpathSync(process.cwd()))
    return diagnostyka({katalog,wydanie}).zapiszPaczke(cel,{usluga:port?await stanUslugi(port):null})
  }},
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
    const w=odtworz({kopia,cel,rejestr,dowod,kwarantanna:!dowod,klucz,swiadek:swiadekPrzyKopiach(kopie)})
    if(rejestr!==tutejszy)przeniesRejestr(skad,kopie,{klucz})
    return w
  }},
  zwolnij:{uzycie:'<bazy w kwarantannie> <kopie> <świadek|bez-swiadka> [oświadczenie]',fn:(bazy,kopie,swiadek,oswiadczenie)=>zwolnij({katalog:bazy,kopie,klucz,dowod:swiadekZ(swiadek),oswiadczenie})},
  // Serwer nie wstał, bo świadek decyzji zaginął albo nie zgadza się z bazami. Tylko wtedy, gdy ktoś wie, że to są bieżące bazy.
  uzgodnij:{uzycie:'<bazy> <kopie> <oświadczenie>',fn:(bazy,kopie,oswiadczenie)=>uzgodnij({katalog:bazy,kopie,oswiadczenie})},
  swiadek:{uzycie:'<kopie>',fn:kopie=>napis(glowa(czytajRejestr(kopie,{klucz})))},
  'odbuduj-rejestr':{uzycie:'<bazy> <kopie> <świadek|bez-swiadka> [oświadczenie]',fn:(bazy,kopie,swiadek,oswiadczenie)=>napis(odbudujRejestr({katalog:bazy,kopie,klucz,dowod:swiadekZ(swiadek),oswiadczenie}))},
  oczysc:{uzycie:'<kopie>',fn:kopie=>oczyscKopie({cel:kopie,klucz,rejestr:czytajRejestr(kopie,{klucz})})},
  // Wniosek o usunięcie złożony poza One albo konto usunięte w BiegaMy.run. Działa przy pracującym serwerze:
  // dostęp znika od razu, pozostałe dane najpóźniej po minucie, a kopie zapasowe zaraz potem.
  // Kto usunął już konto w BiegaMy.run, nie zaloguje się do One. Wtedy zamiast numeru One wystarcza jego identyfikator stamtąd.
  usun:{uzycie:'<bazy> <numer konta|identyfikator z BiegaMy.run> <decyzja-operatora|konto-macierzyste>',fn:(bazy,kto,powod)=>zGenesis(bazy,g=>{
    const konto=kontoOsoby(g,kto)
    const przeszkody=g.przeszkodyUsuniecia(SYSTEM,{konto})
    if(przeszkody.length)throw Error('Najpierw: '+przeszkody.map(p=>p.powod+(p.org?' ('+p.org+')':'')).join(', '))
    return g.usunKonto(SYSTEM,{konto,powod})
  })},
  // Osoba napisała, że cofa zgodę na jeden rodzaj danych o zdrowiu, bo nie może się zalogować. Skutek jest ten sam co na jej ekranie.
  // Zgody nikt za nią nie udzieli.
  'cofnij-zgode':{uzycie:'<bazy> <numer konta|identyfikator z BiegaMy.run> <'+ZDROWIE.join('|')+'>',fn:(bazy,kto,kategoria)=>zGenesis(bazy,g=>{
    if(!ZDROWIE.includes(kategoria))throw Error('Podaj rodzaj danych: '+ZDROWIE.join(', '))
    return naEkran({404:'Nie ma takiego konta',409:'Ta zgoda jest już cofnięta'},()=>g.cofnijZdrowie(SYSTEM,{konto:kontoOsoby(g,kto),kategoria,powod:'wniosek-osoby'}))
  })},
  // Zawieszenie zamyka dostęp od razu i niczego nie usuwa. Przywrócenie oddaje konto z całą historią.
  zawies:{uzycie:'<bazy> <numer konta> <powód>',fn:(bazy,id,powod)=>zGenesis(bazy,g=>naEkran({409:'Nie ma takiego aktywnego konta'},()=>g.zawiesKonto(SYSTEM,{id,powod})))},
  przywroc:{uzycie:'<bazy> <numer konta>',fn:(bazy,id)=>zGenesis(bazy,g=>naEkran({409:'Nie ma takiego zawieszonego konta'},()=>g.przywrocKonto(SYSTEM,{id})))},
  // Drugi operator to świadoma decyzja, dlatego wymaga dodatkowego słowa.
  operator:{uzycie:'<bazy> <numer konta> [kolejny]',fn:(bazy,konto,kolejny)=>zGenesis(bazy,g=>{
    if(kolejny!=='kolejny'&&g.czlonkowie(SYSTEM,PLATFORMA).some(c=>c.rola==='operator'))throw Error('Operator już jest. Następnego wyznaczysz, dopisując na końcu słowo: kolejny')
    return naEkran({404:'Nie ma takiego aktywnego konta',409:'Ta osoba jest już operatorem'},()=>g.nadajRole(SYSTEM,{org:PLATFORMA,konto,rola:'operator'}))
  })},
  // Kto jest na tym serwerze i komu wolno zatwierdzać biegi z pliku. Bez nazwisk.
  organizacje:{uzycie:'<bazy>',fn:bazy=>zGenesis(bazy,g=>g.spis(SYSTEM).organizacje.map(id=>g.organizacja(id)).filter(o=>o.stan==='aktywna').map(({id,nazwa})=>({id,nazwa,
    osoby:new Set(g.czlonkowie(SYSTEM,id).map(c=>c.konto)).size,fit:g.dopuszczenia(SYSTEM,id).find(d=>d.bramka===BRAMKA_FIT&&d.stan==='aktywne')?.tryb??null})))},
  // Same liczby, dla listy gotowości. zgloszenia: ile osób w tej samej organizacji może rozpatrzyć zgłoszenie, bo odwołanie ocenia ktoś inny.
  ludzie:{uzycie:'<bazy>',fn:bazy=>zGenesis(bazy,g=>{
    const org=g.spis(SYSTEM).organizacje.filter(id=>g.organizacja(id).stan==='aktywna')
    return {operatorzy:g.czlonkowie(SYSTEM,PLATFORMA).filter(c=>c.rola==='operator').length,organizacje:org.length,
      zgloszenia:Math.max(0,...org.map(id=>g.moderatorzy(SYSTEM,id).filter(m=>m.zakres==='wszystko').length)),...g.wstepy(SYSTEM)}
  })},
  // Decyzja operatora: zawodnicy tej jednej organizacji mogą zatwierdzać biegi z pliku. Działa od razu, przy pracującym serwerze.
  'dopusc-fit':{uzycie:'<bazy> <test|beta> <organizacja> <powód>',fn(bazy,srodowisko,org,powod){
    if(!['test','beta'].includes(srodowisko))throw Error('Podaj środowisko: test albo beta')
    const tryb=trybFit(srodowisko)
    if(!TRYBY.includes(tryb))throw Error('W Becie biegi są prawdziwe. Zatwierdzanie prawdziwych plików wymaga osobnej decyzji dyrektora (KANDYDAT-BETA.md).')
    return zGenesis(bazy,g=>g.dopusc(SYSTEM,{org,bramka:BRAMKA_FIT,tryb,powod}))
  }},
  'cofnij-fit':{uzycie:'<bazy> <organizacja> <powód>',fn:(bazy,org,powod)=>zGenesis(bazy,g=>naEkran({409:'Ta organizacja nie jest dopuszczona'},()=>g.cofnijDopuszczenie(SYSTEM,{org,bramka:BRAMKA_FIT,powod})))},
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
}else try{console.log(JSON.stringify(await p.fn(...argumenty)))}catch(e){console.error(e.message);process.exitCode=1}
