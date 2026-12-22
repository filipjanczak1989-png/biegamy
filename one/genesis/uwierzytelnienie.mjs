import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {SYSTEM} from './genesis.mjs'
import {wymagaj,blad,nazwa,idKonta} from './zdarzenia.mjs'

// Kontrakt uwierzytelnienia Genesis.
//
// Dostawca potwierdza, kim jest osoba. Genesis rozstrzyga, które to konto i co mu wolno.
//   dostawca = {nazwa, laboratoryjny, sprawdz(dowod)}
//   sprawdz(dowod) -> {podmiot, wygasa, poziom?, kiedy?, znak?} albo null
// - nazwa: stały identyfikator dostawcy (małe litery, cyfry, myślnik).
// - laboratoryjny: true tylko dla dostawców próbnych. Tacy nie działają w trybie docelowym.
// - sprawdz: synchroniczne, lokalne, bez sieci. Zły, wygasły lub obcy dowód daje null, nigdy wyjątek.
// - podmiot: niezmienny identyfikator osoby u dostawcy (1..200 znaków). Nie jest identyfikatorem konta.
// - wygasa: czas w ms, po którym dowód przestaje obowiązywać.
// - poziom: 'aal1' (hasło) albo 'aal2' (hasło i drugi składnik). Bez niego poziom jest nieznany.
// - kiedy: czas w ms, w którym osoba naprawdę podała hasło. Bez niego dowód nie potwierdza czynności wrażliwych.
// - znak: skrót samej podpisanej treści, jeśli ten sam dowód można zapisać na kilka sposobów.
// - potwierdz (nieobowiązkowe): asynchroniczne pytanie do wydawcy. Host czeka na nie przed sprawdz, które bez potwierdzenia daje null.
// Dostawca laboratoryjny może zamiast podmiotu zwrócić {konto, wygasa} i wskazać konto wprost.
//
// Sesja tożsamości mówi tylko "to jest konto X". Aktywną rolę i organizację wybiera się osobno.
//
// Role, które otwierają dane innych osób albo zarządzanie, wymagają poziomu aal2. Zawodnikowi wystarcza hasło.
export const ROLE_WZMOCNIONE=Object.freeze(['trener','wlasciciel','administrator','operator'])
const POZIOMY=['aal1','aal2']
const LIMIT_DOWODU=8192
const SWIEZE=300000
// Odnawianie bez hasła trwa najwyżej jeden dzień pracy. Potem osoba loguje się od nowa.
const NAJDLUZEJ=12*3600000
// Jedno konto nie zajmie wszystkich miejsc. Najstarsza sesja ustępuje nowej.
const SESJI_NA_KONTO=10
const skrot=t=>createHash('sha256').update(t).digest('hex')
export function poprawnyWynik(w,teraz){
  if(w===null)return true
  if(!w||typeof w!=='object'||!Number.isSafeInteger(w.wygasa)||w.wygasa<=teraz)return false
  const {wygasa,poziom,kiedy,znak,...kto}=w
  if(Object.hasOwn(w,'poziom')&&!POZIOMY.includes(poziom))return false
  if(Object.hasOwn(w,'kiedy')&&!(Number.isSafeInteger(kiedy)&&kiedy>0&&kiedy<=teraz))return false
  if(Object.hasOwn(w,'znak')&&!/^[a-f0-9]{64}$/.test(znak))return false
  const klucze=Object.keys(kto).join()
  if(klucze==='podmiot')return typeof w.podmiot==='string'&&w.podmiot.length>0&&w.podmiot.length<=200
  return klucze==='konto'&&idKonta(w.konto)
}
// Numer konta w trybie docelowym: losowy, bez związku z osobą, krótki na tyle, by dało się go podać trenerowi.
// Zostaje w dzienniku także po usunięciu konta, dlatego nie może to być nazwa wybrana przez osobę.
const ZNAKI='abcdefghijkmnpqrstuvwxyz23456789'
export const nowyNumer=()=>'k'+Array.from(randomBytes(12),b=>ZNAKI[b%ZNAKI.length]).join('')
// Zaproszenie do zamkniętej Bety: kod dla osoby i skrót dla dziennika. Wielkość liter, odstępy i myślniki nie mają znaczenia.
export const nowyKod=()=>Array.from(randomBytes(16),b=>ZNAKI[b%ZNAKI.length]).join('').replace(/(.{4})(?=.)/g,'$1-')
export const skrotKodu=kod=>skrot('wstep\n'+String(kod).toLowerCase().replace(/[^a-z0-9]/g,''))
// Kody dla obsługi serwera. Powstają wszystkie albo żaden, a widać je tylko tutaj, ten jeden raz.
export const wydajKody=(g,ile,miejsca)=>g.razem(SYSTEM,()=>Array.from({length:ile},()=>{
  const kod=nowyKod()
  g.wydajWstep(SYSTEM,{skrot:skrotKodu(kod),miejsca})
  return kod
}))
export function sesje(g,{dostawcy=[],zegar=Date.now,laboratorium=false,zycie=1800000,limit=1000,numer=nowyNumer,miejsca=null}={}){
  wymagaj(Array.isArray(dostawcy)&&dostawcy.length>0&&Number.isSafeInteger(zycie)&&zycie>0,503)
  // miejsca: zamknięta Beta. Nowe konto powstaje tylko z zaproszeniem, a wszystkich jest najwyżej tyle.
  wymagaj(miejsca===null||Number.isSafeInteger(miejsca)&&miejsca>0,503,'Niepoprawna liczba miejsc')
  const poNazwie=new Map()
  for(const d of dostawcy){
    wymagaj(d&&nazwa(d.nazwa)&&typeof d.laboratoryjny==='boolean'&&typeof d.sprawdz==='function'&&!poNazwie.has(d.nazwa),503,'Niepoprawny dostawca')
    // Dostawca próbny w trybie docelowym to błąd konfiguracji, nie cicha furtka.
    wymagaj(laboratorium||!d.laboratoryjny,503,'Dostawca laboratoryjny poza laboratorium')
    poNazwie.set(d.nazwa,d)
  }
  const otwarte=new Map(),zuzyte=new Map()
  const odmowa=()=>blad(401,'Logowanie nieudane')
  function potwierdz(q){
    wymagaj(q&&typeof q.dostawca==='string'&&typeof q.dowod==='string'&&q.dowod.length>0&&q.dowod.length<=LIMIT_DOWODU,400)
    const d=poNazwie.get(q.dostawca)
    if(!d)throw odmowa()
    let w
    try{w=d.sprawdz(q.dowod)}catch{w=undefined}
    // Wynik niezgodny z kontraktem traktujemy jak odmowę. Nie zgadujemy, co dostawca miał na myśli.
    if(!w||!poprawnyWynik(w,zegar()))throw odmowa()
    if(Object.hasOwn(w,'konto')&&!d.laboratoryjny)throw odmowa()
    const znak=d.nazwa+'\n'+(w.znak??skrot(q.dowod))
    if(zuzyte.get(znak)>zegar())throw odmowa()
    return {d,w,znak}
  }
  // Dowód otwiera sesję najwyżej raz. Przechwycony po użyciu jest bezwartościowy.
  function zuzyj(znak,wygasa){
    const teraz=zegar()
    for(const [z,t] of zuzyte)if(t<=teraz)zuzyte.delete(z)
    zuzyte.set(znak,wygasa)
  }
  function otworz(konto,{d,w,znak}){
    const teraz=zegar()
    for(const [k,s] of otwarte)if(s.wygasa<=teraz)otwarte.delete(k)
    const moje=[...otwarte].filter(([,s])=>s.konto===konto)
    if(moje.length>=SESJI_NA_KONTO)otwarte.delete(moje[0][0])
    wymagaj(otwarte.size<limit,429)
    zuzyj(znak,w.wygasa)
    const zeton=randomBytes(32).toString('base64url')
    const s={konto,dostawca:d.nazwa,laboratoryjna:d.laboratoryjny,poziom:w.poziom??null,od:teraz,wygasa:Math.min(w.wygasa,teraz+zycie)}
    otwarte.set(skrot(zeton),s)
    return {sesja:zeton,...jawna(s)}
  }
  const jawna=({od,...s})=>s
  const kontoDowodu=({d,w})=>Object.hasOwn(w,'konto')?w.konto:g.kontoPodmiotu(d.nazwa,w.podmiot)
  function sesja(zeton){
    const s=typeof zeton==='string'?otwarte.get(skrot(zeton)):null
    if(!s||s.wygasa<=zegar()||!czynne(s.konto)){
      if(s)otwarte.delete(skrot(zeton))
      throw blad(401,'Sesja niedostępna')
    }
    return s
  }
  const czynne=konto=>{try{return g.kontekst(konto).stan==='aktywne'}catch{return false}}
  return {
    laboratorium,zaproszenia:miejsca!==null,
    dostawcy:()=>[...poNazwie.values()].map(d=>({nazwa:d.nazwa,laboratoryjny:d.laboratoryjny,...(d.publiczne?{publiczne:{...d.publiczne}}:{})})),
    // Przed każdym poleceniem z dowodem. Wydawca, który nie odpowiada, to błąd 503, a nie nieudane logowanie.
    async przygotuj(q){
      if(typeof q?.dowod==='string'&&q.dowod.length<=LIMIT_DOWODU)await poNazwie.get(q.dostawca)?.potwierdz?.(q.dowod)
    },
    zaloguj(q){
      const dowod=potwierdz(q),konto=kontoDowodu(dowod)
      // Brak konta i zawieszone konto wyglądają z zewnątrz tak samo jak zły dowód.
      if(!konto||!czynne(konto))throw odmowa()
      return otworz(konto,dowod)
    },
    // Pierwsze wejście potwierdzonej osoby: konto powstaje razem z powiązaniem. Numer nadaje Genesis.
    // Własny identyfikator można wybrać tylko w laboratorium.
    zarejestruj(q){
      wymagaj(q&&typeof q.nazwa==='string'&&(laboratorium?q.id===undefined||idKonta(q.id):q.id===undefined),400)
      wymagaj(miejsca===null?q.kod===undefined:q.kod===undefined||typeof q.kod==='string'&&q.kod.length<=64,400)
      const dowod=potwierdz(q),{d,w}=dowod
      wymagaj(!Object.hasOwn(w,'konto'),403,'Dostawca laboratoryjny nie rejestruje kont')
      const id=q.id??numer()
      g.zarejestruj(SYSTEM,{id,nazwa:q.nazwa,dostawca:d.nazwa,podmiot:w.podmiot,...(miejsca===null?{}:{zaproszenie:{skrot:skrotKodu(q.kod),miejsca}})})
      return otworz(id,dowod)
    },
    sprawdz:zeton=>jawna(sesja(zeton)),
    // Czy ta sesja może wejść w rolę. Nieznany poziom przechodzi wyłącznie w laboratorium.
    dopuszczaRole(zeton,rola){
      const {poziom}=sesja(zeton)
      return !ROLE_WZMOCNIONE.includes(rola)||poziom==='aal2'||laboratorium&&poziom===null
    },
    // Czynność wrażliwa (usunięcie konta): ta sama osoba musi przed chwilą jeszcze raz podać hasło.
    potwierdzPonownie(zeton,q){
      const s=sesja(zeton),dowod=potwierdz(q)
      if(kontoDowodu(dowod)!==s.konto)throw odmowa()
      wymagaj(dowod.w.kiedy>zegar()-SWIEZE,401,'Podaj hasło jeszcze raz')
      zuzyj(dowod.znak,dowod.w.wygasa)
      return s.konto
    },
    // Świeży żeton tej samej osoby przedłuża sesję. Kto stracił sesję u dostawcy, świeżego żetonu nie dostanie.
    odnow(zeton,q){
      const s=sesja(zeton),dowod=potwierdz(q)
      if(dowod.d.nazwa!==s.dostawca||kontoDowodu(dowod)!==s.konto||s.poziom==='aal2'&&dowod.w.poziom!=='aal2')throw odmowa()
      zuzyj(dowod.znak,dowod.w.wygasa)
      s.wygasa=Math.max(s.wygasa,Math.min(dowod.w.wygasa,zegar()+zycie,s.od+NAJDLUZEJ))
      s.poziom=dowod.w.poziom??null
      return {wygasa:s.wygasa,konto:s.konto}
    },
    wyloguj(zeton){return typeof zeton==='string'&&otwarte.delete(skrot(zeton))},
    wylogujKonto(konto){
      let n=0
      for(const [k,s] of otwarte)if(s.konto===konto){otwarte.delete(k);n++}
      return n
    }
  }
}

// Lokalny dostawca testowy. Dowód ma kształt podpisanego żetonu z podmiotem, odbiorcą i terminem,
// czyli to, co musi umieć sprawdzić przyszły adapter istniejącego logowania BiegaMy.
// Sekret powstaje w pamięci procesu. Ten dostawca nie zna żadnego prawdziwego klucza.
export function dostawcaTestowy({zegar=Date.now,nazwa:n='test',odbiorca='biegamy-lab',sekret=randomBytes(32),laboratoryjny=false}={}){
  const podpis=t=>createHmac('sha256',sekret).update(t).digest('base64url')
  return {
    nazwa:n,laboratoryjny,
    wystaw(podmiot,{waznosc=300000,dla=odbiorca,poziom='aal2',kiedy=zegar()}={}){
      const tresc=Buffer.from(JSON.stringify({sub:podmiot,aud:dla,exp:zegar()+waznosc,poziom,kiedy,jti:randomBytes(9).toString('base64url')})).toString('base64url')
      return tresc+'.'+podpis(tresc)
    },
    sprawdz(dowod){
      if(typeof dowod!=='string')return null
      const [tresc,znak,...reszta]=dowod.split('.')
      if(!tresc||!znak||reszta.length)return null
      const a=Buffer.from(znak),b=Buffer.from(podpis(tresc))
      if(a.length!==b.length||!timingSafeEqual(a,b))return null
      let d
      try{d=JSON.parse(Buffer.from(tresc,'base64url').toString())}catch{return null}
      if(!d||d.aud!==odbiorca||typeof d.sub!=='string'||!d.sub||d.sub.length>200||!Number.isSafeInteger(d.exp)||d.exp<=zegar())return null
      return {podmiot:d.sub,wygasa:d.exp,...(d.poziom?{poziom:d.poziom}:{}),...(d.kiedy?{kiedy:Math.min(d.kiedy,zegar())}:{})}
    }
  }
}

// Testy kontraktowe dostawcy. Każdy przyszły adapter musi je przejść, zanim trafi do sesji.
// probka() -> {dostawca, wazny, inny, wygasly, obcy:[...], przesun(ms)}
export function sprawdzKontrakt(probka){
  const bledy=[],p=probka(),d=p.dostawca
  const sprawdz=(ok,opis)=>{if(!ok)bledy.push(opis)}
  const bezpiecznie=dowod=>{try{return {w:d.sprawdz(dowod)}}catch{return {rzucil:true}}}
  sprawdz(nazwa(d.nazwa),'nazwa dostawcy')
  sprawdz(typeof d.laboratoryjny==='boolean','jawna flaga laboratoryjny')
  const teraz=p.teraz()
  const a=bezpiecznie(p.wazny),b=bezpiecznie(p.wazny),c=bezpiecznie(p.inny)
  sprawdz(!a.rzucil&&a.w&&poprawnyWynik(a.w,teraz),'ważny dowód daje poprawny wynik')
  sprawdz(JSON.stringify(a.w)===JSON.stringify(b.w),'ten sam dowód daje ten sam wynik')
  sprawdz(!c.rzucil&&c.w&&poprawnyWynik(c.w,teraz)&&(c.w.podmiot??c.w.konto)!==(a.w.podmiot??a.w.konto),'inna osoba to inny podmiot')
  sprawdz(d.laboratoryjny||a.w&&!Object.hasOwn(a.w,'konto'),'tylko dostawca laboratoryjny wskazuje konto wprost')
  for(const [opis,dowod] of [['pusty',''],['liczba',5],['null',null],['obiekt',{}],['losowy','x'.repeat(64)],['bardzo długi','a'.repeat(100000)],...p.obcy.map((o,i)=>['obcy '+i,o])]){
    const w=bezpiecznie(dowod)
    sprawdz(!w.rzucil&&w.w===null,'zły dowód ('+opis+') daje null bez wyjątku')
  }
  if(typeof p.wazny==='string'){
    for(const zmieniony of [p.wazny.slice(0,-1),p.wazny+'x',p.wazny.slice(1),p.wazny.replace('.','..')]){
      const w=bezpiecznie(zmieniony)
      sprawdz(!w.rzucil&&w.w===null,'naruszony dowód daje null')
    }
  }
  const w=bezpiecznie(p.wygasly)
  sprawdz(!w.rzucil&&w.w===null,'wygasły dowód daje null')
  if(a.w){
    p.przesun(a.w.wygasa-teraz+1)
    const po=bezpiecznie(p.wazny)
    sprawdz(!po.rzucil&&po.w===null,'dowód przestaje działać po terminie')
  }
  return bledy
}
