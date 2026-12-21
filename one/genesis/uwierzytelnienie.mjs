import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {SYSTEM} from './genesis.mjs'
import {wymagaj,blad,nazwa,idKonta} from './zdarzenia.mjs'

// Kontrakt uwierzytelnienia Genesis.
//
// Dostawca potwierdza, kim jest osoba. Genesis rozstrzyga, które to konto i co mu wolno.
//   dostawca = {nazwa, laboratoryjny, sprawdz(dowod)}
//   sprawdz(dowod) -> {podmiot, wygasa} albo null
// - nazwa: stały identyfikator dostawcy (małe litery, cyfry, myślnik).
// - laboratoryjny: true tylko dla dostawców próbnych. Tacy nie działają w trybie docelowym.
// - sprawdz: synchroniczne, lokalne, bez sieci. Zły, wygasły lub obcy dowód daje null, nigdy wyjątek.
// - podmiot: niezmienny identyfikator osoby u dostawcy (1..200 znaków). Nie jest identyfikatorem konta.
// - wygasa: czas w ms, po którym dowód przestaje obowiązywać.
// Dostawca laboratoryjny może zamiast podmiotu zwrócić {konto, wygasa} i wskazać konto wprost.
//
// Sesja tożsamości mówi tylko "to jest konto X". Aktywną rolę i organizację wybiera się osobno.
const skrot=t=>createHash('sha256').update(t).digest('hex')
export function poprawnyWynik(w,teraz){
  if(w===null)return true
  if(!w||typeof w!=='object'||!Number.isSafeInteger(w.wygasa)||w.wygasa<=teraz)return false
  const klucze=Object.keys(w).sort().join()
  if(klucze==='podmiot,wygasa')return typeof w.podmiot==='string'&&w.podmiot.length>0&&w.podmiot.length<=200
  return klucze==='konto,wygasa'&&idKonta(w.konto)
}
export function sesje(g,{dostawcy=[],zegar=Date.now,laboratorium=false,zycie=1800000,limit=1000}={}){
  wymagaj(Array.isArray(dostawcy)&&dostawcy.length>0&&Number.isSafeInteger(zycie)&&zycie>0,503)
  const poNazwie=new Map()
  for(const d of dostawcy){
    wymagaj(d&&nazwa(d.nazwa)&&typeof d.laboratoryjny==='boolean'&&typeof d.sprawdz==='function'&&!poNazwie.has(d.nazwa),503,'Niepoprawny dostawca')
    // Dostawca próbny w trybie docelowym to błąd konfiguracji, nie cicha furtka.
    wymagaj(laboratorium||!d.laboratoryjny,503,'Dostawca laboratoryjny poza laboratorium')
    poNazwie.set(d.nazwa,d)
  }
  const otwarte=new Map()
  const odmowa=()=>blad(401,'Logowanie nieudane')
  function potwierdz(q){
    wymagaj(q&&typeof q.dostawca==='string'&&typeof q.dowod==='string'&&q.dowod.length>0&&q.dowod.length<=4096,400)
    const d=poNazwie.get(q.dostawca)
    if(!d)throw odmowa()
    let w
    try{w=d.sprawdz(q.dowod)}catch{w=undefined}
    // Wynik niezgodny z kontraktem traktujemy jak odmowę. Nie zgadujemy, co dostawca miał na myśli.
    if(!w||!poprawnyWynik(w,zegar()))throw odmowa()
    if(Object.hasOwn(w,'konto')&&!d.laboratoryjny)throw odmowa()
    return {d,w}
  }
  function otworz(konto,d,wygasa){
    const teraz=zegar()
    for(const [k,s] of otwarte)if(s.wygasa<=teraz)otwarte.delete(k)
    wymagaj(otwarte.size<limit,429)
    const zeton=randomBytes(32).toString('base64url')
    const s={konto,dostawca:d.nazwa,laboratoryjna:d.laboratoryjny,wygasa:Math.min(wygasa,teraz+zycie)}
    otwarte.set(skrot(zeton),s)
    return {sesja:zeton,...s}
  }
  const czynne=konto=>{try{return g.kontekst(konto).stan==='aktywne'}catch{return false}}
  return {
    laboratorium,
    dostawcy:()=>[...poNazwie.values()].map(d=>({nazwa:d.nazwa,laboratoryjny:d.laboratoryjny})),
    zaloguj(q){
      const {d,w}=potwierdz(q)
      const konto=Object.hasOwn(w,'konto')?w.konto:g.kontoPodmiotu(d.nazwa,w.podmiot)
      // Brak konta i zawieszone konto wyglądają z zewnątrz tak samo jak zły dowód.
      if(!konto||!czynne(konto))throw odmowa()
      return otworz(konto,d,w.wygasa)
    },
    // Pierwsze wejście potwierdzonej osoby: konto powstaje razem z powiązaniem.
    zarejestruj(q){
      wymagaj(q&&idKonta(q.id)&&typeof q.nazwa==='string',400)
      const {d,w}=potwierdz(q)
      wymagaj(!Object.hasOwn(w,'konto'),403,'Dostawca laboratoryjny nie rejestruje kont')
      g.zarejestruj(SYSTEM,{id:q.id,nazwa:q.nazwa,dostawca:d.nazwa,podmiot:w.podmiot})
      return otworz(q.id,d,w.wygasa)
    },
    sprawdz(zeton){
      const s=typeof zeton==='string'?otwarte.get(skrot(zeton)):null
      if(!s||s.wygasa<=zegar()||!czynne(s.konto)){
        if(s)otwarte.delete(skrot(zeton))
        throw blad(401,'Sesja niedostępna')
      }
      return {...s}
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
    wystaw(podmiot,{waznosc=300000,dla=odbiorca}={}){
      const tresc=Buffer.from(JSON.stringify({sub:podmiot,aud:dla,exp:zegar()+waznosc})).toString('base64url')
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
      return {podmiot:d.sub,wygasa:d.exp}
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
  sprawdz(!c.rzucil&&c.w&&poprawnyWynik(c.w,teraz)&&JSON.stringify({...c.w,wygasa:0})!==JSON.stringify({...a.w,wygasa:0}),'inna osoba to inny podmiot')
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
