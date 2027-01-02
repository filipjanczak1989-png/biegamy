import {execFile} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,mkdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {dopuszczenia} from '../moduly.mjs'
import {diagnostyka} from '../diagnostyka.mjs'
import {publiczne} from '../publiczne.mjs'
import {serwer} from '../serwer.mjs'
import {klub} from '../klub.mjs'
import {decyzjaImportu} from '../genesis/most-fit.mjs'
import {archiwum} from '../archiwum.mjs'
import {seriaSQLite} from '../seria-sqlite.mjs'
import {dane} from '../dane.mjs'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {blad,wymagaj} from '../genesis/zdarzenia.mjs'
import {sesje,wydajKody} from '../genesis/uwierzytelnienie.mjs'
import {dostawcaBiegaMy,pobieranieKluczy,pytanieWydawcy,zrodloKluczy} from '../genesis/dostawca-biegamy.mjs'
import {biegZTelefonu} from '../convergence/bieg-z-telefonu.mjs'
import {tozsamosc} from '../convergence/tozsamosc.mjs'
import {przydzialProfili} from '../convergence/profile.mjs'
import {wygaszanie} from '../convergence/wygaszanie.mjs'
import {pakietyOrganizacji} from '../convergence/pakiety.mjs'
import {daneOsobowe} from '../convergence/dane-osobowe.mjs'
import {dokumenty as dokumentyOne} from '../convergence/dokumenty.mjs'
import {odlozOdwolanie,zegarekIntervals} from '../convergence/intervals.mjs'
import {odcisk} from './usuniecia.mjs'
import {zachowajPrzyUsunieciu} from '../heritage/akcje.mjs'
import {oczyscKopie,czytajRejestr,plikiW,posprzataj,przedStartem,spisKopii,sprawdzKopie,swiadekPrzyKopiach,trzebaOczyscic,zapisanoRejestr,zapiszRejestr,zrobKopie} from './kopie.mjs'
import {zalozKlucz} from '../alpha/mobile/klucz.mjs'
import {dom} from '../prywatne/dom.mjs'
import {BETA_DOZWOLONA,MIEJSCA,PRODUKCJA,trybFit} from './decyzje.mjs'
import {biezacyRozruch,potwierdzonyStart,stanLustra} from './lustro.mjs'
import {kluczKopii as odczytajKlucz} from './usuniecia.mjs'
import {nadzor} from './nadzor.mjs'

// Gospodarz One poza laboratorium: tryb docelowy, bez person próbnych, kodów operatora i dostawcy testowego.
//   proba  wyłącznie wydawca na tym komputerze
//   test   pusty projekt testowy BiegaMy One z osobami syntetycznymi. Projektu produkcyjnego nie przyjmie.
//   prywatny  dwie osoby na jednym komputerze, z hasłami (one/prywatne). Wydawca na tym komputerze, bez zmyślonych danych. Nie łączy się z niczym.
//   beta   zamknięty w kodzie, nie w konfiguracji: jego otwarcie wymaga osobnej zgody dyrektora i osobnego commita
// Rejestracja bez zaproszenia istnieje wyłącznie w trybie proba.
export {BETA_DOZWOLONA}
const H=3600000
// kluczKopii: podpis kopii i rejestru usunięć (64 znaki szesnastkowe). lustro: plik stanu drugiej lokalizacji. Oba są obowiązkowe poza laboratorium.
// beta: nazwa środowiska na ekranach. Poza próbą nie ma zmyślonych biegów ani słów o danych testowych.
// offline: strona zapasowa bez internetu (convergence/PWA.md). false wyłącza ją i sprząta telefony, które już ją mają.
// wylaczone: moduły niezależne, których ten serwer nie pokazuje, na przykład ["world"] (one/moduly.mjs).
// poTerminieOchrony: „wraca” albo „potwierdz”, co po 30 dniach od zgłoszenia zdrowotnego (ochrona/straz.mjs).
// przedZgoda i niepewnyPomiar: dwie zasady, które czekają na decyzję Dyrektora (klub.mjs). Bez podania działają jak dotąd.
// wieslaw: opcjonalny pomocnik. Bez tego pola go nie ma, a One jest kompletne (INDEPENDENT ONE).
// domena i strona: strony bez konta (one/tresci/TRESCI.md). strona.tresc to katalog z treścią poza wydaniem, strona.indeksuj wpuszcza wyszukiwarki, a to wolno tylko Becie.
// dziennikBledow: katalog dziennika błędów (DIAGNOSTYKA.md). Leży obok kopii zapasowych, a nie w nich, więc nie wchodzi do kopii ani do drugiej lokalizacji, a powrót do poprzedniego wydania go nie rusza.
// akcjeOsoby: port organizatora wydarzeń, który przed usunięciem konta zachowuje jego wkład. Tylko próba, bo trwałego rejestru uczestników jeszcze nie ma (moduly.mjs).
// Regulamin, politykę i zgody na dane o zdrowiu widać wszędzie poza trybem proba. Tam włącza je zDokumentami, a wyłączyć ich nie da się niczym.
export async function gospodarz({tryb,akcjeOsoby=null,beta=tryb==='proba'?null:tryb==='beta'?'Zamknięta Beta':tryb==='prywatny'?'Na tym komputerze':'Środowisko testowe',fit=trybFit(tryb),katalog,kopie,kluczKopii=null,lustro=null,rozruch=null,port=0,zdrowie=0,logowanie,miejsca=['proba','prywatny'].includes(tryb)?null:MIEJSCA,zegarek=null,zDokumentami=false,offline=true,wylaczone=[],wieslaw=false,poTerminieOchrony='wraca',przedZgoda,niepewnyPomiar,domena=null,strona={},dziennikBledow=join(dirname(kopie),'diagnostyka'),commit='nieznany',coKopia=6*H,progi,zegar=Date.now,pisz=x=>console.log(JSON.stringify(x))}){
  wymagaj(['proba','test','beta','prywatny'].includes(tryb),503,'Nieznany tryb')
  wymagaj(tryb==='proba'||beta,503,'Zmyślone biegi istnieją tylko w trybie proba')
  // Literówka w wyłączniku modułu zatrzymuje start, zanim otworzą się bazy.
  dopuszczenia(wylaczone)
  wymagaj(typeof wieslaw==='boolean',503,'Pole wieslaw to true albo false')
  wymagaj(strona.indeksuj!==true||tryb==='beta',503,'Wyszukiwarki wolno wpuścić tylko do Bety')
  wymagaj(tryb!=='beta'||BETA_DOZWOLONA,503,'Tryb beta czeka na zgodę dyrektora')
  // naKomputerze: wydawca logowania stoi na tym samym komputerze i nikt z zewnątrz tu nie wchodzi.
  const prywatny=tryb==='prywatny',laboratorium=tryb==='proba'||prywatny,log=(co,dodatek={})=>pisz({czas:new Date(zegar()).toISOString(),co,...dodatek})
  wymagaj(tryb!=='test'||!String(logowanie?.wydawca).toLowerCase().includes(PRODUKCJA),503,'Środowisko testowe nie łączy się z produkcyjnym projektem BiegaMy.run')
  wymagaj(laboratorium||kluczKopii&&lustro,503,'Poza laboratorium potrzebny jest klucz kopii i druga lokalizacja ze świadkiem usunięć')
  wymagaj(laboratorium||Number.isSafeInteger(miejsca)&&miejsca>0&&miejsca<=MIEJSCA,503,'Zamknięta Beta ma od 1 do '+MIEJSCA+' miejsc')
  const bledy=diagnostyka({katalog:dziennikBledow,wydanie:commit,zegar,pisz:log})
  const dokumenty=prywatny?dokumentyOne(fileURLToPath(new URL(logowanie.publiczny?'../prywatne/dokumenty-serwera/':'../prywatne/dokumenty/',import.meta.url)),{bez:['regulamin']}):laboratorium&&!zDokumentami?null:dokumentyOne()
  wymagaj(tryb!=='beta'||!dokumenty.braki.length,503,'Beta czeka na zatwierdzony regulamin, politykę prywatności i zgody na dane o zdrowiu. Miejsc do uzupełnienia: '+dokumenty?.braki.length)
  const klucz=kluczKopii===null?null:odczytajKlucz(kluczKopii)
  mkdirSync(katalog,{recursive:true,mode:0o700})
  const pliki=plikiW(katalog)
  // Prawdziwość żetonu potwierdza wydawca (domyślnie) albo lokalnie klucz publiczny. Jedno i drugie sprawdzamy przed
  // otwarciem portu. Bez tego nikt by się nie zalogował, a błąd byłby niewidoczny.
  const {wydawca,klucz:kluczPubliczny=null,sprawdzanie='wydawca',zmianaHasla=null,noweKonto=null,publiczny=null}=logowanie
  wymagaj(['wydawca','klucz'].includes(sprawdzanie),503,'Nieznany sposób sprawdzania logowania')
  const pytaj=sprawdzanie==='wydawca'?pytanieWydawcy(wydawca,{kluczPubliczny,laboratorium,zegar}):null
  const zrodlo=pytaj?null:zrodloKluczy({pobierz:pobieranieKluczy(wydawca,{laboratorium}),zegar,zglos:powod=>log('klucze-niedostepne',{powod})})
  // Trwałość kopii i rejestru usunięć opiera się na tym, co daje Linux: zapis katalogu na dysk, numer uruchomienia maszyny, dowiązania wydań.
  wymagaj(laboratorium||process.platform==='linux',503,'Poza próbą i trybem prywatnym One działa tylko na Linuksie')
  wymagaj(pytaj?await pytaj.zdrowie():await zrodlo.odswiez(),503,pytaj?'Logowanie nie odpowiada':'Brak kluczy logowania')
  // Zanim otworzymy bazy: kwarantanna i brak rejestru zatrzymują start, a usunięcia nieznane bazom są ponawiane. Gdy jest druga
  // lokalizacja, musi ona potwierdzić rejestr po każdym uruchomieniu maszyny. Cały serwer mógł wrócić ze starego obrazu.
  // Port odbiorowy operatora. Nigdy nie przyjmujemy go od klienta HTTP.
  wymagaj(akcjeOsoby===null||laboratorium&&typeof akcjeOsoby==='function',503,'Organizator wymaga trybu próby')
  const przedUsunieciem=akcjeOsoby&&zachowajPrzyUsunieciu({akcjeOsoby,znak:k=>odcisk(k,klucz)})
  const ponowione=przedStartem({katalog,kopie,klucz,zegar,przedUsunieciem})
  if(ponowione)log('usuniecia-ponowione',{ile:ponowione})
  if(lustro)rozruch??=biezacyRozruch()
  const pewnosc=()=>lustro?potwierdzonyStart(stanLustra(lustro),czytajRejestr(kopie,{klucz}),{rozruch,teraz:zegar()}):{ok:true}
  const p=pewnosc()
  if(!p.ok)throw Object.assign(blad(503,p.powod),{czekaj:p.czekaj})
  // Świadek decyzji leży obok kopii, poza katalogiem danych, i razem z rejestrem usunięć trafia do drugiej lokalizacji.
  const g=genesis(pliki.genesis,{zegar,swiadek:swiadekPrzyKopiach(kopie)})
  if(g.swiadek.przywrocone)log('decyzje-od-swiadka',{ile:g.swiadek.przywrocone})
  const rejestruj=(wlasnie=null)=>zapiszRejestr(kopie,[...g.usuniecia(SYSTEM),...g.cofnieciaDoRejestru(SYSTEM)],{zegar,klucz,wlasnie})
  rejestruj()
  const stan={ostatnia:null,wynik:'brak',nieoczyszczone:0}
  let trwa=Promise.resolve(),zamykam=false,wKolejce=0,ponowienie=null
  // Czyszczenie kopii działa w osobnym procesie: przebudowa wielu plików nie zatrzymuje użytkowników. Bierze cały rejestr, a nie
  // jedną osobę, więc nadrabia też to, czego nie dokończono przed zatrzymaniem serwera.
  function oczysc(){
    wKolejce++
    stan.nieoczyszczone=1
    // Port laboratoryjny jest funkcją procesu. Pracuje zawsze na plikach danej kopii.
    if(przedUsunieciem){
      trwa=trwa.then(()=>{
        try{
          const w=oczyscKopie({przedUsunieciem,cel:kopie,klucz,zegar,rejestr:czytajRejestr(kopie,{klucz})})
          if(wKolejce===1&&!w.bledy.length)stan.nieoczyszczone=0
          log('kopie-oczyszczone',{oczyszczone:w.oczyszczone,bledy:w.bledy.length})
        }catch(e){
          log('kopie-oczyszczone',{oczyszczone:0,bledy:1})
          bledy.zglos(e,{praca:'czyszczenie kopii'})
        }
        finally{wKolejce--}
      })
      return trwa
    }
    // Zajęty plik albo przerwany proces nie może zostawić cofniętej zgody w kopii do następnej okazji: druga próba po dwóch sekundach, kolejne co dziesięć minut.
    const przebieg=proba=>new Promise(gotowe=>execFile(process.execPath,['--no-warnings',fileURLToPath(new URL('polecenie.mjs',import.meta.url)),'oczysc',kopie],{timeout:H,env:{...process.env,BIEGAMY_ONE_KLUCZ_KOPII:klucz?.toString('hex')??''}},(e,wyjscie)=>{
      let w=null
      try{w=JSON.parse(wyjscie)}catch{}
      const dobrze=!e&&w&&!w.bledy.length
      // Powód bez danych osób: rodzaj błędu z procesu albo z kopii, bez nazw katalogów.
      log('kopie-oczyszczone',{oczyszczone:w?.oczyszczone??0,bledy:w?.bledy.length??1,...(dobrze?{}:{proba,powod:String(w?.bledy[0]?.replace(/^[^:]*: /,'')??e?.code??e?.signal??'brak wyniku').slice(0,120)})})
      if(!dobrze&&proba===1&&!zamykam)return setTimeout(()=>gotowe(przebieg(2)),2000)
      wKolejce--
      if(!wKolejce&&dobrze)stan.nieoczyszczone=0
      if(!dobrze&&!zamykam&&!ponowienie)ponowienie=setTimeout(()=>{ponowienie=null;if(!zamykam)void oczysc()},600000).unref()
      gotowe()
    }))
    trwa=trwa.then(()=>przebieg(1))
    return trwa
  }
  let straznik=null
  // Rejestr poza bazami powstaje, zanim zacznie się czyszczenie danych. Token zegarka przechodzi do odwołań, zanim znikną dane osoby.
  // Jedno i drugie działa też dla usunięć zleconych przy wyłączonym serwerze.
  const osobowe=daneOsobowe(g,{pliki,zegar,zglos:powod=>log('czyszczenie-wstrzymane',{powod}),zarejestruj:rejestruj,przedUsunieciem:konto=>{
    przedUsunieciem?.(konto,{pliki})
    if(zegarek)odlozOdwolanie(pliki.klub,zegarek.klucz,konto,zegar())
  },poUsunieciu(_,kategoria){
    log(kategoria?'dane-o-zdrowiu-usuniete':'konto-usuniete')
    if(spisKopii(kopie).length)void oczysc()
  }})
  // Gdy inny program czyta plik, zapis poczeka na niego, zamiast od razu odmówić.
  const heritage=new DatabaseSync(pliki.heritage,{timeout:5000})
  const zapis=archiwum(pliki.proba),serie=seriaSQLite(pliki.serie)
  const pakiety=pakietyOrganizacji(heritage,dane.katalog)
  const wspolna=tozsamosc(g,dane,{demo:false,dom:prywatny?dom(g,{katalog,zegar,fit,pakiet:org=>pakiety.przydziel(org,'trener')}):null,beta,trybFit:fit,dokumenty,offline,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),osobowe,
    pakiety,uwierzytelnienie:sesje(g,{zegar,miejsca,dostawcy:[dostawcaBiegaMy({wydawca,zrodlo,pytaj,zegar,laboratorium,kluczPubliczny,zmianaHasla,noweKonto,komputer:prywatny,publiczny})]})})
  // Brak katalogu z treścią nie zatrzymuje One: strony pokazują wtedy treść z wydania, a powód jest w dzienniku.
  if(strona.tresc&&!existsSync(strona.tresc))log('tresc-stron',{powod:'Nie ma katalogu z treścią. Strony publiczne pokazują treść z wydania.'})
  wspolna.publiczne=publiczne({podglad:laboratorium&&!prywatny,adres:domena?'https://'+domena:'',indeksuj:strona.indeksuj===true,katalog:strona.tresc,zasady:dokumenty})
  const uslugi=klub(pliki.klub,{swiadek:g.swiadek,poTerminieOchrony,przedZgoda,niepewnyPomiar,dopuszczona:k=>decyzjaImportu(g,k,fit).ok,
    // Na komputerze w domu bieg z telefonu wchodzi plikiem: łączenie kodem wymagałoby otwarcia go na sieć. Prywatny serwer ma już bezpieczne wejście HTTPS.
    ...(prywatny?{biegZTelefonu:biegZTelefonu({zegar,laczenie:!!logowanie.publiczny})}:{}),
    ...(zegarek?{zegarek:h=>straznik=zegarekIntervals(zegarek,{laboratorium,zegar,zglos:powod=>log('zegarek',{powod})})(h)}:{})})
  const wpisy=uslugi.wrociloWpisow
  if(wpisy?.blad)log('swiadek-wpisow',{powod:'Świadek treningów i wiadomości nie działa. One pracuje, ale starsza kopia nie odda wpisów z ostatnich godzin.'})
  else if(wpisy?.dopisano||wpisy?.sporne)log('wpisy-od-swiadka',{ile:wpisy.dopisano,sporne:wpisy.sporne})
  const http=serwer(zapis,serie,undefined,undefined,uslugi,null,heritage,wspolna,null,{wylaczone,wieslaw,diagnostyka:bledy,sekretSzkicow:zalozKlucz(katalog)})
  // Budowa baz zmienia się tylko przy starcie. Wydanie, którego mapa ich nie zna, odpada już przy próbie na kopii.
  const nieznane=osobowe.nieznane()
  // Kopia zrobiona z zewnątrz w trakcie usuwania albo czyszczenie przerwane wyłączeniem serwera.
  function nadrob(){if(!wKolejce&&trzebaOczyscic({cel:kopie,rejestr:czytajRejestr(kopie,{klucz}),klucz}))void oczysc()}
  function kopia(powod='plan'){
    try{
      rejestruj()
      const k=zrobKopie({pliki,cel:kopie,commit,powod,zegar,klucz})
      Object.assign(stan,{ostatnia:k.czas,wynik:'ok'})
      log('kopia-gotowa',{nazwa:k.nazwa,usunieteStare:posprzataj({cel:kopie,zegar,klucz}).length})
      nadrob()
      return k
    }catch(e){
      stan.wynik='nieudana'
      log('kopia-nieudana',{powod:e.message})
      bledy.zglos(e,{praca:'kopia zapasowa'})
      return null
    }
  }
  const poprzednia=spisKopii(kopie).findLast(k=>sprawdzKopie(k.katalog,{klucz}).ok)
  if(poprzednia)Object.assign(stan,{ostatnia:poprzednia.czas,wynik:'ok'})
  if(!poprzednia||zegar()-poprzednia.czas>=coKopia)kopia('start')
  else nadrob()
  const zegarKopii=setInterval(()=>kopia(),coKopia)
  // Polecenia obsługi działają w osobnym procesie. Serwer zauważa ich skutek najpóźniej po minucie, także bez ruchu.
  const zegarZmian=setInterval(()=>{try{g.dogonSwiadka();odswiez()}catch(e){log('odswiezenie-nieudane',{powod:e.message});bledy.zglos(e,{praca:'odświeżenie zmian'})}},60000)
  // Gdy nikt się nie loguje, sami pytamy, czy logowanie żyje. Inaczej nadzór nie odróżniłby ciszy od awarii.
  const zegarLogowania=pytaj&&setInterval(()=>void pytaj.zdrowie(),600000)
  const zegarZegarka=straznik&&setInterval(()=>straznik.tura().catch(e=>{log('zegarek',{powod:e.message});bledy.zglos(e,{praca:'zegarek w tle'})}),60000)
  const zegarBledow=setInterval(bledy.zrzut,600000)
  // Druga lokalizacja może wykazać cofnięte dane już po starcie. Wtedy pracujący serwer zamyka się sam.
  let zamknijPrzezDane
  const koniec=new Promise(ok=>{zamknijPrzezDane=ok})
  function odswiez(){
    const teraz=pewnosc()
    if(teraz.ok||teraz.czekaj)return wspolna.odswiez()
    if(zamykam)return
    log('dane-cofniete',{powod:teraz.powod})
    void stop().then(()=>zamknijPrzezDane(teraz.powod))
    http.closeAllConnections()
  }
  // Zdjęcia przerabia osobny program. Jego brak wyglądałby dla ludzi jak „zły plik”, więc mówi o nim nadzór.
  let zdjecia=null
  const sprawdzDekoder=()=>execFile('python3',['-I','-c','import PIL.Image'],{timeout:20000},e=>{zdjecia=!e})
  // W domu nie ma tego programu, więc nie ma też pól na zdjęcia (one/prywatne/PRYWATNE.md).
  if(!prywatny)sprawdzDekoder()
  const zegarDekodera=prywatny?null:setInterval(sprawdzDekoder,coKopia)
  const straz=nadzor({zegar,zdjecia:()=>zdjecia,commit,katalog,progi,kopie:()=>stan,zalegle:osobowe.zalegle,swiadek:()=>g.swiadek.zalega()||uslugi.swiadekZalega(),klucze:(pytaj??zrodlo).stan,dziennik:()=>g.stan().nr,bledy:bledy.stan,mapa:()=>nieznane,zegarek:straznik?.zaleglosci,
    ...(lustro?{lustro:()=>stanLustra(lustro),rejestr:()=>({lista:czytajRejestr(kopie,{klucz}),zapisano:zapisanoRejestr(kopie)})}:{})})
  const slucha=(s,p)=>new Promise((ok,nie)=>{s.once('error',nie);s.listen(p,'127.0.0.1',ok)})
  await slucha(http,port)
  await slucha(straz.serwer,zdrowie)
  log('start',{commit,tryb,port:http.address().port,dziennik:g.stan().nr})
  // Porządne zatrzymanie: kończymy rozpoczęte żądania, potem zamykamy bazy.
  async function stop(){
    if(zamykam)return
    zamykam=true
    clearInterval(zegarKopii)
    clearInterval(zegarZmian)
    clearInterval(zegarZegarka)
    clearInterval(zegarLogowania)
    clearInterval(zegarDekodera)
    clearInterval(zegarBledow)
    straz.zamknij()
    const zamkniety=once(http,'close')
    http.close()
    http.closeIdleConnections()
    setTimeout(()=>http.closeAllConnections(),5000).unref()
    await Promise.all([zamkniety,straznik?.zatrzymaj()])
    heritage.close()
    serie.zamknij()
    zapis.zamknij()
    g.zamknij()
    await trwa
    bledy.zrzut()
    log('stop')
  }
  // koniec: spełnia się tylko wtedy, gdy serwer zamknął się sam.
  return {g,zaproszenie:()=>wydajKody(g,1,miejsca)[0],kopia,zegarek:straznik,odswiez,koniec,stop,diagnostyka:bledy,sprawdz:straz.sprawdz,oczyszczone:()=>trwa,port:http.address().port,http,zdrowie:straz.serwer.address().port}
}
