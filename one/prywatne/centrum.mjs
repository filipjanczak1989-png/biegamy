// BiegaMy Centrum: jedyne miejsce, w którym uruchamia się BiegaMy na tym komputerze. Działa na 127.0.0.1, bez internetu, terminala, Gita i Pythona.
//   użytkowanie prywatne   dane dwóch osób, start, kopia, przywracanie, aktualizacja
//   laboratorium           dane przykładowe w osobnym katalogu i na osobnych numerach
//   archiwum wersji        zainstalowane wydania, powrót do poprzedniego
//   diagnostyka techniczna stan komputera bez danych osób, odzyskanie dostępu
// Centrum samo niczego nie usuwa: ani wydań, ani danych, ani profili przeglądarki.
import {fork,spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {createWriteStream,existsSync,mkdirSync,mkdtempSync,readFileSync,statSync} from 'node:fs'
import http from 'node:http'
import {freemem,homedir,platform,release,totalmem} from 'node:os'
import {join,resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {fileURLToPath} from 'node:url'
import {KATALOG_NA_NOSNIKU,dokonczZamiane,kopieDomu,pelnaKopia,przerzedz,przywrocDom,sprawdzKopieDomu,wolne} from './kopie-domu.mjs'
import {czytajKonta,noweOdzyskanie} from './konta.mjs'
import {czytajStan,posprzatajPoPrzerwanych,przyjmijPaczke,sprawdzWydanie,wydania,zapiszStan} from './wersje.mjs'
import {usun} from '../usun.mjs'

const TU=fileURLToPath(new URL('.',import.meta.url)),MB=1048576,GODZINA=3600000,DOBA=86400000
export const PORTY={centrum:[47310,47330,47350],prywatne:[47311,47312],zapasowe:[47341,47342],laboratorium:[47321,47322]}
const MALO_PAMIECI=350*MB,MALO_DYSKU=200*MB,CZAS_STARTU=90000,BEZCZYNNY=GODZINA
const blad=(powod,tekst,dodatek={})=>Object.assign(Error(tekst),{powod,...dodatek})
const mb=n=>Math.round(n/MB)
// Zdania dla człowieka. Nazwy błędów i ścieżki zostają w diagnostyce.
const PRZYCZYNY=[
  [/EADDRINUSE/,'port','Miejsce, w którym uruchamia się BiegaMy, zajmuje inny program. Zwykle pomaga ponowne uruchomienie komputera.'],
  [/Zegar/,'zegar','Zegar komputera pokazuje wcześniejszą datę niż ostatni zapis. Ustaw poprawną datę i godzinę, a potem spróbuj ponownie.'],
  [/ENOSPC|disk is full/i,'miejsce','Na dysku zabrakło miejsca. Zwolnij trochę miejsca i spróbuj ponownie.'],
  [/kwarantann/,'dane','Przywracanie danych nie zostało dokończone. Wybierz „Przywróć z kopii” jeszcze raz.'],
  [/kontami jest uszkodzony/,'konta','Plik z kontami jest uszkodzony. Przywróć dane z ostatniej kopii.'],
  [/malformed|not a database|SQLITE_CORRUPT|dziennik|[Śś]wiadek|[Rr]ejestr|Nieznana baza/,'dane','Dane na dysku są uszkodzone. Nic nie zostało skasowane. Przywróć ostatnią dobrą kopię.'],
  [/EACCES|EPERM|EROFS|readonly/,'prawa','Windows nie pozwala zapisać danych BiegaMy. Sprawdź, czy program antywirusowy nie blokuje folderu.'],
  [/heap out of memory|ENOMEM/,'pamiec','Zabrakło pamięci. Zamknij inne programy i spróbuj ponownie.']]
const przyczyna=(t,inaczej='BiegaMy nie uruchomiło się. Spróbuj jeszcze raz. Jeśli to się powtarza, pobierz diagnostykę.')=>{const p=PRZYCZYNY.find(([w])=>w.test(t));return p?{powod:p[1],tekst:p[2]}:{powod:'inny',tekst:inaczej}}

// Jeden proces One i jego stan. Dwa kliknięcia naraz to jeden start.
function serwerOne({dom,drzewo,porty,wersja,srodowisko={},argumenty=[],cierpliwosc=12,log,zmiana}){
  let dziecko=null,stan='stoi',powod=null,adres=null,trwa=null,nr=0,ruch=0
  const czeka=new Map(),ustaw=(s,p=null)=>{stan=s;powod=p;zmiana()}
  function uruchom(){
    if(stan==='dziala')return Promise.resolve(adres)
    // Poprzedni serwer może jeszcze kończyć zapis, na przykład po zamknięciu Centrum z Menedżera zadań. Czekamy na niego, zanim powiemy, że miejsce zajmuje ktoś obcy.
    return trwa??=(async()=>{
      for(let proba=0;;proba++)try{return await raz()}
      catch(e){if(e.powod!=='port'||proba>=cierpliwosc)throw e;ustaw('rusza');await new Promise(r=>setTimeout(r,1000))}
    })().finally(()=>{trwa=null})
  }
  function raz(){
    return new Promise((ok,nie)=>{
      ustaw('rusza')
      const d=dziecko=fork(join(drzewo(),'one','prywatne','start.mjs'),[dom,wersja(),...porty().map(String),...argumenty],{stdio:['ignore','pipe','pipe','ipc'],windowsHide:true,execArgv:['--no-warnings','--max-old-space-size=256','--max-semi-space-size=1'],env:{...process.env,...srodowisko,TZ:'Europe/Warsaw'}})
      let gotowe=false,ogon='',bufor=''
      const limit=setTimeout(()=>{powiedz(blad('dlugo','Start trwa za długo. Komputer jest bardzo zajęty. Zamknij inne programy i spróbuj ponownie.'));d.kill('SIGKILL')},CZAS_STARTU)
      const powiedz=e=>{if(gotowe)return;gotowe=true;clearTimeout(limit);ustaw('blad',{powod:e.powod,tekst:e.message});nie(e)}
      d.stdout.on('data',b=>{bufor+=b;let i;while((i=bufor.indexOf('\n'))>=0){const l=bufor.slice(0,i);bufor=bufor.slice(i+1);log(l)
        try{const x=JSON.parse(l)
          if(x.co==='gotowe'&&!gotowe){gotowe=true;clearTimeout(limit);adres=x.adres;ruch=Date.now();ustaw('dziala');ok(adres)}
          if(x.co==='nie-ruszylo')ogon+=' '+(x.kod??'')+' '+x.powod}catch{}}})
      d.stderr.on('data',b=>{ogon=(ogon+b).slice(-4000);log(String(b).trim())})
      d.on('message',m=>{if(m?.typ==='ruch')ruch=m.czas;czeka.get(m?.nr)?.(m);czeka.delete(m?.nr)})
      d.on('error',e=>powiedz(blad(...Object.values(przyczyna(String(e.code)+' '+e.message)))))
      d.on('exit',(kod,sygnal)=>{
        clearTimeout(limit);if(dziecko===d)dziecko=null
        for(const [n,f] of czeka){f({blad:true});czeka.delete(n)}
        if(!gotowe){const p=przyczyna(ogon+(sygnal?' '+sygnal:''));return powiedz(blad(p.powod,p.tekst))}
        adres=null
        if(stan==='staje')return ustaw('stoi')
        // Koniec, o który nikt nie prosił.
        log('BiegaMy zatrzymało się samo, kod '+(kod??sygnal));const p=przyczyna(ogon,'BiegaMy zatrzymało się niespodziewanie. Zapisane dane są całe. Uruchom je ponownie.');ustaw('padlo',{powod:p.powod,tekst:p.tekst})
      })
    })
  }
  async function zatrzymaj(){
    if(trwa)await trwa.catch(()=>{})
    const d=dziecko
    if(!d)return ustaw('stoi')
    ustaw('staje')
    const koniec=new Promise(r=>d.once('exit',r))
    try{d.send({typ:'stop'})}catch{}
    const twardo=setTimeout(()=>d.kill('SIGKILL'),15000)
    await koniec;clearTimeout(twardo)
  }
  const zapytaj=(typ,q={})=>new Promise(ok=>{if(stan!=='dziala'||!dziecko)return ok({blad:true});const n=++nr;czeka.set(n,ok);setTimeout(()=>{if(czeka.delete(n))ok({blad:true})},60000).unref();dziecko.send({typ,nr:n,...q})})
  return {uruchom,zatrzymaj,zapytaj,stan:()=>({stan,powod,adres}),pid:()=>dziecko?.pid??null,ruch:()=>ruch,zabij:()=>dziecko?.kill('SIGKILL')}
}

// Nośniki inne niż dysk z danymi. Na Windows to litery dysków, na Linuksie katalogi podpięte w /media i te, które poda próba.
export function nosniki(dom,{system=platform(),dodatkowe=process.env.BIEGAMY_NOSNIKI?.split('|')??[]}={}){
  const kandydaci=dodatkowe.map(k=>[k,'Nośnik '+k.split(/[\\/]/).at(-1)])
  if(system==='win32'){const swoj=resolve(dom).slice(0,2).toUpperCase();for(const l of 'DEFGHIJKLMNOPQRSTUVWXYZC')if(l+':'!==swoj)kandydaci.push([l+':\\','Dysk '+l+':'])}
  const wynik=[]
  for(const [sciezka,nazwa] of kandydaci)try{if(statSync(sciezka).isDirectory())wynik.push({sciezka,nazwa,wolneMB:mb(wolne(sciezka)),kopie:kopieDomu(join(sciezka,KATALOG_NA_NOSNIKU)).slice(0,3).map(k=>k.czas)})}catch{}
  return wynik
}

export async function centrum({program,baza,rodzaj='prywatna',otworz=otworzPrzegladarke,pamiec=freemem,dysk=wolne,zegar=Date.now,porty=PORTY,cierpliwosc=12,sam=true}){
  mkdirSync(baza,{recursive:true})
  const plikStanu=join(baza,'centrum.json'),miejscaWydan=[join(program,'wersje'),join(baza,'wersje')],prywatnie=join(baza,'prywatnie'),laboratorium=join(baza,'laboratorium'),naTymDysku=join(baza,'kopie')
  const dziennik=[],log=t=>{if(t){dziennik.push(new Date(zegar()).toISOString()+' '+String(t).slice(0,600));if(dziennik.length>400)dziennik.splice(0,100)}}
  let stan=czytajStan(plikStanu),praca=null,opis=null,ostatnieSerce=zegar(),koniec=false
  const zapisz=zm=>{stan={...stan,...zm};zapiszStan(plikStanu,stan)}
  posprzatajPoPrzerwanych(miejscaWydan[1])
  for(const d of [prywatnie,laboratorium]){mkdirSync(d,{recursive:true});dokonczZamiane(d)}
  const lista=()=>wydania(miejscaWydan)
  // Domyślne jest wydanie ostatnio używane albo najnowsze dopuszczone do tej paczki. Wycofanych i odrzuconych nie uruchamiamy same z siebie.
  const wolnoSamemu=w=>!['wycofana','odrzucona'].includes(w.stan)
  const czynne=()=>{const l=lista();return l.find(w=>w.numer===stan.aktywna&&wolnoSamemu(w))??l.find(wolnoSamemu)??null}
  const zmiana=()=>{}
  const wspolne={cierpliwosc,drzewo:()=>czynne().katalog,wersja:()=>czynne().numer,log,zmiana}
  const one=serwerOne({...wspolne,dom:prywatnie,porty:()=>stan.zapasowyNumer?porty.zapasowe:porty.prywatne})
  const lab=serwerOne({...wspolne,dom:laboratorium,porty:()=>porty.laboratorium,argumenty:['--demonstracja']})
  const maKonta=()=>{try{return czytajKonta(join(prywatnie,'dane','konta.json')).konta.length>0}catch{return existsSync(join(prywatnie,'dane','konta.json'))}}
  // Jedna długa czynność naraz. Drugie kliknięcie w to samo czeka na ten sam wynik.
  function czynnosc(nazwa,f){
    if(praca?.nazwa===nazwa)return praca.obietnica
    if(praca)throw blad('zajete','Poczekaj, aż skończy się poprzednia czynność: '+praca.opis+'.')
    const moja=praca={nazwa,opis:opis??nazwa,od:zegar()}
    return moja.obietnica=(async()=>{try{return await f()}finally{praca=null;opis=null}})()
  }
  async function sprawdzKomputer(mimo){
    if(stan.ostatnioCzas&&zegar()<stan.ostatnioCzas-GODZINA)throw blad('zegar',PRZYCZYNY[1][2])
    const miejsce=dysk(baza)
    if(miejsce<MALO_DYSKU)throw blad('miejsce','Na dysku jest tylko '+mb(miejsce)+' MB wolnego miejsca. BiegaMy potrzebuje co najmniej '+mb(MALO_DYSKU)+' MB, żeby bezpiecznie zapisywać dane.')
    const ram=pamiec()
    if(ram<MALO_PAMIECI&&!mimo)throw blad('pamiec','Komputer ma teraz tylko '+mb(ram)+' MB wolnej pamięci. BiegaMy może działać wolno. Zamknij karty przeglądarki i programy, których nie używasz, albo uruchom mimo to.',{mimo:true})
  }
  async function start(s,{mimo=false,przegladarka=true}={}){
    if(!czynne())throw blad('paczka','Brakuje plików programu. Rozpakuj paczkę BiegaMy jeszcze raz do nowego folderu. Twoje dane są bezpieczne.')
    if(s.stan().stan!=='dziala'){await sprawdzKomputer(mimo);await s.uruchom();zapisz({ostatnioCzas:zegar(),aktywna:czynne().numer})}
    if(przegladarka)otworz(s.stan().adres)
    return s.stan()
  }
  async function kopia({nosnik=null}={}){
    const obraz=one.stan().stan==='dziala'?(await one.zapytaj('kopia')).nazwa:null,cel=nosnik?join(nosnik,KATALOG_NA_NOSNIKU):naTymDysku
    if(one.stan().stan==='dziala'&&!obraz)throw blad('kopia','Nie udało się zrobić kopii. Poprzednie są całe. Spróbuj jeszcze raz.')
    if(nosnik&&!existsSync(nosnik))throw blad('nosnik','Nie widzę tego nośnika. Podłącz go i spróbuj ponownie.')
    mkdirSync(cel,{recursive:true})
    const k=pelnaKopia(prywatnie,cel,{obraz,wersja:czynne()?.numer??'nieznana',zegar})
    przerzedz(cel)
    zapisz({ostatniaKopia:{czas:k.czas,sprawdzona:zegar(),nosnik,mb:Math.max(1,mb(k.bajty))},...(nosnik?{nosnik,kopiaNaNosniku:k.czas}:{})})
    return stan.ostatniaKopia
  }
  const wszystkieKopie=()=>[...kopieDomu(naTymDysku).map(k=>({...k,gdzie:'Ten komputer'})),...nosniki(baza).flatMap(n=>kopieDomu(join(n.sciezka,KATALOG_NA_NOSNIKU)).map(k=>({...k,gdzie:n.nazwa})))].sort((a,b)=>b.czas-a.czas)
  const kopiaPo=id=>{const k=wszystkieKopie().find(k=>createHash('sha256').update(k.katalog).digest('hex').slice(0,16)===id);if(!k)throw blad('kopia','Nie widzę już tej kopii. Sprawdź, czy nośnik jest podłączony.');return k}
  const ludzkaKopia=k=>({id:createHash('sha256').update(k.katalog).digest('hex').slice(0,16),czas:k.czas,gdzie:k.gdzie})
  async function przywroc(id){
    const k=kopiaPo(id);sprawdzKopieDomu(k.katalog)
    const dzialalo=one.stan().stan==='dziala'
    await one.zatrzymaj()
    const w=przywrocDom(prywatnie,k.katalog,{zegar})
    zapisz({przywrocono:w})
    if(dzialalo)await start(one,{mimo:true,przegladarka:false})
    return w
  }
  // Nowe wydanie musi najpierw wstać na kopii prawdziwych danych tego komputera, w osobnym katalogu i na wolnych numerach.
  async function probaNaKopii(wydanie){
    const katalog=mkdtempSync(join(baza,'.proba-'))
    try{
      if(maKonta()){
        const obraz=one.stan().stan==='dziala'?(await one.zapytaj('kopia')).nazwa:null
        przywrocDom(katalog,pelnaKopia(prywatnie,katalog,{obraz,wersja:czynne().numer,zegar}).katalog,{zegar})
      }
      const p=serwerOne({dom:katalog,drzewo:()=>wydanie.katalog,wersja:()=>wydanie.numer,porty:()=>[0,0],log:t=>log('próba '+t),zmiana})
      await p.uruchom()
      const r=await fetch(p.stan().adres+'/').then(r=>r.status,()=>0)
      await p.zatrzymaj()
      if(r!==200)throw blad('proba','Nowa wersja nie otworzyła ekranu.')
    }finally{usun(katalog)}
  }
  async function przelacz(wydanie,co){
    const stare=czynne(),dzialalo=one.stan().stan==='dziala'
    await one.zatrzymaj();await lab.zatrzymaj()
    zapisz({aktywna:wydanie.numer,poprzednia:stare.numer})
    try{await start(one,{mimo:true,przegladarka:false});if(!dzialalo)await one.zatrzymaj()}
    catch(e){
      await one.zatrzymaj();zapisz({aktywna:stare.numer,poprzednia:stan.poprzednia===stare.numer?null:stan.poprzednia})
      if(dzialalo)await start(one,{mimo:true,przegladarka:false}).catch(()=>{})
      throw blad('aktualizacja',co+' nie udała się: '+e.message+' Wróciła wersja '+stare.numer+'.')
    }
  }
  async function aktualizuj(zip){
    if(dysk(baza)<3*statSync(zip).size+MALO_DYSKU)throw blad('miejsce','Za mało miejsca na aktualizację. Zwolnij około '+mb(3*statSync(zip).size+MALO_DYSKU)+' MB.')
    const nowa=przyjmijPaczke(zip,miejscaWydan[1],{czynna:czynne().numer})
    try{await probaNaKopii(nowa)}catch(e){throw blad('aktualizacja','Nowa wersja nie przeszła sprawdzenia na kopii danych, więc jej nie włączam. Dalej działa wersja '+czynne().numer+'.'+(e.powod==='miejsce'?' '+e.message:''))}
    if(maKonta())zapisz({kopiaPrzedAktualizacja:(await kopia()).czas})
    await przelacz(nowa,'Aktualizacja')
    return {numer:nowa.numer}
  }
  async function wroc(numer){
    const w=lista().find(w=>w.numer===numer)
    if(!w)throw blad('wersja','Nie ma tu takiej wersji.')
    if(!wolnoSamemu(w))throw blad('wersja','Ta wersja została wycofana i nie uruchamia się na prawdziwych danych.')
    sprawdzWydanie(w.katalog)
    try{await probaNaKopii(w)}catch(e){throw blad('wersja','Wersja '+numer+' nie otwiera obecnych danych, więc jej nie włączam. Możesz przywrócić kopię sprzed aktualizacji. To, co zapisano później, zostanie odłożone.')}
    if(maKonta())await kopia()
    await przelacz(w,'Powrót do poprzedniej wersji')
    return {numer}
  }
  function diagnostyka(){
    const c=czynne()
    return {czas:new Date(zegar()).toISOString(),paczka:rodzaj,wersja:c?.numer??null,sha:c?.sha??null,zainstalowane:lista().map(w=>w.numer+' '+w.stan),system:platform()+' '+release(),program:process.version,pamiecMB:{wolna:mb(pamiec()),cala:mb(totalmem())},dyskWolnyMB:mb(dysk(baza)),
      prywatne:{stan:one.stan().stan,konta:(()=>{try{return czytajKonta(join(prywatnie,'dane','konta.json')).konta.length}catch{return 'nieczytelne'}})()},laboratorium:lab.stan().stan,ostatniaKopia:stan.ostatniaKopia?{czas:new Date(stan.ostatniaKopia.czas).toISOString(),naNosniku:!!stan.ostatniaKopia.nosnik}:null,
      // Dziennik One nie zawiera danych osób (hosting-diagnostyka.test.mjs). Ścieżki z nazwą użytkownika Windows wycinamy.
      dziennik:dziennik.slice(-120).map(l=>l.replaceAll(homedir(),'~').replaceAll(baza,'<dane>').replaceAll(program,'<program>'))}
  }
  function pokaz(){
    const c=czynne(),l=lista(),k=stan.ostatniaKopia??null,s=one.stan()
    return {rodzaj,wersja:c?.numer??null,stanWydania:c?.stan??null,data:c?.data??null,prywatne:{stan:s.stan,powod:s.powod,konta:maKonta()},laboratorium:{stan:lab.stan().stan,powod:lab.stan().powod,gotowe:existsSync(join(laboratorium,'dane','konta.json'))},
      kopia:k&&{...k,nosnik:k.nosnik?nosniki(baza).find(n=>n.sciezka===k.nosnik)?.nazwa??'odłączony nośnik':null,stara:zegar()-k.czas>7*DOBA},nosnik:stan.nosnik??null,kopiaNaNosniku:stan.kopiaNaNosniku??null,przywrocono:stan.przywrocono??null,
      wersje:l.map(w=>({numer:w.numer,stan:w.stan,data:w.data??null,czynna:w.numer===c?.numer,poprzednia:w.numer===stan.poprzednia,wolno:wolnoSamemu(w)})),poprzednia:stan.poprzednia&&l.some(w=>w.numer===stan.poprzednia)?stan.poprzednia:null,
      praca:praca&&{opis:praca.opis,od:praca.od},zapasowyNumer:!!stan.zapasowyNumer,oszczednie:!!stan.oszczednie,pamiecMB:mb(pamiec()),dyskMB:mb(dysk(baza))}
  }
  const POLECENIA={
    stan:pokaz,
    uruchom:q=>{opis='uruchamianie BiegaMy';return czynnosc('uruchom',()=>start(one,{mimo:q.mimo===true,przegladarka:q.tuOtworze!==true}))},
    oszczednie:q=>zapisz({oszczednie:q.tak===true}),
    zatrzymaj:()=>{opis='zatrzymywanie';return czynnosc('zatrzymaj',async()=>{await one.zatrzymaj();await lab.zatrzymaj()})},
    laboratorium:q=>{opis='przygotowanie demonstracji';return czynnosc('laboratorium',()=>demonstracja(q))},
    kopia:q=>{opis='robienie kopii';return czynnosc('kopia',()=>kopia({nosnik:q.nosnik?nosniki(baza).find(n=>n.sciezka===q.nosnik)?.sciezka??(()=>{throw blad('nosnik','Nie widzę tego nośnika. Podłącz go i spróbuj ponownie.')})():null}))},
    nosniki:()=>nosniki(baza),
    kopie:()=>wszystkieKopie().slice(0,20).map(ludzkaKopia),
    sprawdzKopie:q=>{opis='sprawdzanie kopii';return czynnosc('sprawdz'+q.id,async()=>{const k=kopiaPo(q.id),w=sprawdzKopieDomu(k.katalog);if(stan.ostatniaKopia?.czas===w.czas)zapisz({ostatniaKopia:{...stan.ostatniaKopia,sprawdzona:zegar()}});return {czas:w.czas,osob:w.osob,gdzie:k.gdzie}})},
    przywroc:q=>{opis='przywracanie danych';return czynnosc('przywroc',()=>przywroc(q.id))},
    widzialem:()=>{zapisz({przywrocono:null})},
    wroc:q=>{opis='powrót do poprzedniej wersji';return czynnosc('wroc',()=>wroc(q.numer))},
    zapasowyNumer:async q=>{await one.zatrzymaj();zapisz({zapasowyNumer:q.tak===true})},
    konta:()=>{try{return czytajKonta(join(prywatnie,'dane','konta.json')).konta.map(k=>({id:k.id,nazwa:k.nazwa}))}catch{return []}},
    async nowyKod(q){
      if(one.stan().stan==='dziala'){const w=await one.zapytaj('nowyKod',{konto:q.id});if(w.blad)throw blad('kod','Nie udało się wydać kodu.');return w.kod}
      return noweOdzyskanie(join(prywatnie,'dane','konta.json'),q.id,{zegar})
    },
    diagnostyka,
    async zamknij(){koniec=true;await one.zatrzymaj();await lab.zatrzymaj();setTimeout(()=>zamknij(),200)}
  }
  async function demonstracja(q){
    if(!existsSync(join(laboratorium,'dane','konta.json'))){
      await sprawdzKomputer(q.mimo===true)
      await new Promise((ok,nie)=>{const d=spawn(process.execPath,['--no-warnings',join(czynne().katalog,'one','prywatne','demo.mjs'),laboratorium],{windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,TZ:'Europe/Warsaw'}});let t='';for(const s of [d.stdout,d.stderr])s.on('data',b=>{t=(t+b).slice(-3000)});d.on('error',nie);d.on('exit',k=>{log('demonstracja '+t.trim());k===0?ok():nie(blad('demo','Nie udało się przygotować danych przykładowych. Spróbuj jeszcze raz.'))})})
    }
    return start(lab,{mimo:true})
  }
  const zeton=randomBytes(24).toString('base64url'),znak=createHash('sha256').update(resolve(baza)).digest('hex').slice(0,24)
  const PLIKI={'/':['centrum.html','text/html;charset=utf-8'],'/centrum.css':['centrum.css','text/css;charset=utf-8'],'/centrum.js':['centrum-strona.mjs','text/javascript;charset=utf-8'],'/logo.webp':['../media/logo.webp','image/webp'],'/ikona.png':['../../icon-192.png','image/png'],'/naglowek.ttf':['../../assets/fonty/BebasNeue-Regular.ttf','font/ttf']}
  let gospodarz=null
  const serwer=http.createServer(async(req,res)=>{
    const daj=(kod,t,typ='application/json;charset=utf-8')=>{res.writeHead(kod,{'Content-Type':typ,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});res.end(t)}
    try{
      if(req.headers.host!==gospodarz)return daj(421,'')
      if(req.method==='GET'&&req.url==='/znak')return daj(200,JSON.stringify({biegamy:'centrum',znak}))
      if(req.method==='GET'&&Object.hasOwn(PLIKI,req.url)){const [p,typ]=PLIKI[req.url],t=readFileSync(join(TU,p));return daj(200,p==='centrum.html'?t.toString().replace('{{ZETON}}',zeton):t,typ)}
      const origin=req.headers.origin
      if(req.method!=='POST'||origin!=='http://'+gospodarz||req.headers['x-centrum']!==zeton)return daj(403,'{}')
      ostatnieSerce=zegar()
      if(req.url==='/aktualizacja'){
        const tmp=join(baza,'.paczka-'+randomBytes(4).toString('hex')+'.zip')
        try{
          let ile=0
          await pipeline(req,async function*(s){for await(const b of s){ile+=b.length;if(ile>500*MB)throw blad('paczka','Ten plik jest za duży na paczkę BiegaMy.');yield b}},createWriteStream(tmp))
          opis='aktualizacja';return daj(200,JSON.stringify({wynik:await czynnosc('aktualizacja',()=>aktualizuj(tmp))??null}))
        }finally{usun(tmp)}
      }
      let t='';for await(const b of req){t+=b;if(t.length>10000)throw blad('zle','Za dużo danych.')}
      const q=JSON.parse(t)
      if(req.url!=='/polecenie'||!Object.hasOwn(POLECENIA,q?.co))return daj(404,'{}')
      daj(200,JSON.stringify({wynik:await POLECENIA[q.co](q)??null}))
    }catch(e){
      log((e.powod??e.code??'błąd')+' '+e.message)
      const p=e.powod?{powod:e.powod,tekst:e.message}:przyczyna((e.code??'')+' '+e.message,'Nie udało się. Spróbuj jeszcze raz. Jeśli to się powtarza, pobierz diagnostykę.')
      if(!res.headersSent)daj(409,JSON.stringify({blad:p.tekst,powod:p.powod,mimo:e.mimo===true}))
    }
  })
  serwer.requestTimeout=0
  async function nasluchuj(){
    for(const p of porty.centrum){
      try{await new Promise((ok,nie)=>{serwer.once('error',nie);serwer.listen(p,'127.0.0.1',()=>{serwer.off('error',nie);ok()})});gospodarz='127.0.0.1:'+serwer.address().port;return null}
      catch(e){
        if(e.code!=='EADDRINUSE')throw e
        // To samo Centrum już działa: otwieramy jego okno i kończymy. Dwa Centra na tych samych danych nie mogą pracować naraz.
        const z=await fetch('http://127.0.0.1:'+p+'/znak',{signal:AbortSignal.timeout(3000)}).then(r=>r.json()).catch(()=>null)
        if(z?.biegamy==='centrum'&&z.znak===znak)return 'http://127.0.0.1:'+p+'/'
      }
    }
    throw blad('port','Nie ma wolnego miejsca na okno Centrum. Uruchom ponownie komputer.')
  }
  const juz=await nasluchuj()
  if(juz){otworz(juz);return {juz}}
  async function zamknij(){clearInterval(straz);await one.zatrzymaj();await lab.zatrzymaj();await new Promise(r=>{serwer.closeAllConnections();serwer.close(r)});if(sam)process.exit(0)}
  // Zamknięte okna nie zostawiają w pamięci niczego na zawsze. Godzina bez ruchu w BiegaMy i bez okna Centrum kończy pracę, tak samo jak przycisk.
  const straz=setInterval(async()=>{
    if(koniec||praca||zegar()-ostatnieSerce<120000)return
    const dzialaja=[one,lab].filter(s=>s.stan().stan==='dziala')
    for(const s of dzialaja)await s.zapytaj('ruch')
    if(dzialaja.every(s=>zegar()-s.ruch()>BEZCZYNNY)){koniec=true;log('bezczynność');await zamknij()}
  },60000)
  straz.unref?.()
  const adres='http://'+gospodarz+'/'
  // Oszczędny start: ikona otwiera od razu BiegaMy, bez karty Centrum. Gdy coś pójdzie nie tak, otwiera się Centrum i mówi co. Drugie kliknięcie ikony też je otwiera.
  if(stan.oszczednie&&maKonta())void czynnosc('uruchom',()=>start(one,{mimo:true})).catch(e=>{log('oszczędny start '+e.message);otworz(adres)})
  else otworz(adres)
  return {adres,zeton,zamknij,one,lab,pokaz,POLECENIA,log:dziennik,stan:()=>stan}
}
// Domyślna przeglądarka osoby. Zawsze ta sama, bo w niej leżą zachowane trasy.
export function otworzPrzegladarke(adres){
  if(process.env.BIEGAMY_BEZ_OKNA)return
  const [p,a]=platform()==='win32'?['rundll32',['url.dll,FileProtocolHandler',adres]]:platform()==='darwin'?['open',[adres]]:['xdg-open',[adres]]
  const d=spawn(p,a,{detached:true,stdio:'ignore',windowsHide:true});d.on('error',()=>{});d.unref()
}
export const domyslnaBaza=()=>process.env.BIEGAMY_DANE??(platform()==='win32'?join(process.env.LOCALAPPDATA??join(homedir(),'AppData','Local'),'BiegaMy Dom'):join(homedir(),'.biegamy-dom'))
